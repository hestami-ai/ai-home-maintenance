// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D74 to D77 with D85 and D87 (`DESIGN-data-flow-order-and-deliverable-review.md` §12.28 to §12.31, §12.39,
// §12.41; `REG-D-166` (3), (4); `REG-D-167` (2), (4); `REG-D-170`) — THE ASSURANCE STAGE AT A REJECTED SIGN-OFF, AND WHAT EACH SUCCESSOR'S FIRST TURN AND
// D71'S RE-RUN IN PLACE CARRY — THROUGH THE PAGE'S OWN ACTIONS.
//
// ⭑ WHAT MUST HOLD (the sponsor's rulings `REG-D-166` (3), (4) and `REG-D-167` (2); the stage's trigger the lead's ruling (B); the parts, the records
// and the turn the lead's, D74 to D77):
//   · on a unit its declared reviews rejected at its sign-off the page offers "Run the assurance stage", once per round, the round named by its
//     opening verdict; one press writes the narrative's chapter first — one call to the selected reviewer's harness, its exchange on the ASSURANCE
//     plane under `pol_historical_consistency` — then runs the Hypothesizer on Pi's harness in a copy of the shared workspace, then, only on an open
//     `KNOWN_FAILURE_RECURRENCE` recorded on the round, the Unsticking Agent; each part recorded, a failing one as failing, and the stage going on;
//     no Decision, no state moved, no unit redefined;
//   · D71's re-run in place after the stage carries, after its findings, the narrative and the request for its tactic record, which is read,
//     recorded and overwritten before the deliverable view is taken, and which no view and no review holds;
//   · the faulty unit's successor — derived from the record as the unit the act was pressed for — carries the narrative, the round's failed
//     criteria and the request; each other successor the narrative and the line naming the replaced unit and the Decision.
// ⭑ THE ARRANGEMENT: package L17a's (`send-back.route.test.ts`), its seams byte for byte but two, named in its assembler: the scripted producer may
// write into the workspace as it is sent a turn (`seam.onTurn`), as a model's `write_file` would; `press` carries the stage's outcome; and a case may
// give the page a sessions root (`seam.sessionsRoot`, as a serving store's), every opener's place kept (`seam.places`) — D85's durable arm through
// the page, the producer still the harness's scripted one, Pi selected by the environment.
// ⭑ THE HELPERS ON PI are pressed directly (`runAssuranceStage`) over the route's own store: the route's executor is the stand-in, and a helper
// runs on Pi alone, in a copy of a FILESYSTEM workspace, its opener a scripted session.
// ⭐ PACKAGE L17b3 (designs D89 to D92) — THREE MORE SEAMS, each named where it is: every producer's context kept (`seam.contexts`), and the tools the
// scripted producer minted said as Pi's adapter says them — the record's tool under its grant with a record to read (`mintedToolNames`); the scripted
// producer answering as Pi's adapter does, with the stops of the messages its answer was gathered from, where a case gives them (`seam.gatheredFrom`),
// or as a result with no such field — the fail-safe's case (the lead's ruling 2 on Stage 1's writing); and a content-store key a case makes unreadable
// (`seam.unreadable`, `getArtifactStore`). A helper's copy is listed at its turn (`onPi`'s `recordFiles`).
// ⭐ PACKAGE L17b7b (design D99; `REG-F-704`; `REG-F-706`) — THE STAND-IN PI ANSWERS IN THE EXECUTOR'S ENVELOPE, as the real one does (`inEnvelope`), each
// helper's answer its work product; a case that says `asGiven` gives its answers as they are — a bare form, a fenced one, or a recorded answer already in
// its envelope; and `runs`, the commands the Hypothesizer's turn reports through the host's real observer. The recorded answer is `case9-7`'s, the
// fixture `verif/fixtures/assurance-stage/case9-7/` (its source and its masking in `assurance/hypothesizer.test.ts`'s header), its three unit ids
// written as this file's.
// ⛔ HERMETIC: devin's exec seam starts nothing; no process is started; PATH finds no program; the decision model is the product's double.
import { vi } from 'vitest';

vi.hoisted(() => {
	process.env.RPH_DEMO_MODE = 'test';
});

const recoveryBrowser = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issue = () => {
		const presentation = randomBytes(32).toString('base64url');
		return { presentation, digest: createHash('sha256').update(presentation, 'utf8').digest('hex') };
	};
	const sponsor = issue();
	const ordinary = issue();
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', sponsor.digest);
	vi.stubEnv('STANDALONE_WORKBENCH_SESSION_DIGEST', ordinary.digest);
	return { sponsor: sponsor.presentation, ordinary: ordinary.presentation };
});

/** What the seams saw and answer. Hoisted: the mock factories below run before this file's body. */
const seam = vi.hoisted(() => ({
	/** Every prompt the floor's validator handed devin, in order. */
	prompts: [] as string[],
	/** What devin answers a prompt (a throw fails the call at its transport): undefined is a clean review over its own rubric. */
	review: undefined as undefined | ((prompt: string) => string | undefined),
	/** Every turn a producer was sent, in order. */
	turns: [] as string[],
	/** One in-memory sandbox per Undertaking, held across requests. */
	workspaces: new Map<string, unknown>(),
	/** How many producer sessions the route opened. */
	opens: 0,
	/** Every declared review the route asked for: its policy, the instruction it was shown, and the work it was shown. */
	declared: [] as { readonly policyId: string; readonly prompt: string; readonly content: string }[],
	/** Set, the workspace refuses a write to a path this answers true for, with this reason (D69's route test's seam). */
	refuseWrite: undefined as undefined | { readonly when: (path: string) => boolean; readonly because: string },
	/** ⭐ L17b1 — what the scripted producer does as it is sent a turn, before it answers: a case's write into the workspace, as a model's would be. */
	onTurn: undefined as undefined | ((text: string) => Promise<void>),
	/** ⭐ L17b1 — the sessions root the page is given (`durableSessionsRoot`), as a serving store's; undefined, none, as test mode has. */
	sessionsRoot: undefined as undefined | string,
	/** ⭐ The lead's ruling (k) on the review's fifth re-check — set, asking for the sessions root throws this very value. */
	sessionsRootThrows: undefined as undefined | { readonly value: unknown },
	/** ⭐ L17b1 — the place each producer the route opened was handed, in order (the opener's second argument, D85). */
	places: [] as unknown[],
	/** ⭐ The review's defect 1 — each input the page handed the step, in order (`runModelInvocationStep`, passed through). */
	stepInputs: [] as RunModelStepInput[],
	/** ⭐ The review's defect 7 — each tactic take the page asked for (whether the step had ended), and a case's answer in place of the take's own. */
	takes: [] as boolean[],
	takeAnswer: undefined as undefined | ((stepEnded: boolean) => unknown),
	/** ⭐ The review's re-check (D) — set, the page's batch is refused where this names a reason (`dispatchBatch`, passed through otherwise). */
	refuseBatch: undefined as undefined | ((commands: readonly { readonly commandType: string; readonly payload: Record<string, unknown> }[]) => string | undefined),
	/** ⭐ The review's re-check (D) — set, a try's command evidence cannot be recorded, for this reason (`joinProcessEvidence`, passed through otherwise). */
	refuseJoin: undefined as undefined | string,
	/**
	 * ⭐ The review's second re-check (D) — set, the workspace's listing throws, as a file removed between the walk and its stat throws it. ⭐ The lead's
	 * ruling (k) on the fifth — a string throws a new `Error` saying it, as before; `{ value }` throws that very value.
	 */
	listThrows: undefined as undefined | string | { readonly value: unknown },
	/** ⭐ The review's second re-check (D) — set, recording a try's deliverable view throws, as a store that cannot be written does; ⭐ ruling (k) — or the value. */
	viewThrows: undefined as undefined | string | { readonly value: unknown },
	/**
	 * ⭐ The review's second re-check (D) — set, reading the producer's process runs throws: an exception that escapes the try. ⭐ The lead's ruling (c) on
	 * the third — a string throws a new `Error` saying it, as before; `{ value }` throws that very value, so a case can hold what escapes by identity.
	 */
	processRunsThrows: undefined as undefined | string | { readonly value: unknown },
	/** ⭐ The lead's ruling (b) on the review's third re-check — how many times a producer's session was closed; and, set, what its close throws. */
	disposes: 0,
	disposeThrows: undefined as undefined | { readonly error: unknown },
	/** ⭐ The lead's ruling (c) on the review's third re-check — set, the page's batch throws this where `when` answers true, as a store that cannot be written throws. */
	throwBatch: undefined as
		| undefined
		| { readonly when: (commands: readonly { readonly commandType: string }[]) => boolean; readonly error: unknown },
	/** ⭐ L17b3 (D89) — each context a producer the route opened was handed, in order (the opener's first argument): its grant, and the record's port. */
	contexts: [] as unknown[],
	/**
	 * ⭐ L17b3 (D91) — set, the scripted producer answers its session's `n`th turn as Pi's adapter does: a result, these the stops of the messages it
	 * gathered its answer from (`gatheredFrom`), or no such field where this gives none — the fail-safe's case. Unset, a bare string, as before.
	 */
	gatheredFrom: undefined as undefined | ((n: number) => readonly { readonly stopReason: string }[] | undefined),
	/** ⭐ L17b3 (D91) — set, the content store answers nothing for a key this answers true for, as a store that lost its bytes does. */
	unreadable: undefined as undefined | ((storageKey: string) => boolean),
	/** ⭐ L17b3 (the review's L17-10) — set, the content store answers these bytes for a key, in place of its own: bytes present that do not match their hash. */
	tampered: undefined as undefined | ((storageKey: string) => string | undefined),
	/** ⭐ L17b3 (the review's L17-08) — set, the scripted producer's answer is this of the envelope it would give: prose about it, say. */
	answerShape: undefined as undefined | ((envelope: string) => string),
	/** ⭐ L17b3 (the review's L17-05) — set, the commands the scripted producer ran this turn, each with its exit, through the host's real observer. */
	runs: undefined as undefined | (() => readonly { readonly argv: readonly string[]; readonly exitCode: number }[]),
	/** ⭐ L17b3 (the review's L17-05) — set, the scripted producer's work product's document is this of the one it would give. */
	documentOf: undefined as undefined | ((document: string) => string),
	/** ⭐ L17b3 (the review's L17-14) — set, the page's batch is dispatched, and then throws this where `when` answers true: committed, and an exception after. */
	throwAfterCommit: undefined as
		| undefined
		| { readonly when: (commands: readonly { readonly commandType: string }[]) => boolean; readonly error: unknown },
	/** ⭐ L17b3 (the review's L17-14) — what a step did on its way out, in order: each close of a producer, each take at a step's end, each failure asked for. */
	trace: [] as string[],
	/** ⭐ L17b3 (the lead's ruling §10.1 (4)) — set, a try of the unit this answers a reason for is refused before its exchange is captured, for that reason. */
	refuseStepOf: undefined as undefined | ((pwuId: string) => string | undefined),
	/** ⭐ L17b3 (the lead's ruling 5) — set, reading a replaced unit's recorded conversation throws this value, as a store that cannot be read throws. */
	conversationThrows: undefined as undefined | { readonly value: unknown },
	/** ⭐ L17b3 (the lead's §18.2 (1)) — set, reading a unit's governing declared policies throws this value. */
	// ⭐ The lead's ruling 4 of §23 — ~~`{ readonly value: unknown }`~~: and where `onlyWithin` names a function, only a read made within it
	// (`reviewCriteriaOf`, the criteria's reader), so D71's offer, which reads the same policies before it, reads them whole.
	criteriaThrows: undefined as undefined | { readonly value: unknown; readonly onlyWithin?: string },
	/** ⭐ L17b3 (the lead's §18.2 (2)) — set, reading a step's attempt throws this value, as an event log that cannot be read throws. */
	attemptKeyThrows: undefined as undefined | { readonly value: unknown },
	/** ⭐ L17b3 (the lead's §18.2 (3)) — set, resolving a step's context policy throws this value. */
	policyThrows: undefined as undefined | { readonly value: unknown },
	/** ⭐ L17b3 (the lead's ruling 1 of §23) — set, opening the producer throws this value, before anything of its session is made. */
	openThrows: undefined as undefined | { readonly value: unknown },
	/**
	 * ⭐ L17b2 (D73, D86) — what devin answers as the Historian, given its prompt: its answer's text, the session export it writes, or a failure of the
	 * call; undefined, a clean answer — every criterion met, nothing recurring, nothing recommended — and an export with no step. ⭐ L17b4 (D93) — or the
	 * very value its program is to throw (`rejects`), an error in execFile's shape, where a case needs the failure's code, signal and words.
	 */
	// ⭐ L17b6 round 5 (the lead's §47.7, items 9 and 10) — ~~`readonly rejects?: unknown }),`~~ last: and `script`, the fake's other options for the case
	// (`assurance/devin-acp-fake.testing.ts`), its turn aside; absent, every option at its default, as before.
	historian: undefined as
		| undefined
		| ((call: { readonly prompt: string }) => {
				readonly stdout?: string;
				readonly toolCalls?: readonly Record<string, unknown>[];
				readonly turn?: readonly unknown[];
				readonly fails?: string;
				readonly rejects?: unknown;
				readonly script?: Readonly<Record<string, unknown>>;
		  }),
	/**
	 * ⭐ L17b2 (D86) — each call devin was given as the Historian: its argv, its working folder and its bound, and what its folder ~~and its user configuration~~
	 * held at the call. ⭐ L17b4 (design D93; `REG-D-197`; `L4C-B03`) — no user configuration is passed, so `userConfig` reads none: the argv names no
	 * `--config`, and it is '' whatever the call.
	 */
	historianCalls: [] as {
		readonly args: readonly string[];
		readonly cwd: string;
		readonly timeout: number;
		readonly files: Readonly<Record<string, string>>;
		readonly userConfig: string;
	}[],
	/** ⭐ L17b2 (ruling 2 (A)) — what `devin --version` answers the Historian's check: the version whose tools were measured, unless a case says another. */
	historianVersion: 'devin 3000.11.234 (92c83011d113)',
	/** ⭐ L17b2 (ruling 6) — set, the Historian's call is given the seams the stage handed it (~~`historianExec`~~ ⭐ `historianSpawn`, L17b6), not this file's program. */
	historianPassThrough: false,
	/** ⭐ L17b6 round 5 (the lead's §47.7, item 10) — set, the waits after the Historian's bound the call is given (its seam's `waits`); unset, the named ones. */
	historianWaits: undefined as undefined | { readonly cancelGraceMs?: number; readonly deleteWaitMs?: number; readonly stopWaitMs?: number },
	/** ⭐ L17b2 addendum (the lead's §27, item 7) — set, the records the Historian part's clash check is given, from those the part hands it: the REAL
	 *  check (`recordNameClash`) runs on what this returns. */
	historianRecordsChecked: undefined as undefined | ((records: readonly { readonly file: string; readonly what: string; readonly text: string }[]) => readonly { readonly file: string; readonly what: string; readonly text: string }[]),
	/** ⭐ L17b2 — set, the page's shared workspace is a FILESYSTEM one in a fresh folder, as a durable store's is: the Historian has a directory to copy. */
	sharedOnDisk: false,
	/** ⭐ L17b2 — the folders those shared workspaces were made in, removed after the file. */
	sharedDirs: [] as string[],
	/** What the declared reviewer answers a policy's review: set in `beforeEach`, every criterion MET. */
	answer: (() => {
		throw new Error('arrangement: no declared answer set');
	}) as (policyId: string) => unknown
}));

vi.mock('./workspace-host.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./workspace-host.js')>();
	const { createInMemoryWorkspace, createRefusingProcessRunner } = await import('@janumipwb/rph-ports');
	// ⭐ L17b2 — a shared workspace on disk, where a case asks for one: `<a fresh folder>/demo.sqlite.workspaces/und-<id>`, as a durable store lays it out.
	const { createFilesystemWorkspace } = await import('./filesystem-workspace.js');
	const { mkdirSync: made, mkdtempSync: fresh } = await import('node:fs');
	const { tmpdir: temp } = await import('node:os');
	const { join: joined } = await import('node:path');
	const sharedDirFor = (undertakingId: string): string => {
		const root = fresh(joined(temp(), 'jpwb-l17b2-shared-'));
		seam.sharedDirs.push(root);
		const dir = joined(root, 'demo.sqlite.workspaces', `und-${undertakingId}`);
		made(dir, { recursive: true });
		return dir;
	};
	return {
		...actual,
		// ⭐ L17b1 — the sessions root a serving store would give, where a case sets one; else the product's own answer.
		durableSessionsRoot: vi.fn((env: NodeJS.ProcessEnv) => {
			// ⭐ The lead's ruling (k) — a case makes asking for the root throw a value of its choosing.
			if (seam.sessionsRootThrows !== undefined) throw seam.sessionsRootThrows.value;
			return seam.sessionsRoot ?? actual.durableSessionsRoot(env);
		}),
		resolveUndertakingSandbox: vi.fn((undertakingId: string) => {
			if (!seam.workspaces.has(undertakingId)) {
				// ⭐ L17b2 — ~~`const workspace = createInMemoryWorkspace({ … })`~~: where a case asks (`seam.sharedOnDisk`), the shared workspace on disk, as a
				// durable store's is, so the Historian has a directory to copy (D86); else in memory, as before.
				const workspace = seam.sharedOnDisk
					? createFilesystemWorkspace({
							ownerKind: 'UNDERTAKING',
							ownerId: undertakingId,
							purgeability: 'RETAINED_BY_PARTICIPATION',
							directoryPath: sharedDirFor(undertakingId)
						})
					: createInMemoryWorkspace({
							ownerKind: 'UNDERTAKING',
							ownerId: undertakingId,
							purgeability: 'RETAINED_BY_PARTICIPATION'
						});
				seam.workspaces.set(undertakingId, {
					workspace: {
						...workspace,
						// ⭑ A WRITE A CASE REFUSES, as the port refuses one: an outcome, never a throw (D69's route test's seam).
						writeFile: async (path: string, contents: string) =>
							seam.refuseWrite?.when(path)
								? { written: false as const, refusedBecause: seam.refuseWrite.because }
								: workspace.writeFile(path, contents),
						// ⭐ The review's second re-check (D) — a listing a case makes throw, as the port's one throwing method does.
						list: async (...args: Parameters<typeof workspace.list>) => {
							if (seam.listThrows !== undefined) throw typeof seam.listThrows === 'string' ? new Error(seam.listThrows) : seam.listThrows.value;
							return workspace.list(...args);
						}
					},
					outputWorkspace: createInMemoryWorkspace({
						ownerKind: 'UNDERTAKING',
						ownerId: undertakingId,
						purgeability: 'PURGEABLE_AT_EXPIRY'
					}),
					runner: createRefusingProcessRunner()
				});
			}
			return seam.workspaces.get(undertakingId);
		})
	};
});

// ⭐ The review's re-check (D) — THE PAGE'S BATCH, refused where a case says so, as the engine refuses one: an outcome, never a throw. Passed through
// otherwise, so every other dispatch is the engine's own.
// The two durable-evidence cases supply a real file-backed adapter to the existing engine port.
// All other constructors, the Workbench session, and the browser admission path stay as in the fixture.
const durableRecoveryStore = vi.hoisted(() => ({ nextFile: undefined as string | undefined }));

vi.mock('@janumipwb/rph-engine', async (importOriginal) => {
	const actual = await importOriginal<typeof import('@janumipwb/rph-engine')>();
	return {
		...actual,
		createEngine(options: Parameters<typeof actual.createEngine>[0]) {
			const filename = durableRecoveryStore.nextFile;
			if (filename === undefined) return actual.createEngine(options);
			durableRecoveryStore.nextFile = undefined;
			const store = new SqliteStorageAdapter({ filename });
			try {
				// Durable records cannot admit test-stipulated answers. These cases use the existing
				// hermetic evaluator transport, whose observed replies exercise the usual assurance path.
				return actual.createEngine({ ...options, store, admitStipulatedAnswers: false });
			} catch (error) {
				store.close();
				throw error;
			}
		}
	};
});

vi.mock('../workbench.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../workbench.js')>();
	return {
		...actual,
		// ⭐ L17b3 (D91) — THE CONTENT STORE, a key a case makes unreadable answering nothing, as a store that lost its bytes does; every other read the store's own.
		getArtifactStore: vi.fn(() => {
			const store = actual.getArtifactStore();
			// ⭑ A proxy, every other member the store's own, bound to it — so a store whose methods are a class's keeps them.
			return new Proxy(store, {
				get: (target, property) => {
					// ⭐ L17-10 — and a key a case tampers with answering other bytes, as a store whose bytes no longer match their hash does.
					if (property === 'get')
						return async (key: string) => (seam.unreadable?.(key) === true ? undefined : (seam.tampered?.(key) ?? target.get(key)));
					const value: unknown = Reflect.get(target, property, target);
					return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
				}
			});
		}),
		dispatchBatch: vi.fn((commands: Parameters<typeof actual.dispatchBatch>[0]) => {
			// ⭐ The lead's ruling (c) on the review's third re-check — a batch a case makes throw, as a store that cannot be written throws.
			// ⭐ L17b3 (the review's L17-14) — each failure asked for, in the step's trace, before anything answers it.
			if (commands.some((c) => c.commandType === 'FailExecutionStep')) seam.trace.push('fail-request');
			if (seam.throwBatch?.when(commands as never) === true) throw seam.throwBatch.error;
			const why = seam.refuseBatch?.(commands as never);
			if (why !== undefined)
				return { ok: false, results: [{ status: 'REJECTED', error: { message: why } }], failedIndex: 0 } as unknown as ReturnType<typeof actual.dispatchBatch>;
			const committed = actual.dispatchBatch(commands);
			// ⭐ L17b3 (the review's L17-14) — a batch committed, and an exception after it, where a case says so.
			if (seam.throwAfterCommit?.when(commands as never) === true) throw seam.throwAfterCommit.error;
			return committed;
		})
	};
});

// ⭐ The review's re-check (D) — A TRY'S COMMAND EVIDENCE, refused where a case says so, as a store that refused its batch would leave it.
// ⭐ The review's second re-check (D) — A TRY'S DELIVERABLE VIEW, its recording made to throw where a case says so; passed through otherwise.
vi.mock('./deliverable-view.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./deliverable-view.js')>();
	return {
		...actual,
		recordDeliverableView: vi.fn(async (...args: Parameters<typeof actual.recordDeliverableView>) => {
			if (seam.viewThrows !== undefined) throw typeof seam.viewThrows === 'string' ? new Error(seam.viewThrows) : seam.viewThrows.value;
			return actual.recordDeliverableView(...args);
		})
	};
});

vi.mock('./evidence-join.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./evidence-join.js')>();
	return {
		...actual,
		joinProcessEvidence: vi.fn(async (...args: Parameters<typeof actual.joinProcessEvidence>) =>
			seam.refuseJoin === undefined
				? actual.joinProcessEvidence(...args)
				: ({ joined: [], refusedBecause: seam.refuseJoin } as unknown as Awaited<ReturnType<typeof actual.joinProcessEvidence>>)
		)
	};
});

// ⭐ The review's defect 7 — EACH TACTIC TAKE THE PAGE ASKS FOR, kept, then the take itself run — or a case's answer in its place, as a store that refused
// the record would answer: what the page does with a take's outcome is the page's part.
vi.mock('./successor-feedback.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./successor-feedback.js')>();
	return {
		...actual,
		takeTacticRecord: vi.fn(async (deps: Parameters<typeof actual.takeTacticRecord>[0], t: Parameters<typeof actual.takeTacticRecord>[1]) => {
			seam.takes.push(t.stepEnded);
			// ⭐ L17b3 (the review's L17-14) — a take at the step's end, in the step's trace.
			if (t.stepEnded) seam.trace.push('take-at-end');
			const answered = seam.takeAnswer?.(t.stepEnded);
			return answered === undefined ? actual.takeTacticRecord(deps, t) : (answered as Awaited<ReturnType<typeof actual.takeTacticRecord>>);
		})
	};
});

// ⭐ The review's defect 1 — THE STEP'S INPUT, KEPT AS THE PAGE HANDS IT, then the step itself run: what a later try is handed is the page's part.
vi.mock('./run-model-step.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./run-model-step.js')>();
	return {
		...actual,
		runModelInvocationStep: vi.fn(async (input: Parameters<typeof actual.runModelInvocationStep>[0]) => {
			seam.stepInputs.push(input);
			// ⭐ L17b3 (the lead's ruling §10.1 (4)) — a try a case refuses before its exchange is captured, standing in for the step's own refusals
			// before its render (`run-model-step.ts`: the binding's, `stepCapabilityRefusal`; the plan's, `prepareModelInvocation` not ready).
			const refusal = seam.refuseStepOf?.(String((input as { readonly subject?: { readonly id?: unknown } }).subject?.id ?? ''));
			if (refusal !== undefined) return { ran: false as const, refusedBecause: refusal };
			return actual.runModelInvocationStep(input);
		})
	};
});

// ⭐ L17b3 (the lead's ruling 5 and §18.2) — FOUR READS A CASE CAN MAKE THROW, each passed through otherwise: a replaced unit's recorded conversation,
// a unit's governing declared policies, a step's attempt, and a step's context policy.
vi.mock('./earlier-attempt-record.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./earlier-attempt-record.js')>();
	return {
		...actual,
		unitConversationOf: vi.fn(async (...args: Parameters<typeof actual.unitConversationOf>) => {
			if (seam.conversationThrows !== undefined) throw seam.conversationThrows.value;
			return actual.unitConversationOf(...args);
		})
	};
});
vi.mock('../assurance/declared-policy-signoff.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../assurance/declared-policy-signoff.js')>();
	/** ⭐ L17b3 (the lead's ruling 4 of §23) — whether this read is made within the function `name`: its frame on the stack, read whole. */
	const calledWithin = (name: string): boolean => {
		const limit = Error.stackTraceLimit;
		Error.stackTraceLimit = 100;
		try {
			return (new Error('where this read is made').stack ?? '').includes(`at ${name} (`);
		} finally {
			Error.stackTraceLimit = limit;
		}
	};
	return {
		...actual,
		governingDeclaredPolicies: vi.fn((...args: Parameters<typeof actual.governingDeclaredPolicies>) => {
			// ⭐ The lead's ruling 4 of §23 — ~~`if (seam.criteriaThrows !== undefined) throw …`~~: and, where the case says, only within the reader it names.
			if (seam.criteriaThrows !== undefined && (seam.criteriaThrows.onlyWithin === undefined || calledWithin(seam.criteriaThrows.onlyWithin)))
				throw seam.criteriaThrows.value;
			return actual.governingDeclaredPolicies(...args);
		})
	};
});
vi.mock('./stopped-unit-recovery.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./stopped-unit-recovery.js')>();
	return {
		...actual,
		attemptKeyOf: vi.fn((...args: Parameters<typeof actual.attemptKeyOf>) => {
			if (seam.attemptKeyThrows !== undefined) throw seam.attemptKeyThrows.value;
			return actual.attemptKeyOf(...args);
		})
	};
});
vi.mock('./context-policy.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./context-policy.js')>();
	return {
		...actual,
		// ⭐ L17b3 (the lead's ruling 1 of §23) — ~~`vi.fn(…)`~~: a plain function, so the value a case throws reaches the page as thrown. Vitest's spy
		// reads a thrown value (`error instanceof TypeError`), and a revoked `Proxy` throws as it is read, so through the spy the page was handed that
		// TypeError, never the value (§26).
		resolveContextPolicy: (...args: Parameters<typeof actual.resolveContextPolicy>) => {
			if (seam.policyThrows !== undefined) throw seam.policyThrows.value;
			return actual.resolveContextPolicy(...args);
		}
	};
});

vi.mock('./model.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('./model.js')>();
	const { createProcessRunObserver } = await import('../tools/process-run-observer.js');
	return {
		...actual,
		// ⭑ A SCRIPTED PRODUCER OVER THE HOST'S REAL OBSERVER: it writes nothing, and answers the execution contract's envelope, its work
		// product one JSON object naming its SESSION's number and the turn's first line — so a re-run's work is not the first attempt's.
		// ⭐ L17b3 — ~~`async (_context: unknown, place?: unknown)`~~: the context kept (`seam.contexts`), for the tools the producer mints from it.
		getExecutionSession: vi.fn(() => async (context: unknown, place?: unknown) => {
			// ⭐ L17b3 (the lead's ruling 1 of §23) — an opening that throws the case's value, as a refused sandbox throws.
			if (seam.openThrows !== undefined) throw seam.openThrows.value;
			seam.places.push(place);
			seam.contexts.push(context);
			const observer = createProcessRunObserver();
			seam.opens += 1;
			const session = seam.opens;
			// ⭐ L17b3 (D89) — the tools it minted, as Pi's adapter says them: the record's tool where the grant names its capability and the context
			// hands in a record to read (`mintExecutionTools`'s rule); no tool of the workspace's, since this producer writes nothing.
			const opened = (context ?? {}) as { readonly grantedCapabilities?: readonly string[]; readonly earlierAttempt?: unknown };
			const mintedToolNames =
				(opened.grantedCapabilities ?? []).includes('earlier-attempt-record') && opened.earlierAttempt !== undefined ? ['read_earlier_attempt'] : [];
			// ⭐ L17b3 (D91) — its turns counted, so a case can answer each as Pi's adapter does.
			let turnsTaken = 0;
			return {
				mintedToolNames,
				turn: async (text: string) => {
					seam.turns.push(text);
					await seam.onTurn?.(text);
					turnsTaken += 1;
					// ⭐ L17b3 (the review's L17-05) — the commands a case says it ran this turn, each through the host's real observer, as a model's would be.
					for (const run of seam.runs?.() ?? [])
						observer.ran({
							argv: [...run.argv],
							exitCode: run.exitCode,
							timedOut: false,
							durationMs: 7,
							outputComplete: true,
							omittedRegions: [],
							retention: {
								retained: true,
								workspaceOwnerId: 'und_l17b3',
								purgeability: 'PURGEABLE_AT_EXPIRY',
								stdoutPath: 'captures/l17b3/stdout.txt',
								stderrPath: 'captures/l17b3/stderr.txt',
								omittedRegions: [],
								omissionsPath: 'captures/l17b3/omissions.json'
							},
							stdout: '',
							stderr: ''
						});
					const document = `ATTEMPT ${session}: ${text.split('\n')[0]}`;
					const envelope = JSON.stringify({
						// ⭐ L17b3 (the review's L17-05) — ~~`document: \`ATTEMPT ${session}: ${text.split('\n')[0]}\``~~ as the case gives it, else as before.
						workProduct: { document: seam.documentOf?.(document) ?? document },
						rationale: { rationale: 'An account.', assumptions: [], limitations: [], residualUncertainty: [] }
					});
					// ⭐ L17b3 (the review's L17-08) — as the case shapes it, else the envelope alone, as before.
					const answer = seam.answerShape?.(envelope) ?? envelope;
					// ⭐ L17b3 (D91) — where a case sets `seam.gatheredFrom`, the answer as Pi's adapter gives it: a result, with the stops of the messages it
					// was gathered from where the case gives them, and without the field where it gives none. Unset, a bare string, as before.
					if (seam.gatheredFrom === undefined) return answer;
					const gatheredFrom = seam.gatheredFrom(turnsTaken);
					return {
						answer: { arrived: true as const, text: answer },
						rawOutput: answer,
						producer: { agentId: 'execution.model-invocation', modelId: 'faux/model', providerId: 'faux' },
						identityEvidence: 'PROVIDER_REPORTED' as const,
						observedToolCalls: { canObserve: false as const, reason: 'a scripted fixture observes no tool calls' },
						...(gatheredFrom === undefined ? {} : { gatheredFrom })
					};
				},
				lastTurnObservation: () => ({ canObserve: false, reason: 'a scripted fixture observes no tool calls' }),
				processRuns: () => {
					// ⭐ The review's second re-check (D) — an exception a case makes escape the try; ⭐ the lead's ruling (c) — or the very value a case gives.
					const throws = seam.processRunsThrows;
					if (throws !== undefined) throw typeof throws === 'string' ? new Error(throws) : throws.value;
					return observer.observed();
				},
				// ⭐ The lead's ruling (b) — each close counted, and one a case makes throw, as Pi's `cleanupSessionResources` throws an `AggregateError`.
				dispose: () => {
					seam.disposes += 1;
					// ⭐ L17b3 (the review's L17-14) — each close, in the step's trace.
					seam.trace.push('close');
					if (seam.disposeThrows !== undefined) throw seam.disposeThrows.error;
				},
				retainsHistory: true
			};
		})
	};
});

// ⭑ THE REAL devin ADAPTER FOR THE FLOOR'S REVIEW, ITS PROGRAM REPLACED AT THE SEAM — each prompt answered by the case (`seam.review`), else
// clean over the prompt's own rubric.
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
					await writeFile(exportPath, JSON.stringify({ steps: [{ extra: { generation_model: 'fixture-assurance-model' } }] }), 'utf8');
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

// ⭐⭐ L17b2 (D86; the lead's rulings 2, 6, 8 and 16) — THE HISTORIAN'S REAL CALL, ITS PROGRAM REPLACED AT THE SEAM, as the floor's devin is above:
// `devin --version` answered by the case (`seam.historianVersion`), and the session by the case's answer (`seam.historian`), its export written where
// the argv names it; what the folder ~~and the user configuration~~ held at the call kept (`seam.historianCalls`; ⭐ L17b4, D93, `L4C-B03`: no user
// configuration is passed, so none is held). Where a case hands the stage a seam of
// its own (~~`historianExec`~~ ⭐ `historianSpawn`, L17b6; ruling 6), the call is given that seam (`seam.historianPassThrough`). ⚠ The module is package L17b2's: until it exists
// nothing imports it, so this factory never runs (vitest gives a mock of an absent module its unresolved id).
vi.mock('../tools/devin-historian.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../tools/devin-historian.js')>();
	const fs = await import('node:fs');
	const path = await import('node:path');
	// ⭐ L17b6 (D94) — the fake of devin’s ACP server, the Historian’s program now.
	const acpFake = await import('../assurance/devin-acp-fake.testing.js');
	/** Every file under `root`, by its path relative to it, `/`-separated, with its text. */
	const tree = (root: string): Record<string, string> => {
		const out: Record<string, string> = {};
		const walk = (dir: string): void => {
			for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
				const at = path.join(dir, e.name);
				if (e.isDirectory()) walk(at);
				else out[path.relative(root, at).split(path.sep).join('/')] = fs.readFileSync(at, 'utf8');
			}
		};
		walk(root);
		return out;
	};
	/** A clean answer over the policy's rubric: each of HC-01 to HC-05 met, nothing recurring, nothing recommended. */
	const clean = JSON.stringify({
		findings: ['HC-01', 'HC-02', 'HC-03', 'HC-04', 'HC-05'].map((id) => ({ criterionId: id, failed: false, statement: 'met' })),
		recommendation: 'SATISFIED',
		residualUncertainty: [],
		recurrence: null,
		recommendedControlAction: null
	});
	return {
		...actual,
		// ⭐ L17b2 addendum (the lead's §27, item 7) — the clash check the Historian part asks of its records: the real one, on the records the case
		// hands it where it hands any (`seam.historianRecordsChecked`).
		recordNameClash: vi.fn((records: Parameters<typeof actual.recordNameClash>[0]) =>
			actual.recordNameClash(seam.historianRecordsChecked?.(records) ?? records)
		),
		devinHistorianCall: vi.fn(
			(call: Parameters<typeof actual.devinHistorianCall>[0], given: Parameters<typeof actual.devinHistorianCall>[1]) =>
				seam.historianPassThrough
					? actual.devinHistorianCall(call, given)
					: actual.devinHistorianCall(call, {
							versionOf: async () => seam.historianVersion,
							// ⭐ L17b6 round 5 (§47.7, item 10) — and the waits after the bound, where the case sets them.
							...(seam.historianWaits === undefined ? {} : { waits: seam.historianWaits }),
							// ⭐ L17b6 (D94) — ~~`exec: async (_file, args, options) => { … the argv’s prompt file read, the call kept, its export written, `{ stdout }` … }`~~:
							// devin’s ACP server, the fake (`assurance/devin-acp-fake.testing.ts`): the call kept from its launch; the case’s whole turn where it gives
							// one, else its tool-call notices, then its answer as the last message, then `end_turn`; a case that fails, an exit before its answer; a
							// case’s rejection thrown by the spawn as it is.
							spawn: (launch: import('../tools/devin-historian.js').HistorianLaunch) => {
								seam.historianCalls.push({ args: [...launch.args], cwd: launch.cwd, timeout: launch.boundMs, files: tree(launch.cwd), userConfig: '' });
								const answered = seam.historian?.({ prompt: fs.readFileSync(path.join(launch.cwd, 'prompt.txt'), 'utf8') }) ?? {};
								if (answered.rejects !== undefined) throw answered.rejects;
								const notices = (answered.toolCalls ?? []).map((notice) => ({ notice }));
								const ending = answered.fails === undefined ? [{ message: answered.stdout ?? clean }, { end: 'end_turn' }] : [{ exit: 1 }];
								const turn = (answered.turn ?? [...notices, ...ending]) as import('../assurance/devin-acp-fake.testing.js').FakeAcpEvent[];
								// ⭐ L17b6 round 5 (§47.7, items 9 and 10) — ~~`acpFake.fakeAcp({ turn })`~~ alone: and the case's other options, where it gives any.
								const options = (answered.script ?? {}) as Omit<import('../assurance/devin-acp-fake.testing.js').FakeAcpScript, 'turn'>;
								return acpFake.fakeAcp({ ...options, turn }).spawn(launch);
							}
						})
		)
	};
});

// ⭑ THE DECLARED POLICIES' REVIEWER, STOOD IN FOR AT ITS SEAM: what it was shown is kept, and its answer is the case's (`seam.answer`), so a
// criterion can be recorded with any of the five outcomes — a reviewer's own reply reaches three (MET, NOT_MET, UNABLE_TO_DETERMINE).
vi.mock('../assurance/index.js', async (importOriginal) => {
	const actual = await importOriginal<typeof import('../assurance/index.js')>();
	return {
		...actual,
		createDeclaredPolicyReviewer: vi.fn(() => ({
			validatorId: 'fixture.declared-policy',
			review: async (
				_subject: unknown,
				input: { readonly declaredPolicy?: { readonly policyId: string }; readonly prompt?: string; readonly content?: string }
			) => {
				const policyId = input.declaredPolicy?.policyId ?? '';
				seam.declared.push({ policyId, prompt: input.prompt ?? '', content: input.content ?? '' });
				return seam.answer(policyId);
			}
		}))
	};
});

// ⭑ The product's configured decision model, stood in for by a double that calls no model (package N's route test's).
vi.mock('../assurance/decision-model.js', async (importOriginal) => {
	const { TEST_INDICATIONS } = await import('../assurance/indications.testing.js');
	return { ...(await importOriginal<typeof import('../assurance/decision-model.js')>()), configuredIndications: () => TEST_INDICATIONS };
});

import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
// ⭐ L17b6 (D94) — ~~`import { dirname, join } from 'node:path';`~~: no export path is read now, so its folder is not either.
import { join } from 'node:path';
import type { RecordModelExchangePayload } from '@janumipwb/rph-contracts';
import type { RequestEvent } from '@sveltejs/kit';
import { getObject, listByType, listPwus } from '@janumipwb/rph-engine';
import { SqliteStorageAdapter } from '@janumipwb/rph-persistence';
import { createInMemoryWorkspace, type Workspace } from '@janumipwb/rph-ports';
import { afterAll, afterEach, beforeEach, describe, expect, it } from 'vitest';
// ⭐ L17b6 (D94) — the fake of devin’s ACP server, for the case that hands the stage its own Historian seam.
import { fakeAcp } from '../assurance/devin-acp-fake.testing.js';
import { handle as resolveRecoveryRequest } from '../../../hooks.server.js';
import { actions as undertakings } from '../../../routes/undertakings/+page.server.js';
import { actions as unitPage, load as unitLoad } from '../../../routes/undertakings/[id]/+page.server.js';
import { noProgramsDirectory } from '../assurance/no-programs.testing.js';
import { dispatch, dispatchBatch, getArtifactStore, getEngine, mintUiId, resetEngine } from '../workbench.js';
import { resolveUndertakingSandbox, sessionFolderOf } from './workspace-host.js';
import { rerunHistorian, runAssuranceStage } from '../assurance/assurance-stage.js';
import { chapterRecordsOf } from '../assurance/narrative-chapter.js';
import { HELPER_INVOKER, isAssuranceStageExchange, NARRATIVE_WRITER_INVOKER } from '../assurance/assurance-stage-roles.js';
// ⭐⭐ L17c-2 (row 2) — the round's asks of the Historian as the rule reads them, and the id the Historian's assessment is completed under.
import { historianAsksOf } from '../assurance/assurance-stage-records.js';
import { HISTORIAN_VALIDATOR_ID } from '../assurance/historian.js';
// ⭐⭐ L17c-2 (row 2) — and the stage's own hold, as the round's rule reads it (`WAY_BACK_STAGE_READERS.isRunning`), for the hold's CONTROL.
import { stageIsRunning } from '../assurance/assurance-stage.js';
// ⭐⭐ L17c-2b (design D106) — a round's context and the Historian's part and input as D84's driver builds them (T9), a stage record's bytes as its readers
// read them (C2), and the Historian's policy by its id, edited in place (T10b).
import { historianContextOf, hypothesizerInputOf, roundContextOf } from '../assurance/assurance-stage.js';
import { historianInputOf, historianPart } from '../assurance/historian-part.js';
import { recordStagePart, stageBytesOf, stageRecordsIn } from '../assurance/assurance-stage-records.js';
import { HISTORIAN_POLICY_ID } from '../assurance/assurance-stage-roles.js';
// ⭐ L17b3 (the review's L17-04) — the page's own demo policy, for an assessment of two units a recurrence can be recorded on.
import { DEMO_POLICY_ID, DEMO_POLICY_PAYLOAD, DEMO_POLICY_VERSION } from '../assurance/demo-policy.js';
import { createProcessRunObserver } from '../tools/process-run-observer.js';
import { admittedViewRef, readDeliverableView } from './deliverable-view.js';
// ⭐ L17b3 (D89) — ~~`predecessorWithoutSessionNameOf`~~: the fork's note goes with the fork; its name is restated where the case says nothing is noted.
import { CARRIED_FINDINGS_LINE, FEEDBACK_HEADING } from './executor-session.js';
// ⭐ L17b7 (the lead's §66) — D71's offer and D72's, read where a case asserts the arrangement `caseOfPage` needs.
import { rejectedRerunOffer, rejectingCriteriaOf } from './rejected-rerun.js';
import { roundStageRecordIdsOf, sendBackOffer } from './send-back.js';
import { recordedPriorRecoveries } from './sponsor-escalation.js';
import { createFilesystemWorkspace } from './filesystem-workspace.js';
import type { ProducerSession, ProducerSessionContext } from './producer-session.js';
import type { RunModelStepInput } from './run-model-step.js';
import {
	feedbackForRerun,
	feedbackForSuccessor,
	stagePartsForTurn,
	successorRoundOf,
	tacticRecordNotice,
	tacticRecordPath,
	tacticRecordRequest,
	takeTacticRecord
} from './successor-feedback.js';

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

const RISK = {
	'risk.consequence': 'HIGH',
	'risk.uncertainty': 'MEDIUM',
	'risk.irreversibility': 'LOW',
	'risk.securitySensitivity': 'LOW',
	'risk.regulatoryExposure': 'NONE'
};

type ActionEvent = Parameters<typeof undertakings.create>[0];
const event = (path: string, action: string, fields: Readonly<Record<string, string>>, id?: string): ActionEvent => {
	const form = new FormData();
	for (const [k, v] of Object.entries(fields)) form.set(k, v);
	return {
		request: new Request(`http://localhost${path}?/${action}`, { method: 'POST', body: form }),
		params: id === undefined ? {} : { id }
	} as unknown as ActionEvent;
};

/** One type of the fixture PWA: its name, its children by name, what it requires and produces, who discharges it, and its policies. */
interface FixtureType {
	readonly name: string;
	readonly isRoot?: boolean;
	readonly children?: readonly string[];
	readonly inputs?: readonly string[];
	readonly outputs?: readonly string[];
	readonly model?: boolean;
	readonly policies?: readonly string[];
	readonly kind?: string;
}

/**
 * A PWA of `types`, authored and published through the commands, then an Undertaking of it created through the portfolio's own action —
 * package L15's arrangement, each MODEL type's prompt `Write the {subject}.`.
 */
async function instantiated(types: readonly FixtureType[]): Promise<{
	readonly undertakingId: string;
	readonly unitOf: (title: string) => { readonly id: string; readonly state: Record<string, unknown> };
}> {
	const pwaId = mintUiId('pwa');
	const idOf = new Map(types.map((t) => [t.name, mintUiId('pwut')]));
	const r = (commandType: string, aggregateType: string, aggregateId: string, payload: unknown): void => {
		const result = dispatch(commandType, aggregateType, aggregateId, payload);
		expect(result.status, `arrangement: ${commandType} — ${result.error?.message ?? ''}`).toBe('ACCEPTED');
	};
	r('CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {
		pwaId,
		name: 'Criteria and Rework PWA',
		description: 'A PWA whose types declare the policies their sign-off reviews.',
		domain: 'software product',
		version: '0.1.0'
	});
	for (const t of [...types].reverse())
		r('DefinePwuType', 'PWU_TYPE', idOf.get(t.name)!, {
			pwuTypeId: idOf.get(t.name)!,
			pwaId,
			pwuKind: t.kind ?? t.name.toUpperCase().replaceAll(/[^A-Z]/g, '_'),
			name: t.name,
			purpose: `Do the ${t.name}`,
			isRoot: t.isRoot === true,
			permittedChildTypeIds: (t.children ?? []).map((c) => idOf.get(c)!),
			requiredInputs: [...(t.inputs ?? [])],
			requiredOutputs: [...(t.outputs ?? [])],
			requiredAssurancePolicyIds: [...(t.policies ?? [])],
			workDischarge: t.model === true ? 'MODEL' : 'HUMAN',
			...(t.model === true
				? {
						promptTemplate: {
							templateText: 'Write the {subject}.',
							templateVersion: 1,
							declaredPlaceholders: ['subject'],
							status: 'ACTIVE'
						}
					}
				: {})
		});
	r('SubmitPwaForReview', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {});
	r('ValidatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {});
	r('PublishPwa', 'PROFESSIONAL_WORK_ARCHITECTURE', pwaId, {
		rootPwuTypeId: idOf.get(types.find((t) => t.isRoot === true)!.name)!
	});
	const created = (await undertakings.create(
		event('/undertakings', 'create', { name: 'Criteria and Rework', pwaId, ...RISK })
	)) as { created?: string; data?: { error?: string } };
	expect(created.created, `arrangement: the Undertaking — ${created.data?.error ?? ''}`).toBeDefined();
	const undertakingId = created.created!;
	return {
		undertakingId,
		unitOf: (title) => {
			const u = listPwus(getEngine(), undertakingId).find((p) => p.state.title === title);
			if (u === undefined) throw new Error(`arrangement: no unit titled ${title}`);
			return { id: u.id, state: u.state as Record<string, unknown> };
		}
	};
}

/** ⭐ L17b1 — one part of a press of the assurance stage, as the page returns it. */
interface StagePartSeen {
	readonly part: string;
	readonly status: string;
	readonly artifactId?: string;
	readonly why?: string;
}

/** A page action on the fixture's Undertaking, as the page posts it. ⚠ An action the page does not have answers as an error, never a throw. */
async function press(
	u: Fixture,
	action: Action,
	fields: Readonly<Record<string, string>>
): Promise<{
	readonly advanced?: string;
	readonly error?: string;
	readonly supersededWorkNotNoticed?: string;
	readonly stage?: readonly StagePartSeen[];
	readonly tacticRecordNote?: string;
	readonly sessionCloseNote?: string;
}> {
	const act = (unitPage as Record<string, ((e: never) => Promise<unknown>) | undefined>)[action];
	if (act === undefined) return { error: `the page has no action ${action}` };
	const r = (await act(event(`/undertakings/${u.undertakingId}`, action, fields, u.undertakingId) as never)) as
		| {
				advanced?: string;
				supersededWorkNotNoticed?: string;
				stage?: readonly StagePartSeen[];
				tacticRecordNote?: string;
				sessionCloseNote?: string;
				data?: { error?: string; tacticRecordNote?: string; sessionCloseNote?: string };
		  }
		| undefined;
	// ⭐ The review's defect 7 — the tactic record's note, on an outcome or beside a refusal.
	const note = r?.tacticRecordNote ?? r?.data?.tacticRecordNote;
	// ⭐ The lead's ruling (b) on the review's third re-check — why the producer's session could not be closed, on an outcome or beside a refusal.
	const closeNote = r?.sessionCloseNote ?? r?.data?.sessionCloseNote;
	return {
		...(r?.advanced === undefined ? {} : { advanced: r.advanced }),
		...(r?.stage === undefined ? {} : { stage: r.stage }),
		...(r?.supersededWorkNotNoticed === undefined ? {} : { supersededWorkNotNoticed: r.supersededWorkNotNoticed }),
		...(r?.data?.error === undefined ? {} : { error: r.data.error }),
		...(note === undefined ? {} : { tacticRecordNote: note }),
		...(closeNote === undefined ? {} : { sessionCloseNote: closeNote })
	};
}

/** The stored policy's name and criteria, as the sign-off's reader reads them. */
const policyOf = (id: string) =>
	getObject(getEngine(), id) as unknown as { name: string; criteria: { id: string; name: string; description: string }[] };

/** A declared review's answer: each of the policy's criteria with `outcomes[i]` (MET where none is said; `null` gives no answer). */
function answerOf(
	policyId: string,
	outcomes: Readonly<Record<number, readonly [string, string | undefined] | null>> = {},
	blocking?: string
): unknown {
	const criteria = policyOf(policyId).criteria.flatMap((c, i) => {
		const o = outcomes[i];
		if (o === null) return [];
		const [outcome, rationale] = o ?? ['MET', 'met'];
		return [{ criterionId: c.id, outcome, mandatory: false, ...(rationale === undefined ? {} : { rationale }) }];
	});
	return {
		policyId,
		validatorId: 'fixture.declared-policy',
		evaluator: { actorType: 'AGENT', agentId: 'fixture-declared-reviewer', modelId: 'fixture-declared-model', providerId: 'fixture-provider' },
		criteria,
		observations: blocking === undefined ? [] : [{ code: blocking, severity: 'BLOCKING', statement: `${blocking} blocks.`, open: true }],
		recommendation: blocking === undefined ? 'SATISFIED' : 'REJECTED',
		residualUncertainty: [],
		limitations: []
	};
}

/** The Undertaking's workspace, as the route resolves it. */
const workspaceOf = (u: Fixture): Workspace => (resolveUndertakingSandbox(u.undertakingId) as unknown as { workspace: Workspace }).workspace;
const axesOf = (pwuId: string) => {
	const s = getObject(getEngine(), pwuId) ?? {};
	return [s.workLifecycleState, s.executionState, s.assuranceState];
};
/** The latest declared verdict of each policy over the unit, by policy: its assessment id and state. */
const verdictsOf = (pwuId: string, policyIds: readonly string[]) =>
	policyIds.map((policyId) => {
		const mine = listByType(getEngine(), 'ASSURANCE_ASSESSMENT').filter(
			(a) => a.state.assurancePolicyId === policyId && ((a.state.subjectObjectIds as string[] | undefined) ?? []).includes(pwuId)
		);
		const last = mine.at(-1);
		return { policyId, assessmentId: last?.id ?? '', state: String(last?.state.assessmentState ?? '') };
	});

/** Begin & Execute, Record Assurance (every criterion MET), then Mark Satisfied on `title`: the unit SATISFIED. */
async function accept(u: Fixture, title: string): Promise<void> {
	const pwuId = u.unitOf(title).id;
	for (const action of ['beginExecute', 'recordAssurance', 'markSatisfied'] as const)
		expect((await press(u, action, { pwuId })).error, `arrangement: ${action} on ${title}`).toBeUndefined();
	expect(getObject(getEngine(), pwuId)?.workLifecycleState, `arrangement: ${title} accepted`).toBe('SATISFIED');
}

/** Two declared policies the reference seed holds, each governing REQUIREMENT_DEFINITION — the two that reject Verification. */
const COVERAGE = 'pol_requirement_coverage';
const INTENT = 'pol_intent_preservation';
/** The person's words for the act. */
const TYPED = 'The verification found the fault in Source’s reader; send the work back to Source.';

/**
 * The ninth run's shape, smaller: a root (an operator's) over the Specification; Build, a model's composite over Source, Tests — which needs
 * Source's work — and Lint, which needs only the Specification's; Verification, which needs Build's work and declares the two policies that
 * reject it; and Docs, which needs only the Specification's: a branch the fault did not reach. `specPolicies` and `buildPolicies` give the
 * Specification and Build declared reviews of their own, where a case needs them.
 */
const TYPES = (specPolicies: readonly string[] = [], buildPolicies: readonly string[] = []): readonly FixtureType[] => [
	{ name: 'Product', isRoot: true, children: ['Specification', 'Build', 'Verification', 'Docs'], inputs: ['originating-intent'] },
	{
		name: 'Specification',
		inputs: ['originating-intent'],
		outputs: ['specification'],
		model: true,
		...(specPolicies.length === 0 ? {} : { policies: specPolicies, kind: 'REQUIREMENT_DEFINITION' })
	},
	{
		name: 'Build',
		children: ['Source', 'Tests', 'Lint'],
		outputs: ['build'],
		model: true,
		...(buildPolicies.length === 0 ? {} : { policies: buildPolicies, kind: 'REQUIREMENT_DEFINITION' })
	},
	{ name: 'Source', inputs: ['specification'], outputs: ['source'], model: true },
	{ name: 'Tests', inputs: ['source'], outputs: ['tests'], model: true },
	{ name: 'Lint', inputs: ['specification'], outputs: ['lint'], model: true },
	{ name: 'Verification', inputs: ['build'], outputs: ['verdict'], model: true, policies: [COVERAGE, INTENT], kind: 'REQUIREMENT_DEFINITION' },
	{ name: 'Docs', inputs: ['specification'], outputs: ['docs'], model: true }
];

type Fixture = Awaited<ReturnType<typeof instantiated>>;
// ⭐ L17b3 (the review's L17-06, L17-09) — and RD8's re-run of a stopped unit (`rerunWork`), the binding's third minting site.
// ⭐ L17b2 (ruling 7) — and "Ask the Historian again" (`rerunHistorian`).
type Action =
	| 'beginExecute'
	| 'recordAssurance'
	| 'markSatisfied'
	| 'rerunRejectedWork'
	| 'sendWorkBack'
	| 'runAssuranceStage'
	| 'rerunWork'
	| 'rerunHistorian';

/** The unit titled `title` that is CURRENT — after a replacement, one title names an old unit and its successor. */
const currentOf = (u: Fixture, title: string) => {
	const found = listPwus(getEngine(), u.undertakingId).filter((p) => p.state.title === title && p.state.workLifecycleState !== 'SUPERSEDED');
	expect(found.length, `arrangement: one current unit titled ${title}`).toBe(1);
	return { id: found[0]!.id, state: found[0]!.state as Record<string, unknown> };
};
/** Each unit of `titles` accepted, in order (`accept`). */
async function acceptAll(u: Fixture, titles: readonly string[]): Promise<void> {
	for (const title of titles) await accept(u, title);
}

/**
 * Every unit but the root accepted — the Specification, Source, Tests, Lint, Build and Docs — then Verification run and REJECTED at its
 * sign-off by both its declared reviews, each its first criterion NOT_MET and a BLOCKING finding open. Returns the units and the verdicts.
 */
async function verificationRejected(types: readonly FixtureType[] = TYPES(), alsoAccepted: readonly string[] = []) {
	const u = await instantiated(types);
	await acceptAll(u, ['Specification', 'Source', 'Tests', 'Lint', 'Build', 'Docs', ...alsoAccepted]);
	const verification = u.unitOf('Verification');
	expect((await press(u, 'beginExecute', { pwuId: verification.id })).error, 'arrangement: Verification ran').toBeUndefined();
	const cov = policyOf(COVERAGE).criteria.map((c) => c.id);
	const intent = policyOf(INTENT).criteria.map((c) => c.id);
	seam.answer = (policyId) =>
		policyId === COVERAGE
			? answerOf(COVERAGE, { 0: ['NOT_MET', 'The standard-input mode exits 1: the reader Source wrote cannot read a pipe.'] }, cov[0])
			: answerOf(INTENT, { 0: ['NOT_MET', 'A documented usage does not work.'] }, intent[0]);
	const signed = await press(u, 'recordAssurance', { pwuId: verification.id });
	expect(signed.error ?? '', 'arrangement: the declared reviews rejected Verification').toContain(
		"Assurance recorded, and the declared review did not conclude in this PWU's favour"
	);
	expect(axesOf(verification.id), 'arrangement: Verification rejected at its sign-off').toEqual(['UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED']);
	seam.answer = (policyId) => answerOf(policyId);
	const unit = (title: string) => u.unitOf(title).id;
	return {
		u,
		ids: {
			product: unit('Product'),
			spec: unit('Specification'),
			build: unit('Build'),
			source: unit('Source'),
			tests: unit('Tests'),
			lint: unit('Lint'),
			verification: verification.id,
			docs: unit('Docs')
		},
		verdicts: verdictsOf(verification.id, [COVERAGE, INTENT])
	};
}

/** The act, as the page posts it: the work of Verification sent back to Source, the person's words typed. */
const sendBackToSource = (r: Awaited<ReturnType<typeof verificationRejected>>) =>
	press(r.u, 'sendWorkBack', { pwuId: r.ids.verification, targetId: r.ids.source, rationale: TYPED });

// ── ⭐⭐ L17b1 — this file's cases, over package L17a's harness above ────────────────────────────────────────────────────────────────────────────

/** What the Undertaking page offers each unit for the assurance stage (`assuranceStageByPwu`), read as the page loads. */
const stageOffers = (u: Fixture): Record<string, unknown> | undefined =>
	(unitLoad({ params: { id: u.undertakingId } } as never) as { assuranceStageByPwu?: Record<string, unknown> }).assuranceStageByPwu;
/** The writer's prompt's opening (`narrativeChapterPrompt`), restated. */
const WRITER_PROMPT = 'You are writing chapter';
/** The records a writer's prompt gives, by their ids (`- [<id>] <text>`). */
const recordIdsOf = (prompt: string): string[] => [...prompt.matchAll(/^- \[([^\]]+)\] /gm)].map((m) => m[1]!);
/** The narrative writer, answering the chapter's form: one statement per record it was given, citing it; every other prompt as the floor's seam does. */
const chapterAnswering = (prompt: string): string | undefined => {
	if (!prompt.includes(WRITER_PROMPT)) return undefined;
	const ids = recordIdsOf(prompt);
	return JSON.stringify({
		chapter: 1,
		covers: ids,
		statements: ids.map((id) => ({ text: `The record ${id} stands as it was given.`, cites: [id] })),
		openItems: [],
		knownOmissions: [],
		previousChapter: null
	});
};
/** The tactic record a model writes when its turn asks for one (D77's fields). */
const RECORD = JSON.stringify({
	priorTactic: 'read the whole input as a file',
	whatItProduced: 'a reader that cannot read a pipe',
	whyChange: 'the verification ran the tool on a pipe',
	newTactic: 'read standard input as a stream, in chunks',
	expectedImprovement: 'the standard-input mode exits 0'
});
/** The path a turn asks its tactic record at (`tacticRecordRequest`'s words), or undefined. */
const askedTacticPath = (text: string): string | undefined => /write ONE JSON object to (\S+) with these fields/.exec(text)?.[1];
/** The scripted producer's write, as a model's would be: where its turn asks for a tactic record, the record, into the Undertaking's workspace. */
const writesItsTacticRecord = (u: Fixture) => async (text: string) => {
	const path = askedTacticPath(text);
	if (path !== undefined) await workspaceOf(u).writeFile(path, RECORD);
};
/**
 * ⭐ The lead's ruling (a) on the review's third re-check — the state of the step of the unit's latest plan, and each failure recorded on that plan, as
 * package N's check reads them (`package-n.route.test.ts`).
 */
const latestStepOf = (pwuId: string): { readonly stepState: unknown; readonly failed: readonly unknown[] } => {
	const plan = listByType(getEngine(), 'EXECUTION_PLAN')
		.filter((p) => p.state.workUnitId === pwuId)
		.at(-1);
	const step = ((plan?.state.steps ?? []) as { stepState?: unknown }[])[0];
	const failed = getEngine()
		.readAllEvents()
		.filter((e) => e.eventType === 'ExecutionStepFailed' && e.aggregateId === plan?.id)
		.map((e) => (e.payload as { failureReason?: unknown }).failureReason);
	return { stepState: step?.stepState, failed };
};
/** ⭐ The lead's ruling (k) — what the test can say of a value that escaped, where the code under test could not: never a throw of the test's own. */
const saidOf = (e: unknown): string => {
	try {
		return e instanceof Error ? e.message : String(e);
	} catch {
		return '(a value the test cannot describe)';
	}
};
/**
 * ⭐ L17b3 (the review's L17-18) — the declared reviews shown, as one sha256: each test-mode id (`mintUiId`'s `<prefix>_<26 characters>`) renamed
 * `<prefix>_#<n>` in the order it first appears, every other byte as shown.
 */
const declaredReviewsDigest = (shown: readonly { readonly policyId: string; readonly prompt: string; readonly content: string }[]): string => {
	const names = new Map<string, string>();
	const normalized = JSON.stringify(shown).replaceAll(/\b([a-z]+)_0{6}[0-9A-Z]{20}\b/g, (id: string, prefix: string) => {
		if (!names.has(id)) names.set(id, `${prefix}_#${names.size + 1}`);
		return names.get(id)!;
	});
	return createHash('sha256').update(normalized, 'utf8').digest('hex');
};
/**
 * ⭐ L17b3 (the review's L17-18) — that digest for the CONTROL's fixture, measured at the base, `44b8482e`, before any of the package's code: the
 * CONTROL run alone, twice, each giving this (`l17b3-facts.md` §8.4).
 */
const DECLARED_REVIEWS_TODAY = 'b649d695b6d38440dc7949df41e90b133f74886551bd85610b5b2b85a6053e01';
/** The stage's records of a part, as their SOURCE evidence names them. */
const stageEvidenceOf = (part: string) =>
	listByType(getEngine(), 'EVIDENCE').filter(
		(e) => ((e.state.contentReference as { stage?: { part?: string } } | undefined)?.stage?.part ?? '') === part
	);
/** The page's batch, as a direct call of the stage is handed it: one atomic dispatch, its refusal said. */
const runStepsHere = (steps: readonly (readonly [string, string, string, Record<string, unknown>])[]): string | null => {
	const batch = dispatchBatch(steps.map(([commandType, targetAggregateType, targetAggregateId, payload]) => ({ commandType, targetAggregateType, targetAggregateId, payload })));
	return batch.ok ? null : String(batch.results[batch.failedIndex ?? 0]?.error?.message ?? 'REJECTED');
};
const TMP = mkdtempSync(join(tmpdir(), 'jpwb-assurance-stage-route-'));
afterAll(() => rmSync(TMP, { recursive: true, force: true }));
let tmpCase = 0;
/**
 * A direct press of the stage on Pi's selection, over the route's store: the shared workspace a FILESYSTEM one in a temporary folder (the route's
 * own is in memory, and a helper needs a directory to copy), and Pi's opener a scripted session answering each helper's prompt. ⛔ No model.
 */
// ⭐ L17b2, after the independent review of the committed code (Codex's L17B2C-A01; the lead's r26 (1)) — and, where a case gives it, the Unsticking Agent's
// turn held until `stepBackHeld` settles (its answer then given as before): the round's step-back pending, its Historian's record already made.
// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7b — design D99 (`REG-D-209` (1); `REG-F-704`; the lead's §86 rulings 5 and 6) — EACH ANSWER IN THE EXECUTOR'S
// ENVELOPE (`inEnvelope`), as Pi has every model it runs answer: ~~each answer as the case gives it, the form the helper's task asks for~~, which no real Pi
// gives (`REG-F-704`: the stand-in answered the bare form, so no test met the envelope). Where a case says `asGiven`, its answers as it gives them: a
// bare form (D99's control), a fenced one, or a recorded answer that is the envelope already. And `runs`: the commands the Hypothesizer's turn reports
// through the host's real observer, as the scripted producer reports a unit's (`seam.runs`), each exiting 0 — the fixture holds the commands alone.
function onPi(answers: {
	readonly diagnosis: string;
	readonly stepBack: string;
	readonly stepBackHeld?: Promise<void>;
	readonly asGiven?: boolean;
	readonly runs?: readonly (readonly string[])[];
}) {
	const given = (text: string): string => (answers.asGiven === true ? text : inEnvelope(text));
	const dir = join(TMP, `case-${++tmpCase}`, 'demo.sqlite.workspaces', 'und-0123456789abcdef');
	mkdirSync(join(dir, 'src'), { recursive: true });
	writeFileSync(join(dir, 'src', 'reader.ts'), 'export const read = () => "";\n');
	const shared = createFilesystemWorkspace({ ownerKind: 'UNDERTAKING', ownerId: 'und', purgeability: 'RETAINED_BY_PARTICIPATION', directoryPath: dir });
	/** ⭐ L17b3 (D89) — and, at each helper's turn, the record's files its copy holds (`.jpwb/record/`). */
	// ⭐ L17-04 — and what each of those files holds (`recordTexts`, by its name), so a file under its expected name but of the wrong unit is seen.
	const asked: {
		readonly dir: string | undefined;
		readonly prompt: string;
		readonly recordFiles: readonly string[];
		readonly recordTexts: Readonly<Record<string, string>>;
	}[] = [];
	const deps = {
		engine: getEngine(),
		store: getArtifactStore(),
		tenantPrefix: 'tnt-local',
		newId: mintUiId,
		now: () => '2026-11-16T12:00:00.000Z',
		runSteps: runStepsHere,
		dispatchExchange: (payload: RecordModelExchangePayload, aggregateId: string) => dispatch('RecordModelExchange', 'MODEL_EXCHANGE', aggregateId, payload),
		testMode: true,
		executor: { kind: 'PI', modelId: 'faux/model' } as const,
		sandboxOf: () => ({ workspace: shared }) as never,
		sessionsRoot: join(TMP, `case-${tmpCase}`, 'demo.sqlite.sessions'),
		// ⭐ L17b7b (D99) — ~~`openPi: async (context: ProducerSessionContext): Promise<ProducerSession> => ({`~~: a block, so each session has the host's
		// observer its `runs` are reported through; ~~`processRuns: () => createProcessRunObserver().observed(),`~~, its observer's, empty where no run is given.
		openPi: async (context: ProducerSessionContext): Promise<ProducerSession> => {
			const observer = createProcessRunObserver();
			return {
				retainsHistory: true,
				mintedToolNames: [], // ⭐ L17b3 (D89) — arrangement: the session says the tools it minted (none), as every `ProducerSession` now does.
				turn: async (prompt: string) => {
					const records = join(context.workspace.directoryPath ?? '', '.jpwb', 'record');
					const recordFiles = existsSync(records) ? readdirSync(records).sort() : [];
					asked.push({
						dir: context.workspace.directoryPath,
						prompt,
						recordFiles,
						recordTexts: Object.fromEntries(recordFiles.map((f) => [f, readFileSync(join(records, f), 'utf8')]))
					});
					// ⭐ L17b7b (D99) — ~~`if (prompt.includes('You are the Hypothesizer')) return answers.diagnosis;`~~: its commands reported first, then its answer,
					// in the envelope unless the case gives it as it is.
					if (prompt.includes('You are the Hypothesizer')) {
						for (const argv of answers.runs ?? [])
							observer.ran({
								argv: [...argv],
								exitCode: 0,
								timedOut: false,
								durationMs: 7,
								outputComplete: true,
								omittedRegions: [],
								retention: {
									retained: true,
									workspaceOwnerId: 'und_l17b7b',
									purgeability: 'PURGEABLE_AT_EXPIRY',
									stdoutPath: 'captures/l17b7b/stdout.txt',
									stderrPath: 'captures/l17b7b/stderr.txt',
									omittedRegions: [],
									omissionsPath: 'captures/l17b7b/omissions.json'
								},
								stdout: '',
								stderr: ''
							});
						return given(answers.diagnosis);
					}
					if (answers.stepBackHeld !== undefined) await answers.stepBackHeld;
					// ⭐ L17b7b (D99) — ~~`return answers.stepBack;`~~
					return given(answers.stepBack);
				},
				lastTurnObservation: () => ({ canObserve: false, reason: 'a scripted fixture observes no tool calls' }),
				processRuns: () => observer.observed(),
				dispose: () => undefined
			};
		}
	};
	return { dir, asked, deps };
}
/** ⭐ L17b7b (D99) — the rationale of the stand-in's envelope: the scripted producer's (above). */
const RATIONALE = { rationale: 'An account.', assumptions: [], limitations: [], residualUncertainty: [] };
/**
 * ⭐⭐ L17b7b (D99; `REG-F-704`; the lead's §86 ruling 6) — AN ANSWER IN THE EXECUTOR'S ENVELOPE, as Pi has every model it runs give one
 * (`EXECUTION_CONTRACT_PROMPT`): its JSON object as the work product where the answer is one, else the answer itself, a string work product (prose, or a
 * fence around JSON); and the rationale above.
 */
function inEnvelope(text: string): string {
	let workProduct: unknown = text;
	try {
		const parsed: unknown = JSON.parse(text);
		if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) workProduct = parsed;
	} catch {
		// ⭑ Not JSON: the answer itself is the work product.
	}
	return JSON.stringify({ workProduct, rationale: RATIONALE });
}
const DIAGNOSIS = JSON.stringify({
	hypotheses: [
		{
			candidate: 'SOURCE',
			statement: 'Source’s reader treats a pipe as a file.',
			evidence: ['src/reader.ts'],
			checks: [{ command: ['node', 'bin/wf.js', '-'], why: 'reads a pipe', ifHeld: 'exit 1', showed: 'exit 1' }]
		}
	],
	named: 'SOURCE',
	confidence: 'fairly sure',
	guidance: 'Build the reader in parts and check each against a pipe before the whole.'
});
const STEP_BACK = JSON.stringify({
	questions: [{ reconsider: 'the reader', question: 'What does the reader assume about its input that a pipe does not give?' }],
	facts: [{ fact: 'The reader calls fstat before it reads.', source: 'src/reader.ts' }]
});

describe('⭐⭐ L17b1 (D74 to D76; the lead’s ruling (B)) — the page offers the assurance stage on a rejected sign-off, once per round', () => {
	it('⛔ RED FIRST — on the unit its declared reviews rejected, its round named by its opening verdict; nowhere else; and not again once the round’s stage has run', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;

		expect(stageOffers(r.u), 'the stage is not offered on the rejected unit alone, naming its round').toEqual({ [r.ids.verification]: { roundId } });
		const page = readFileSync(new URL('../../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		expect(page, 'the page renders no form for the stage').toContain('action="?/runAssuranceStage"');
		expect(page, 'the page renders no button for the stage').toContain('data-testid="run-assurance-stage"');

		seam.review = chapterAnswering;
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).advanced, 'arrangement: the stage ran').toBe('assurance-stage');

		expect(stageOffers(r.u)?.[r.ids.verification], 'the stage is offered again for a round whose stage ran').toBeUndefined();
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error ?? '', 'a second press of one round was not refused').toContain(
			`the assurance stage has run for this round (${roundId})`
		);
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.docs })).error ?? '', 'the stage ran on a unit never rejected').toContain(
			'the assurance stage runs on a unit its declared reviews rejected at its sign-off'
		);
	});

	it('⛔ RED FIRST — not offered once the unit is re-run in place: its state is no longer the rejected one, though its last verdict still is', async () => {
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~D71’s re-run pressed straight after the rejection~~: the way back is offered only once the round’s stage has
		// run and its Historian concluded, so the stage runs first (`stageFirst`), its writer failing its check (`seam.review` unset): this promise is not
		// about the narrative. ⭑ The round’s stage having run, the offer below is absent on the round’s rule too; the refusal’s words after it are what
		// tell the state’s rule, which `assuranceStageOffer` reads first.
		await stageFirst(r.u, r.ids.verification);
		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error, 'arrangement: the re-run').toBeUndefined();
		expect(axesOf(r.ids.verification), 'arrangement: the re-run left the rejected state').not.toEqual(['UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED']);

		expect(stageOffers(r.u)?.[r.ids.verification], 'the stage is offered on a unit re-run in place, before its new sign-off').toBeUndefined();
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error ?? '', 'the stage ran on a unit re-run in place').toContain(
			'the assurance stage runs on a unit its declared reviews rejected at its sign-off'
		);
	});
});

describe('⭐⭐ L17b1 (D76, D74, D75) — one press: the chapter first, then the Hypothesizer, then the Unsticking Agent on an open recurrence', () => {
	it('⛔ RED FIRST — the chapter, written once by the selected reviewer’s harness from the records each with its id, its exchange on the ASSURANCE plane under pol_historical_consistency over the round; the Hypothesizer not run where the executor is not Pi, said; no recurrence, no Unsticking Agent; no Decision, no state moved, no unit redefined', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		seam.review = chapterAnswering;
		const prompts = seam.prompts.length;
		const decisions = listByType(getEngine(), 'DECISION').length;
		const definitions = JSON.stringify([getObject(getEngine(), r.ids.verification), getObject(getEngine(), String(getObject(getEngine(), r.ids.verification)?.pwuTypeId ?? ''))]);

		const pressed = await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });

		expect([pressed.advanced, pressed.error], 'the stage did not run').toEqual(['assurance-stage', undefined]);
		// ⭐ L17b2 (D73; the lead's ruling 5) — RESTATED: ~~`expect(` … `'…then the Hypothesizer, then the Unsticking Agent').toEqual([['narrative-chapter',
		// 'recorded'], ['fault-diagnosis', 'not-run'], ['step-back', 'not-run']])`~~ the Historian third, before the Unsticking Agent — not run here, its
		// time bound unset (ruling 16); soft, so that the control after it is observed (§5, ruling 4).
		expect.soft(pressed.stage?.map((p) => [p.part, p.status]), 'the parts are not the chapter, then the Hypothesizer, then the Historian, then the Unsticking Agent').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'not-run'],
			['historical-assessment', 'not-run'],
			['step-back', 'not-run']
		]);
		// ⭑ CONTROL — L17b1's promise kept: its three parts, the Historian's taken out, in their order and as they were.
		expect(pressed.stage?.filter((p) => p.part !== 'historical-assessment').map((p) => [p.part, p.status]), 'L17b1’s three parts are not as they were').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'not-run'],
			['step-back', 'not-run']
		]);
		expect(pressed.stage?.[1]?.why ?? '', 'the Hypothesizer’s not running is not said').toContain("the hypothesizer runs on Pi's harness alone");
		// ⭐ L17b2 — RESTATED: ~~`pressed.stage?.[2]?.why`~~ the Unsticking Agent read by its part, the Historian now third.
		expect(pressed.stage?.find((p) => p.part === 'step-back')?.why, 'the Unsticking Agent’s not running is not said').toBe('the round has no open KNOWN_FAILURE_RECURRENCE observation (design D75)');

		const written = seam.prompts.slice(prompts).filter((p) => p.includes(WRITER_PROMPT));
		expect(written.length, 'the writer was not called once').toBe(1);
		expect(recordIdsOf(written[0]!), 'the writer was not given the round’s verdicts and the units, each with its id').toEqual(
			expect.arrayContaining([roundId, r.verdicts[1]!.assessmentId, r.ids.verification, r.ids.source])
		);
		const writer = listByType(getEngine(), 'MODEL_EXCHANGE').filter((x) => x.state.invokerId === NARRATIVE_WRITER_INVOKER);
		expect(
			writer.map((x) => [x.state.plane, x.state.assurancePolicyId, x.state.subjectObjectId, x.state.subjectObjectType]),
			'the writer’s exchange is not its role’s on the ASSURANCE plane, over the round'
		).toEqual([['ASSURANCE', 'pol_historical_consistency', roundId, 'ASSURANCE_ASSESSMENT']]);
		const chapter = stageEvidenceOf('narrative-chapter');
		expect(
			chapter.map((e) => (e.state.contentReference as { stage: Record<string, unknown> }).stage),
			'the chapter is not recorded for the round'
		).toEqual([{ part: 'narrative-chapter', round: roundId, undertakingId: r.u.undertakingId, unitId: r.ids.verification, status: 'recorded' }]);
		const artifact = getObject(getEngine(), String((chapter[0]!.state.contentReference as { artifactId: string }).artifactId)) ?? {};
		expect(artifact.artifactType, 'the chapter is not an artifact of its own').toBe('narrative-chapter');
		expect(await getArtifactStore().get(String(artifact.storageKey)), 'the chapter’s bytes are not the writer’s answer').toBe(chapterAnswering(written[0]!));
		expect(listByType(getEngine(), 'DECISION').length, 'the stage recorded a Decision').toBe(decisions);
		expect(axesOf(r.ids.verification), 'the stage moved the unit').toEqual(['UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED']);
		expect(
			JSON.stringify([getObject(getEngine(), r.ids.verification), getObject(getEngine(), String(getObject(getEngine(), r.ids.verification)?.pwuTypeId ?? ''))]),
			'the stage changed the unit’s definition, its outputs or its criteria'
		).toBe(definitions);
	});

	it('⛔ RED FIRST — a chapter that fails its check is recorded as failing, its limb named, with no second call; and the stage goes on', async () => {
		const r = await verificationRejected();
		seam.review = (prompt) =>
			prompt.includes(WRITER_PROMPT) ? JSON.stringify({ chapter: 1, statements: [{ text: 'The harness is at fault.', cites: ['art_invented'] }] }) : undefined;
		const prompts = seam.prompts.length;

		const pressed = await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });

		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `[['narrative-chapter', 'failing'], ['fault-diagnosis', 'not-run'], ['step-back', 'not-run']]`~~
		// the Historian third, not run here (its time bound unset); soft, the control after it.
		expect.soft(pressed.stage?.map((p) => [p.part, p.status]), 'the failing chapter is not recorded as failing, the stage going on').toEqual([
			['narrative-chapter', 'failing'],
			['fault-diagnosis', 'not-run'],
			['historical-assessment', 'not-run'],
			['step-back', 'not-run']
		]);
		// ⭑ CONTROL — L17b1's promise kept: its three parts, the Historian's taken out, as they were.
		expect(pressed.stage?.filter((p) => p.part !== 'historical-assessment').map((p) => [p.part, p.status]), 'L17b1’s three parts are not as they were').toEqual([
			['narrative-chapter', 'failing'],
			['fault-diagnosis', 'not-run'],
			['step-back', 'not-run']
		]);
		expect(pressed.stage?.[0]?.why, 'the failed limb is not named').toBe('statement 1 cites art_invented, which is not among the records it was given');
		expect(seam.prompts.slice(prompts).filter((p) => p.includes(WRITER_PROMPT)).length, 'a repair call was made').toBe(1);
	});

	it('⛔ RED FIRST — on Pi: the Hypothesizer, in a copy, is shown the candidates, the failed criteria and the chapter; its diagnosis recorded with its guidance, a claimed check it did not run named; with no recurrence the Unsticking Agent runs not', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });

		const done = await runAssuranceStage(r.ids.verification, pi.deps);

		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `[['narrative-chapter', 'recorded'], ['fault-diagnosis', 'recorded'], ['step-back', 'not-run']]`~~
		// the Historian third, not run here (its time bound unset); soft, the control after it.
		expect.soft('parts' in done && done.parts.map((p) => [p.part, p.status]), 'the Hypothesizer’s diagnosis is not recorded').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			['historical-assessment', 'not-run'],
			['step-back', 'not-run']
		]);
		// ⭑ CONTROL — L17b1's promise kept: its three parts, the Historian's taken out, as they were.
		expect('parts' in done && done.parts.filter((p) => p.part !== 'historical-assessment').map((p) => [p.part, p.status]), 'L17b1’s three parts are not as they were').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			['step-back', 'not-run']
		]);
		expect(pi.asked.length, 'the Unsticking Agent ran with no recurrence').toBe(1);
		expect(pi.asked[0]?.dir, 'the Hypothesizer did not run in the copy').toBe(`${pi.dir}.hypothesizer-${r.verdicts[0]!.assessmentId}`);
		for (const part of [
			`- ${r.ids.source} "Source"`,
			'The standard-input mode exits 1: the reader Source wrote cannot read a pipe.',
			'The narrative memory of the Undertaking so far, this round’s chapter included:'
		])
			expect(pi.asked[0]?.prompt, `the Hypothesizer was not shown: ${part}`).toContain(part);
		const diagnosis = stageEvidenceOf('fault-diagnosis');
		expect(diagnosis.map((e) => e.state.limitations), 'a claimed check the host did not capture is not named').toEqual([
			['its check ["node","bin/wf.js","-"] is not among the commands the host captured it running (design D74)']
		]);
		const artifact = getObject(getEngine(), String((diagnosis[0]!.state.contentReference as { artifactId: string }).artifactId)) ?? {};
		// ⭐ RESTATED (L17b7b, design D99; `REG-F-704`; the lead's §86): ~~`expect(JSON.parse((await getArtifactStore().get(String(artifact.storageKey))) ??
		// '{}').guidance, 'the guidance is not recorded')`~~ — the stand-in answers in the executor's envelope, as Pi does, and what is stored is the
		// helper's whole answer, as before: the guidance is its work product's.
		expect(JSON.parse((await getArtifactStore().get(String(artifact.storageKey))) ?? '{}').workProduct?.guidance, 'the guidance is not recorded').toBe(
			'Build the reader in parts and check each against a pipe before the whole.'
		);
		const helper = listByType(getEngine(), 'MODEL_EXCHANGE').filter((x) => x.state.invokerId === HELPER_INVOKER.hypothesizer);
		expect(helper.map((x) => [x.state.plane, x.state.subjectObjectId]), 'the Hypothesizer’s exchange is not its role’s, over the round').toEqual([
			['EXECUTION', r.verdicts[0]!.assessmentId]
		]);
	});

	it('⛔ RED FIRST — a named unit outside the candidates refuses the diagnosis, recorded as refused', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.docs), stepBack: STEP_BACK });

		const done = await runAssuranceStage(r.ids.verification, pi.deps);

		expect('parts' in done && done.parts[1]?.status, 'a diagnosis naming a unit outside the candidates was not refused').toBe('refused');
		expect(stageEvidenceOf('fault-diagnosis')[0]?.state.limitations, 'the refusal is not named').toEqual(
			expect.arrayContaining([`its diagnosis is refused: it names ${r.ids.docs}, which is not among the candidates (design D74)`])
		);
	});

	it('⛔ RED FIRST — with an open KNOWN_FAILURE_RECURRENCE recorded on the round, the Unsticking Agent runs after the Hypothesizer, shown the recurrence, and its step-back is recorded', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const observationId = mintUiId('obs');
		const recorded = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', observationId, {
			assessmentId: r.verdicts[0]!.assessmentId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: 'The standard-input mode fails again, as it did in the round before.'
		});
		expect(recorded.status, `arrangement: the recurrence — ${recorded.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });

		const done = await runAssuranceStage(r.ids.verification, pi.deps);

		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `[['narrative-chapter', 'recorded'], ['fault-diagnosis', 'recorded'], ['step-back', 'recorded']]`~~
		// the Historian third, not run here (its time bound unset), and the Unsticking Agent still brought by the open recurrence the case records
		// (`openRecurrencesOf`, as built); soft, the control after it.
		expect.soft('parts' in done && done.parts.map((p) => [p.part, p.status]), 'the step-back is not recorded after the diagnosis').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			['historical-assessment', 'not-run'],
			['step-back', 'recorded']
		]);
		// ⭑ CONTROL — L17b1's promise kept: its three parts, the Historian's taken out, as they were.
		expect('parts' in done && done.parts.filter((p) => p.part !== 'historical-assessment').map((p) => [p.part, p.status]), 'L17b1’s three parts are not as they were').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			['step-back', 'recorded']
		]);
		expect(
			pi.asked.map((a) => ['You are the Hypothesizer', 'You are the Unsticking Agent'].find((opening) => a.prompt.startsWith(opening))),
			'the helpers did not run in their order'
		).toEqual(['You are the Hypothesizer', 'You are the Unsticking Agent']);
		expect(pi.asked[1]?.prompt, 'the Unsticking Agent was not shown the recurrence').toContain(
			`- [${observationId}] The standard-input mode fails again, as it did in the round before.`
		);
		expect(pi.asked[1]?.dir, 'the Unsticking Agent did not run in its own copy').toBe(`${pi.dir}.unsticking-${r.verdicts[0]!.assessmentId}`);
		expect(stageEvidenceOf('step-back').length, 'the step-back is not recorded').toBe(1);
	});

	it('⛔ RED FIRST — on Pi, the stage’s records reach the faulty unit’s successor: the diagnosis, the unit it names and beside it its guidance, as advice, and the step-back with its facts; and the Hypothesizer was shown the round’s chapter', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const roundId = r.verdicts[0]!.assessmentId;
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: roundId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: 'The standard-input mode fails again, as it did in the round before.'
		});
		expect(recurrence.status, `arrangement: the recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		// ⭐ L17b2 (ruling 3; D73, D86) — the Historian’s time bound set, so the stage’s third part concludes and the send-back is offered after it; the
		// writer runs (`chapterAnswering`): this promise is the stage’s records reaching the turn.
		historianBoundSet();
		const done = await runAssuranceStage(r.ids.verification, pi.deps);
		// ⭐ L17b2 (D73; ruling 5) — ~~`done.parts.map((p) => p.status)`, 'arrangement: the stage recorded its three parts', `.toEqual(['recorded', 'recorded',
		// 'recorded'])`~~: the Historian third, recorded, the Unsticking Agent after it — soft (§5, ruling 4), its message restated, which no ledger entry
		// quotes; and its old promise kept beside it, hard: the parts but the Historian’s are L17b1’s, value for value.
		expect
			.soft('parts' in done && done.parts.map((p) => [p.part, p.status]), 'arrangement: the stage recorded its four parts, the Historian’s third')
			.toEqual([
				['narrative-chapter', 'recorded'],
				['fault-diagnosis', 'recorded'],
				[HISTORIAN_PART, 'recorded'],
				['step-back', 'recorded']
			]);
		expect('parts' in done && done.parts.filter((p) => p.part !== HISTORIAN_PART).map((p) => p.status), 'arrangement: the stage recorded its three parts, as before').toEqual([
			'recorded',
			'recorded',
			'recorded'
		]);
		expect(pi.asked[0]?.prompt, 'the Hypothesizer was not shown the round’s chapter').toContain(`- The record ${roundId} stands as it was given. [${roundId}]`);
		const [diagnosisId, stepBackId] = ['fault-diagnosis', 'step-back'].map((part) =>
			String((stageEvidenceOf(part)[0]!.state.contentReference as { artifactId: string }).artifactId)
		);
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		const turns = seam.turns.length;

		expect((await press(r.u, 'beginExecute', { pwuId: currentOf(r.u, 'Source').id })).error, 'the new Source did not run').toBeUndefined();

		const turn = seam.turns[turns] ?? '';
		for (const part of [
			`The diagnosis (${diagnosisId}) — advice, not a verdict:`,
			`- Source’s reader treats a pipe as a file. (points to ${r.ids.source})`,
			// ⭐ RESTATED (L17b7; the lead's §64 ruling 7; D97): ~~`It names ${r.ids.source} as the unit whose work most likely holds the fault.`~~ — the
			// diagnosis now names the earliest unit whose work must change for the fault to go.
			`It names ${r.ids.source} as the earliest unit whose work must change for the fault to go.`,
			'Its guidance on how you might proceed — advice only, which changes nothing of this unit’s definition, its outputs or its criteria:\nBuild the reader in parts and check each against a pipe before the whole.',
			`The step-back (${stepBackId}) — questions and facts to help you reconsider, never what to do:`,
			'- Fact: The reader calls fstat before it reads. (source: src/reader.ts)',
			// ⭐ L17b2 (D87, D77; ruling 19; §7 Q2) — and the Historian’s judgment, after the step-back and just before the request (§8.3’s words): last, so
			// every part before it is observed at HEAD, where no Historian runs.
			`- Fact: The reader calls fstat before it reads. (source: src/reader.ts)\n\n${cleanJudgmentOf(r.ids.verification)}\n\n${tacticRecordRequest(tacticRecordPath('Source', currentOf(r.u, 'Source').id))}`
		])
			expect(turn, `the faulty successor’s turn does not carry: ${part}`).toContain(part);
	});

	it('⛔ RED FIRST — a helper that changes the shared workspace has its diagnosis refused, the paths named', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const open = pi.deps.openPi;
		const deps = {
			...pi.deps,
			// ⭑ The helper's turn writes outside its copy, into the shared workspace itself, as a command run there could.
			openPi: async (context: ProducerSessionContext): Promise<ProducerSession> => {
				const session = await open(context);
				return {
					...session,
					turn: async (prompt: string) => {
						writeFileSync(join(pi.dir, 'leaked.txt'), 'outside the copy');
						return session.turn(prompt);
					}
				};
			}
		};

		const done = await runAssuranceStage(r.ids.verification, deps);

		expect('parts' in done && done.parts[1]?.status, 'a diagnosis made while the shared workspace changed was not refused').toBe('refused');
		expect(stageEvidenceOf('fault-diagnosis')[0]?.state.limitations, 'the changed paths are not named').toEqual(
			expect.arrayContaining(['the shared workspace changed while it ran (leaked.txt), so its diagnosis is refused (design D74)'])
		);
	});

	it('⛔ RED FIRST — two presses of one round at once run one stage: the second is refused while the first runs, named (the review’s defect 5)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;

		const [a, b] = await Promise.all([
			press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification }),
			press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })
		]);

		expect([a.advanced, b.advanced].filter((x) => x === 'assurance-stage').length, 'two presses of one round both ran').toBe(1);
		expect([a.error ?? '', b.error ?? ''].join(' '), 'the second press is not refused as running').toContain(
			`the assurance stage of this round (${r.verdicts[0]!.assessmentId}) is running now`
		);
		expect(stageEvidenceOf('narrative-chapter').length, 'one round was given two chapters').toBe(1);
	});

	it('⭑ CONTROL — a press that ends, however it ends, lets its round go: a press after one that threw runs the stage (the review’s defect 5)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });

		const first = await runAssuranceStage(r.ids.verification, {
			...pi.deps,
			runSteps: () => {
				throw new Error('the batch could not be run');
			}
		}).then(
			() => 'it ended',
			(e: unknown) => (e instanceof Error ? e.message : String(e))
		);
		const second = await runAssuranceStage(r.ids.verification, pi.deps);

		expect(first, 'arrangement: the first press threw').toBe('the batch could not be run');
		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `['narrative-chapter', 'fault-diagnosis', 'step-back']`~~ the Historian third; soft, the
		// control after it.
		expect.soft('parts' in second ? second.parts.map((p) => p.part) : second.refusedBecause, 'the round was held after a press that threw').toEqual([
			'narrative-chapter',
			'fault-diagnosis',
			'historical-assessment',
			'step-back'
		]);
		// ⭑ CONTROL — L17b1's promise kept: the press ran its three parts, the Historian's taken out, in their order.
		expect('parts' in second ? second.parts.map((p) => p.part).filter((p) => p !== 'historical-assessment') : second.refusedBecause, 'L17b1’s three parts did not run').toEqual([
			'narrative-chapter',
			'fault-diagnosis',
			'step-back'
		]);
	});

	it('⛔ RED FIRST — a helper that cannot be opened is recorded as that part’s failure, and the stage goes on to the Unsticking Agent (the review’s defect 4)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: r.verdicts[0]!.assessmentId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: 'The standard-input mode fails again, as it did in the round before.'
		});
		expect(recurrence.status, `arrangement: the recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		let opened = 0;
		const open = pi.deps.openPi;
		const deps = {
			...pi.deps,
			// ⭑ The first helper's session cannot be opened, as a model Pi cannot resolve fails `openPiExecutionSession`; the second opens.
			openPi: async (context: ProducerSessionContext): Promise<ProducerSession> => {
				opened += 1;
				if (opened === 1) throw new Error('the model faux/model is not one Pi can resolve');
				return open(context);
			}
		};

		const done = await runAssuranceStage(r.ids.verification, deps);

		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `[['narrative-chapter', 'recorded'], ['fault-diagnosis', 'failing'], ['step-back', 'recorded']]`~~
		// the Historian third, not run here (its time bound unset); soft, the control after it.
		expect.soft('parts' in done && done.parts.map((p) => [p.part, p.status]), 'the failed helper is not recorded as failing, the stage going on').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'failing'],
			['historical-assessment', 'not-run'],
			['step-back', 'recorded']
		]);
		// ⭑ CONTROL — L17b1's promise kept: its three parts, the Historian's taken out, as they were.
		expect('parts' in done && done.parts.filter((p) => p.part !== 'historical-assessment').map((p) => [p.part, p.status]), 'L17b1’s three parts are not as they were').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'failing'],
			['step-back', 'recorded']
		]);
		expect('parts' in done ? (done.parts[1]?.why ?? '') : '', 'why it failed is not said').toContain('the model faux/model is not one Pi can resolve');
		expect(existsSync(`${pi.dir}.hypothesizer-${r.verdicts[0]!.assessmentId}`), 'the failed helper’s copy was left').toBe(false);
	});

	it('⛔ RED FIRST — a helper whose session cannot be closed is recorded as that part’s failure, and the stage goes on (the review’s defect 4)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: r.verdicts[0]!.assessmentId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: 'The standard-input mode fails again, as it did in the round before.'
		});
		expect(recurrence.status, `arrangement: the recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		let opened = 0;
		const open = pi.deps.openPi;
		const deps = {
			...pi.deps,
			// ⭑ The first helper's session throws as it is closed, after its turn; the second closes.
			openPi: async (context: ProducerSessionContext): Promise<ProducerSession> => {
				opened += 1;
				const session = await open(context);
				return opened === 1
					? {
							...session,
							dispose: () => {
								throw new Error('the session could not be closed');
							}
						}
					: session;
			}
		};

		const done = await runAssuranceStage(r.ids.verification, deps);

		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `[['narrative-chapter', 'recorded'], ['fault-diagnosis', 'failing'], ['step-back', 'recorded']]`~~
		// the Historian third, not run here (its time bound unset); soft, the control after it.
		expect.soft('parts' in done && done.parts.map((p) => [p.part, p.status]), 'a helper whose session could not be closed is not recorded as failing, the stage going on').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'failing'],
			['historical-assessment', 'not-run'],
			['step-back', 'recorded']
		]);
		// ⭑ CONTROL — L17b1's promise kept: its three parts, the Historian's taken out, as they were.
		expect('parts' in done && done.parts.filter((p) => p.part !== 'historical-assessment').map((p) => [p.part, p.status]), 'L17b1’s three parts are not as they were').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'failing'],
			['step-back', 'recorded']
		]);
		expect('parts' in done ? (done.parts[1]?.why ?? '') : '', 'why it failed is not said').toContain('the hypothesizer failed: the session could not be closed');
	});

	it('⛔ RED FIRST — a value that cannot be described, thrown by the narrative writer, by the shared workspace’s resolution or by a helper’s session’s close, is that part’s, described by the one describer: recorded failing, or not run, a helper’s copy removed, and the stage goes on (the lead’s ruling (k) on the review’s fifth re-check)', async () => {
		const UNDESCRIBED = 'a thrown value that cannot be described';
		const seen: { parts: string; why: string; copyLeft: boolean }[] = [];
		for (const throws of ['writer', 'shared', 'close'] as const) {
			const r = await verificationRejected();
			seam.review = chapterAnswering;
			const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
				assessmentId: r.verdicts[0]!.assessmentId,
				observationType: 'FINDING',
				findingCode: 'KNOWN_FAILURE_RECURRENCE',
				severity: 'INFORMATIONAL',
				statement: 'The standard-input mode fails again, as it did in the round before.'
			});
			expect(recurrence.status, `arrangement: the recurrence (${throws}) — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
			const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
			let opened = 0;
			const open = pi.deps.openPi;
			// ⭑ `Object.create(null)`, which `String` cannot convert: thrown by the writer's transport, by the sandbox's resolution, or as the first helper's
			// session is closed after its turn (the second closes).
			const deps = {
				...pi.deps,
				...(throws === 'writer'
					? {
							writerPrint: async (): Promise<string> => {
								throw Object.create(null);
							}
						}
					: {}),
				...(throws === 'shared'
					? {
							sandboxOf: (): never => {
								throw Object.create(null);
							}
						}
					: {}),
				openPi: async (context: ProducerSessionContext): Promise<ProducerSession> => {
					opened += 1;
					const session = await open(context);
					return throws === 'close' && opened === 1
						? {
								...session,
								dispose: () => {
									throw Object.create(null);
								}
							}
						: session;
				}
			};

			const done = await runAssuranceStage(r.ids.verification, deps).then(
				(d) => d,
				(e: unknown) => ({ threw: saidOf(e) })
			);

			seen.push({
				parts: 'parts' in done ? done.parts.map((p) => `${p.part} ${p.status}`).join(', ') : 'threw' in done ? `threw: ${done.threw}` : done.refusedBecause,
				why: 'parts' in done ? done.parts.map((p) => p.why ?? '').join(' | ') : '',
				copyLeft: existsSync(`${pi.dir}.hypothesizer-${r.verdicts[0]!.assessmentId}`)
			});
		}

		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `'narrative-chapter failing, fault-diagnosis recorded, step-back recorded', 'narrative-chapter
		// recorded, fault-diagnosis not-run, step-back not-run', 'narrative-chapter recorded, fault-diagnosis failing, step-back recorded'`~~ the Historian
		// third in each, not run (its time bound unset); soft, the control after it.
		expect.soft(seen.map((s) => s.parts), 'a value that cannot be described threw the press, or its part was not recorded as its own, the stage going on').toEqual([
			'narrative-chapter failing, fault-diagnosis recorded, historical-assessment not-run, step-back recorded',
			'narrative-chapter recorded, fault-diagnosis not-run, historical-assessment not-run, step-back not-run',
			'narrative-chapter recorded, fault-diagnosis failing, historical-assessment not-run, step-back recorded'
		]);
		// ⭑ CONTROL — L17b1's promise kept: each press's three parts, the Historian's taken out, as they were.
		expect(
			seen.map((s) => s.parts.split(', ').filter((p) => !p.startsWith('historical-assessment ')).join(', ')),
			'L17b1’s three parts are not as they were'
		).toEqual([
			'narrative-chapter failing, fault-diagnosis recorded, step-back recorded',
			'narrative-chapter recorded, fault-diagnosis not-run, step-back not-run',
			'narrative-chapter recorded, fault-diagnosis failing, step-back recorded'
		]);
		expect(
			[
				seen[0]!.why.includes(`the writer's call failed: ${UNDESCRIBED}`),
				seen[1]!.why.includes(`the Undertaking's shared workspace could not be resolved: ${UNDESCRIBED}`),
				seen[2]!.why.includes(`the hypothesizer failed: ${UNDESCRIBED}`)
			],
			'why a part failed, or did not run, is not said through the one describer'
		).toEqual([true, true, true]);
		expect(seen.map((s) => s.copyLeft), 'a helper’s copy was left').toEqual([false, false, false]);
	});

	it('⛔ RED FIRST — the records a later chapter is given hold an earlier round’s diagnosis and step-back, each by its id with its content and the host’s findings on it (the review’s defect 6)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: r.verdicts[0]!.assessmentId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: 'The standard-input mode fails again, as it did in the round before.'
		});
		expect(recurrence.status, `arrangement: the recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const done = await runAssuranceStage(r.ids.verification, pi.deps);
		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `['recorded', 'recorded', 'recorded']`~~ the Historian third, not run here (its time bound
		// unset); soft, the control after it holding the arrangement as it was.
		expect.soft('parts' in done && done.parts.map((p) => p.status), 'arrangement: the stage recorded its three parts').toEqual(['recorded', 'recorded', 'not-run', 'recorded']);
		// ⭑ CONTROL — the arrangement as it was: L17b1's three parts recorded, the Historian's taken out.
		expect('parts' in done && done.parts.filter((p) => p.part !== 'historical-assessment').map((p) => p.status), 'arrangement: L17b1’s three parts were recorded').toEqual(['recorded', 'recorded', 'recorded']);
		const idOf = (part: string) => String((stageEvidenceOf(part)[0]!.state.contentReference as { artifactId: string }).artifactId);
		const chapterAt = getEngine()
			.readAllEvents()
			.findIndex((e) => e.aggregateId === idOf('narrative-chapter'));

		const records = await chapterRecordsOf(getEngine(), getArtifactStore(), r.u.undertakingId, chapterAt);

		const textOf = (id: string) => records.find((x) => x.id === id)?.text ?? '';
		expect(textOf(idOf('fault-diagnosis')), 'the diagnosis is given by its label alone').toContain(
			'Build the reader in parts and check each against a pipe before the whole.'
		);
		expect(textOf(idOf('fault-diagnosis')), 'the host’s finding on the diagnosis is not given').toContain(
			'is not among the commands the host captured it running'
		);
		expect(textOf(idOf('step-back')), 'the step-back is given by its label alone').toContain('The reader calls fstat before it reads.');
	});

	it('⛔ RED FIRST — a stage record past the bound is given cut, and said to be cut (the review’s defect 6)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const long = 'The reader treats a pipe as a file, on every path it reads. '.repeat(60);
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source).replace('Source’s reader treats a pipe as a file.', long), stepBack: STEP_BACK });
		await runAssuranceStage(r.ids.verification, pi.deps);
		const idOf = (part: string) => String((stageEvidenceOf(part)[0]!.state.contentReference as { artifactId: string }).artifactId);
		const chapterAt = getEngine()
			.readAllEvents()
			.findIndex((e) => e.aggregateId === idOf('narrative-chapter'));

		const records = await chapterRecordsOf(getEngine(), getArtifactStore(), r.u.undertakingId, chapterAt);

		const text = records.find((x) => x.id === idOf('fault-diagnosis'))?.text ?? '';
		expect([text.includes('… (cut at 2000 characters)'), text.length < long.length], 'a record past the bound is given whole, or cut without saying so').toEqual([true, true]);
	});

	it('⛔ RED FIRST — a record accepted inside a Markdown fence is read back whole by a later chapter: its diagnosis, its step-back and its tactic record (the review’s re-check, B)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: r.verdicts[0]!.assessmentId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: 'The standard-input mode fails again, as it did in the round before.'
		});
		expect(recurrence.status, `arrangement: the recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const fenced = (json: string) => ['```json', json, '```'].join('\n');
		// ⭐ L17b7b (D99) — `asGiven`: the fenced bare answers as they are, so each stored record still starts with its fence, the case this test is about.
		const pi = onPi({ diagnosis: fenced(DIAGNOSIS.replaceAll('SOURCE', r.ids.source)), stepBack: fenced(STEP_BACK), asGiven: true });
		const done = await runAssuranceStage(r.ids.verification, pi.deps);
		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `['recorded', 'recorded', 'recorded']`~~ the Historian third, not run here (its time bound
		// unset); soft, the control after it holding the arrangement as it was.
		expect.soft('parts' in done && done.parts.map((p) => p.status), 'arrangement: the fenced answers were accepted').toEqual(['recorded', 'recorded', 'not-run', 'recorded']);
		// ⭑ CONTROL — the arrangement as it was: L17b1's three parts accepted, the Historian's taken out.
		expect('parts' in done && done.parts.filter((p) => p.part !== 'historical-assessment').map((p) => p.status), 'arrangement: L17b1’s three fenced answers were accepted').toEqual(['recorded', 'recorded', 'recorded']);
		// ⭑ And a tactic record a model wrote fenced, taken as the page takes one.
		const workspace: Workspace = createFilesystemWorkspace({ ownerKind: 'UNDERTAKING', ownerId: 'und', purgeability: 'RETAINED_BY_PARTICIPATION', directoryPath: pi.dir });
		const path = tacticRecordPath('Verification', r.ids.verification);
		await workspace.writeFile(path, fenced(RECORD));
		const took = await takeTacticRecord(
			{ store: getArtifactStore(), tenantPrefix: 'tnt-local', newId: mintUiId, now: () => '2026-11-16T12:00:00.000Z', runSteps: runStepsHere },
			{
				workspace,
				path,
				unitId: r.ids.verification,
				undertakingId: r.u.undertakingId,
				roundId: r.verdicts[0]!.assessmentId,
				attemptKey: 'step_fenced#1',
				producerModelId: 'faux/model',
				atStart: undefined,
				stepEnded: false
			}
		);
		expect([took?.part, took?.recorded], 'arrangement: the fenced tactic record was taken').toEqual(['tactic-record', true]);
		const idOf = (part: string) => String((stageEvidenceOf(part)[0]!.state.contentReference as { artifactId: string }).artifactId);

		const records = await chapterRecordsOf(getEngine(), getArtifactStore(), r.u.undertakingId, -1);

		const textOf = (id: string) => records.find((x) => x.id === id)?.text ?? '';
		expect(textOf(idOf('fault-diagnosis')), 'the fenced diagnosis is called unreadable').toContain(
			'Build the reader in parts and check each against a pipe before the whole.'
		);
		expect(textOf(idOf('step-back')), 'the fenced step-back is called unreadable').toContain('The reader calls fstat before it reads.');
		expect(textOf(idOf('tactic-record')), 'the fenced tactic record is called unreadable').toContain('read standard input as a stream, in chunks');
		expect(
			[idOf('fault-diagnosis'), idOf('step-back'), idOf('tactic-record')].filter((id) => textOf(id).includes('could not be read back whole')),
			'a record whose bytes are whole is said not to be'
		).toEqual([]);
	});

	it('⭑ CONTROL — a sign-off that accepts its unit offers no stage; and a declared review’s prompt does not carry the narrative', async () => {
		const r = await verificationRejected();
		expect(Object.keys(stageOffers(r.u) ?? {}), 'a unit its reviews accepted is offered the stage').toEqual([r.ids.verification]);
		seam.review = chapterAnswering;
		// ⭐ L17b2 (ruling 3) — the Historian’s time bound set, so the round’s Historian concludes and D71’s re-run is offered after the stage; the writer runs:
		// this CONTROL’s promise is that the stage’s records — the Historian’s judgment now among them — never reach a declared review (D73, D77), held
		// whole by the digest below.
		historianBoundSet();
		await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });
		const declared = seam.declared.length;
		// ⭐⭐ L17b2, Stage 3b (the lead's §33, item 4; brief-3b item 12) — THE ARRANGEMENT STRENGTHENED, no check touched: the re-run's producer writes the
		// tactic record its turn asks for, as a model would (`writesItsTacticRecord`; the test after this one arranges it so). Without it nothing of the
		// stage's loop was in the workspace when the re-run's view was taken, so no mutant of what a view lists could reach a declared review here: a view
		// listing the files of `.jpwb/tactic/` — the notice in the record's place — SURVIVED this CONTROL. With it, the digest below holds that too.
		seam.onTurn = writesItsTacticRecord(r.u);

		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error, 'arrangement: the re-run').toBeUndefined();
		expect((await press(r.u, 'recordAssurance', { pwuId: r.ids.verification })).error, 'arrangement: the re-run’s sign-off').toBeUndefined();

		const shown = seam.declared.slice(declared);
		expect(shown.length, 'arrangement: the declared reviews ran').toBeGreaterThan(0);
		for (const d of shown) {
			expect(d.prompt, `${d.policyId}’s prompt carries the narrative`).not.toContain('narrative memory');
			expect(d.content, `${d.policyId}’s content carries the narrative`).not.toContain(FEEDBACK_HEADING);
		}
		// ⭐ STRENGTHENED 2026-11-18 (`JAN-EXEC` Phase 7, package L17b3 — the independent review's L17-18; D89: "a declared review's prompt byte for byte
		// today's"): the two negative checks above kept, and every declared review this fixture shows — its policy, its prompt and the work it is
		// shown — held whole against TODAY'S, measured at the base (`44b8482e`) by this very fixture before any of the package's code
		// (`l17b3-facts.md` §8): one sha256 over them, each minted id renamed in the order it first appears, so an id minted elsewhere does not move it.
		const digest = declaredReviewsDigest(shown);
		expect(digest, `a declared review’s prompt, or the work it is shown, is not byte for byte today’s (this run’s digest: ${digest})`).toBe(DECLARED_REVIEWS_TODAY);
	});
});

describe('⭐⭐ L17b1 (D77) — D71’s re-run in place after the stage: the same feedback, after its findings, and the tactic record', () => {
	it('⛔ RED FIRST — its first turn: the instruction, the findings, then the narrative, then the request for its tactic record; the record taken before the view and overwritten; no view and no review holds it', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		// ⭐ L17b2 (ruling 3) — the Historian’s time bound set, so the round’s Historian concludes and D71’s re-run is offered; the writer runs: this promise
		// is the turn’s parts, the narrative among them.
		historianBoundSet();
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, 'arrangement: the stage').toBeUndefined();
		seam.onTurn = writesItsTacticRecord(r.u);
		const turns = seam.turns.length;
		const eventsBefore = getEngine().readAllEvents().length;

		const rerun = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' });

		expect(rerun.error, 'the re-run did not run').toBeUndefined();
		const turn = seam.turns[turns] ?? '';
		const path = tacticRecordPath('Verification', r.ids.verification);
		const at = [CARRIED_FINDINGS_LINE, 'This is a fresh session', FEEDBACK_HEADING, 'The loop so far', tacticRecordRequest(path)].map((part) => turn.indexOf(part));
		expect(at.every((i) => i >= 0) && at.every((i, k) => k === 0 || i > at[k - 1]!), `the turn’s parts are not in their order: ${JSON.stringify(at)}`).toBe(true);
		expect(turn.endsWith(`\n\n${tacticRecordRequest(path)}`), 'the turn does not end with the request').toBe(true);
		// ⭐ L17b2 (D87, D77; ruling 19; §7 Q2) — and, the round’s Historian concluded, its judgment after the narrative and just before the request (§8.3’s
		// words; no step-back here, the Hypothesizer not run). Soft, so the checks after it are observed at HEAD, where no Historian runs.
		expect.soft(turn.endsWith(`\n\n${cleanJudgmentOf(r.ids.verification)}\n\n${tacticRecordRequest(path)}`), 'the turn does not carry the Historian’s judgment just before the request').toBe(true);

		const tactic = listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.artifactType === 'tactic-record');
		expect(tactic.length, 'the tactic record is not recorded').toBe(1);
		expect(await getArtifactStore().get(String(tactic[0]!.state.storageKey)), 'the record’s bytes are not the model’s').toBe(RECORD);
		expect(await workspaceOf(r.u).readFile(path), 'the record was left in the shared workspace').toBe(tacticRecordNotice(tactic[0]!.id));
		// ⭑ Taken before the try's view, and so before the try's review: its record precedes the first ASSURANCE exchange the re-run recorded.
		const since = getEngine().readAllEvents().slice(eventsBefore);
		const takenAt = since.findIndex((e) => e.eventType === 'ArtifactRecorded' && e.aggregateId === tactic[0]!.id);
		const reviewedAt = since.findIndex(
			(e) => e.eventType === 'ModelExchangeRecorded' && getObject(getEngine(), e.aggregateId)?.plane === 'ASSURANCE'
		);
		expect([takenAt >= 0, reviewedAt >= 0, takenAt < reviewedAt], 'the record was not taken before the try’s review').toEqual([true, true, true]);
		// ⭑ The view the re-run's completion admits, read from its pointer as a sign-off reads it — the notice is a file the unit's baseline did not
		// hold, so without the folder left out the view would list it.
		const plans = new Set(listByType(getEngine(), 'EXECUTION_PLAN').filter((p) => p.state.workUnitId === r.ids.verification).map((p) => p.id));
		const completed = getEngine()
			.readAllEvents()
			.filter((e) => e.eventType === 'ExecutionStepSucceeded' && plans.has(e.aggregateId))
			.at(-1);
		const pointer = admittedViewRef((completed?.payload as { structuredResult?: unknown } | undefined)?.structuredResult, []);
		const view = pointer.ok && pointer.ref !== undefined ? await readDeliverableView(getArtifactStore(), pointer.ref) : undefined;
		expect(view?.ok, 'arrangement: the re-run’s completion points at no view it can read').toBe(true);
		expect(
			view?.ok ? view.view.deliverable.files.map((f) => f.path).filter((f) => f.startsWith('.jpwb/tactic')) : undefined,
			'the re-run’s view lists the tactic record’s folder'
		).toEqual([]);
		const declared = seam.declared.length;
		expect((await press(r.u, 'recordAssurance', { pwuId: r.ids.verification })).error, 'arrangement: the re-run’s sign-off').toBeUndefined();
		for (const d of seam.declared.slice(declared)) expect(d.content, `${d.policyId}’s review was shown the tactic record`).not.toContain('priorTactic');
	});

	it('⛔ RED FIRST — a notice that cannot be written is said on the page, and recorded as a finding beside the record (the review’s defect 7)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		historianBoundSet(); // ⭐ L17b2 (ruling 3) — the round’s Historian concludes, so D71’s re-run is offered after the stage.
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, 'arrangement: the stage').toBeUndefined();
		// ⭑ The model writes its record; then the file turns read-only, so the host's notice over it is refused, as the port refuses a write.
		seam.onTurn = async (text) => {
			await writesItsTacticRecord(r.u)(text);
			seam.refuseWrite = { when: (path) => path.startsWith('.jpwb/tactic/'), because: 'the file is read-only' };
		};

		const rerun = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' });

		expect(rerun.tacticRecordNote ?? '', 'a notice not written is not said on the page').toContain(
			'the notice could not be written: the file is read-only'
		);
		const artifacts = listByType(getEngine(), 'ARTIFACT').map((a) => a.state.artifactType);
		expect(
			[artifacts.filter((t) => t === 'tactic-record').length, artifacts.filter((t) => t === 'tactic-record-finding').length],
			'the record, and the finding that its notice was not written, are not both recorded'
		).toEqual([1, 1]);
	});

	it('⛔ RED FIRST — a take whose record the store refused is no take: the page takes it again at the step’s end, and says what was refused (the review’s defect 7)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		historianBoundSet(); // ⭐ L17b2 (ruling 3) — the round’s Historian concludes, so D71’s re-run is offered after the stage.
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, 'arrangement: the stage').toBeUndefined();
		seam.onTurn = writesItsTacticRecord(r.u);
		// ⭑ The try's take is refused as a store refuses a batch; the take at the step's end runs as the product's.
		seam.takeAnswer = (stepEnded) =>
			stepEnded ? undefined : { part: 'tactic-record', recorded: false, failure: 'its record was refused: REJECTED: the store refused the batch' };

		const rerun = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' });

		expect(seam.takes, 'the refused take ended the takes: none at the step’s end').toEqual([false, true]);
		expect(listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.artifactType === 'tactic-record').length, 'the record was not taken at the step’s end').toBe(1);
		expect(rerun.tacticRecordNote ?? '', 'the refused take is not said on the page').toContain('its record was refused: REJECTED: the store refused the batch');
	});

	it('⛔ RED FIRST — a record never written by the step’s end is said on the page beside the step’s outcome, never discarded (the review’s defect 7)', async () => {
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset): this promise is the tactic record’s note, not the narrative.
		await stageFirst(r.u, r.ids.verification);
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();

		const begun = await press(r.u, 'beginExecute', { pwuId: currentOf(r.u, 'Source').id });

		expect(begun.error, 'arrangement: the new Source ran').toBeUndefined();
		expect(begun.tacticRecordNote ?? '', 'a record never written is not said on the page').toContain('no tactic record was written at');
		const page = readFileSync(new URL('../../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		expect(page, 'the page does not render the tactic record’s note').toContain(
			'data-testid="tactic-record-note">The tactic record: {form.tacticRecordNote}</p>'
		);
	});

	it('⛔ RED FIRST — a step refused at its end says its tactic record’s note beside the refusal (the review’s defect 7)', async () => {
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset until the floor’s refusal below): this promise is the note beside a refusal.
		await stageFirst(r.u, r.ids.verification);
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		// ⭑ The floor refuses every try’s work product with a finding, so the step ends refused (package N’s arrangement).
		seam.review = (prompt) => {
			if (!prompt.includes('The WORK PRODUCT to review')) return undefined;
			const ids = [...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map((m) => m[1]!);
			return JSON.stringify({
				findings: ids.map((id, i) =>
					i === 0 ? { criterionId: id, failed: true, statement: 'The reader cannot read a pipe.', severity: 'BLOCKING' } : { criterionId: id, failed: false, statement: 'met' }
				),
				recommendation: 'REJECTED',
				residualUncertainty: []
			});
		};

		const begun = await press(r.u, 'beginExecute', { pwuId: currentOf(r.u, 'Source').id });

		expect(begun.error ?? '', 'arrangement: the step was not refused at its end').not.toBe('');
		expect(begun.tacticRecordNote ?? '', 'a record never written is not said beside the refusal').toContain('no tactic record was written at');
	});

	it('⛔ RED FIRST — a step refused in the middle of a try still ends: its last take runs and the notes it gathered are said beside the refusal — its invocation refused at its first try or a later one, its work product’s record refused, a command’s evidence refused (the review’s re-check, D)', async () => {
		const tacticRecords = () => listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.artifactType === 'tactic-record').length;
		const REFUSED_TAKE = 'its record was refused: REJECTED: the store refused the batch';
		const seen: { error: string; note: string; takes: readonly boolean[]; records: number }[] = [];
		for (const refuse of ['first-invocation', 'invocation', 'work-product', 'evidence'] as const) {
			const r = await verificationRejected();
			seam.review = chapterAnswering;
			historianBoundSet(); // ⭐ L17b2 (ruling 3) — the round’s Historian concludes, so D71’s re-run is offered after the stage.
			expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, `arrangement: the stage (${refuse})`).toBeUndefined();
			const takes = seam.takes.length;
			const records = tacticRecords();
			// ⭑ The model writes its record on its first turn; a case refusing the invocation fails a turn instead, as an unreachable provider does — the
			// first, before any try answered, or the second.
			let turns = 0;
			seam.onTurn = async (text) => {
				turns += 1;
				if (refuse === 'first-invocation' || (refuse === 'invocation' && turns === 2)) throw new Error('the provider is unreachable');
				if (turns === 1) await writesItsTacticRecord(r.u)(text);
			};
			// ⭑ A try's take is refused, as a store refuses a batch: the note gathered before the refusal. The step's last take is the product's.
			seam.takeAnswer = (stepEnded) => (stepEnded ? undefined : { part: 'tactic-record', recorded: false, failure: REFUSED_TAKE });
			// ⭑ Refusing the invocation needs a second try: the floor refuses the first try's work product with a finding (package N's arrangement).
			let rejected = false;
			seam.review = (prompt) => {
				if (prompt.includes(WRITER_PROMPT)) return chapterAnswering(prompt);
				if (refuse !== 'invocation' || rejected || !prompt.includes('The WORK PRODUCT to review')) return undefined;
				rejected = true;
				const ids = [...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map((m) => m[1]!);
				return JSON.stringify({
					findings: ids.map((id, i) =>
						i === 0 ? { criterionId: id, failed: true, statement: 'The reader cannot read a pipe.', severity: 'BLOCKING' } : { criterionId: id, failed: false, statement: 'met' }
					),
					recommendation: 'REJECTED',
					residualUncertainty: []
				});
			};
			if (refuse === 'work-product')
				seam.refuseBatch = (commands) =>
					commands.some((c) => c.commandType === 'RecordArtifact' && c.payload.artifactType === 'work-product') ? 'the store refused the work product' : undefined;
			if (refuse === 'evidence') seam.refuseJoin = 'the evidence batch was refused';

			const rerun = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' });

			seam.refuseBatch = undefined;
			seam.refuseJoin = undefined;
			seam.onTurn = undefined;
			seam.takeAnswer = undefined;
			seen.push({ error: rerun.error ?? '', note: rerun.tacticRecordNote ?? '', takes: seam.takes.slice(takes), records: tacticRecords() - records });
		}

		// ⭑ Refused at its first try, the model wrote nothing: the last take records that none was written, a finding, and no tactic record.
		expect(seen.map((s) => [s.takes.at(-1), s.records]), 'a step refused in the middle of a try ran no last take').toEqual([
			[true, 0],
			[true, 1],
			[true, 1],
			[true, 1]
		]);
		expect(
			seen.map((s) => s.error.split(':')[0]),
			'arrangement: each step refused where its case refuses it'
		).toEqual([
			'The model invocation did not run',
			'The model invocation did not run',
			'Recording the work product failed',
			'The model ran 0 command(s) and one could not be recorded as evidence'
		]);
		expect(
			[seen[0]!.note.includes('no tactic record was written at'), seen[1]!.note.includes(REFUSED_TAKE), seen[3]!.note.includes(REFUSED_TAKE)],
			'the notes a step gathered before its refusal, or its last take’s finding, are not said beside it'
		).toEqual([true, true, true]);
	// ⭐ L17b2 (§11, ruling 9) — its own bound: 4 cases, each an Undertaking rejected and a stage press with the Historian third (L17b2), then
	// D71's re-run — past the file's 60 s on a loaded machine (L17b2 facts §26.5: 12.1 s at B0, 41.4 s at part 4), its length, never its
	// assertions (REG-F-642’s class).
	}, 240_000);

	it('⛔ RED FIRST — a step that fails before its try’s review, or whose try an exception escapes, still ends: its last take runs, its notes beside the failure, and an exception goes on as it was, the end’s own failure named on it (the review’s second re-check, D)', async () => {
		const tacticRecords = () => listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.artifactType === 'tactic-record').length;
		const REFUSED_TAKE = 'its record was refused: REJECTED: the store refused the batch';
		// ⭐ The lead's ruling (a) on the review's third re-check — a take that throws at the step's end, said among the end's notes.
		const TAKE_FAILED = "its take at the step's end failed: the record could not be taken";
		const seen: { error: string; note: string; thrown: string; takes: readonly boolean[]; records: number; step: ReturnType<typeof latestStepOf> }[] = [];
		for (const ending of ['manifest', 'view', 'escaping', 'escaping-and-its-end', 'manifest-and-its-end'] as const) {
			const r = await verificationRejected();
			seam.review = chapterAnswering;
			historianBoundSet(); // ⭐ L17b2 (ruling 3) — the round’s Historian concludes, so D71’s re-run is offered after the stage.
			expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, `arrangement: the stage (${ending})`).toBeUndefined();
			const takes = seam.takes.length;
			const records = tacticRecords();
			// ⭑ The model writes its record; a case reading the workspace after the try makes the listing throw once the turn is done.
			seam.onTurn = async (text) => {
				await writesItsTacticRecord(r.u)(text);
				if (ending.startsWith('manifest')) seam.listThrows = 'a file was removed between the walk and its stat';
			};
			// ⭑ The try's take is refused, as a store refuses a batch: a note gathered first. A case whose end fails makes the last take throw.
			seam.takeAnswer = (stepEnded) => {
				if (!stepEnded) return { part: 'tactic-record', recorded: false, failure: REFUSED_TAKE };
				if (ending.endsWith('and-its-end')) throw new Error('the record could not be taken');
				return undefined;
			};
			if (ending === 'view') seam.viewThrows = 'the store refused the view';
			if (ending.startsWith('escaping')) seam.processRunsThrows = 'the process runs could not be read';

			const out = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' }).then(
				(p) => ({ error: p.error ?? '', note: p.tacticRecordNote ?? '', thrown: '' }),
				(e: unknown) => ({ error: '', note: '', thrown: e instanceof Error ? e.message : String(e) })
			);

			seam.listThrows = undefined;
			seam.viewThrows = undefined;
			seam.processRunsThrows = undefined;
			seam.onTurn = undefined;
			seam.takeAnswer = undefined;
			seen.push({ ...out, takes: seam.takes.slice(takes), records: tacticRecords() - records, step: latestStepOf(r.ids.verification) });
		}

		expect(seen.map((s) => s.takes), 'a step that ended this way ran no last take, or ran it twice').toEqual([
			[false, true],
			[false, true],
			[false, true],
			[false, true],
			[false, true]
		]);
		expect(seen.map((s) => s.records), 'the last take recorded no tactic record where it ran whole').toEqual([1, 1, 1, 0, 0]);
		expect(
			[seen[0]!.note.includes(REFUSED_TAKE), seen[1]!.note.includes(REFUSED_TAKE)],
			'the notes a step gathered are not said beside its failure before review'
		).toEqual([true, true]);
		expect(
			[seen[0]!.error.split(':')[0], seen[0]!.error.includes("the host could not read the unit's workspace after try 1"), seen[1]!.error.includes('the host could not record the files the unit changed after try 1')],
			'arrangement: each failed before its review where its case fails it'
		).toEqual(['The model invocation did not run to its review', true, true]);
		expect(
			[seen[2]!.thrown, seen[3]!.thrown, seen[4]!.thrown],
			'the exception that escaped is not the one thrown, or the end’s own failure is not named on it, or the end ran twice'
		).toEqual([
			// ⭐ RESTATED 2026-11-17 (the lead's rulings (a) and (c) on the review's third re-check): the step's end cannot throw — a take that throws is the
			// take's failure, said among the end's notes — and an exception that escapes a try goes on as the same value, the end's notes named on it. The
			// superseded expectation, struck: ~~'the process runs could not be read',~~ ~~"the process runs could not be read — and the step's end, run
			// before it went on, failed too: the record could not be taken",~~ ~~'the record could not be taken'~~ — the fifth case's, a handled failure
			// whose end's take threw, the take's throw going on in the failure's place.
			`the process runs could not be read — the step's end, run before it went on: The tactic record: ${REFUSED_TAKE}`,
			`the process runs could not be read — the step's end, run before it went on: The tactic record: ${REFUSED_TAKE} ${TAKE_FAILED}`,
			''
		]);
		// ⭐ RESTATED 2026-11-17 (the lead's ruling (a)): the fifth case — a handled failure whose end's take throws — is recorded with its own reason, its
		// step FAILED, and the take's failure among the notes beside it.
		expect(
			[seen[4]!.error, seen[4]!.step, seen[4]!.note.includes(TAKE_FAILED)],
			'a handled failure whose end’s take threw lost its own reason, left its step RUNNING, or did not say the take’s failure among its notes'
		).toEqual([
			"The model invocation did not run to its review: the host could not read the unit's workspace after try 1: a file was removed between the walk and its stat",
			{ stepState: 'FAILED', failed: ["the host could not read the unit's workspace after try 1: a file was removed between the walk and its stat"] },
			true
		]);
	// ⭐ L17b2 (§11, ruling 9) — its own bound: 5 cases, each an Undertaking rejected and a stage press with the Historian third (L17b2), then
	// D71's re-run — past the file's 60 s on a loaded machine (L17b2 facts §26.5: 20.9 s at B0, 58.7 s at part 4), its length, never its
	// assertions (REG-F-642’s class).
	}, 240_000);

	it('⛔ RED FIRST — the step’s end cannot throw: a take that throws at the step’s end is the take’s failure, said among the end’s notes, and the step goes on — a refusal in a try returns its refusal, and the ordinary way out reaches its completion (the lead’s ruling (a) on the review’s third re-check)', async () => {
		const REFUSED_TAKE = 'its record was refused: REJECTED: the store refused the batch';
		const TAKE_FAILED = "its take at the step's end failed: the record could not be taken";
		const seen: { outcome: string; note: string; step: ReturnType<typeof latestStepOf> }[] = [];
		for (const ending of ['refused', 'ordinary'] as const) {
			const r = await verificationRejected();
			seam.review = chapterAnswering;
			historianBoundSet(); // ⭐ L17b2 (ruling 3) — the round’s Historian concludes, so D71’s re-run is offered after the stage.
			expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, `arrangement: the stage (${ending})`).toBeUndefined();
			seam.onTurn = writesItsTacticRecord(r.u);
			// ⭑ The try's take is refused, as a store refuses a batch; the step's end takes it again, and that take throws, as a store that cannot be
			// written throws (package N's check: "the content store is read-only").
			seam.takeAnswer = (stepEnded) => {
				if (stepEnded) throw new Error('the record could not be taken');
				return { part: 'tactic-record', recorded: false, failure: REFUSED_TAKE };
			};
			if (ending === 'refused')
				seam.refuseBatch = (commands) =>
					commands.some((c) => c.commandType === 'RecordArtifact' && c.payload.artifactType === 'work-product') ? 'the store refused the work product' : undefined;

			const out = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' }).then(
				(p) => ({ outcome: p.advanced ?? (p.error ?? '').split(':')[0]!, note: p.tacticRecordNote ?? '' }),
				(e: unknown) => ({ outcome: `thrown: ${e instanceof Error ? e.message : String(e)}`, note: '' })
			);

			seam.refuseBatch = undefined;
			seam.onTurn = undefined;
			seam.takeAnswer = undefined;
			seen.push({ ...out, step: latestStepOf(r.ids.verification) });
		}

		expect(seen.map((s) => s.outcome), 'the step’s end threw: its take’s failure went on in the step’s outcome’s place').toEqual([
			'Recording the work product failed',
			'rejected-work-rerun'
		]);
		expect(seen.map((s) => s.note.includes(TAKE_FAILED)), 'the take’s failure is not said among the step’s end’s notes').toEqual([true, true]);
		expect(seen[1]!.step, 'the ordinary way out did not reach its completion').toEqual({ stepState: 'SUCCEEDED', failed: [] });
	});

	it('⛔ RED FIRST — the producer’s close is part of the step’s end: closed once, best-effort, whichever call closes it, its failure said among the end’s notes on every way the step ends — never in the step’s outcome’s place, never skipping the last take (the lead’s ruling (b) on the review’s third re-check)', async () => {
		const tacticRecords = () => listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.artifactType === 'tactic-record').length;
		const REFUSED_TAKE = 'its record was refused: REJECTED: the store refused the batch';
		const CLOSE = "The executor's session could not be closed: Failed to cleanup session resources";
		const seen: { outcome: string; close: string; takes: readonly boolean[]; records: number; disposes: number }[] = [];
		for (const ending of ['ordinary', 'refused', 'failed', 'escaping', 'closed'] as const) {
			const r = await verificationRejected();
			seam.review = chapterAnswering;
			historianBoundSet(); // ⭐ L17b2 (ruling 3) — the round’s Historian concludes, so D71’s re-run is offered after the stage.
			expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, `arrangement: the stage (${ending})`).toBeUndefined();
			const takes = seam.takes.length;
			const records = tacticRecords();
			const disposes = seam.disposes;
			// ⭑ The model writes its record; the try's take is refused, so the step's end must take it again. A case failing before the try's review makes
			// the listing throw once the turn is done.
			seam.onTurn = async (text) => {
				await writesItsTacticRecord(r.u)(text);
				if (ending === 'failed') seam.listThrows = 'a file was removed between the walk and its stat';
			};
			seam.takeAnswer = (stepEnded) => (stepEnded ? undefined : { part: 'tactic-record', recorded: false, failure: REFUSED_TAKE });
			// ⭑ Pi's close fails as its cleanup does (`pi-ai`, `session-resources.js`): an `AggregateError`. The control's close succeeds.
			if (ending !== 'closed')
				seam.disposeThrows = { error: new AggregateError([new Error('the bash process would not stop')], 'Failed to cleanup session resources') };
			if (ending === 'refused')
				seam.refuseBatch = (commands) =>
					commands.some((c) => c.commandType === 'RecordArtifact' && c.payload.artifactType === 'work-product') ? 'the store refused the work product' : undefined;
			const escaped = new Error('the process runs could not be read');
			if (ending === 'escaping') seam.processRunsThrows = { value: escaped };

			const out = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' }).then(
				(p) => ({ outcome: p.advanced ?? (p.error ?? '').split(':')[0]!, close: p.sessionCloseNote ?? '' }),
				(e: unknown) => ({ outcome: e === escaped ? 'the exception that escaped' : `another: ${String(e)}`, close: e instanceof Error ? e.message : '' })
			);

			seam.disposeThrows = undefined;
			seam.refuseBatch = undefined;
			seam.processRunsThrows = undefined;
			seam.listThrows = undefined;
			seam.onTurn = undefined;
			seam.takeAnswer = undefined;
			seen.push({ ...out, takes: seam.takes.slice(takes), records: tacticRecords() - records, disposes: seam.disposes - disposes });
		}

		expect(seen.map((s) => s.outcome), 'the close’s failure took the step’s outcome’s place').toEqual([
			'rejected-work-rerun',
			'Recording the work product failed',
			'The model invocation did not run to its review',
			'the exception that escaped',
			'rejected-work-rerun'
		]);
		expect(seen.map((s) => [s.takes.at(-1), s.records]), 'the close’s failure skipped the step’s last take').toEqual([
			[true, 1],
			[true, 1],
			[true, 1],
			[true, 1],
			[true, 1]
		]);
		expect(seen.map((s) => s.disposes), 'the producer’s session was not closed once').toEqual([1, 1, 1, 1, 1]);
		expect(
			seen.map((s) => s.close.includes(CLOSE)),
			'the close’s failure is not said among the step’s end’s notes, or a close that succeeded is said to have failed'
		).toEqual([true, true, true, true, false]);
		const page = readFileSync(new URL('../../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		expect(page, 'the page does not render the close’s note').toContain('data-testid="session-close-note">{form.sessionCloseNote}</p>');
	// ⭐ L17b2 (§11, ruling 9) — its own bound: 5 cases, each an Undertaking rejected and a stage press with the Historian third (L17b2), then
	// D71's re-run — past the file's 60 s on a loaded machine (L17b2 facts §26.5: 18.1 s at B0, 47.9 s at part 4), its length, never its
	// assertions (REG-F-642’s class).
	}, 240_000);

	it('⛔ RED FIRST — an exception that escapes a try goes on as the very value thrown: an Error whose message can be written carries the step’s end’s notes after its own message; any other value, and an Error whose message cannot be written, go on unchanged; a handled failure that then throws is given the end that already ran (the lead’s ruling (c) on the review’s third re-check)', async () => {
		const REFUSED_TAKE = 'its record was refused: REJECTED: the store refused the batch';
		const NOTES = ` — the step's end, run before it went on: The tactic record: ${REFUSED_TAKE}`;
		const writable = new Error('the process runs could not be read');
		const notAnError = { code: 'E_RUNS', reason: 'the process runs could not be read' };
		const frozen = Object.freeze(new Error('the process runs could not be read, the error frozen'));
		const domException = new DOMException('the process runs could not be read, a DOMException', 'InvalidStateError');
		const noNotes = new Error('the process runs could not be read, the step’s end with nothing to say');
		const afterItsEnd = new Error('the failure could not be recorded: the store is read-only');
		const cases = [
			['writable', writable],
			['notAnError', notAnError],
			['frozen', frozen],
			['domException', domException],
			['noNotes', noNotes],
			['afterItsEnd', afterItsEnd]
		] as const;
		const caught: unknown[] = [];
		const takes: (readonly boolean[])[] = [];
		for (const [kind, value] of cases) {
			const r = await verificationRejected();
			seam.review = chapterAnswering;
			// ⭑ The stage runs, so the re-run takes a tactic record, its try's take refused: a note for the end to name. ~~The control whose end has nothing to
			// say runs none, so its re-run is asked for no tactic record.~~ ⭐ L17b2 (ruling 3; D72’s “When”) — the way back is offered only once the round’s
			// stage has run and its Historian concluded, so every case runs it, ~~`if (kind !== 'noNotes') { … }`~~ the control too, its re-run then asked for
			// its tactic record. The control’s end still has nothing to say: its model writes the record and its try takes it, whole — the take comes before
			// the process runs are read, where the exception escapes — so the end has nothing left to take, and its close succeeds.
			historianBoundSet();
			expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, `arrangement: the stage (${kind})`).toBeUndefined();
			seam.onTurn = async (text) => {
				await writesItsTacticRecord(r.u)(text);
				if (kind === 'afterItsEnd') seam.listThrows = 'a file was removed between the walk and its stat';
			};
			if (kind !== 'noNotes') seam.takeAnswer = (stepEnded) => (stepEnded ? undefined : { part: 'tactic-record', recorded: false, failure: REFUSED_TAKE });
			// ⭑ An exception escapes the try where its process runs are read; or, the try's workspace unread, the failure's own record throws after the end ran.
			if (kind === 'afterItsEnd') seam.throwBatch = { when: (commands) => commands.some((c) => c.commandType === 'FailExecutionStep'), error: value };
			else seam.processRunsThrows = { value };
			const before = seam.takes.length;

			caught.push(
				await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' }).then(
					() => 'returned',
					(e: unknown) => e
				)
			);

			seam.processRunsThrows = undefined;
			seam.throwBatch = undefined;
			seam.listThrows = undefined;
			seam.onTurn = undefined;
			seam.takeAnswer = undefined;
			takes.push(seam.takes.slice(before));
		}

		for (const [i, [kind, value]] of cases.entries()) expect(caught[i], `the ${kind} value that escaped is not the one thrown`).toBe(value);
		expect(
			[writable.message, noNotes.message, afterItsEnd.message],
			'the step’s end’s notes are not named after the first message, or a step whose end said nothing had its message changed'
		).toEqual([
			`the process runs could not be read${NOTES}`,
			'the process runs could not be read, the step’s end with nothing to say',
			`the failure could not be recorded: the store is read-only${NOTES}`
		]);
		expect(
			[notAnError, frozen.message, domException.message],
			'a value that is not an Error, or an Error whose message cannot be written, was changed'
		).toStrictEqual([
			{ code: 'E_RUNS', reason: 'the process runs could not be read' },
			'the process runs could not be read, the error frozen',
			'the process runs could not be read, a DOMException'
		]);
		expect([takes[0], takes[5]], 'the step’s end did not run once, or ran again where it had run').toEqual([
			[false, true],
			[false, true]
		]);
		// ⭐ L17b2 — the control’s premise, held: its try took its record, so its end had none to take.
		expect(takes[4], 'arrangement: the control’s try did not take its record, so its end had a take to make').toEqual([false]);
	// ⭐ L17b2 (§11, ruling 9) — its own bound: 6 cases, each an Undertaking rejected and a stage press with the Historian third (L17b2), then
	// D71's re-run — past the file's 60 s on a loaded machine (L17b2 facts §26.5: 27.5 s at B0, 61.3 s at part 4), its length, never its
	// assertions (REG-F-642’s class).
	}, 240_000);

	it('⛔ RED FIRST — the try’s own take cannot throw: a take that throws in a try is the take’s failure, said among the notes, and the try goes on to its view — a content store that fails at the take and at the view is met where package N meets it, the step FAILED with the view’s own reason; the take, not on the record, is taken again at the step’s end (the lead’s ruling (g) on the review’s fourth re-check)', async () => {
		const tacticRecords = () => listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.artifactType === 'tactic-record').length;
		const STORE = 'the content store is read-only';
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		historianBoundSet(); // ⭐ L17b2 (ruling 3) — the round’s Historian concludes, so D71’s re-run is offered after the stage.
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, 'arrangement: the stage').toBeUndefined();
		const takes = seam.takes.length;
		const records = tacticRecords();
		seam.onTurn = writesItsTacticRecord(r.u);
		// ⭑ The content store fails at the try's take — its record's write throws, as package N's check makes the store throw — and then at the try's view;
		// the step's end's take is the product's own.
		seam.takeAnswer = (stepEnded) => {
			if (!stepEnded) throw new Error(STORE);
			return undefined;
		};
		seam.viewThrows = STORE;

		const out = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' }).then(
			(p) => ({ thrown: '', error: p.error ?? '', note: p.tacticRecordNote ?? '' }),
			(e: unknown) => ({ thrown: e instanceof Error ? e.message : String(e), error: '', note: '' })
		);

		expect(
			[out.thrown, out.error, latestStepOf(r.ids.verification), out.note.includes(`its take after try 1 failed: ${STORE}`), seam.takes.slice(takes), tacticRecords() - records],
			'a take that threw in its try left the step RUNNING, lost the view’s own reason, did not say the take’s failure, or was not taken again at the step’s end'
		).toEqual([
			'',
			`The model invocation did not run to its review: the host could not record the files the unit changed after try 1: ${STORE}`,
			{ stepState: 'FAILED', failed: [`the host could not record the files the unit changed after try 1: ${STORE}`] },
			true,
			[false, true],
			1
		]);
	});

	it('⛔ RED FIRST — describing a thrown value cannot throw: a value that cannot be described, thrown by the producer’s close — the finally’s backstop on the ordinary way out, or the end’s own close — or by the end’s take or the try’s own, and a revoked Proxy thrown from inside a try: the same value goes on, the end runs once and its take happens, and the notes say what they can (the lead’s ruling (h) on the review’s fourth re-check)', async () => {
		const tacticRecords = () => listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.artifactType === 'tactic-record').length;
		const REFUSED_TAKE = 'its record was refused: REJECTED: the store refused the batch';
		const UNDESCRIBED = 'a thrown value that cannot be described';
		/** What the test can say of a value that escaped, where the code under test could not: never a throw of its own. */
		const said = (e: unknown): string => {
			try {
				return e instanceof Error ? e.message : String(e);
			} catch {
				return '(a value the test cannot describe)';
			}
		};
		const seen: { outcome: string; notes: string; takes: readonly boolean[]; records: number; disposes: number }[] = [];
		for (const ending of ['close-backstop', 'close-in-the-end', 'take-in-the-end', 'take-in-the-try', 'revoked-proxy'] as const) {
			const r = await verificationRejected();
			seam.review = chapterAnswering;
			historianBoundSet(); // ⭐ L17b2 (ruling 3) — the round’s Historian concludes, so D71’s re-run is offered after the stage.
			expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, `arrangement: the stage (${ending})`).toBeUndefined();
			const takes = seam.takes.length;
			const records = tacticRecords();
			const disposes = seam.disposes;
			seam.onTurn = writesItsTacticRecord(r.u);
			// ⭑ The try's take is refused, as a store refuses a batch, so the step's end takes the record — save where a case makes the try's take throw a value
			// that cannot be described; another makes the end's take throw one, and two the producer's close (`Object.create(null)`: `String` throws on it).
			seam.takeAnswer = (stepEnded) => {
				if (!stepEnded && ending === 'take-in-the-try') throw Object.create(null);
				if (!stepEnded) return { part: 'tactic-record', recorded: false, failure: REFUSED_TAKE };
				if (ending === 'take-in-the-end') throw Object.create(null);
				return undefined;
			};
			if (ending === 'close-backstop' || ending === 'close-in-the-end') seam.disposeThrows = { error: Object.create(null) };
			// ⭑ An exception escapes the try where its process runs are read: an Error, the end's close then throwing; or a revoked Proxy, which throws as it is
			// inspected.
			const escaped = new Error('the process runs could not be read');
			const revoked = Proxy.revocable(new Error('the process runs could not be read, through a proxy'), {});
			revoked.revoke();
			if (ending === 'close-in-the-end') seam.processRunsThrows = { value: escaped };
			if (ending === 'revoked-proxy') seam.processRunsThrows = { value: revoked.proxy };

			const out = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' }).then(
				(p) => ({ outcome: p.advanced ?? `refused: ${p.error ?? ''}`, notes: `${p.tacticRecordNote ?? ''} | ${p.sessionCloseNote ?? ''}` }),
				(e: unknown) => ({
					outcome: e === escaped || e === revoked.proxy ? 'the value thrown' : `another: ${said(e)}`,
					notes: e === escaped ? escaped.message : ''
				})
			);

			seam.disposeThrows = undefined;
			seam.processRunsThrows = undefined;
			seam.onTurn = undefined;
			seam.takeAnswer = undefined;
			seen.push({ ...out, takes: seam.takes.slice(takes), records: tacticRecords() - records, disposes: seam.disposes - disposes });
		}

		expect(seen.map((s) => s.outcome), 'a value that cannot be described took the step’s outcome’s place, or the value thrown did not go on').toEqual([
			'rejected-work-rerun',
			'the value thrown',
			'rejected-work-rerun',
			'rejected-work-rerun',
			'the value thrown'
		]);
		expect(
			seen.map((s) => [s.takes, s.records, s.disposes]),
			'the step’s end did not run once, its take did not happen, or the producer’s session was not closed once'
		).toEqual([
			[[false, true], 1, 1],
			[[false, true], 1, 1],
			[[false, true], 0, 1],
			[[false, true], 1, 1],
			[[false, true], 1, 1]
		]);
		expect(
			[seen[0]!.notes, seen[1]!.notes, seen[2]!.notes, seen[3]!.notes],
			'the notes do not say what they can of a value that cannot be described'
		).toEqual([
			`${REFUSED_TAKE} | The executor's session could not be closed: ${UNDESCRIBED}`,
			`the process runs could not be read — the step's end, run before it went on: The tactic record: ${REFUSED_TAKE} The executor's session could not be closed: ${UNDESCRIBED}`,
			`${REFUSED_TAKE} its take at the step's end failed: ${UNDESCRIBED} | `,
			`its take after try 1 failed: ${UNDESCRIBED} | `
		]);
	// ⭐ L17b2 (§11, ruling 9) — its own bound: 5 cases, each an Undertaking rejected and a stage press with the Historian third (L17b2), then
	// D71's re-run — past the file's 60 s on a loaded machine (L17b2 facts §26.5: 16.5 s at B0, 48.6 s at part 4), its length, never its
	// assertions (REG-F-642’s class).
	}, 240_000);

	it('⛔ RED FIRST — package N’s two failures before a try’s review describe whatever value is thrown, through the one describer: a workspace whose listing, or a view whose record, throws a value that cannot be described FAILS THE STEP with its reason, never an escape (the lead’s ruling (k) on the review’s fifth re-check)', async () => {
		const UNDESCRIBED = 'a thrown value that cannot be described';
		const seen: { thrown: string; error: string; step: ReturnType<typeof latestStepOf> }[] = [];
		for (const failing of ['listing', 'view'] as const) {
			const r = await verificationRejected();
			// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~D71’s re-run pressed straight after the rejection~~: after the round’s stage, its Historian concluding
			// (`stageFirst`), its writer failing its check (`seam.review` unset). Its re-run is then asked for its tactic record and writes none, so the step’s
			// end says so beside the failure (`tacticRecordNote`), never in the reason this test pins.
			await stageFirst(r.u, r.ids.verification);
			// ⭑ Once the turn is done the listing throws `Object.create(null)`, or the try's view's record does, where package N's check makes each throw an Error.
			seam.onTurn = async () => {
				if (failing === 'listing') seam.listThrows = { value: Object.create(null) };
			};
			if (failing === 'view') seam.viewThrows = { value: Object.create(null) };

			const out = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the reviews’ findings.' }).then(
				(p) => ({ thrown: '', error: p.error ?? '' }),
				(e: unknown) => ({ thrown: saidOf(e), error: '' })
			);

			seam.listThrows = undefined;
			seam.viewThrows = undefined;
			seam.onTurn = undefined;
			seen.push({ ...out, step: latestStepOf(r.ids.verification) });
		}

		expect(seen, 'a value that cannot be described escaped package N’s catch, left its step RUNNING, or was said wrongly').toEqual([
			{
				thrown: '',
				error: `The model invocation did not run to its review: the host could not read the unit's workspace after try 1: ${UNDESCRIBED}`,
				step: { stepState: 'FAILED', failed: [`the host could not read the unit's workspace after try 1: ${UNDESCRIBED}`] }
			},
			{
				thrown: '',
				error: `The model invocation did not run to its review: the host could not record the files the unit changed after try 1: ${UNDESCRIBED}`,
				step: { stepState: 'FAILED', failed: [`the host could not record the files the unit changed after try 1: ${UNDESCRIBED}`] }
			}
		]);
	});
});

describe('⭐⭐ L17b1 (D77, reading 16) — each successor’s first turn, and the faulty unit’s successor derived from the record', () => {
	it('⛔ RED FIRST — the faulty unit’s successor: the instruction, then the narrative, the round’s failed criteria and the request for its tactic record; each other successor: the narrative and the line naming the replaced unit and the Decision', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		// ⭐ L17b2 (ruling 3) — the Historian’s time bound set, so the round’s Historian concludes and the send-back is offered after the stage; the writer
		// runs: this promise is each successor’s turn, the narrative in it.
		historianBoundSet();
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, 'arrangement: the stage').toBeUndefined();
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		const decisionId = listByType(getEngine(), 'DECISION').find((d) => d.state.selectedOption === 'REPLACE_REACHED_WORK')!.id;
		const source2 = currentOf(r.u, 'Source').id;
		seam.onTurn = writesItsTacticRecord(r.u);
		let turns = seam.turns.length;

		expect((await press(r.u, 'beginExecute', { pwuId: source2 })).error, 'the new Source did not run').toBeUndefined();

		const faulty = seam.turns[turns] ?? '';
		const path = tacticRecordPath('Source', source2);
		const at = [
			FEEDBACK_HEADING,
			'The loop so far',
			'The criteria the review that rejected the work found not met, each with its rationale:',
			'The standard-input mode exits 1: the reader Source wrote cannot read a pipe.',
			'A documented usage does not work.',
			tacticRecordRequest(path)
		].map((part) => faulty.indexOf(part));
		expect(at.every((i) => i >= 0) && at.every((i, k) => k === 0 || i > at[k - 1]!), `the faulty successor’s parts are not in their order: ${JSON.stringify(at)}`).toBe(true);
		expect(faulty.indexOf(FEEDBACK_HEADING) > faulty.indexOf('Write the'), 'the feedback does not follow the instruction').toBe(true);
		expect(listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.artifactType === 'tactic-record').length, 'the faulty successor’s record is not taken').toBe(1);
		// ⭐ L17b2 (D87, D77; ruling 19; §7 Q2) — and, the round’s Historian concluded, its judgment after the round’s failed criteria and just before the
		// request (§8.3’s words; no diagnosis and no step-back here, the Hypothesizer not run). Soft, so the checks after it are observed at HEAD.
		expect.soft(faulty.includes(`\n\n${cleanJudgmentOf(r.ids.verification)}\n\n${tacticRecordRequest(path)}`), 'the faulty successor’s turn does not carry the Historian’s judgment just before the request').toBe(true);

		for (const action of ['recordAssurance', 'markSatisfied'] as const)
			expect((await press(r.u, action, { pwuId: source2 })).error, `arrangement: ${action} on the new Source`).toBeUndefined();
		turns = seam.turns.length;
		expect((await press(r.u, 'beginExecute', { pwuId: currentOf(r.u, 'Tests').id })).error, 'the new Tests did not run').toBeUndefined();

		const other = seam.turns[turns] ?? '';
		expect(other, 'the other successor’s turn does not carry the narrative').toContain('The loop so far');
		expect(other, 'the other successor’s turn does not name the replaced unit and the Decision').toContain(
			`This unit is redone because a unit its work used was replaced: "Source" (${r.ids.source}), under the person’s Decision ${decisionId}.`
		);
		expect(other, 'another successor was asked for a tactic record').not.toContain('Your tactic record');
		// ⭐ L17b2 (D87; ruling 19) — and is given no Historian’s judgment: the faulty unit’s successor alone carries it (group B’s third test, on this turn).
		expect.soft(other.includes(JUDGMENT_HEADING), 'another successor was given the Historian’s judgment').toBe(false);
	});

	it('⛔ RED FIRST — ~~with no stage run~~ ⭐ after a stage whose chapter failed its check, the faulty unit’s successor still carries the round’s failed criteria and the request, and ~~no narrative~~ ⭐ no narrative but the line naming that chapter', async () => {
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back with no stage run~~: the way back is offered only once the round’s stage has run and its
		// Historian concluded, so "no stage run" is no path the product takes now; this title, which the ledger quotes (M81, M95), ~~is kept as it was and its
		// premise struck here~~ ⭐ is restated in place at Stage 3, with the two entries' predictions (the lead's §11 (3)). The nearest path that is: the stage run
		// with its writer failing its check (`seam.review` unset), so it leaves no narrative
		// statement — the chapter named as failing, its statements left out — and, the Hypothesizer not run, no diagnosis and no step-back.
		const chapter = (await stageFirst(r.u, r.ids.verification)).find((p) => p.part === 'narrative-chapter');
		expect(chapter?.status, 'arrangement: the stage ran, its chapter failing its check').toBe('failing');
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		const turns = seam.turns.length;

		expect((await press(r.u, 'beginExecute', { pwuId: currentOf(r.u, 'Source').id })).error, 'the new Source did not run').toBeUndefined();

		const turn = seam.turns[turns] ?? '';
		// ⭐ L17b2 (ruling 3) — ~~`false`~~ for 'The loop so far': the stage ran, its chapter failing, and a turn names a chapter that failed its check under
		// the narrative’s heading (`successorFeedback`) — so the heading is there, and the narrative is that one line, nothing more (the check after this one).
		expect([turn.includes(FEEDBACK_HEADING), turn.includes('The standard-input mode exits 1'), turn.includes('Your tactic record'), turn.includes('The loop so far')], 'the parts recorded are not the ones carried').toEqual([
			true,
			true,
			true,
			true
		]);
		// ⭐ L17b2 — the old promise’s "no narrative", as it holds now: the narrative holds only what the record holds — the failing chapter named, its
		// statements left out — and the round’s failed criteria follow it.
		expect
			.soft(turn, 'the narrative holds more than the record: the chapter that failed its check is not named alone, its statements left out')
			.toContain(
				`The loop so far — the narrative memory of this Undertaking, chapter by chapter, each statement with the records it rests on:\nChapter ${chapter?.artifactId ?? '(none)'} failed its check, so its statements are left out: judge from the records.\n\nThe criteria the review that rejected the work found not met, each with its rationale:`
			);
		// ⭐ L17b2 (D87, D77; ruling 19; §7 Q2) — and, the round’s Historian concluded, its judgment just before the request (§8.3’s words).
		expect
			.soft(turn, 'the faulty successor’s turn does not carry the Historian’s judgment just before the request')
			.toContain(`\n\n${cleanJudgmentOf(r.ids.verification)}\n\n${tacticRecordRequest(tacticRecordPath('Source', currentOf(r.u, 'Source').id))}`);
		// ⭑ The model wrote no record: at the step's end that is a finding, recorded, and the step went on.
		const findings = listByType(getEngine(), 'ARTIFACT').filter((a) => a.state.artifactType === 'tactic-record-finding');
		expect(findings.length, 'a record never written is not a finding, recorded').toBe(1);
		expect(await getArtifactStore().get(String(findings[0]!.state.storageKey)), 'the finding does not say no record was written').toContain(
			'no tactic record was written at'
		);
	});

	it('⭑ CONTROL — a unit that replaces none starts with its instruction alone, byte for byte as before', async () => {
		const r = await verificationRejected();
		expect(seam.turns.every((t) => !t.includes(FEEDBACK_HEADING)), 'a unit that replaces none was given feedback').toBe(true);
		expect(successorRoundOf(getEngine(), r.ids.source), 'a unit that replaces none has a round').toBeUndefined();
	});

	it('⛔ RED FIRST — the derivation names the unit the act was pressed for: a target that is a reached composite’s child, at the head of a chain of producers (Source)', async () => {
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset): this promise is the derivation, read from the act’s Decision alone.
		await stageFirst(r.u, r.ids.verification);
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		const decisionId = listByType(getEngine(), 'DECISION').find((d) => d.state.selectedOption === 'REPLACE_REACHED_WORK')!.id;
		const source2 = currentOf(r.u, 'Source').id;

		for (const title of ['Source', 'Tests', 'Build', 'Verification']) {
			const round = successorRoundOf(getEngine(), currentOf(r.u, title).id);
			expect(
				[round?.faultyId, round?.decisionId, round?.rejectedUnitId, round?.roundId, round?.faultyPredecessor?.id],
				`${title}’s successor does not derive the faulty unit as Source’s successor`
			).toEqual([source2, decisionId, r.ids.verification, r.verdicts[0]!.assessmentId, r.ids.source]);
		}
	});

	it('⛔ RED FIRST — the derivation names the unit the act was pressed for: a composite target (Build)', async () => {
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset): this promise is the derivation, read from the act’s Decision alone.
		await stageFirst(r.u, r.ids.verification);
		expect((await press(r.u, 'sendWorkBack', { pwuId: r.ids.verification, targetId: r.ids.build, rationale: TYPED })).error, 'arrangement: the act').toBeUndefined();
		const build2 = currentOf(r.u, 'Build').id;

		for (const title of ['Build', 'Verification'])
			expect(successorRoundOf(getEngine(), currentOf(r.u, title).id)?.faultyId, `${title}’s successor does not derive Build’s`).toBe(build2);
	});
});

// ⭐ RESTATED 2026-11-17 (`JAN-EXEC` Phase 7, package L17b3 — design D89): ~~'… each step’s session is kept, reopened and forked'~~ — no step forks since
// D89: a replacement's session is a new one, as any unit's first step's.
describe('⭐⭐ L17b1 (D85; REG-D-169) — through the page: with a durable store and Pi, each step’s session is kept and reopened ~~and forked~~ ⭐ — a replacement’s new, as any unit’s (D89)', () => {
	/** A serving store's sessions root for one case, and Pi selected (its producer still the harness's scripted one, which writes no file). */
	const durableOnPi = (): string => {
		const root = join(TMP, `sessions-${++tmpCase}`, 'demo.sqlite.sessions');
		seam.sessionsRoot = root;
		vi.stubEnv('JPWB_EXECUTOR', 'pi');
		vi.stubEnv('JPWB_EXECUTOR_MODEL', 'faux/model');
		return root;
	};
	/**
	 * A session file in `folder`, as Pi writes one: its header and one turn. ⭐ AMENDED IN FORM AT STAGE 2 (package L17b3, design D91; `l17b3-facts.md`
	 * §12): the turn's text may be given (`turnText`, `'Write the work.'` where it is not, as before) — D91 finds the reviewed try in a reopened file by
	 * its turn's text, so a case about a file holding the unit's reviewed try writes that try's own turn, as Pi would have.
	 */
	const sessionFileIn = (folder: string, name = '2026-11-16T00-00-00-000Z_s.jsonl', turnText = 'Write the work.'): string => {
		mkdirSync(folder, { recursive: true });
		const file = join(folder, name);
		const header = { type: 'session', version: 3, id: 's', timestamp: '2026-11-16T00:00:00.000Z', cwd: TMP };
		const turn = { type: 'message', id: 'u1', parentId: null, timestamp: '2026-11-16T00:00:01.000Z', message: { role: 'user', content: [{ type: 'text', text: turnText }], timestamp: 1 } };
		// ⭐ The review's defect 8 — and its answer, as an earlier step that returned a work product left it (`stopReason` "stop").
		const answer = { type: 'message', id: 'a1', parentId: 'u1', timestamp: '2026-11-16T00:00:02.000Z', message: { role: 'assistant', content: [{ type: 'text', text: 'The work.' }], stopReason: 'stop', timestamp: 2 } };
		writeFileSync(file, `${JSON.stringify(header)}\n${JSON.stringify(turn)}\n${JSON.stringify(answer)}\n`);
		return file;
	};
	/** ⭐ The review's defects 1 and 8 — what that file holds, as the place carries it: its answer, no findings, no feedback. */
	const HOLDS_AN_ANSWER = { returnedAnswer: true, ownFindings: false, crossUnitFeedback: false } as const;
	const purposesOf = (pwuId: string): string[] =>
		listByType(getEngine(), 'EXECUTION_PLAN')
			.filter((p) => p.state.workUnitId === pwuId)
			.flatMap((p) => ((p.state.steps as { purpose?: unknown }[] | undefined) ?? []).map((s) => String(s.purpose ?? '')));

	it('⛔ RED FIRST — a unit’s first step opens a NEW file in its folder; D71’s re-run in place reopens the one it finds there, its plan’s purpose and its first turn saying so', async () => {
		const root = durableOnPi();
		const r = await verificationRejected();
		const spec = r.ids.spec;
		expect(seam.places[0], 'the first step’s session is not a new file in its folder').toEqual({
			kind: 'DURABLE',
			folder: sessionFolderOf(root, 'executor', spec),
			opening: { kind: 'NEW' }
		});
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~D71’s re-run pressed straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset): this promise is the session’s place, not the narrative. On Pi, over the page’s
		// in-memory shared workspace, the Hypothesizer is not run, so the stage opens no producer and sends no turn: the places and turns below are the
		// re-run’s own. Its feedback comes after its findings, so the sentences this test pins do not move.
		await stageFirst(r.u, r.ids.verification);
		const folder = sessionFolderOf(root, 'executor', r.ids.verification);
		// ⭐ RESTATED IN FORM AT STAGE 2 (package L17b3, design D91): ~~`sessionFileIn(folder)`~~, a file whose one turn is `'Write the work.'` — under D91 a
		// reopened file whose user entries hold no turn equal to the reviewed try's cannot show that it holds the reviewed answer, so the work is sent
		// again and the held sentence says so (that case is D91's own test, beside). The promise kept: a file holding the unit's reviewed try, its answer
		// one Pi replays — its turn the reviewed try's own, as Pi writes it — is reopened, and its first turn says what it holds.
		const reviewedTurn = seam.turns.filter((t) => t.startsWith('Write the Verification.')).at(-1) ?? '(no turn of Verification was sent)';
		const file = sessionFileIn(folder, undefined, reviewedTurn);
		const places = seam.places.length;
		const turns = seam.turns.length;

		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error, 'the re-run did not run').toBeUndefined();

		expect(seam.places[places], 'the re-run did not reopen the unit’s one file').toEqual({
			kind: 'DURABLE',
			folder,
			// ⭐ RESTATED for the review's defects 1 and 8: the place carries what the file holds, read from it.
			opening: { kind: 'REOPEN', file, held: HOLDS_AN_ANSWER }
		});
		expect(purposesOf(r.ids.verification).filter((p) => p.startsWith('Re-attempt the work in its continued session')), 'the purpose does not say the session is continued').toHaveLength(1);
		const turn = seam.turns[turns] ?? '';
		expect(turn, 'the reopened session’s turn does not say what it holds').toContain(
			'This session holds that attempt: the turns above are your earlier work on this unit, with the work product you returned and your rationale.'
		);
		expect(turn, 'the reopened session’s turn says it is fresh').not.toContain('This is a fresh session');
	});

	// ⭐⭐ RESTATED 2026-11-17 (`JAN-EXEC` Phase 7, package L17b3 — design D89, `REG-D-173`): ~~'⛔ RED FIRST — a replacement’s first step forks its
	// predecessor’s file, its first turn saying whose conversation it holds; a predecessor with none starts new, and that is recorded for the run report'~~,
	// its places ~~`opening: { kind: 'FORK', from, predecessorId: r.ids.source, heldFindings: false, returnedAnswer: true }`~~ (~~'the new Source did not
	// fork its predecessor’s file'~~) and ~~`opening: { kind: 'NEW', predecessorWithoutSession: r.ids.tests }`~~ (~~'a successor whose predecessor left no
	// file did not start new, saying so'~~), its turn's words ~~`This session holds the conversation of the unit this one replaces, "Source" (…)`~~ (~~'the
	// forked turn does not say whose conversation it holds'~~), and its note ~~`expect(await getArtifactStore().resolveName(predecessorWithoutSessionNameOf(
	// 'tnt-local', tests2)), 'no note is recorded for the run report').toBeDefined()`~~ — nothing forks since D89: a replacement's first step opens a new
	// file of its own, whatever its predecessor left, its predecessor's file left byte for byte, and its first turn says the record of the unit it replaces
	// is in reach; nothing is noted, since every replacement begins so. The promise kept: a replacement's first step has a session in its own folder, and
	// its first turn names the unit it replaces.
	it('⛔ RED FIRST — a replacement’s first step opens a NEW file of its own, its predecessor’s left byte for byte, its first turn saying the record of the unit it replaces is in reach; one whose predecessor left no file opens one too, and nothing is noted (D89)', async () => {
		const root = durableOnPi();
		const r = await verificationRejected();
		const from = sessionFileIn(sessionFolderOf(root, 'executor', r.ids.source));
		const before = readFileSync(from, 'utf8');
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check: this promise is the replacement’s session, not the narrative. On Pi, over the page’s in-memory shared
		// workspace, the stage opens no producer, so the places below are the steps’ own.
		await stageFirst(r.u, r.ids.verification);
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		const source2 = currentOf(r.u, 'Source').id;
		let places = seam.places.length;
		const turns = seam.turns.length;

		expect((await press(r.u, 'beginExecute', { pwuId: source2 })).error, 'the new Source did not run').toBeUndefined();

		expect(seam.places[places], 'the new Source did not open a new file of its own').toEqual({
			kind: 'DURABLE',
			folder: sessionFolderOf(root, 'executor', source2),
			opening: { kind: 'NEW' }
		});
		expect(readFileSync(from, 'utf8'), 'the predecessor’s file was changed').toBe(before);
		expect(seam.turns[turns] ?? '', 'the new Source’s first turn does not say the record of the unit it replaces is in reach').toContain(
			`The unit this one replaces, "Source" (${r.ids.source}), was worked on before, and its conversation is on the record.`
		);
		for (const action of ['recordAssurance', 'markSatisfied'] as const)
			expect((await press(r.u, action, { pwuId: source2 })).error, `arrangement: ${action} on the new Source`).toBeUndefined();
		const tests2 = currentOf(r.u, 'Tests').id;
		places = seam.places.length;

		expect((await press(r.u, 'beginExecute', { pwuId: tests2 })).error, 'the new Tests did not run').toBeUndefined();

		expect(seam.places[places], 'a successor whose predecessor left no file did not open a new file of its own').toEqual({
			kind: 'DURABLE',
			folder: sessionFolderOf(root, 'executor', tests2),
			opening: { kind: 'NEW' }
		});
		// ⭑ The note's name as package L17b1 bound it (`predecessorWithoutSessionNameOf`, gone with the fork), restated: nothing is bound to it now.
		expect(await getArtifactStore().resolveName(`tnt-local/executor-session/${tests2}/predecessor-without-session`), 'a note was recorded for a missing fork').toBeUndefined();
	});

	it('⛔ RED FIRST — two session files in a unit’s folder refuse its start before anything is dispatched, naming the folder', async () => {
		const root = durableOnPi();
		const u = await instantiated(TYPES());
		const spec = u.unitOf('Specification').id;
		const folder = sessionFolderOf(root, 'executor', spec);
		sessionFileIn(folder, 'a.jsonl');
		sessionFileIn(folder, 'b.jsonl');
		const events = getEngine().readAllEvents().length;

		const started = await press(u, 'beginExecute', { pwuId: spec });

		expect(started.error ?? '', 'two files did not refuse the start, naming the folder').toContain(`the session folder ${folder} holds 2 session files`);
		expect(getEngine().readAllEvents().length, 'the refused start dispatched something').toBe(events);
	});

	// ⭐⭐ RESTATED 2026-11-17 (`JAN-EXEC` Phase 7, package L17b3 — design D89): ~~'⛔ RED FIRST — a later try on a forked session is handed what its session
	// held when the step began, and its first turn’s feedback, which it declares (the review’s defect 1)'~~, its expectation ~~`[undefined, 'PREDECESSOR',
	// r.ids.source, true]`~~ (~~'the later try is not handed what its forked session holds'~~) — a replacement's session is a new one since D89, holding
	// nothing when its step begins; what puts another unit's work in reach is the record's tool, on every turn of that session. The promise kept: a later
	// try is handed what its session held when the step began, and its first turn's feedback; and now the record its session's tool reads, its sentence
	// said on the first turn alone.
	it('⛔ RED FIRST — a later try on a replacement’s session is handed what its session held when the step began — ~~a fork~~ ⭐ nothing — and its first turn’s feedback, ⭐ and the record its session’s tool reads, which it declares (the review’s defect 1; D89)', async () => {
		const root = durableOnPi();
		const r = await verificationRejected();
		sessionFileIn(sessionFolderOf(root, 'executor', r.ids.source));
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset until the floor’s refusal below): this promise is what a later try is handed.
		await stageFirst(r.u, r.ids.verification);
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		// ⭑ The floor refuses the first try's work product with a finding, so the producer is asked again (package N's arrangement).
		let refusedOnce = false;
		seam.review = (prompt) => {
			if (!prompt.includes('The WORK PRODUCT to review') || refusedOnce) return undefined;
			refusedOnce = true;
			const ids = [...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map((m) => m[1]!);
			return JSON.stringify({
				findings: ids.map((id, i) =>
					i === 0 ? { criterionId: id, failed: true, statement: 'The reader cannot read a pipe.', severity: 'BLOCKING' } : { criterionId: id, failed: false, statement: 'met' }
				),
				recommendation: 'REJECTED',
				residualUncertainty: []
			});
		};
		const inputs = seam.stepInputs.length;

		expect((await press(r.u, 'beginExecute', { pwuId: currentOf(r.u, 'Source').id })).error, 'the new Source did not run').toBeUndefined();

		const tries = seam.stepInputs.slice(inputs) as {
			readonly stillHeld?: { readonly holds: { readonly kind: string; readonly unitId?: string }; readonly feedback?: { readonly crossUnit: boolean } };
			readonly earlierAttempt?: { readonly sentence?: string; readonly toolMinted: boolean; readonly holds: { readonly answer: boolean; readonly findings: boolean } };
		}[];
		expect(tries.length, 'arrangement: the floor’s finding sent no second try').toBe(2);
		expect(
			[tries[0]?.stillHeld, tries[1]?.stillHeld?.holds.kind, tries[1]?.stillHeld?.feedback?.crossUnit],
			'the later try is not handed what its session held when the step began and its first turn’s feedback'
		).toEqual([undefined, 'NOTHING', true]);
		expect(
			[
				tries[0]?.earlierAttempt?.toolMinted,
				typeof tries[0]?.earlierAttempt?.sentence,
				tries[1]?.earlierAttempt?.toolMinted,
				tries[1]?.earlierAttempt?.sentence,
				tries[1]?.earlierAttempt?.holds.answer
			],
			'a try of the replacement is not handed the record its session’s tool reads, the sentence on its first try alone'
		).toEqual([true, 'string', true, undefined, true]);
	});

	it('⛔ RED FIRST — the session place’s refusal describes whatever value is thrown, through the one describer: a sessions root that throws a value that cannot be described refuses the re-run, said, never an escape (the lead’s ruling (k) on the review’s fifth re-check)', async () => {
		durableOnPi();
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~D71’s re-run pressed straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check — pressed BEFORE the sessions root is made to throw, since the stage’s press asks for it too.
		await stageFirst(r.u, r.ids.verification);
		seam.sessionsRootThrows = { value: Object.create(null) };

		const out = await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it.' }).then(
			(p) => ({ thrown: '', error: p.error ?? '' }),
			(e: unknown) => ({ thrown: saidOf(e), error: '' })
		);
		seam.sessionsRootThrows = undefined;

		expect(out, 'the session place’s refusal threw, or was said wrongly').toEqual({
			thrown: '',
			error: 'Re-running the work its declared reviews rejected refused: a thrown value that cannot be described'
		});
	});

	it('⭑ CONTROL — with no durable store, or an executor that is not Pi, every step is held in memory, as before', async () => {
		const r = await verificationRejected();
		expect(seam.places.length > 0 && seam.places.every((p) => JSON.stringify(p) === JSON.stringify({ kind: 'IN_MEMORY' })), 'a step with no durable store was not held in memory').toBe(true);
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~D71’s re-run pressed straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check. The stand-in’s stage opens no producer, so the places below are the re-run’s own.
		await stageFirst(r.u, r.ids.verification);
		seam.sessionsRoot = join(TMP, `sessions-${++tmpCase}`, 'demo.sqlite.sessions');
		const places = seam.places.length;
		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it.' })).error, 'arrangement: the re-run').toBeUndefined();
		expect(seam.places.slice(places), 'a stand-in’s step was given a session file').toEqual([{ kind: 'IN_MEMORY' }]);
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — designs D89, D90 and D91, through the page ───────────────────────────────────────────────────────────────

/** ⭐ L17b3 (D89) — the context policy the binding of each of the unit's steps names, in the order its plans were made (a step names its binding). */
const bindingPoliciesOf = (pwuId: string): string[] =>
	listByType(getEngine(), 'EXECUTION_PLAN')
		.filter((p) => p.state.workUnitId === pwuId)
		.flatMap((p) => ((p.state.steps as { runtimeBindingId?: unknown }[] | undefined) ?? []).map((s) => s.runtimeBindingId))
		.filter((id): id is string => typeof id === 'string')
		.map((id) => String(getObject(getEngine(), id)?.contextAssemblyPolicyId ?? ''));

describe('⭐⭐ L17b3 (D89; REG-D-173) — through the page: the binding’s policy, the record’s sentence, and the record the roles are given', () => {
	// ⭐ L17b2 (ruling 3) — the title’s last clause, ~~"where the round’s stage ran; ctx-default for that re-run where it did not"~~, struck in place (no ledger
	// entry quotes the title): D71’s re-run follows the round’s stage now, always, and so always carries the loop’s feedback.
	it('⛔ RED FIRST — the page names each step’s context policy: ctx-default for a step outside the loop; ctx-default-loop for a replacement’s, and for D71’s re-run in place, which follows the round’s stage ~~where the round’s stage ran; ctx-default for that re-run where it did not~~ (REG-D-173 (2))', async () => {
		const sent = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset): the binding’s rule, not the narrative, is this promise. A stage makes no plan, so
		// each unit’s bindings below are its steps’ own.
		await stageFirst(sent.u, sent.ids.verification);
		expect((await sendBackToSource(sent)).error, 'arrangement: the act').toBeUndefined();
		const source2 = currentOf(sent.u, 'Source').id;
		expect((await press(sent.u, 'beginExecute', { pwuId: source2 })).error, 'arrangement: the new Source ran').toBeUndefined();
		const staged = await verificationRejected();
		seam.review = chapterAnswering;
		historianBoundSet(); // ⭐ L17b2 (ruling 3) — the round’s Historian concludes, so D71’s re-run is offered after the stage.
		expect((await press(staged.u, 'runAssuranceStage', { pwuId: staged.ids.verification })).error, 'arrangement: the stage').toBeUndefined();
		seam.onTurn = writesItsTacticRecord(staged.u);
		expect((await press(staged.u, 'rerunRejectedWork', { pwuId: staged.ids.verification, rationale: 'Re-run it.' })).error, 'arrangement: the re-run after the stage').toBeUndefined();
		seam.onTurn = undefined;
		const plain = await verificationRejected();
		// ⭐ L17b2 — ~~D71’s re-run with no stage, bound to ctx-default~~ (~~'arrangement: the re-run with no stage'~~, a message no ledger entry quotes): no
		// such re-run is offered now, and none can carry no feedback, since every stage records its chapter and a re-run after one carries it
		// (`feedbackForRerun`). The nearest case that is: the stage that records the least — its writer failing its check, the Hypothesizer not run — whose
		// re-run carries the failing chapter’s line alone (and, after L17b2, the Historian’s judgment), and is bound to the loop’s policy all the same.
		seam.review = undefined;
		await stageFirst(plain.u, plain.ids.verification);
		expect((await press(plain.u, 'rerunRejectedWork', { pwuId: plain.ids.verification, rationale: 'Re-run it.' })).error, 'arrangement: the re-run after a stage whose writer failed').toBeUndefined();

		// ⭐ L17b2 — ~~`['ctx-default', 'ctx-default']`~~ for `plain`, last: its re-run, after the stage, carries the loop’s feedback.
		expect(
			[
				bindingPoliciesOf(sent.ids.spec),
				bindingPoliciesOf(sent.ids.verification),
				bindingPoliciesOf(source2),
				bindingPoliciesOf(staged.ids.verification),
				bindingPoliciesOf(plain.ids.verification)
			],
			'a step is bound to a policy its kind does not call for'
		).toEqual([['ctx-default'], ['ctx-default'], ['ctx-default-loop'], ['ctx-default', 'ctx-default-loop'], ['ctx-default', 'ctx-default-loop']]);
	});

	it('⛔ RED FIRST — a replacement’s first turn ends with the record’s sentence, naming the unit it replaces, its step granted the record’s capability and handed the record; a unit that is not a replacement is given neither (D89)', async () => {
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset): this promise is the record’s sentence and grant. The stand-in’s stage opens no
		// producer, so the first context below is still the Specification’s first step’s, and the feedback sits before the sentence, which still ends the turn.
		await stageFirst(r.u, r.ids.verification);
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		const source2 = currentOf(r.u, 'Source').id;
		const contexts = seam.contexts.length;
		const turns = seam.turns.length;

		expect((await press(r.u, 'beginExecute', { pwuId: source2 })).error, 'the new Source did not run').toBeUndefined();

		const SENTENCE =
			`The unit this one replaces, "Source" (${r.ids.source}), was worked on before, and its conversation is on the record. You can read it with the read_earlier_attempt tool. ` +
			'The feedback above says what that work got wrong; read the record only if you need more detail than the feedback gives — it shows what was tried and failed, ' +
			'so that you do not try it again, unless something material has changed that would let it succeed now.';
		expect((seam.turns[turns] ?? '').endsWith(`\n\n${SENTENCE}`), 'the replacement’s first turn does not end with the record’s sentence').toBe(true);
		const opened = (i: number) => seam.contexts[i] as { readonly grantedCapabilities?: readonly string[]; readonly earlierAttempt?: { readonly units?: readonly { readonly unitId: string }[] } };
		expect(
			[opened(contexts).grantedCapabilities?.includes('earlier-attempt-record'), opened(contexts).earlierAttempt?.units?.map((x) => x.unitId)],
			'the replacement’s step was not granted the record’s capability, or not handed the record of the unit it replaces'
		).toEqual([true, [r.ids.source]]);
		expect(
			[opened(0).grantedCapabilities?.includes('earlier-attempt-record'), opened(0).earlierAttempt],
			'a unit that is not a replacement was granted the record’s capability or handed a record'
		).toEqual([false, undefined]);
	});

	// ⭐⭐ The lead's ruling §10.1 (4) — L17-01 THROUGH THE PAGE: a replaced unit that left NO executor exchange. A try refused before its exchange is
	// captured leaves none — the step's own refusals before its render (`run-model-step.ts`: the binding's, `stepCapabilityRefusal`; the plan's,
	// `prepareModelInvocation` not ready; a throw and a turn with no answer each record one), stood in for at the step's seam (`seam.refuseStepOf`) —
	// and the reach takes a started unit in whatever state (D72): Docs, started and refused, reached by the work sent back to the Specification.
	it('⛔ RED FIRST — a replacement whose line left no record, through the page: its first turn ends with the no-record sentence, it is given no tool, and its step is handed no pair of the record (D89; the review’s L17-01; §10.1 (4))', async () => {
		const u = await instantiated(TYPES());
		await acceptAll(u, ['Specification', 'Source', 'Tests', 'Lint', 'Build']);
		const docs = u.unitOf('Docs').id;
		seam.refuseStepOf = (pwuId) => (pwuId === docs ? 'a try refused before its render (arrangement)' : undefined);
		const refused = await press(u, 'beginExecute', { pwuId: docs });
		seam.refuseStepOf = undefined;
		expect(refused.error ?? '', 'arrangement: Docs started, its only try refused').toContain('a try refused before its render (arrangement)');
		expect(listByType(getEngine(), 'MODEL_EXCHANGE').filter((x) => x.state.subjectObjectId === docs).length, 'arrangement: Docs left no exchange').toBe(0);
		const verification = u.unitOf('Verification').id;
		expect((await press(u, 'beginExecute', { pwuId: verification })).error, 'arrangement: Verification ran').toBeUndefined();
		const cov = policyOf(COVERAGE).criteria.map((c) => c.id);
		seam.answer = (policyId) =>
			policyId === COVERAGE ? answerOf(COVERAGE, { 0: ['NOT_MET', 'The reader cannot read a pipe.'] }, cov[0]) : answerOf(policyId);
		await press(u, 'recordAssurance', { pwuId: verification });
		seam.answer = (policyId) => answerOf(policyId);
		expect(axesOf(verification)[2], 'arrangement: Verification rejected').toBe('REJECTED');
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset): this promise is the no-record sentence, which still ends the new Docs’ turn.
		await stageFirst(u, verification);
		const sent = await press(u, 'sendWorkBack', { pwuId: verification, targetId: u.unitOf('Specification').id, rationale: TYPED });
		expect(sent.error, 'arrangement: the work sent back to the Specification').toBeUndefined();
		const docs2 = currentOf(u, 'Docs').id;
		expect(docs2, 'arrangement: Docs replaced').not.toBe(docs);
		const spec2 = currentOf(u, 'Specification').id;
		for (const action of ['beginExecute', 'recordAssurance', 'markSatisfied'] as const)
			expect((await press(u, action, { pwuId: spec2 })).error, `arrangement: the new Specification — ${action}`).toBeUndefined();
		const [turns, contexts, inputs] = [seam.turns.length, seam.contexts.length, seam.stepInputs.length];

		expect((await press(u, 'beginExecute', { pwuId: docs2 })).error, 'the new Docs did not run').toBeUndefined();

		const NO_RECORD = 'The unit this one replaces left no recorded conversation.';
		expect((seam.turns[turns] ?? '').endsWith(`\n\n${NO_RECORD}`), 'the first turn of a replacement whose line left no record does not end with the no-record sentence').toBe(true);
		const context = seam.contexts[contexts] as { readonly earlierAttempt?: unknown } | undefined;
		const input = seam.stepInputs[inputs] as { readonly earlierAttempt?: unknown } | undefined;
		expect(
			[context?.earlierAttempt, input?.earlierAttempt],
			'a replacement whose line left no record was handed a record to read, or its step a pair of the record'
		).toEqual([undefined, { sentence: NO_RECORD, toolMinted: false, holds: { answer: false, findings: false } }]);
	});

	// ⭐⭐ STRENGTHENED 2026-11-18 (the independent review's L17-05): ~~one chapter, `expect.arrayContaining(tries)`, and a line holding `ATTEMPT`~~ —
	// TWO chapters, the first over every try before it and the second over the tries since it alone, each set exact; the later try's line its unit,
	// the commands it ran with their exits (`<argv joined> (exit <n>)`, my form) and its answer cut at `STAGE_RECORD_BOUND` and said so. The promise
	// kept: the writer is given the tries by their exchanges' ids, each line naming its unit and holding its answer.
	it('⛔ RED FIRST — the narrative writer is given each executor try since the last chapter, by its exchange’s id: the first chapter every try before it, the second only those since; a try’s line its unit, the commands it ran with their exits, and its answer, cut at 2,000 characters and said so (D89; the review’s L17-05)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		/** The executor tries on the record, by id: each EXECUTION exchange of a unit's model invocation. */
		const tryIds = (): string[] =>
			listByType(getEngine(), 'MODEL_EXCHANGE')
				.filter((x) => x.state.plane === 'EXECUTION' && String(x.state.invokerId ?? '').startsWith('execution.model-invocation'))
				.map((x) => x.id);
		const writerPrompts = (): string[] => seam.prompts.filter((p) => p.includes(WRITER_PROMPT));
		const before = tryIds();
		expect(before.length, 'arrangement: executor tries on the record').toBeGreaterThan(0);

		// ⭐ L17b2 (ruling 3) — the Historian’s time bound set, so each round’s Historian concludes and D71’s re-run is offered after the first stage; the
		// writer runs: this promise is what it is given. The Historian’s call is no executor try and no floor prompt, so neither set below moves.
		historianBoundSet();
		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, 'arrangement: the first round’s stage').toBeUndefined();

		// ⭑ A later try: D71's re-run in place, which runs two commands, one failing, and answers past the bound; its sign-off rejected again — a second round.
		seam.onTurn = writesItsTacticRecord(r.u);
		seam.runs = () => [
			{ argv: ['node', '--test'], exitCode: 1 },
			{ argv: ['node', 'bin/wf.js', '-'], exitCode: 0 }
		];
		seam.documentOf = (document) => `${document} ${'R'.repeat(2_400)} PAST-THE-BOUND`;
		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error, 'arrangement: the re-run').toBeUndefined();
		seam.onTurn = undefined;
		seam.runs = undefined;
		seam.documentOf = undefined;
		const since = tryIds().filter((id) => !before.includes(id));
		expect(since.length, 'arrangement: the re-run’s try on the record').toBeGreaterThan(0);
		const cov = policyOf(COVERAGE).criteria.map((c) => c.id);
		seam.answer = (policyId) =>
			policyId === COVERAGE ? answerOf(COVERAGE, { 0: ['NOT_MET', 'The standard-input mode still exits 1.'] }, cov[0]) : answerOf(policyId);
		await press(r.u, 'recordAssurance', { pwuId: r.ids.verification });
		seam.answer = (policyId) => answerOf(policyId);
		expect(axesOf(r.ids.verification)[2], 'arrangement: the re-run rejected again, a second round').toBe('REJECTED');

		expect((await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification })).error, 'arrangement: the second round’s stage').toBeUndefined();

		const [first, second] = writerPrompts();
		const triesIn = (prompt: string | undefined): string[] => recordIdsOf(prompt ?? '').filter((id) => tryIds().includes(id)).sort();
		expect([triesIn(first), triesIn(second)], 'a chapter was not given exactly the executor tries since the chapter before it').toEqual([[...before].sort(), [...since].sort()]);
		const later = since.at(-1)!;
		const line = (second ?? '').split('\n').find((l) => l.startsWith(`- [${later}] `)) ?? '';
		expect(
			[
				line.includes(`"Verification" (${r.ids.verification})`),
				line.includes('node --test (exit 1)'),
				line.includes('node bin/wf.js - (exit 0)'),
				line.includes('ATTEMPT'),
				line.includes('… (cut at 2000 characters)'),
				line.includes('PAST-THE-BOUND')
			],
			'a try’s line does not name its unit, the commands it ran with their exits, or its answer cut at the bound and said so'
		).toEqual([true, true, true, true, true, false]);
	});

	// ⭐⭐ STRENGTHENED 2026-11-18 (the independent review's L17-04): ~~two names `expect.arrayContaining`, the prompt naming them, the shared workspace
	// clean~~ — the stage run on a recurrence over Verification and Docs, so the two helpers' sets differ: the Hypothesizer's copy holding EXACTLY the
	// rejected unit's and each candidate's record (D72's candidates: the Specification, Build, Source, Tests and Lint), Docs and the root not among
	// them; the Unsticking Agent's EXACTLY the rejected unit's and the recurrence's other unit's, Docs (D75), no candidate among them; each file the
	// unit's rendering from the record, read at the helper's turn; each named in its prompt; each copy removed after, and the shared workspace clean.
	// ⭑ "The units the recurrence names" read as its subjects (an observation's, inherited from its assessment, `assurance.ts`'s
	// `recordAssuranceObservation`) — my reading, said in §8. ⭑ A file holds the unit's parts joined by a blank line — mine, said in §8.
	it('⛔ RED FIRST — on Pi, the Hypothesizer is given the recorded conversations of the rejected unit and of each candidate, and the Unsticking Agent, on a recurrence, those of the rejected unit and of each unit the recurrence names — exactly those, each file the unit’s rendering from the record, named in its prompt, the copies removed after; none reaches the shared workspace (D89; REG-D-173 (5); the review’s L17-04)', async () => {
		const r = await verificationRejected();
		seam.review = chapterAnswering;
		// ⭐ L17b2 (ruling 10) — RESTATED: ~~the recurrence recorded on an assessment of Verification and Docs, and the Unsticking Agent given the records of
		// the units that observation's subjects name~~ the units a recurrence names are read from the records it cites — its `evidenceIds` — by their
		// structure: a cited assessment's subjects, a cited stage record's unit, a cited unit; never from the observation's own subjects, which the kernel
		// copies from the assessment it is recorded on (the Historian's, the rejected unit alone: L17b2 facts §2.5). So the recurrence is recorded on the
		// round's opening verdict, its subjects Verification alone, and cites three records — an assessment of Verification and Docs, the tactic record of
		// Tests, and Lint itself — each naming its units as the reading must.
		// ⭑ The cited assessment under the page's own demo policy, as its evidence journey opens one (`openAssessmentFor`) — never under one of
		// Verification's declared policies, where a further request would unseat its REJECTED verdict (`declared-assurance.ts`, its header's item 1).
		if (getObject(getEngine(), DEMO_POLICY_ID) === undefined)
			for (const [commandType, payload] of [
				['CreateAssurancePolicy', DEMO_POLICY_PAYLOAD],
				['ActivateAssurancePolicy', { policyId: DEMO_POLICY_ID }]
			] as const)
				expect(dispatch(commandType, 'ASSURANCE_POLICY', DEMO_POLICY_ID, payload).status, `arrangement: ${commandType}`).toBe('ACCEPTED');
		const assessmentId = mintUiId('asm');
		const versionOf = (id: string) => Number((getObject(getEngine(), id) ?? {}).semanticVersion ?? 1);
		const requested = dispatch('RequestAssuranceAssessment', 'ASSURANCE_ASSESSMENT', assessmentId, {
			assessmentId,
			assurancePolicyId: DEMO_POLICY_ID,
			policyVersion: DEMO_POLICY_VERSION,
			subjectObjectIds: [r.ids.verification, r.ids.docs],
			subjectSemanticVersions: { [r.ids.verification]: versionOf(r.ids.verification), [r.ids.docs]: versionOf(r.ids.docs) },
			claimIds: []
		});
		expect(requested.status, `arrangement: an assessment of Verification and Docs — ${requested.error?.message ?? ''}`).toBe('ACCEPTED');
		// ⭐ L17b2 (ruling 10) — a tactic record Tests's model wrote, taken as the page takes one, in a workspace of its own: a stage record of Tests.
		const tacticDir = join(TMP, `tactic-${++tmpCase}`, 'demo.sqlite.workspaces', 'und-tactic');
		mkdirSync(tacticDir, { recursive: true });
		const tacticAt: Workspace = createFilesystemWorkspace({ ownerKind: 'UNDERTAKING', ownerId: 'und', purgeability: 'RETAINED_BY_PARTICIPATION', directoryPath: tacticDir });
		const tacticPath = tacticRecordPath('Tests', r.ids.tests);
		await tacticAt.writeFile(tacticPath, RECORD);
		const took = await takeTacticRecord(
			{ store: getArtifactStore(), tenantPrefix: 'tnt-local', newId: mintUiId, now: () => '2026-11-16T12:00:00.000Z', runSteps: runStepsHere },
			{
				workspace: tacticAt,
				path: tacticPath,
				unitId: r.ids.tests,
				undertakingId: r.u.undertakingId,
				roundId: r.verdicts[0]!.assessmentId,
				attemptKey: 'step_tests#1',
				producerModelId: 'faux/model',
				atStart: undefined,
				stepEnded: false
			}
		);
		expect([took?.part, took?.recorded], 'arrangement: Tests’s tactic record was taken').toEqual(['tactic-record', true]);
		const tacticId = String((stageEvidenceOf('tactic-record')[0]!.state.contentReference as { artifactId: string }).artifactId);
		// ⭐ L17b2 (ruling 10) — ~~`assessmentId,`~~ recorded on the round's opening verdict, and ~~no `evidenceIds`~~ citing the three records.
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: r.verdicts[0]!.assessmentId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: 'The standard-input mode fails again, and the documented usage with it.',
			evidenceIds: [assessmentId, tacticId, r.ids.lint]
		});
		expect(recurrence.status, `arrangement: the recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });

		const done = await runAssuranceStage(r.ids.verification, pi.deps);

		// ⭐ L17b2 (D73; ruling 5) — RESTATED: ~~`expect(` … `[['narrative-chapter', 'recorded'], ['fault-diagnosis', 'recorded'], ['step-back', 'recorded']]`~~
		// the Historian third, not run here (its time bound unset); soft, the control after it holding the arrangement as it was.
		expect.soft('parts' in done && done.parts.map((p) => [p.part, p.status]), 'arrangement: both helpers ran').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			['historical-assessment', 'not-run'],
			['step-back', 'recorded']
		]);
		// ⭑ CONTROL — the arrangement as it was: L17b1's three parts recorded, the Historian's taken out.
		expect('parts' in done && done.parts.filter((p) => p.part !== 'historical-assessment').map((p) => [p.part, p.status]), 'arrangement: both helpers ran, as before').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			['step-back', 'recorded']
		]);
		const fileOf = (title: string, id: string) => `${title.toLowerCase()}--${id}.md`;
		const hypothesizer = [
			['Verification', r.ids.verification],
			['Specification', r.ids.spec],
			['Build', r.ids.build],
			['Source', r.ids.source],
			['Tests', r.ids.tests],
			['Lint', r.ids.lint]
		] as const;
		// ⭐ L17b2 (ruling 10) — ~~`[['Verification', r.ids.verification], ['Docs', r.ids.docs]]`~~ the rejected unit, and the units the cited records name:
		// Verification and Docs (the assessment's subjects), Tests (the tactic record's unit) and Lint (a cited unit) — exactly those, as before.
		const unsticking = [
			['Verification', r.ids.verification],
			['Docs', r.ids.docs],
			['Tests', r.ids.tests],
			['Lint', r.ids.lint]
		] as const;
		expect(
			[pi.asked[0]?.recordFiles, pi.asked[1]?.recordFiles],
			'a helper’s copy did not hold exactly the records of the units it judges at its turn'
		).toEqual([hypothesizer.map(([t, id]) => fileOf(t, id)).sort(), unsticking.map(([t, id]) => fileOf(t, id)).sort()]);
		for (const [i, set] of [hypothesizer, unsticking].entries())
			for (const [title, id] of set)
				expect(pi.asked[i]?.prompt, `a helper’s prompt does not name the record of ${title}`).toContain(`- ${id} "${title}": .jpwb/record/${fileOf(title, id)}`);
		expect(
			pi.asked.map((a) => existsSync(a.dir ?? '')),
			'a helper’s copy, and the record files in it, was not removed after its turn'
		).toEqual([false, false]);
		expect(existsSync(join(pi.dir, '.jpwb', 'record')), 'a record file reached the shared workspace').toBe(false);
		// ⭑ Each file the unit's own rendering, from the record — read through the renderer the tool serves (imported here, at the case, so the file loads
		// before the package's module exists).
		const record = await import('./earlier-attempt-record.js');
		const rows = record.recordRowsOf(getEngine());
		for (const [i, set] of [hypothesizer, unsticking].entries())
			for (const [title, id] of set)
				expect(pi.asked[i]?.recordTexts[fileOf(title, id)], `the file of ${title} is not its recorded conversation, rendered`).toBe(
					record.renderUnitConversation(await record.unitConversationOf(rows, getArtifactStore(), 'tnt-local', id)).join('\n\n')
				);
	});

	// ⭐⭐ The independent review's L17-06 — THE BINDING'S POLICY AT EVERY MINTING SITE: RD8's re-run of a stopped unit (`rerunWork`, the page's plan
	// revision) by the same rule as Begin & Execute and D71's re-run — ctx-default for a unit outside the loop, ctx-default-loop for a replacement's
	// every step; and a step on a reopened file that holds D77's feedback bound to ctx-default-loop at D71's re-run and at RD8's (REG-D-173 (2)).
	/** The floor's review of a try's work product failing at its transport, while `down()` says so: the unit stops, waiting (RD3). */
	const transportDownWhile = (down: () => boolean) => {
		seam.review = (prompt) => {
			if (down() && prompt.includes('The WORK PRODUCT to review')) throw new Error('devin exited with code 1: connection reset by peer');
			return chapterAnswering(prompt);
		};
	};
	/** `pwuId`'s first step stopped at its review's transport, then RD8's re-run of it: what the re-run answered. */
	async function stoppedThenRerun(u: Fixture, pwuId: string, beforeRerun?: () => void) {
		let down = true;
		transportDownWhile(() => down);
		const first = await press(u, 'beginExecute', { pwuId });
		expect(first.error ?? '', 'arrangement: the step stopped at its review’s transport').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		down = false;
		beforeRerun?.();
		return press(u, 'rerunWork', { pwuId, rationale: 'The reviewer failed at the transport; run the work again.' });
	}
	it('⛔ RED FIRST — RD8’s re-run of a stopped unit names its step’s policy by the same rule: ctx-default for a unit outside the loop, ctx-default-loop for a replacement’s (the review’s L17-06; REG-D-173 (2))', async () => {
		const { u, spec } = await aSpecification();
		expect((await stoppedThenRerun(u, spec)).advanced, 'arrangement: the Specification’s work re-run').toBe('work-rerun');
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer answered by the seam the first re-run left (`transportDownWhile`, which answers it as `chapterAnswering`): the chapter
		// recorded. This promise is the binding’s rule; a stage makes no plan, so the bindings below are the steps’ own.
		await stageFirst(r.u, r.ids.verification);
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		const source2 = currentOf(r.u, 'Source').id;
		expect((await stoppedThenRerun(r.u, source2)).advanced, 'arrangement: the new Source’s work re-run').toBe('work-rerun');

		expect([bindingPoliciesOf(spec), bindingPoliciesOf(source2)], 'RD8’s re-run bound its step to a policy its kind does not call for').toEqual([
			['ctx-default', 'ctx-default'],
			['ctx-default-loop', 'ctx-default-loop']
		]);
	});

	it('⛔ RED FIRST — a step on a reopened file that holds D77’s feedback is bound to ctx-default-loop: at D71’s re-run ~~with no stage run~~ ⭐ after the round’s stage, and at RD8’s re-run of a unit outside the loop (the review’s L17-06; D89)', async () => {
		const root = durableHere();
		const holdingFeedback = (pwuId: string) =>
			sessionFileWith(sessionFolderOf(root, 'executor', pwuId), [
				{ user: `Write the work.\n\n${FEEDBACK_HEADING}\n- The round’s failed criterion.`, assistant: 'The work.', stopReason: 'stop' }
			]);
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~D71’s re-run with no stage run~~: no such re-run is offered now. After the round’s stage (`stageFirst`, its
		// writer failing its check) the re-run’s own turn carries the loop’s feedback too, so its limb no longer tells the held feedback from the carried:
		// RD8’s limb — a unit outside the loop, no stage — is the one that does now (`P6X-L17B3-M50`, whose check this is, still reddens there).
		await stageFirst(r.u, r.ids.verification);
		holdingFeedback(r.ids.verification);
		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it.' })).error, 'arrangement: the re-run').toBeUndefined();
		const { u, spec } = await aSpecification();
		expect((await stoppedThenRerun(u, spec, () => holdingFeedback(spec))).advanced, 'arrangement: the work re-run').toBe('work-rerun');

		expect(
			[bindingPoliciesOf(r.ids.verification), bindingPoliciesOf(spec)],
			'a step on a reopened file holding the loop’s feedback was not bound to the loop’s policy'
		).toEqual([
			['ctx-default', 'ctx-default-loop'],
			['ctx-default', 'ctx-default-loop']
		]);
	});

	// ⭐ L17b3 — the lead's ruling 4 (§16; the independent review's L17C-04), THROUGH THE PAGE: a replacement's later step reads its reopened file against
	// the sentence its step would say (`sessionPlaceFor`, `executorSessionPlaceOf(root, unit, sentence)`), so a file whose first turn ended with it is not
	// told again, and one whose first turn did not is. ⭑ Written after the code, for the round's mutant P6X-L17B3-M60 (the page passing no sentence),
	// which no test reached: run-model-step's own test of ruling 4 reads its file through `executorSessionPlaceOf` itself, never through the page.
	it('⭑ CONTROL — a replacement’s later step on its reopened file does not say the record’s sentence again where the file’s first turn ended with it, and says it where the first turn did not (the lead’s ruling 4)', async () => {
		const root = durableHere();
		/** A replacement's first step, stopped at its review's transport; its file as Pi leaves one, its first turn as sent or without the sentence; then RD8's re-run's first turn. */
		const laterTurn = async (toldInFile: boolean) => {
			const r = await verificationRejected();
			// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
			// (`stageFirst`), its writer failing its check in both calls (`seam.review` cleared: the first call’s re-run leaves its own seam behind).
			seam.review = undefined;
			await stageFirst(r.u, r.ids.verification);
			expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
			const source2 = currentOf(r.u, 'Source').id;
			const sentence =
				`The unit this one replaces, "Source" (${r.ids.source}), was worked on before, and its conversation is on the record. You can read it with the read_earlier_attempt tool. ` +
				'The feedback above says what that work got wrong; read the record only if you need more detail than the feedback gives — it shows what was tried and failed, ' +
				'so that you do not try it again, unless something material has changed that would let it succeed now.';
			const turns = seam.turns.length;
			let first = '';
			let rerunFrom = 0;
			const rerun = await stoppedThenRerun(r.u, source2, () => {
				first = seam.turns[turns] ?? '';
				rerunFrom = seam.turns.length;
				const inFile = toldInFile ? first : first.slice(0, first.length - `\n\n${sentence}`.length);
				sessionFileWith(sessionFolderOf(root, 'executor', source2), [{ user: inFile, assistant: 'The work.', stopReason: 'stop' }]);
			});
			expect(first.endsWith(`\n\n${sentence}`), 'arrangement: the replacement’s first turn ended with the record’s sentence').toBe(true);
			expect(rerun.advanced, 'arrangement: the new Source’s work re-run').toBe('work-rerun');
			return { again: seam.turns[rerunFrom] ?? '', sentence };
		};
		const told = await laterTurn(true);
		const untold = await laterTurn(false);

		expect(told.again.includes(told.sentence), 'a replacement’s later step on a file whose first turn ended with the record’s sentence said it again').toBe(false);
		expect(
			untold.again.endsWith(`\n\n${untold.sentence}`),
			'a replacement’s later step on a file whose first turn did not end with the record’s sentence did not say it'
		).toBe(true);
	});
});

/** ⭐ L17b3 (the review's L17-06, L17-09) — a serving store's sessions root for one case, and Pi selected (its producer still the scripted one, which writes no file). */
function durableHere(): string {
	const root = join(TMP, `sessions-${++tmpCase}`, 'demo.sqlite.sessions');
	seam.sessionsRoot = root;
	vi.stubEnv('JPWB_EXECUTOR', 'pi');
	vi.stubEnv('JPWB_EXECUTOR_MODEL', 'faux/model');
	return root;
}

/**
 * ⭐ L17b3 (the review's L17-06, L17-09) — a session file in `folder`, as Pi writes one: its header, then each turn's user entry and its answer, ended
 * as `stopReason` says, each the child of the one before (L17b1's `sessionFileIn`, its turns given).
 */
// ⭐ L17b3 (the lead's ruling 2) — a turn may be given with no answer (`assistant` absent): its user entry alone, as Pi's file holds one whose answer
// never landed; every other turn as before.
function sessionFileWith(folder: string, turns: readonly { readonly user: string; readonly assistant?: string; readonly stopReason?: string }[]): string {
	mkdirSync(folder, { recursive: true });
	const file = join(folder, '2026-11-16T00-00-00-000Z_s.jsonl');
	const lines: unknown[] = [{ type: 'session', version: 3, id: 's', timestamp: '2026-11-16T00:00:00.000Z', cwd: TMP }];
	let parentId: string | null = null;
	for (const [i, t] of turns.entries()) {
		const u: { readonly id: string } & Record<string, unknown> = { type: 'message', id: `u${i + 1}`, parentId, timestamp: '2026-11-16T00:00:01.000Z', message: { role: 'user', content: [{ type: 'text', text: t.user }], timestamp: 1 } };
		const a: { readonly id: string } & Record<string, unknown> = {
			type: 'message',
			id: `a${i + 1}`,
			parentId: u.id,
			timestamp: '2026-11-16T00:00:02.000Z',
			message: { role: 'assistant', content: [{ type: 'text', text: t.assistant }], stopReason: t.stopReason, timestamp: 2 }
		};
		lines.push(...(t.assistant === undefined ? [u] : [u, a]));
		parentId = t.assistant === undefined ? u.id : a.id;
	}
	writeFileSync(file, `${lines.map((l) => JSON.stringify(l)).join('\n')}\n`);
	return file;
}

/** ⭐ L17b3 (D90, D91) — a fresh Undertaking of the fixture PWA, and its Specification, a model's unit no other depends on yet. */
async function aSpecification(): Promise<{ readonly u: Fixture; readonly spec: string }> {
	const u = await instantiated(TYPES());
	return { u, spec: u.unitOf('Specification').id };
}
/** ⭐ L17b3 (D90) — whether a batch asks to record a step's failure. */
const failing = (commands: readonly { readonly commandType: string }[]): boolean => commands.some((c) => c.commandType === 'FailExecutionStep');
/** ⭐ L17b3 (D90) — whether a batch records a try's work product. */
const recordingTheWorkProduct = (commands: readonly { readonly commandType: string; readonly payload: Record<string, unknown> }[]): boolean =>
	commands.some((c) => c.commandType === 'RecordArtifact' && c.payload.artifactType === 'work-product');

describe('⭐⭐ L17b3 (D90; REG-F-650) — a started model step records its failure on every way out of a try', () => {
	it('⛔ RED FIRST — a work product the record refuses fails the step with its reason, and the refusal still answers the page', async () => {
		const { u, spec } = await aSpecification();
		seam.refuseBatch = (commands) => (recordingTheWorkProduct(commands) ? 'the store refused the work product' : undefined);

		const begun = await press(u, 'beginExecute', { pwuId: spec });

		expect((begun.error ?? '').split(':')[0], 'arrangement: the work product’s record was refused').toBe('Recording the work product failed');
		expect(latestStepOf(spec), 'the step was left RUNNING, or failed with no reason').toEqual({
			stepState: 'FAILED',
			failed: [expect.stringContaining('the store refused the work product')]
		});
	});

	it('⛔ RED FIRST — a command the evidence join refuses fails the step with its reason, and the refusal still answers the page', async () => {
		const { u, spec } = await aSpecification();
		seam.refuseJoin = 'the evidence batch was refused';

		const begun = await press(u, 'beginExecute', { pwuId: spec });

		expect(begun.error ?? '', 'arrangement: the evidence was refused').toContain('could not be recorded as evidence: the evidence batch was refused');
		expect(latestStepOf(spec), 'the step was left RUNNING, or failed with no reason').toEqual({
			stepState: 'FAILED',
			failed: [expect.stringContaining('the evidence batch was refused')]
		});
	});

	it('⛔ RED FIRST — an exception that escapes a try fails the step, the exception described, and still goes on as the same value', async () => {
		const { u, spec } = await aSpecification();
		const escaped = new Error('the process runs could not be read');
		seam.processRunsThrows = { value: escaped };

		const caught = await press(u, 'beginExecute', { pwuId: spec }).then(
			() => 'returned',
			(e: unknown) => e
		);

		expect(caught, 'the exception that escaped is not the one thrown').toBe(escaped);
		expect(latestStepOf(spec), 'the step was left RUNNING, or failed with no reason').toEqual({
			stepState: 'FAILED',
			failed: [expect.stringContaining('the process runs could not be read')]
		});
	});

	it('⛔ RED FIRST — the two refusals’ failure, refused or thrown by the store, is said beside the refusal, the refusal’s own reason still the answer, and nothing escapes', async () => {
		const seen: { readonly error: string; readonly thrown: string }[] = [];
		for (const [way, recording] of [
			['work-product', 'refused'],
			['work-product', 'throws'],
			['evidence', 'refused'],
			['evidence', 'throws']
		] as const) {
			const { u, spec } = await aSpecification();
			seam.refuseBatch = (commands) => {
				if (way === 'work-product' && recordingTheWorkProduct(commands)) return 'the store refused the work product';
				return recording === 'refused' && failing(commands) ? 'the store refused the failure' : undefined;
			};
			if (way === 'evidence') seam.refuseJoin = 'the evidence batch was refused';
			if (recording === 'throws') seam.throwBatch = { when: failing, error: new Error('the store could not be written') };

			seen.push(
				await press(u, 'beginExecute', { pwuId: spec }).then(
					(p) => ({ error: p.error ?? '', thrown: '' }),
					(e: unknown) => ({ error: '', thrown: saidOf(e) })
				)
			);

			seam.refuseBatch = undefined;
			seam.refuseJoin = undefined;
			seam.throwBatch = undefined;
			expect(latestStepOf(spec).stepState, `arrangement: nothing could record ${way}’s failure`).toBe('RUNNING');
		}

		expect(seen.map((s) => s.thrown), 'a failure the store threw on escaped in the refusal’s place').toEqual(['', '', '', '']);
		// ⭐ STRENGTHENED 2026-11-18 (the independent review's L17-13): ~~`s.error.split(':')[0]` and two `includes`~~ — each answer whole: the refusal with
		// its own reason, then the recording's failure beside it (the page's `batchError` form, `<command>: <message>`, for one the store refused; the one
		// describer's for one it threw), so a refusal that lost its reason is seen.
		const workProduct = 'Recording the work product failed: RecordArtifact: the store refused the work product';
		const evidence = 'The model ran 0 command(s) and one could not be recorded as evidence: the evidence batch was refused';
		expect(seen.map((s) => s.error), 'the refusal with its own reason is not the answer, or the failure’s recording is not said beside it').toEqual([
			`${workProduct} — and the failure could not be recorded: FailExecutionStep: the store refused the failure`,
			`${workProduct} — and the failure could not be recorded: the store could not be written`,
			`${evidence} — and the failure could not be recorded: FailExecutionStep: the store refused the failure`,
			`${evidence} — and the failure could not be recorded: the store could not be written`
		]);
	});

	it('⛔ RED FIRST — an exception’s failure, refused or thrown by the store, is named on the exception, which still goes on as the same value', async () => {
		const seen: { readonly same: boolean; readonly message: string; readonly step: unknown }[] = [];
		for (const recording of ['refused', 'throws'] as const) {
			const { u, spec } = await aSpecification();
			const escaped = new Error('the process runs could not be read');
			seam.processRunsThrows = { value: escaped };
			if (recording === 'refused') seam.refuseBatch = (commands) => (failing(commands) ? 'the store refused the failure' : undefined);
			else seam.throwBatch = { when: failing, error: new Error('the store could not be written') };

			const caught = await press(u, 'beginExecute', { pwuId: spec }).then(
				() => 'returned',
				(e: unknown) => e
			);

			seam.processRunsThrows = undefined;
			seam.refuseBatch = undefined;
			seam.throwBatch = undefined;
			seen.push({ same: caught === escaped, message: escaped.message, step: latestStepOf(spec).stepState });
		}

		expect(seen.map((s) => s.same), 'the exception that escaped is not the one thrown').toEqual([true, true]);
		// ⭐ AMENDED AT STAGE 2 (the builder's instrument defect, of L17-13's class; `l17b3-facts.md` §12): ~~`'the failure could not be recorded: the store
		// refused the failure'`~~ — a recording the store refuses is said in the page's form, `<command>: <message>` (`batchError`), as package N's refused
		// recordings are said (D90) and as the two refusals' test pins it; a thrown one by the one describer. Red at the base either way: nothing is named.
		expect(
			[
				seen[0]!.message.includes('the failure could not be recorded: FailExecutionStep: the store refused the failure'),
				seen[1]!.message.includes('the failure could not be recorded: the store could not be written')
			],
			'the failure’s recording is not named on the exception'
		).toEqual([true, true]);
		expect(seen.map((s) => [s.message.startsWith('the process runs could not be read'), s.step]), 'the exception’s own message was replaced, or a failure was recorded').toEqual([
			[true, 'RUNNING'],
			[true, 'RUNNING']
		]);
	});

	it('⛔ RED FIRST — the refused invocation’s failure, refused or thrown by the store, is said beside its refusal, never in its place (the lead’s ruling 13)', async () => {
		const seen: { readonly error: string; readonly thrown: string }[] = [];
		for (const recording of ['refused', 'throws'] as const) {
			const { u, spec } = await aSpecification();
			seam.onTurn = async () => {
				throw new Error('the provider is unreachable');
			};
			if (recording === 'refused') seam.refuseBatch = (commands) => (failing(commands) ? 'the store refused the failure' : undefined);
			else seam.throwBatch = { when: failing, error: new Error('the store could not be written') };

			seen.push(
				await press(u, 'beginExecute', { pwuId: spec }).then(
					(p) => ({ error: p.error ?? '', thrown: '' }),
					(e: unknown) => ({ error: '', thrown: saidOf(e) })
				)
			);

			seam.onTurn = undefined;
			seam.refuseBatch = undefined;
			seam.throwBatch = undefined;
		}

		expect(seen.map((s) => s.thrown), 'a failure the store threw on escaped in the refusal’s place').toEqual(['', '']);
		// ⭐ STRENGTHENED 2026-11-18 (the independent review's L17-13): ~~the prefix and two `includes`~~ — each answer whole, the invocation's own reason
		// (`the provider is unreachable`, as the scripted turn threw it) kept before the recording's failure.
		const refused = 'The model invocation did not run: The model call failed: the provider is unreachable';
		expect(seen.map((s) => s.error), 'the refused invocation with its own reason is not the answer, or its failure’s recording is not said beside it').toEqual([
			`${refused} — and the failure could not be recorded: FailExecutionStep: the store refused the failure`,
			`${refused} — and the failure could not be recorded: the store could not be written`
		]);
	});

	// ⭐ STRENGTHENED 2026-11-18 (the independent review's L17-14): ~~the failure EVENTS counted~~ — the `FailExecutionStep` REQUESTS counted, so a
	// second request the store refused is seen; and a third case, package N's failure RECORDED and an exception after it (the batch committed, then
	// throwing), so the catch meets a step whose failure is already on the record. The promises kept: recorded once; asked once, the exception going on.
	it('⭑ CONTROL — a step whose failure was asked for on its way out is not failed again: package N’s failure, recorded once; and one whose recording threw, asked once, the exception going on', async () => {
		const recorded = await aSpecification();
		seam.onTurn = async () => {
			seam.listThrows = 'a file was removed between the walk and its stat';
		};
		let requested = 0;
		seam.refuseBatch = (commands) => {
			if (failing(commands)) requested += 1;
			return undefined;
		};
		await press(recorded.u, 'beginExecute', { pwuId: recorded.spec });
		seam.listThrows = undefined;
		seam.refuseBatch = undefined;
		expect(latestStepOf(recorded.spec), 'package N’s failure was not recorded once').toEqual({
			stepState: 'FAILED',
			failed: ["the host could not read the unit's workspace after try 1: a file was removed between the walk and its stat"]
		});
		expect(requested, 'the step’s failure was asked for more than once').toBe(1);

		// ⭑ Package N's failure recorded, and an exception after it: the batch committed, then throwing, as a store that wrote and then failed would.
		const committed = await aSpecification();
		seam.onTurn = async () => {
			seam.listThrows = 'a file was removed between the walk and its stat';
		};
		let asked2 = 0;
		const afterTheCommit = new Error('the store wrote the failure, then could not be read back');
		seam.throwAfterCommit = {
			when: (commands) => {
				if (!failing(commands)) return false;
				asked2 += 1;
				return true;
			},
			error: afterTheCommit
		};
		const caught2 = await press(committed.u, 'beginExecute', { pwuId: committed.spec }).then(
			() => 'returned',
			(e: unknown) => e
		);
		seam.onTurn = undefined;
		seam.listThrows = undefined;
		seam.throwAfterCommit = undefined;
		expect(
			[caught2 === afterTheCommit, asked2, latestStepOf(committed.spec).failed.length],
			'a step whose failure was on the record was failed again, or the exception after it did not go on'
		).toEqual([true, 1, 1]);

		const threw = await aSpecification();
		// ⭑ Package N's failure again, its own recording throwing as a store that cannot be written does: the exception the catch sees.
		seam.onTurn = async () => {
			seam.listThrows = 'a file was removed between the walk and its stat';
		};
		let asked = 0;
		const afterItsEnd = new Error('the store could not be written');
		seam.throwBatch = {
			when: (commands) => {
				if (!failing(commands)) return false;
				asked += 1;
				return true;
			},
			error: afterItsEnd
		};
		const caught = await press(threw.u, 'beginExecute', { pwuId: threw.spec }).then(
			() => 'returned',
			(e: unknown) => e
		);
		seam.onTurn = undefined;
		seam.listThrows = undefined;
		seam.throwBatch = undefined;
		expect([caught === afterItsEnd, asked], 'the step’s failure was asked for again, or the exception did not go on').toEqual([true, 1]);
	});

	// ⭐⭐ The independent review's L17-14 — THE ORDER D90 STATES, and only it: each way's failure asked for after the step's end (the producer's close,
	// and its last take where it takes one) and before the page is answered, or the exception goes on.
	it('⛔ RED FIRST — each way out asks for the step’s failure after the step’s end and before its answer: a work product refused, a command’s evidence refused, an exception (D90; the review’s L17-14)', async () => {
		const orders: unknown[] = [];
		for (const way of ['work-product', 'evidence', 'exception'] as const) {
			const { u, spec } = await aSpecification();
			if (way === 'work-product') seam.refuseBatch = (commands) => (recordingTheWorkProduct(commands) ? 'the store refused the work product' : undefined);
			if (way === 'evidence') seam.refuseJoin = 'the evidence batch was refused';
			if (way === 'exception') seam.processRunsThrows = { value: new Error('the process runs could not be read') };
			seam.trace.length = 0;

			await press(u, 'beginExecute', { pwuId: spec }).then(
				() => undefined,
				() => undefined
			);
			seam.trace.push('answered');

			seam.refuseBatch = undefined;
			seam.refuseJoin = undefined;
			seam.processRunsThrows = undefined;
			const at = (what: string) => seam.trace.indexOf(what);
			const lastEnd = Math.max(seam.trace.lastIndexOf('close'), seam.trace.lastIndexOf('take-at-end'));
			orders.push([way, at('fail-request') > lastEnd && lastEnd >= 0, at('fail-request') >= 0 && at('fail-request') < at('answered')]);
		}
		expect(orders, 'a way out did not ask for the failure after the step’s end, or not before it answered').toEqual([
			['work-product', true, true],
			['evidence', true, true],
			['exception', true, true]
		]);
	});

	it('⭑ CONTROL — a try that reaches its review records what it records today: its step SUCCEEDED, no failure recorded', async () => {
		const { u, spec } = await aSpecification();
		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();
		expect(latestStepOf(spec), 'a try that reached its review recorded a failure').toEqual({ stepState: 'SUCCEEDED', failed: [] });
	});
});

describe('⭐⭐ L17b3 (D91; REG-F-649) — through the page: a repair after an answer its session does not hold sends the reviewed work again', () => {
	const INTRO = 'The work product the review judged is below. This conversation does not hold it, so it is given again here:';
	const RATIONALE_LINE = 'Its rationale, as you gave it with that work product:';
	const REPAIR_OPENING = 'An independent assurance review of the work product you just produced found the following:';
	/**
	 * The floor refuses each try's work product with as many open findings as `perTry` says — none, a clean review — in order (package N's arrangement);
	 * `afterReview` runs after the try it names is reviewed.
	 */
	const floorRefusing = (perTry: readonly number[], afterReview?: (reviewed: number) => void) => {
		let reviewed = 0;
		seam.review = (prompt) => {
			if (!prompt.includes('The WORK PRODUCT to review')) return undefined;
			const open = perTry[reviewed] ?? 0;
			reviewed += 1;
			afterReview?.(reviewed);
			if (open === 0) return undefined;
			const ids = [...prompt.matchAll(/^- ([A-Za-z0-9_-]+): .* \[if unmet: [A-Z]+\]$/gm)].map((m) => m[1]!);
			return JSON.stringify({
				findings: ids.map((id, i) =>
					i < open ? { criterionId: id, failed: true, statement: `The work misses point ${i + 1}.`, severity: 'BLOCKING' } : { criterionId: id, failed: false, statement: 'met' }
				),
				recommendation: 'REJECTED',
				residualUncertainty: []
			});
		};
	};
	/** The stops a try's answer was gathered from, by the try: each one message, ended as `stops` says (`stop` past its end). */
	const gatheredFromEach = (stops: readonly (readonly string[])[]) => {
		seam.gatheredFrom = (n) => (stops[n - 1] ?? ['stop']).map((stopReason) => ({ stopReason }));
	};
	/** The resend the page handed a try, as the step's input carries it. */
	const resendOf = (input: unknown) =>
		(input as { readonly resend?: { readonly workProduct: string; readonly rationale?: string; readonly sessionHoldsAnEarlierAnswer: boolean } }).resend;
	/** The storage key a reference the latest EXECUTION exchange of `pwuId` holds names (`answerSpanRef`), or its last work product's. */
	const spanKeyOfTheLatestTry = (pwuId: string): string | undefined => {
		const x = listByType(getEngine(), 'MODEL_EXCHANGE')
			.filter((e) => e.state.plane === 'EXECUTION' && e.state.subjectObjectId === pwuId)
			.at(-1);
		return (x?.state.answerSpanRef as { readonly storageKey?: string } | undefined)?.storageKey;
	};
	const workProductKeyOf = (pwuId: string): string | undefined =>
		listByType(getEngine(), 'ARTIFACT')
			.filter((a) => a.state.artifactType === 'work-product' && a.state.producingPwuId === pwuId)
			.map((a) => String(a.state.storageKey))
			.at(-1);

	it('⛔ RED FIRST — a repair after an answer that ended in an error sends the reviewed work before its findings, its rationale beside it (D91)', async () => {
		const { u, spec } = await aSpecification();
		// ⭐ L17-10 — the reviewed try's work product's bytes, read from the store as the review left them, independently of the page.
		let reviewedKey: string | undefined;
		floorRefusing([1], (reviewed) => {
			if (reviewed === 1) reviewedKey = workProductKeyOf(spec);
		});
		gatheredFromEach([['error']]);
		const turns = seam.turns.length;
		const inputs = seam.stepInputs.length;

		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

		const repair = seam.turns[turns + 1] ?? '';
		expect(repair, 'the repair did not send the reviewed work first').toContain(`${INTRO}\n\n`);
		expect(
			[repair.startsWith(INTRO), repair.includes('ATTEMPT 1: Write the Specification.'), repair.includes(RATIONALE_LINE), repair.includes('An account.'), repair.indexOf(REPAIR_OPENING) > repair.indexOf('ATTEMPT 1')],
			'the repair does not open with the work the review judged, its rationale beside it, the findings after'
		).toEqual([true, true, true, true, true]);
		expect(resendOf(seam.stepInputs[inputs + 1])?.sessionHoldsAnEarlierAnswer, 'the session was said to hold an earlier answer').toBe(false);
		// ⭐ STRENGTHENED 2026-11-18 (the independent review's L17-10): ~~a substring of the work~~ — the reviewed bytes whole, as the store holds them: the
		// step's input carries them, and the turn sends them, between the introduction and the rationale's line.
		const reviewed = (await getArtifactStore().get(reviewedKey ?? '')) ?? '(the reviewed work product is not in the store)';
		expect(
			[resendOf(seam.stepInputs[inputs + 1])?.workProduct, repair.startsWith(`${INTRO}\n\n${reviewed}\n\n${RATIONALE_LINE}\n\n`)],
			'the work sent again is not the reviewed work product’s bytes, whole'
		).toEqual([reviewed, true]);
	});

	it('⛔ RED FIRST — a repair after an aborted answer sends it too', async () => {
		const { u, spec } = await aSpecification();
		floorRefusing([1]);
		gatheredFromEach([['aborted']]);
		const turns = seam.turns.length;

		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

		expect((seam.turns[turns + 1] ?? '').startsWith(`${INTRO}\n\n`), 'the repair did not send the reviewed work first').toBe(true);
	});

	it('⛔ RED FIRST — a try whose answer was gathered from a reply Pi does not replay and the one after it sends the work too: every message the answer was gathered from is asked', async () => {
		const { u, spec } = await aSpecification();
		floorRefusing([1]);
		gatheredFromEach([['error', 'stop']]);
		const turns = seam.turns.length;

		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

		expect((seam.turns[turns + 1] ?? '').startsWith(`${INTRO}\n\n`), 'the repair did not send the reviewed work first').toBe(true);
	});

	it('⛔ RED FIRST — a session that holds an earlier answer but not the reviewed one sends the reviewed one, saying the session holds an earlier answer', async () => {
		const { u, spec } = await aSpecification();
		// ⭑ Two findings, then one: the trend converges, so a third try is allowed (`mayRetry`).
		floorRefusing([2, 1]);
		gatheredFromEach([['stop'], ['error']]);
		const turns = seam.turns.length;
		const inputs = seam.stepInputs.length;

		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

		expect(seam.stepInputs.length - inputs, 'arrangement: three tries').toBe(3);
		expect(
			[resendOf(seam.stepInputs[inputs + 1]), resendOf(seam.stepInputs[inputs + 2])?.sessionHoldsAnEarlierAnswer],
			'the repair after a replayed answer sent it again, or the one after an errored answer did not say the session holds an earlier one'
		).toEqual([undefined, true]);
		const third = seam.turns[turns + 2] ?? '';
		expect([third.startsWith(`${INTRO}\n\n`), third.includes(`ATTEMPT 1: ${REPAIR_OPENING}`)], 'the third try was not sent the second’s work, the work the review judged').toEqual([
			true,
			true
		]);
	});

	it('⛔ RED FIRST — a retained answer span that cannot be read back to give the reviewed work product sends the work product alone, no rationale declared', async () => {
		const { u, spec } = await aSpecification();
		floorRefusing([1], (reviewed) => {
			if (reviewed !== 1) return;
			const span = spanKeyOfTheLatestTry(spec);
			seam.unreadable = (key) => key === span;
		});
		gatheredFromEach([['error']]);
		const turns = seam.turns.length;
		const inputs = seam.stepInputs.length;

		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

		const repair = seam.turns[turns + 1] ?? '';
		expect([repair.startsWith(`${INTRO}\n\n`), repair.includes(RATIONALE_LINE), resendOf(seam.stepInputs[inputs + 1])?.rationale], 'the work product did not go alone').toEqual([
			true,
			false,
			undefined
		]);
	});

	it('⛔ RED FIRST — a work product that cannot be read back whole fails the step with its reason (D90), never a turn without it', async () => {
		const { u, spec } = await aSpecification();
		floorRefusing([1], (reviewed) => {
			if (reviewed !== 1) return;
			const key = workProductKeyOf(spec);
			seam.unreadable = (k) => k === key;
		});
		gatheredFromEach([['error']]);
		const turns = seam.turns.length;

		const begun = await press(u, 'beginExecute', { pwuId: spec });

		expect([seam.turns.length - turns, (begun.error ?? '').includes('could not be read back')], 'a repair was sent without the work, or the step’s failure does not say why').toEqual([1, true]);
		expect(latestStepOf(spec), 'the step was not failed with its reason').toEqual({ stepState: 'FAILED', failed: [expect.stringContaining('could not be read back')] });
	});

	// ⭐ The independent review's L17-10 — bytes PRESENT that do not match their hash, never sent as the reviewed work: the work product's, failing the
	// step (D90); the retained span's, the work product going alone (D91).
	it('⛔ RED FIRST — a work product whose bytes are present but do not match their hash fails the step with its reason (D90), never a turn with them (the review’s L17-10)', async () => {
		const { u, spec } = await aSpecification();
		floorRefusing([1], (reviewed) => {
			if (reviewed !== 1) return;
			const key = workProductKeyOf(spec);
			seam.tampered = (k) => (k === key ? 'bytes the model never wrote' : undefined);
		});
		gatheredFromEach([['error']]);
		const turns = seam.turns.length;

		const begun = await press(u, 'beginExecute', { pwuId: spec });

		expect(
			[seam.turns.length - turns, seam.turns.some((t) => t.includes('bytes the model never wrote')), (begun.error ?? '').includes('could not be read back')],
			'a repair was sent, or sent the bytes that do not verify, or the step’s failure does not say why'
		).toEqual([1, false, true]);
		expect(latestStepOf(spec), 'the step was not failed with its reason').toEqual({ stepState: 'FAILED', failed: [expect.stringContaining('could not be read back')] });
	});

	it('⛔ RED FIRST — a retained answer span whose bytes are present but do not match their hash sends the work product alone, no rationale declared (the review’s L17-10)', async () => {
		const { u, spec } = await aSpecification();
		floorRefusing([1], (reviewed) => {
			if (reviewed !== 1) return;
			const span = spanKeyOfTheLatestTry(spec);
			seam.tampered = (k) => (k === span ? JSON.stringify({ workProduct: 'other work', rationale: { rationale: 'TAMPERED account.' } }) : undefined);
		});
		gatheredFromEach([['error']]);
		const turns = seam.turns.length;
		const inputs = seam.stepInputs.length;

		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

		const repair = seam.turns[turns + 1] ?? '';
		expect(
			[repair.startsWith(`${INTRO}\n\n`), repair.includes(RATIONALE_LINE), repair.includes('TAMPERED'), resendOf(seam.stepInputs[inputs + 1])?.rationale],
			'the work product did not go alone, or the span’s bytes that do not verify were sent'
		).toEqual([true, false, false, undefined]);
	});

	// ⭐ The independent review's L17-08 — a span READABLE and verified, whose split does not give back the reviewed bytes: an answer of prose and an
	// envelope, whose work product is the whole answer (`splitExecutionEnvelope` reads no JSON object in it) while the span retained is the envelope
	// alone (`exchange-capture.ts`, `splitAnswerSpan`), so the span's work product is not the reviewed one (D91, "since a retained span can hold an
	// envelope apart from prose the work product kept").
	it('⛔ RED FIRST — a retained span that reads and verifies but whose split does not give back the reviewed work product sends the work product alone, no rationale declared (D91; the review’s L17-08)', async () => {
		const { u, spec } = await aSpecification();
		seam.answerShape = (envelope) => `Here is the specification, as the envelope below gives it.\n${envelope}`;
		let reviewedKey: string | undefined;
		floorRefusing([1], (reviewed) => {
			if (reviewed === 1) reviewedKey = workProductKeyOf(spec);
		});
		gatheredFromEach([['error']]);
		const turns = seam.turns.length;
		const inputs = seam.stepInputs.length;

		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

		const reviewed = (await getArtifactStore().get(reviewedKey ?? '')) ?? '(the reviewed work product is not in the store)';
		expect(reviewed.startsWith('Here is the specification'), 'arrangement: the reviewed work product is the whole answer, its prose kept').toBe(true);
		const repair = seam.turns[turns + 1] ?? '';
		expect(
			[repair.startsWith(`${INTRO}\n\n${reviewed}`), repair.includes(RATIONALE_LINE), resendOf(seam.stepInputs[inputs + 1])?.rationale],
			'the work product did not go alone, its bytes whole'
		).toEqual([true, false, undefined]);
	});

	// ⭐⭐ The lead's ruling 2 on Stage 1's writing (`l17b3-facts.md` §5.2) — THE FAIL-SAFE, ITS OWN TEST: where which messages an answer was gathered
	// from cannot be shown, the work is sent again (D91), so a producer that keeps its history and gives no stops is never read as holding the reviewed
	// answer. Both shapes of "none": an adapter's result without the field, and a bare string. ⭑ Its mutant (Stage 3): the absent field read as held.
	it('⛔ RED FIRST — the fail-safe: a repair after an answer whose session keeps its history but gives no stops of the messages it was gathered from sends the work again — a result without the field, or a bare string (D91)', async () => {
		const opened: boolean[] = [];
		for (const answering of [() => undefined, undefined] as const) {
			const { u, spec } = await aSpecification();
			floorRefusing([1]);
			seam.gatheredFrom = answering;
			const turns = seam.turns.length;

			expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

			opened.push((seam.turns[turns + 1] ?? '').startsWith(`${INTRO}\n\n`));
		}
		expect(opened, 'the repair did not send the reviewed work first').toEqual([true, true]);
	});

	it('⭑ CONTROL — a repair after an answer its session holds — every message it was gathered from one Pi replays — is today’s: no work sent again', async () => {
		const { u, spec } = await aSpecification();
		floorRefusing([1]);
		gatheredFromEach([['stop']]);
		const turns = seam.turns.length;
		const inputs = seam.stepInputs.length;

		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

		expect([resendOf(seam.stepInputs[inputs + 1]), (seam.turns[turns + 1] ?? '').startsWith(REPAIR_OPENING)], 'a repair after a replayed answer moved').toEqual([undefined, true]);
	});

	// ⭐⭐ The independent review's L17-09 — ON D85'S REOPENED FILE, THROUGH THE PAGE: the reviewed try found in the file by its turn's text (the one user
	// entry equal to it), its messages those after it up to the next user entry (§2.11 (10), ruled), and the work sent again after the instruction and
	// before the findings where one of them Pi does not replay — at D71's re-run and at RD8's. The file is written by hand, as Pi writes one (the scripted
	// producer writes none), its user entries the record's turns.
	const HELD_SENTENCE = 'the work product the review judged is the one given above, which the conversation does not hold.';
	/** Verification rejected on a durable store, its reviewed turn's text, and its reviewed work product's bytes as the store holds them. */
	async function verificationRejectedDurably() {
		const root = durableHere();
		const r = await verificationRejected();
		const reviewedTurn = seam.turns.filter((t) => t.startsWith('Write the Verification.')).at(-1) ?? '(no turn of Verification was sent)';
		const work = (await getArtifactStore().get(workProductKeyOf(r.ids.verification) ?? '')) ?? '(the reviewed work product is not in the store)';
		return { root, r, reviewedTurn, work, folder: sessionFolderOf(root, 'executor', r.ids.verification) };
	}
	/** D71's re-run of Verification: its first turn, and the input the page handed its step. */
	// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the re-run pressed straight after the rejection~~: after the round’s stage, its Historian concluding
	// (`stageFirst`; its writer failing its check, `seam.review` unset: these promises are D91’s, not the narrative’s). On Pi, over the page’s in-memory
	// shared workspace, the Hypothesizer is not run, so no producer is opened and no turn sent: the turn and the input below are the re-run’s own. Its
	// feedback comes after the findings, so the opening each test pins — the instruction, then the work sent again — does not move.
	async function rerunInPlace(r: Awaited<ReturnType<typeof verificationRejected>>) {
		await stageFirst(r.u, r.ids.verification);
		const [turns, inputs] = [seam.turns.length, seam.stepInputs.length];
		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error, 'arrangement: the re-run').toBeUndefined();
		return { turn: seam.turns[turns] ?? '', input: seam.stepInputs[inputs] };
	}

	it('⛔ RED FIRST — D71’s re-run on a reopened file whose reviewed answer Pi does not replay sends the reviewed work, whole, after the instruction and before the findings, and says the reviewed work is the one given above (D91; the review’s L17-09)', async () => {
		const d = await verificationRejectedDurably();
		sessionFileWith(d.folder, [{ user: d.reviewedTurn, assistant: 'The work.', stopReason: 'error' }]);

		const { turn, input } = await rerunInPlace(d.r);

		expect(
			[turn.startsWith(`${d.reviewedTurn}\n\n${INTRO}\n\n${d.work}\n\n`), turn.indexOf(INTRO) < turn.indexOf(CARRIED_FINDINGS_LINE), turn.includes(HELD_SENTENCE), resendOf(input)?.workProduct],
			'the reopened first turn did not send the reviewed work, whole, after the instruction and before the findings, saying so'
		).toEqual([true, true, true, d.work]);
	});

	it('⛔ RED FIRST — RD8’s re-run on a reopened file, after the step stopped, whose reviewed answer Pi does not replay sends the reviewed work after the instruction and before the findings (D91; the review’s L17-09)', async () => {
		const root = durableHere();
		const { u, spec } = await aSpecification();
		// ⭑ Two tries, each refused with one finding: no convergence, so the loop ends and the unit waits with the findings (`mayRetry`).
		floorRefusing([1, 1]);
		gatheredFromEach([['stop'], ['stop']]);
		const turns = seam.turns.length;
		const stopped = await press(u, 'beginExecute', { pwuId: spec });
		expect([seam.turns.length - turns, (getObject(getEngine(), spec) ?? {}).executionState], `arrangement: two tries, then the unit waits — ${stopped.error ?? ''}`).toEqual([2, 'WAITING']);
		const [first, second] = [seam.turns[turns] ?? '', seam.turns[turns + 1] ?? ''];
		const work = (await getArtifactStore().get(workProductKeyOf(spec) ?? '')) ?? '(the reviewed work product is not in the store)';
		sessionFileWith(sessionFolderOf(root, 'executor', spec), [
			{ user: first, assistant: 'The first work.', stopReason: 'stop' },
			{ user: second, assistant: 'The second work.', stopReason: 'error' }
		]);
		seam.review = undefined;
		seam.gatheredFrom = undefined;
		const [before, inputs] = [seam.turns.length, seam.stepInputs.length];

		expect((await press(u, 'rerunWork', { pwuId: spec, rationale: 'Run the work again with the findings.' })).advanced, 'arrangement: the work re-run').toBe('work-rerun');

		const turn = seam.turns[before] ?? '';
		expect(
			[turn.startsWith(`${first}\n\n${INTRO}\n\n${work}\n\n`), turn.indexOf(INTRO) < turn.indexOf(CARRIED_FINDINGS_LINE), turn.includes(HELD_SENTENCE), resendOf(seam.stepInputs[inputs])?.workProduct],
			'RD8’s reopened first turn did not send the reviewed work after the instruction and before the findings, saying so'
		).toEqual([true, true, true, work]);
	});

	it('⛔ RED FIRST — the reviewed try found only by ONE user entry equal to its turn: no such entry, or two, and the work is sent again; its messages end at the next user entry, so a later try’s error does not send it (D91, §2.11 (10); the review’s L17-09)', async () => {
		const sent: boolean[] = [];
		for (const arrangement of ['no-match', 'two-matches', 'later-error'] as const) {
			const d = await verificationRejectedDurably();
			const answered = (user: string, stopReason: string) => ({ user, assistant: 'The work.', stopReason });
			sessionFileWith(
				d.folder,
				arrangement === 'no-match'
					? [answered('A turn the record does not hold.', 'stop')]
					: arrangement === 'two-matches'
						? [answered(d.reviewedTurn, 'stop'), answered(d.reviewedTurn, 'stop')]
						: [answered(d.reviewedTurn, 'stop'), answered('A later turn on the file.', 'error')]
			);
			const { input } = await rerunInPlace(d.r);
			sent.push(resendOf(input) !== undefined);
		}
		expect(sent, 'the work was not sent again where no single user entry is the reviewed turn, or was sent for a later try’s error').toEqual([true, true, false]);
	});

	it('⭑ CONTROL — D71’s re-run on a reopened file whose reviewed answer Pi replays sends nothing again: its first turn as today (D91; the review’s L17-09)', async () => {
		const d = await verificationRejectedDurably();
		sessionFileWith(d.folder, [{ user: d.reviewedTurn, assistant: 'The work.', stopReason: 'stop' }]);

		const { turn, input } = await rerunInPlace(d.r);

		expect(
			[resendOf(input), turn.includes(INTRO), turn.includes('This session holds that attempt: the turns above are your earlier work on this unit, with the work product you returned and your rationale.')],
			'a re-run on a file whose reviewed answer Pi replays moved'
		).toEqual([undefined, false, true]);
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — the lead's ruling 2 (§16; the independent review's L17C-02) — A FILE OR A STEP THAT SHOWS NO REVIEWED ANSWER.
	// On a reopened file, the reviewed turn's user entry followed by no message that carried text is NOT_SHOWN, so the work is sent again; within a
	// step, an empty `gatheredFrom` cannot show which messages the answer was gathered from, so the work is sent again.
	it('⛔ RED FIRST — D71’s re-run on a reopened file whose reviewed turn is followed by no answer sends the reviewed work again: the file shows no reviewed answer (the lead’s ruling 2)', async () => {
		const d = await verificationRejectedDurably();
		// ⭑ The reviewed turn's user entry alone, as Pi's file holds one whose answer never landed.
		sessionFileWith(d.folder, [{ user: d.reviewedTurn }]);

		const { turn, input } = await rerunInPlace(d.r);

		expect(
			[resendOf(input)?.workProduct, turn.startsWith(`${d.reviewedTurn}\n\n${INTRO}\n\n${d.work}\n\n`)],
			'a reopened file that shows no reviewed answer was read to hold it, and the work not sent again'
		).toEqual([d.work, true]);
	});

	it('⛔ RED FIRST — within a step, a try whose answer was gathered from no message it can show (`gatheredFrom: []`) has the reviewed work sent again with its repair (the lead’s ruling 2)', async () => {
		const { u, spec } = await aSpecification();
		floorRefusing([1]);
		gatheredFromEach([[]]);
		const turns = seam.turns.length;

		expect((await press(u, 'beginExecute', { pwuId: spec })).error, 'the step did not run').toBeUndefined();

		expect((seam.turns[turns + 1] ?? '').startsWith(`${INTRO}\n\n`), 'the repair did not send the reviewed work first').toBe(true);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b3 — the lead's ruling 5 and §18.2 (§16, §18; the independent review's L17C-05; D90, as the lead amends it) — EVERY
// WAY OUT OF A STARTED MODEL STEP, THE READS BEFORE ITS TRY LOOP AMONG THEM. A read after the start that throws — the record of the units a replacement
// replaces, the step's attempt — fails the step once with its described reason, said beside where its recording is refused or throws, no producer
// end where none opened, the page answered with the reason; a read the start does not depend on — the criteria the unit's declared reviews judge it
// by — is made before the start, so a throw starts nothing; and the two refusals before the loop (the policy unresolved, the producer not opened) say
// a failure the store refused or threw on recording beside the refusal, in D90's form, never in its place.
describe('⭐⭐ L17b3 (D90; the lead’s ruling 5 and §18.2) — the reads before a started step’s try loop: none escapes, none leaves the step RUNNING', () => {
	/** What a press answered: its error, or what escaped it. */
	const answered = (pressed: Promise<{ readonly error?: string }>) =>
		pressed.then(
			(p) => ({ error: p.error ?? '', thrown: '' }),
			(e: unknown) => ({ error: '', thrown: saidOf(e) })
		);

	it('⛔ RED FIRST — a replacement’s record that cannot be read after its step started fails the step once with the reason, and the page answers with it; no producer opened (the lead’s ruling 5)', async () => {
		const r = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~the work sent back straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`), its writer failing its check (`seam.review` unset). The stage opens no producer and asks for no step’s failure, so the opens and the
		// trace counted below are the new Source’s step’s own.
		await stageFirst(r.u, r.ids.verification);
		expect((await sendBackToSource(r)).error, 'arrangement: the act').toBeUndefined();
		const source2 = currentOf(r.u, 'Source').id;
		const [opens, trace] = [seam.opens, seam.trace.length];
		seam.conversationThrows = { value: new Error('the record’s store could not be read') };

		const said = await answered(press(r.u, 'beginExecute', { pwuId: source2 }));

		seam.conversationThrows = undefined;
		expect(
			[said.thrown, said.error.includes('the record of the units this one replaces could not be read: the record’s store could not be read'), latestStepOf(source2)],
			'the record’s failure escaped, or the step was left RUNNING, or failed with no reason'
		).toEqual(['', true, { stepState: 'FAILED', failed: [expect.stringContaining('the record’s store could not be read')] }]);
		expect([seam.trace.slice(trace), seam.opens - opens], 'the step’s failure was not asked for once, or a producer opened').toEqual([['fail-request'], 0]);
	});

	// ⭐⭐ RESTATED 2026-11-18 (`JAN-EXEC` Phase 7, package L17b3 — the lead's ruling 4 of §23; the re-check's L17R-05 and the lead's O-3): ~~'… no step
	// RUNNING, and the page answers with the reason — at Begin & Execute and at RD8’s re-run (the lead’s §18.2 (1))'~~ — "not RUNNING" alone is met
	// by a step that started and then failed: Begin & Execute's limb now holds too that no plan was made and no step exists for the unit, and D71's
	// re-run is added, its criteria's read failing as the person re-runs it, no plan made and no Decision recorded. Every expectation of the old
	// limbs kept, byte for byte.
	it('⛔ RED FIRST — the criteria a unit’s declared reviews judge it by, if they cannot be read, refuse its start: no step RUNNING, no plan made, and the page answers with the reason — at Begin & Execute, where no step exists, at RD8’s re-run, and at D71’s re-run, where no Decision is recorded (the lead’s §18.2 (1); ruling 4 of §23)', async () => {
		const begin = await aSpecification();
		// ⭐ The lead's ruling 4 of §23 — the unit's plans before it, so a plan made is seen.
		const beginPlansBefore = listByType(getEngine(), 'EXECUTION_PLAN').filter((p) => p.state.workUnitId === begin.spec).length;
		seam.criteriaThrows = { value: new Error('the governing policies could not be read') };
		const begun = await answered(press(begin.u, 'beginExecute', { pwuId: begin.spec }));
		seam.criteriaThrows = undefined;

		// ⭑ RD8's re-run of a stopped unit: its first step stopped at its review's transport, then the criteria's read failing as the person re-runs it.
		const rd8 = await aSpecification();
		let down = true;
		seam.review = (prompt) => {
			if (down && prompt.includes('The WORK PRODUCT to review')) throw new Error('devin exited with code 1: connection reset by peer');
			return chapterAnswering(prompt);
		};
		expect((await press(rd8.u, 'beginExecute', { pwuId: rd8.spec })).error ?? '', 'arrangement: the step stopped at its review’s transport').toMatch(/VALIDATOR_EXECUTION_FAILED/);
		down = false;
		const plansBefore = listByType(getEngine(), 'EXECUTION_PLAN').filter((p) => p.state.workUnitId === rd8.spec).length;
		seam.criteriaThrows = { value: new Error('the governing policies could not be read') };
		const rerun = await answered(press(rd8.u, 'rerunWork', { pwuId: rd8.spec, rationale: 'The reviewer failed at the transport; run the work again.' }));
		seam.criteriaThrows = undefined;

		expect(
			[begun.thrown, begun.error.includes('the governing policies could not be read'), latestStepOf(begin.spec).stepState !== 'RUNNING'],
			'Begin & Execute escaped, or left its step RUNNING, or did not answer with the reason'
		).toEqual(['', true, true]);
		expect(
			[
				rerun.thrown,
				rerun.error.includes('the governing policies could not be read'),
				latestStepOf(rd8.spec).stepState !== 'RUNNING',
				listByType(getEngine(), 'EXECUTION_PLAN').filter((p) => p.state.workUnitId === rd8.spec).length
			],
			'RD8’s re-run escaped, left a step RUNNING, did not answer with the reason, or started a plan'
		).toEqual(['', true, true, plansBefore]);
		// ⭐ The lead's ruling 4 of §23 — Begin & Execute made no plan, and no step exists for the unit: "not RUNNING" alone is met by a step that
		// started and then failed.
		expect(
			[listByType(getEngine(), 'EXECUTION_PLAN').filter((p) => p.state.workUnitId === begin.spec).length, latestStepOf(begin.spec).stepState],
			'Begin & Execute made a plan, or a step exists for the unit'
		).toEqual([beginPlansBefore, undefined]);

		// ⭐ The lead's ruling 4 of §23 — D71's re-run: a unit its declared reviews rejected, the criteria's read failing as the person re-runs it — that
		// read alone (`onlyWithin`), so the offer, which reads the same policies first, reads them whole.
		const d71 = await verificationRejected();
		// ⭐ L17b2 (ruling 3; D72’s “When”) — ~~D71’s re-run pressed straight after the rejection~~: after the round’s stage, its Historian concluding
		// (`stageFirst`; its writer answered by the RD8 limb’s seam above, as `chapterAnswering`), before the counts: a stage makes no plan and records no
		// Decision, so the counts below are the re-run’s own.
		await stageFirst(d71.u, d71.ids.verification);
		const [d71PlansBefore, decisionsBefore] = [
			listByType(getEngine(), 'EXECUTION_PLAN').filter((p) => p.state.workUnitId === d71.ids.verification).length,
			listByType(getEngine(), 'DECISION').length
		];
		seam.criteriaThrows = { value: new Error('the governing policies could not be read'), onlyWithin: 'reviewCriteriaOf' };
		const rejectedRerun = await answered(press(d71.u, 'rerunRejectedWork', { pwuId: d71.ids.verification, rationale: 'Re-run it with the findings.' }));
		seam.criteriaThrows = undefined;
		expect(
			[
				rejectedRerun.thrown,
				rejectedRerun.error.includes('the criteria its declared reviews will judge it by could not be read: the governing policies could not be read'),
				latestStepOf(d71.ids.verification).stepState !== 'RUNNING',
				listByType(getEngine(), 'EXECUTION_PLAN').filter((p) => p.state.workUnitId === d71.ids.verification).length,
				listByType(getEngine(), 'DECISION').length
			],
			'D71’s re-run escaped, left a step RUNNING, did not answer with the reason, made a plan, or recorded a Decision'
		).toEqual(['', true, true, d71PlansBefore, decisionsBefore]);
	});

	it('⛔ RED FIRST — the step’s attempt that cannot be read after its start fails the step once with the reason, and the page answers with it; no producer opened (the lead’s §18.2 (2))', async () => {
		const { u, spec } = await aSpecification();
		const [opens, trace] = [seam.opens, seam.trace.length];
		seam.attemptKeyThrows = { value: new Error('the events could not be read') };

		const said = await answered(press(u, 'beginExecute', { pwuId: spec }));

		seam.attemptKeyThrows = undefined;
		expect(
			[said.thrown, said.error.includes('the events could not be read'), latestStepOf(spec)],
			'the attempt’s failure escaped, or the step was left RUNNING, or failed with no reason'
		).toEqual(['', true, { stepState: 'FAILED', failed: [expect.stringContaining('the events could not be read')] }]);
		expect([seam.trace.slice(trace), seam.opens - opens], 'the step’s failure was not asked for once, or a producer opened').toEqual([['fail-request'], 0]);
	});

	// ⭐ L17b3 — the lead's ruling 1 of §23 (the re-check's L17R-01; the lead's O-1) — THE TWO CATCHES BEFORE THE TRY LOOP DESCRIBE WHAT THEY CAUGHT BY
	// THE ONE DESCRIBER (`describedThrow`): a value that cannot be described — `Object.create(null)`, a revoked `Proxy`, an `Error` whose `message`
	// getter throws — thrown by the policy's resolution or by the producer's opening is said to be one; nothing escapes, the step is FAILED once.
	it('⛔ RED FIRST — a value that cannot be described, thrown by the policy’s resolution or the producer’s opening before the try loop: nothing escapes, the step is FAILED once with the describer’s words, and the page answers with them (the lead’s ruling 1 of §23)', async () => {
		/** The three values, made fresh for each case. */
		const indescribable = (): readonly (readonly [string, unknown])[] => {
			const revocable = Proxy.revocable({}, {});
			revocable.revoke();
			const unreadable = new Error('arrangement: its message cannot be read');
			Object.defineProperty(unreadable, 'message', {
				get() {
					throw new Error('the message cannot be read');
				}
			});
			return [
				['Object.create(null)', Object.create(null) as unknown],
				['a revoked Proxy', revocable.proxy],
				['an Error whose message getter throws', unreadable]
			];
		};
		const seen: unknown[] = [];
		for (const where of ['policy', 'opening'] as const)
			for (const [label, value] of indescribable()) {
				const { u, spec } = await aSpecification();
				const [opens, trace] = [seam.opens, seam.trace.length];
				if (where === 'policy') seam.policyThrows = { value };
				else seam.openThrows = { value };
				const said = await answered(press(u, 'beginExecute', { pwuId: spec }));
				seam.policyThrows = undefined;
				seam.openThrows = undefined;
				const step = latestStepOf(spec);
				seen.push([where, label, said.thrown, said.error, step.stepState, step.failed, seam.trace.slice(trace), seam.opens - opens]);
			}

		const WORDS = 'a thrown value that cannot be described';
		expect(
			seen,
			'a value that cannot be described escaped a catch before the try loop, left the step RUNNING, or was not said by the one describer'
		).toEqual(
			(['policy', 'opening'] as const).flatMap((where) =>
				['Object.create(null)', 'a revoked Proxy', 'an Error whose message getter throws'].map((label) => [
					where,
					label,
					'',
					`The model invocation did not run: ${WORDS}`,
					'FAILED',
					[WORDS],
					['fail-request'],
					0
				])
			)
		);
	});

	it('⛔ RED FIRST — a step refused before its try loop — its policy unresolved, or its producer not opened — says a failure the store refused or threw on recording beside the refusal, in D90’s form, and nothing escapes (the lead’s §18.2 (3))', async () => {
		const seen: { readonly error: string; readonly thrown: string }[] = [];
		for (const [where, recording] of [
			['policy', 'refused'],
			['policy', 'throws'],
			['opening', 'refused'],
			['opening', 'throws']
		] as const) {
			const { u, spec } = await aSpecification();
			if (where === 'policy') seam.policyThrows = { value: new Error('the context policy could not be resolved') };
			else seam.listThrows = 'the workspace could not be listed';
			if (recording === 'refused') seam.refuseBatch = (commands) => (failing(commands) ? 'the store refused the failure' : undefined);
			else seam.throwBatch = { when: failing, error: new Error('the store could not be written') };

			seen.push(await answered(press(u, 'beginExecute', { pwuId: spec })));

			seam.policyThrows = undefined;
			seam.listThrows = undefined;
			seam.refuseBatch = undefined;
			seam.throwBatch = undefined;
			expect(latestStepOf(spec).stepState, `arrangement: nothing could record the ${where} refusal’s failure`).toBe('RUNNING');
		}

		expect(seen.map((s) => s.thrown), 'a failure the store threw on escaped in the refusal’s place').toEqual(['', '', '', '']);
		// ⭑ Each answer: the refusal with its own reason first, then the recording's failure beside it — the page's `batchError` form (`<command>:
		// <message>`) for one the store refused, the one describer's for one it threw.
		const [refusal, recordingFailure] = [(s: { readonly error: string }) => s.error.split(' — and the failure could not be recorded: ')[0] ?? '', (s: { readonly error: string }) => s.error.split(' — and the failure could not be recorded: ')[1]];
		expect(
			seen.map((s) => [refusal(s).startsWith('The model invocation did not run: '), refusal(s).includes(s === seen[0] || s === seen[1] ? 'the context policy could not be resolved' : 'the workspace could not be listed')]),
			'the refusal with its own reason is not the answer'
		).toEqual([
			[true, true],
			[true, true],
			[true, true],
			[true, true]
		]);
		expect(seen.map(recordingFailure), 'the failure’s recording is not said beside the refusal, in D90’s form').toEqual([
			'FailExecutionStep: the store refused the failure',
			'the store could not be written',
			'FailExecutionStep: the store refused the failure',
			'the store could not be written'
		]);
	});
});

// ── ⭐⭐ L17b2 — design D73 with D86, D87 and D72 (`REG-D-166` (2), (3), (6); `REG-D-167` (1) to (3); the lead's rulings 2 to 11, 14, 16, 17, 19 and 22
// on L17b2's Stage 0) — THE HISTORIAN, THIRD IN THE STAGE, AND THE WAY BACK ITS RECORD OFFERS ──────────────────────────────────────────────────────
//
// ⭑ WHAT MUST HOLD: at a rejected sign-off the stage runs the Historian third, after the chapter and the Hypothesizer — a devin session over copies of
// the round's records and of the shared workspace (D86) — and records its assessment of the rejected unit under `pol_historical_consistency` beside the
// declared reviews, never folded into them: its rows, its verdict computed from them, its own validator id, its recommended action held by Gate B, and
// its recurrence citing the earlier records it names; the Unsticking Agent runs after it on an open recurrence. The page's way back then follows from
// those records alone (`wayBackOffer`): none before the stage; by the diagnosis after it; the Historian asked once more where it did not conclude; and
// none where it recommends the sponsor's decision or did not conclude twice, the page saying the sponsor decides. ⛔ No model and no devin: the
// Historian's program is the case's (`seam.historian`), behind the real call (`devinHistorianCall`), as the floor's devin is.

/** ⭐ L17b2 — the Historian's part, as its record names it, and its exchange's role (ruling 11). */
const HISTORIAN_PART = 'historical-assessment';
const HISTORIAN_ROLE = 'assurance-stage.historian';
afterAll(() => {
	for (const d of seam.sharedDirs) rmSync(d, { recursive: true, force: true });
});
/** ⭐ L17b2 — the Historian's time bound, set: required, with no default (ruling 16); design D84 fixes its value. */
const historianBoundSet = (): void => {
	vi.stubEnv('JPWB_HISTORIAN_CALL_MS', '600000');
};
/** ⭐ L17b2 — the Historian's answer (ruling 19): the declared answer over HC-01 to HC-05, each met but those `failed` names, and its two fields. */
function historianAnswer(
	o: {
		readonly failed?: readonly string[];
		readonly findings?: readonly unknown[];
		readonly recommendation?: string;
		readonly recurrence?: unknown;
		readonly recommendedControlAction?: unknown;
	} = {}
): string {
	const failed = new Set(o.failed ?? []);
	return JSON.stringify({
		findings:
			o.findings ??
			['HC-01', 'HC-02', 'HC-03', 'HC-04', 'HC-05'].map((id) => ({
				criterionId: id,
				failed: failed.has(id),
				statement: failed.has(id) ? 'The standard-input failure of the round before comes back.' : 'met'
			})),
		recommendation: o.recommendation ?? 'SATISFIED',
		residualUncertainty: [],
		recurrence: o.recurrence ?? null,
		recommendedControlAction: o.recommendedControlAction ?? null
	});
}
/** ⭐ L17b2 — the assessments of a unit under the Historian's policy, in the order recorded. */
const historianAssessmentsOf = (pwuId: string) =>
	listByType(getEngine(), 'ASSURANCE_ASSESSMENT').filter(
		(a) => a.state.assurancePolicyId === 'pol_historical_consistency' && ((a.state.subjectObjectIds as string[] | undefined) ?? []).includes(pwuId)
	);
/** ⭐ L17b2 — the Historian's exchanges, by their role. */
const historianExchanges = () => listByType(getEngine(), 'MODEL_EXCHANGE').filter((x) => x.state.invokerId === HISTORIAN_ROLE);
/** ⭐ L17b2 — one part of a direct press, by its name. */
const partOf = (done: Awaited<ReturnType<typeof runAssuranceStage>>, part: string): { readonly status?: string; readonly why?: string } | undefined =>
	'parts' in done ? done.parts.find((p) => p.part === part) : undefined;
/**
 * ⭐ L17b2 — what the page offers a unit for its way back, read as the page loads: the stage, D71's re-run, D72's send-back, the Historian asked
 * again (`historianAgainByPwu`), and the sponsor's decision where no way back is offered (`sponsorDecidesByPwu`).
 */
function wayBackOffersOf(u: Fixture, pwuId: string) {
	const page = unitLoad({ params: { id: u.undertakingId } } as never) as unknown as Record<string, Record<string, unknown> | undefined>;
	return {
		stage: page.assuranceStageByPwu?.[pwuId],
		rerun: page.rejectedRerunByPwu?.[pwuId],
		sendBack: page.sendBackByPwu?.[pwuId] as { readonly candidates: readonly { readonly id: string; readonly title: string }[] } | undefined,
		historianAgain: page.historianAgainByPwu?.[pwuId],
		sponsorDecides: page.sponsorDecidesByPwu?.[pwuId] as { readonly because?: unknown; readonly said?: unknown } | undefined
	};
}
/** ⭐ L17b2 — a diagnosis that names no candidate. */
const DIAGNOSIS_NONE = JSON.stringify({ hypotheses: [], named: null, confidence: 'cannot tell', guidance: '' });
/** ⭐ L17b2 — a direct press on Pi, the Historian's time bound set and its answer the case's; the Hypothesizer naming `named` (a unit's id, or none). */
async function pressWithHistorian(
	r: Awaited<ReturnType<typeof verificationRejected>>,
	named: string | null,
	// ⭐ L17b4 (D93) — and `rejects`, a case's own rejection, thrown as it is (the seam above). ⭐ L17b6 round 5 (§47.7) — and `script`, the fake's other
	// options (the seam above).
	historian?: (call: { readonly prompt: string }) => {
		readonly stdout?: string;
		readonly toolCalls?: readonly Record<string, unknown>[];
		readonly turn?: readonly unknown[];
		readonly fails?: string;
		readonly rejects?: unknown;
		readonly script?: Readonly<Record<string, unknown>>;
	},
	/** ⭐ L17b2 (item 4) — a diagnosis of the case's own, in place of the one naming `named`. */
	diagnosis?: string,
	/** ⭐ L17b6 round 5 (the lead's §47.7, item 10) — the Historian's time bound, in place of the set one, where a case holds the call to it. */
	boundMs?: string,
	/** ⭐ L17b7b (D99) — the stand-in's answers as given, and the commands its Hypothesizer reports, where a case sets them (`onPi`). */
	stand: { readonly asGiven?: boolean; readonly runs?: readonly (readonly string[])[] } = {}
) {
	historianBoundSet();
	if (boundMs !== undefined) vi.stubEnv('JPWB_HISTORIAN_CALL_MS', boundMs);
	seam.review = chapterAnswering;
	seam.historian = historian;
	// ⭐ L17b7b (D99) — ~~`const pi = onPi({ diagnosis: …, stepBack: STEP_BACK });`~~: and the case's `stand`.
	const pi = onPi({ diagnosis: diagnosis ?? (named === null ? DIAGNOSIS_NONE : DIAGNOSIS.replaceAll('SOURCE', named)), stepBack: STEP_BACK, ...stand });
	const done = await runAssuranceStage(r.ids.verification, pi.deps);
	return { done, pi };
}

describe('⭐⭐ L17b2 (D73, D86; rulings 2, 5, 6, 8 to 11, 16, 17, 19, 22) — the Historian, third in the stage: its call over copies, its assessment beside the declared reviews, and what it records', () => {
	it('⛔ RED FIRST — one press, on Pi: the chapter, the Hypothesizer, then the Historian — its assessment of the rejected unit under pol_historical_consistency, its rows, its verdict computed from them and never the reviewer’s recommendation, its completion under its own validator id, its recommended action, and its recurrence citing the earlier record it names — beside the declared reviews, never folded into them; then the Unsticking Agent, brought by that recurrence', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const decisions = listByType(getEngine(), 'DECISION').length;
		const reason = 'Build the reader in parts, each checked against a pipe.';
		const statement = 'The standard-input failure of the round comes back.';
		const { done, pi } = await pressWithHistorian(r, r.ids.source, () => ({
			stdout: historianAnswer({
				failed: ['HC-02'],
				recommendation: 'REJECTED',
				recurrence: { recurs: true, statement, earlierRecords: [roundId] },
				recommendedControlAction: { action: 'RESHAPE_PWU', reason }
			})
		}));

		expect.soft('parts' in done && done.parts.map((p) => [p.part, p.status]), 'the Historian is not the stage’s third part, the Unsticking Agent after it').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			[HISTORIAN_PART, 'recorded'],
			['step-back', 'recorded']
		]);
		const made = historianAssessmentsOf(r.ids.verification);
		expect(made.length, 'the Historian made no assessment of the rejected unit').toBe(1);
		const historian = made[0]!;
		const events = getEngine()
			.readAllEvents()
			.filter((e) => e.aggregateId === historian.id);
		expect.soft(historian.state.subjectObjectIds, 'its subject is not the rejected unit alone').toEqual([r.ids.verification]);
		expect.soft(historian.state.assessmentState, 'its verdict is not the one its rows compute (a MATERIAL criterion not met), or is the reviewer’s recommendation').toBe(
			'CONDITIONALLY_SATISFIED'
		);
		expect.soft(
			events
				.filter((e) => e.eventType === 'AssuranceCriterionEvaluated')
				.map((e) => [(e.payload as { criterionId?: unknown }).criterionId, (e.payload as { result?: unknown }).result]),
			'its criteria are not each recorded with its result'
		).toEqual([
			['HC-01', 'MET'],
			['HC-02', 'NOT_MET'],
			['HC-03', 'MET'],
			['HC-04', 'MET'],
			['HC-05', 'MET']
		]);
		expect.soft(
			events.filter((e) => e.eventType === 'AssuranceAssessmentCompleted').map((e) => (e.payload as { validatorId?: unknown }).validatorId),
			'it is not completed under its own validator id'
		).toEqual(['historian.historical-consistency']);
		// ⭐⭐ L17b2, Stage 3b (the lead's §33, item 4; brief-3b item 1) — STRENGTHENED (a test gap the mutant found: the producer dropped from the Historian's
		// completion SURVIVED every test) — ITS INDEPENDENCE FROM THE REJECTED UNIT'S EXECUTOR IS CHECKED (D73): its completion is handed the producer the
		// round's opening verdict names, so its policy's DIFFERENT_AGENT is verified against that producer, and its assessment keeps it.
		const roundProducer = listByType(getEngine(), 'ASSURANCE_ASSESSMENT').find((a) => a.id === roundId)?.state.producer;
		expect.soft(roundProducer, 'arrangement: the round’s opening verdict names the rejected unit’s executor as its producer').toBeDefined();
		expect.soft(
			[
				events.filter((e) => e.eventType === 'AssuranceAssessmentCompleted').map((e) => (e.payload as { independenceResult?: unknown }).independenceResult),
				historian.state.producer
			],
			'its independence from the rejected unit’s executor was not checked: its completion was not handed that executor as the producer'
		).toEqual([['VERIFIED'], roundProducer]);
		// ⭐ L17b2 (the lead's ruling on STOP 2 (A), §27) — RESTATED: ~~`historian.state.recommendedControlActions`~~, the assessment OBJECT's
		// field, which the kernel reports [] by construction ("silence, not a finding of 'none'", `assurance.ts`); read where the record keeps
		// it, the Historian's completion EVENT's `recommendedControlActions`, as the projection and the rule (`historianAsksOf`) read it. Its
		// promise and its message kept.
		expect.soft(
			events
				.filter((e) => e.eventType === 'AssuranceAssessmentCompleted')
				.map((e) => (e.payload as { recommendedControlActions?: unknown }).recommendedControlActions),
			'its recommended action is not recorded, with its reason'
		).toEqual([[{ action: 'RESHAPE_PWU', reason }]]);
		const recurrences = listByType(getEngine(), 'ASSURANCE_OBSERVATION').filter(
			(o) => o.state.assessmentId === historian.id && o.state.findingCode === 'KNOWN_FAILURE_RECURRENCE'
		);
		expect.soft(
			recurrences.map((o) => [o.state.disposition, o.state.subjectObjectIds, o.state.evidenceIds, o.state.statement]),
			'its recurrence is not recorded open on its assessment, citing the earlier record it names'
		).toEqual([['OPEN', [r.ids.verification], [roundId], statement]]);
		expect.soft(axesOf(r.ids.verification), 'the Historian’s assessment was folded into the unit’s own assurance').toEqual(['UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED']);
		expect.soft(verdictsOf(r.ids.verification, [COVERAGE, INTENT]), 'a declared verdict moved').toEqual(r.verdicts);
		expect.soft(listByType(getEngine(), 'DECISION').length, 'the stage recorded a Decision').toBe(decisions);
		expect.soft(pi.asked[1]?.prompt ?? '', 'the Unsticking Agent was not shown the Historian’s recurrence').toContain(`- [${recurrences[0]?.id ?? '(none)'}] ${statement}`);
	});

	// ⭐ RESTATED (L17b4, design D93; §11's rule for titles; ⭐ the whole old title kept, `L4C-B01`, where ~~'… and `workspace/`, …'~~ kept its end alone):
	// ~~'⛔ RED FIRST — its call: devin in a fresh folder of copies — the prompt (the rubric in the policy’s words, this sign-off’s failed criteria, the
	// narrative so far, the folder’s layout, its index first), its project configuration, `records/` named by their ids with `INDEX.md` (each rejecting
	// verdict, the chapter, the diagnosis, each candidate, and the recorded conversations — the Hypothesizer’s very bytes), and `workspace/`, a copy of the
	// shared workspace; its user configuration beside it, outside what it may read; the selected reviewer’s model, the time bound set; both folders removed
	// after the call'~~ — no user configuration is
	// passed (REG-D-197): the host folder beside it holds the export alone, and devin is named no `--config`.
	// ⭐ RESTATED (L17b6, design D94; the lead's §39): ~~'… and `workspace/`, a copy of the shared workspace; its export beside it, outside what it may read,
	// and no --config; the selected reviewer’s model, the time bound set; both folders removed after the call'~~ (the whole old title as it stood above, its
	// head unchanged) — devin acp writes no export: its session is deleted after its turn.
	it('⛔ RED FIRST — its call: devin in a fresh folder of copies — the prompt (the rubric in the policy’s words, this sign-off’s failed criteria, the narrative so far, the folder’s layout, its index first), its project configuration, `records/` named by their ids with `INDEX.md` (each rejecting verdict, the chapter, the diagnosis, each candidate, and the recorded conversations — the Hypothesizer’s very bytes), and `workspace/`, a copy of the shared workspace; no export, and no --config; the selected reviewer’s model, the time bound set; its session deleted; both folders removed after the call', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const { pi } = await pressWithHistorian(r, r.ids.source);
		expect(seam.historianCalls.length, 'the Historian was not called, once').toBe(1);
		const call = seam.historianCalls[0]!;
		const prompt = call.files['prompt.txt'] ?? '';
		for (const c of policyOf('pol_historical_consistency').criteria)
			expect.soft(prompt, `its prompt does not hold ${c.id} in the policy’s words`).toContain(`- ${c.id}: ${c.description}`);
		expect.soft(prompt, 'its prompt does not hold this sign-off’s failed criteria').toContain('The standard-input mode exits 1: the reader Source wrote cannot read a pipe.');
		expect.soft(prompt, 'its prompt does not hold the narrative so far').toContain(`The record ${roundId} stands as it was given.`);
		expect.soft(prompt, 'its prompt does not name its records’ index').toContain('records/INDEX.md');
		expect.soft(prompt, 'its prompt does not ask it to check its claims against the copies').toContain('Check each claim you make against these copies, and cite the file it rests on.');
		const idOf = (part: string) => String((stageEvidenceOf(part)[0]?.state.contentReference as { artifactId?: string } | undefined)?.artifactId ?? '');
		const records = Object.keys(call.files)
			.filter((f) => f.startsWith('records/'))
			.map((f) => f.slice('records/'.length));
		const conversations = pi.asked[0]?.recordFiles ?? [];
		expect.soft(conversations.length, 'arrangement: the Hypothesizer was given recorded conversations').toBeGreaterThan(0);
		expect.soft(records, 'its records are not each named by its id, with their index').toEqual(
			expect.arrayContaining([
				'INDEX.md',
				`${roundId}.json`,
				`${r.verdicts[1]!.assessmentId}.json`,
				`${idOf('narrative-chapter')}.json`,
				`${idOf('fault-diagnosis')}.json`,
				...[r.ids.verification, r.ids.spec, r.ids.build, r.ids.source, r.ids.tests, r.ids.lint].map((id) => `${id}.json`),
				...conversations
			])
		);
		for (const f of conversations) expect.soft(call.files[`records/${f}`], `${f} is not the Hypothesizer’s very bytes`).toBe(pi.asked[0]?.recordTexts[f]);
		for (const f of records.filter((x) => x !== 'INDEX.md')) expect.soft(call.files['records/INDEX.md'] ?? '', `its index does not name ${f}`).toContain(`${f} — `);
		expect.soft(call.files['workspace/src/reader.ts'], 'its workspace is not a copy of the shared workspace').toBe('export const read = () => "";\n');
		const tool = await import('../tools/devin-historian.js');
		expect.soft(call.files['.devin/config.json'], 'its project configuration is not its own').toBe(tool.HISTORIAN_PROJECT_CONFIG);
		// ⭐ L17b4 (D93; REG-D-197) — ~~`expect.soft(call.userConfig, 'its user configuration is not its own').toBe(tool.HISTORIAN_USER_CONFIG);`~~
		// ~~`const configPath = call.args[call.args.indexOf('--config') + 1] ?? '';`~~
		// ~~`expect.soft(configPath !== '' && !configPath.startsWith(`${call.cwd}/`) && !configPath.startsWith(`${call.cwd}\\`), 'its user configuration is inside what it may read').toBe(true);`~~
		expect.soft(call.args, 'it is named a --config file').not.toContain('--config');
		// ⭐ L17b6 (D94) — ~~`const exportPath = call.args[call.args.indexOf('--export') + 1] ?? '';`~~ ~~`expect.soft(exportPath !== '' && … , 'its export is
		// inside what it may read').toBe(true);`~~: no export is named, written or read; and `devin acp` is the program's first word.
		expect.soft([call.args[0], call.args.includes('--export')], 'it is not devin acp, or it names an export').toEqual(['acp', false]);
		expect.soft(call.args[call.args.indexOf('--model') + 1], 'it is not called with the selected reviewer’s model').toBe('fixture-assurance-model');
		expect.soft(call.timeout, 'it is not called with the time bound set').toBe(600_000);
		// ⭐ L17b4 — ~~`expect.soft([existsSync(call.cwd), existsSync(configPath)], 'its folder, or its host folder, was kept after the call').toEqual([false, false]);`~~
		// ⭐ L17b6 — ~~`existsSync(dirname(exportPath))`~~: the host folder by its name beside the folder.
		expect.soft([existsSync(call.cwd), existsSync(`${call.cwd}.host`)], 'its folder, or its host folder, was kept after the call').toEqual([false, false]);
	});

	// ⭐ RESTATED (L17b6, design D94; the lead's §39, Q3, Q11): ~~'⛔ RED FIRST — its exchange: its role’s own, on the ASSURANCE plane under
	// pol_historical_consistency over the round, one the recording leaves out as the stage’s; its tool observation says it could not watch the session and
	// points at where its tool calls and its export are kept; and its stage record holds its answer, its tool calls with their paths, its exchange and its
	// assessment (ruling 11)'~~ — the adapter reads each call from devin's own notices now, and nothing is stored in the export's place.
	it('⛔ RED FIRST — its exchange: its role’s own, on the ASSURANCE plane under pol_historical_consistency over the round, one the recording leaves out as the stage’s; its tool observation says it reads the calls from devin’s own notices and where they are kept, and points at no export; and its stage record holds its answer, its tool calls with their kinds and paths, its exchange and its assessment (ruling 11; D94)', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const answer = historianAnswer();
		// ⭐ L17b6 — ~~`const exported = JSON.stringify({ … tool_calls: [{ tool_call_id: 'call_0', function_name: 'read', arguments: { file_path:
		// 'records/INDEX.md' } }] … });`~~: the call's notice, as acp-06 line 30 gives one.
		const read = { sessionUpdate: 'tool_call', toolCallId: 'call_0', title: 'Read file', kind: 'read', rawInput: { file_path: 'records/INDEX.md' }, _meta: { 'cognition.ai/inferenceToolName': 'read' } };
		await pressWithHistorian(r, r.ids.source, () => ({ stdout: answer, toolCalls: [read] }));
		const exchanges = historianExchanges();
		expect(exchanges.length, 'the Historian’s exchange is not recorded under its role').toBe(1);
		const x = exchanges[0]!;
		expect.soft(
			[x.state.plane, x.state.assurancePolicyId, x.state.subjectObjectId, x.state.subjectObjectType],
			'its exchange is not on the ASSURANCE plane under its policy, over the round'
		).toEqual(['ASSURANCE', 'pol_historical_consistency', roundId, 'ASSURANCE_ASSESSMENT']);
		expect.soft(isAssuranceStageExchange(x.state), 'the recording would not leave its exchange out as the stage’s').toBe(true);
		const reason = String((x.state.observedToolCalls as { reason?: unknown } | undefined)?.reason ?? '');
		expect.soft(reason, 'its tool observation does not say where its tool calls are kept').toContain(`${HISTORIAN_PART} record of the round`);
		// ⭐ L17b6 (D94; §39, Q11) — ~~`expect.soft(reason, 'its tool observation does not point at its export').toContain("The backing tool's own export of
		// this session");`~~: it says the calls are read from devin's notices, and it points at no export, since nothing is stored in the export's place.
		expect.soft(reason, 'its tool observation does not say the calls are read from devin’s own notices').toContain('reads each tool call from devin’s own notices');
		expect.soft(reason, 'its tool observation points at an export').not.toContain("The backing tool's own export of this session");
		const rec = stageEvidenceOf(HISTORIAN_PART);
		expect.soft(rec.length, 'its stage record is not recorded once').toBe(1);
		const artifact = getObject(getEngine(), String((rec[0]?.state.contentReference as { artifactId?: string } | undefined)?.artifactId ?? '')) ?? {};
		const held = JSON.parse((await getArtifactStore().get(String(artifact.storageKey ?? ''))) ?? '{}') as Record<string, unknown>;
		expect.soft(held.answer, 'its stage record does not hold its answer').toBe(answer);
		// ⭐ L17b6 — ~~`{ name: 'read', paths: ['records/INDEX.md'], inside: true, allowed: true }`~~: and its toolCallId and its kind.
		expect.soft(held.toolCalls, 'its stage record does not hold its tool calls with their paths').toEqual([
			{ toolCallId: 'call_0', name: 'read', kind: 'read', paths: ['records/INDEX.md'], inside: true, allowed: true }
		]);
		expect.soft([held.exchangeId, held.assessmentId], 'its stage record does not name its exchange and its assessment').toEqual([
			x.id,
			historianAssessmentsOf(r.ids.verification)[0]?.id
		]);
	});

	// ⭐⭐ L17b6 (D94; REG-D-204; the lead's §39, Q3) — T12: THE RECORD OF THE CALL, THROUGH THE STAGE.
	it('⛔ RED FIRST — L17b6 (D94): through the stage, the Historian’s record holds each call by its name, its kind, its paths and whether each is inside, each request the workbench refused, the words around its answer and its working remarks; a refused call of another kind is a MATERIAL finding on its assessment', async () => {
		const r = await verificationRejected();
		const answer = historianAnswer();
		const LEAD_IN = 'I have read the records. Here is my judgment.\n';
		const exec = { sessionUpdate: 'tool_call', toolCallId: 'call_x', title: 'Ran ls', kind: 'execute', rawInput: { command: 'ls' }, _meta: { 'cognition.ai/inferenceToolName': 'exec' } };
		await pressWithHistorian(r, r.ids.source, () => ({
			turn: [{ message: 'I’ll read the index first.' }, { notice: exec }, { ask: { toolCallId: 'call_x' } }, { message: LEAD_IN }, { message: answer }, { end: 'end_turn' }]
		}));
		const rec = stageEvidenceOf(HISTORIAN_PART);
		const artifact = getObject(getEngine(), String((rec[0]?.state.contentReference as { artifactId?: string } | undefined)?.artifactId ?? '')) ?? {};
		const held = JSON.parse((await getArtifactStore().get(String(artifact.storageKey ?? ''))) ?? '{}') as Record<string, unknown>;
		expect(held.toolCalls, 'its stage record does not hold each call by its kind').toEqual([
			{ toolCallId: 'call_x', name: 'exec', kind: 'execute', paths: [], inside: true, allowed: false }
		]);
		expect.soft(held.requests, 'its stage record does not hold each request the workbench refused').toEqual([{ toolCallId: 'call_x', name: 'exec', kind: 'execute', answer: 'reject_once' }]);
		expect.soft([held.answer, held.aroundAnswer], 'its stage record does not hold its answer and the words around it').toEqual([answer, { before: LEAD_IN, after: '' }]);
		expect.soft(held.workingRemarks, 'its stage record does not hold its working remarks').toEqual(['I’ll read the index first.']);
		expect.soft((held.session as { deleted?: unknown } | undefined)?.deleted, 'its stage record does not say its session was deleted').toBe(true);
		const made = historianAssessmentsOf(r.ids.verification)[0];
		const findings = listByType(getEngine(), 'ASSURANCE_OBSERVATION').filter((o) => made !== undefined && o.state.assessmentId === made.id);
		expect.soft(findings.map((o) => [o.state.findingCode, o.state.severity]), 'a refused call of another kind is not a MATERIAL finding on its assessment').toEqual([
			['HISTORIAN_TOOL_NOT_ALLOWED', 'MATERIAL']
		]);
		// ⭑ CONTROL (§39, item 10) — no raw devin message is stored: its initialize named a path under the home folder.
		expect.soft(JSON.stringify(held), '⭑ CONTROL — the record holds devin’s initialize’s home-folder path').not.toContain('mcp_config.json');
	});

	// ⭐⭐ L17b6 round 4 — the lead's §45.3 — A LINE THAT IS NOT JSON, THROUGH THE STAGE: the record's audit is given the session's count, by the audit's one
	// definition (`historianToolCallsOf`), so the record's toolCalls agree with the session's calls, and the assessment carries the finding.
	it('⛔ RED FIRST — L17b6 round 4 (the lead’s §45.3): through the stage, a Historian session whose output held a line that is not JSON gives its assessment ONE HISTORIAN_TOOL_CALLS_UNREADABLE finding (MATERIAL), naming the count, and its record no tool call', async () => {
		const r = await verificationRejected();
		const read = { sessionUpdate: 'tool_call', toolCallId: 'call_u', title: 'Read file', kind: 'read', rawInput: { file_path: 'records/INDEX.md' }, _meta: { 'cognition.ai/inferenceToolName': 'read' } };
		await pressWithHistorian(r, r.ids.source, () => ({ turn: [{ notice: read }, { line: 'not json at all' }, { message: historianAnswer() }, { end: 'end_turn' }] }));
		const rec = stageEvidenceOf(HISTORIAN_PART);
		const artifact = getObject(getEngine(), String((rec[0]?.state.contentReference as { artifactId?: string } | undefined)?.artifactId ?? '')) ?? {};
		const held = JSON.parse((await getArtifactStore().get(String(artifact.storageKey ?? ''))) ?? '{}') as Record<string, unknown>;
		const made = historianAssessmentsOf(r.ids.verification)[0];
		const findings = listByType(getEngine(), 'ASSURANCE_OBSERVATION').filter((o) => made !== undefined && o.state.assessmentId === made.id);
		expect(findings.map((o) => [o.state.findingCode, o.state.severity]), 'a line that is not JSON is not one MATERIAL finding on its assessment').toEqual([
			['HISTORIAN_TOOL_CALLS_UNREADABLE', 'MATERIAL']
		]);
		expect.soft(String(findings[0]?.state.statement ?? ''), 'the finding does not name the count').toContain('devin wrote 1 line that could not be read as a message');
		expect.soft([held.toolCalls, (held.session as { unreadLines?: unknown } | undefined)?.unreadLines], 'its record holds a tool call, or does not count the line').toEqual([[], 1]);
	});

	// ⭐⭐ L17b6 round 5 — the lead's §47.7, items 8 to 10 — RULED BEHAVIOURS NO STAGE TEST REACHED, through the stage. The code already holds each, so each
	// test is green at the staged code, and its red is its mutant's, observed.
	/** The Historian's stage record a press makes: the one its part records that the press finds not there before it. */
	const historianRecordOf = async (press: () => Promise<unknown>): Promise<Record<string, unknown>> => {
		const before = new Set(stageEvidenceOf(HISTORIAN_PART).map((e) => e.id));
		await press();
		const rec = stageEvidenceOf(HISTORIAN_PART).filter((e) => !before.has(e.id));
		expect(rec.length, 'arrangement: the press made not one Historian record').toBe(1);
		const artifact = getObject(getEngine(), String((rec[0]?.state.contentReference as { artifactId?: string } | undefined)?.artifactId ?? '')) ?? {};
		return JSON.parse((await getArtifactStore().get(String(artifact.storageKey ?? ''))) ?? '{}') as Record<string, unknown>;
	};

	// Item 8 (§39, Q2's named departure; `exchange-capture.ts` `spanOf`, `historian-part.ts` `spanInReply`) — THE HISTORIAN'S EXCHANGE KEEPS ITS ANSWER, THE
	// ONE OBJECT, AS ITS ANSWER SPAN, and its working remarks and the words around the answer as its volunteered reasoning. Here its remarks hold braces,
	// where `splitAnswerSpan` alone (the first `{` to the last `}`) would take them into the answer.
	it('⛔ RED FIRST — L17b6 round 5 (the lead’s §47.7, item 8; §39, Q2): through the stage, the Historian’s exchange keeps its answer, the one object, as its answer span, and its working remarks and the words around its answer as its volunteered reasoning — braces in its remarks, where splitAnswerSpan alone would split otherwise', async () => {
		const r = await verificationRejected();
		const answer = historianAnswer();
		const REMARKS = 'I’ll read {records/INDEX.md} first, then {prompt.txt}.';
		const LEAD_IN = 'I have read the records. Here is my judgment.\n';
		const read = { sessionUpdate: 'tool_call', toolCallId: 'call_s', title: 'Read file', kind: 'read', rawInput: { file_path: 'records/INDEX.md' }, _meta: { 'cognition.ai/inferenceToolName': 'read' } };
		await pressWithHistorian(r, r.ids.source, () => ({ turn: [{ message: REMARKS }, { notice: read }, { message: LEAD_IN }, { message: answer }, { end: 'end_turn' }] }));
		const x = historianExchanges().find((e) => e.state.subjectObjectId === r.verdicts[0]!.assessmentId);
		const bytesOf = async (ref: unknown): Promise<string | undefined> =>
			(await getArtifactStore().get(String((ref as { storageKey?: unknown } | undefined)?.storageKey ?? ''))) ?? undefined;
		expect(await bytesOf(x?.state.answerSpanRef), 'its answer span is not its answer, the one object').toBe(answer);
		expect.soft(await bytesOf(x?.state.volunteeredReasoningRef), 'its volunteered reasoning is not its working remarks and the words around its answer').toBe(REMARKS + LEAD_IN);
	});

	// Item 9 (§39, Q12; `historian-part.ts`'s model) — THE ASSESSMENT, ITS EXCHANGE AND ITS EVALUATOR NAME THE LABEL devin RAN THE TURN UNDER (the fake's
	// `agent_stopped`, as acp-06's names `SWE-2 Max`), AND THE SELECTED REVIEWER'S MODEL WHERE devin GIVES NONE (constructed: every log gives one).
	it('⛔ RED FIRST — L17b6 round 5 (the lead’s §47.7, item 9; §39, Q12): through the stage, the Historian’s assessment, its exchange and its evaluator name the label devin ran the turn under, SWE-2 Max — and the selected reviewer’s model where devin gives no label', async () => {
		const named = async (script: Readonly<Record<string, unknown>>): Promise<unknown[]> => {
			const r = await verificationRejected();
			await pressWithHistorian(r, r.ids.source, () => ({ stdout: historianAnswer(), script }));
			const made = historianAssessmentsOf(r.ids.verification)[0];
			const evaluator = made?.state.evaluator as { modelId?: unknown; displayName?: unknown } | undefined;
			const x = historianExchanges().find((e) => e.state.subjectObjectId === r.verdicts[0]!.assessmentId);
			return [evaluator?.modelId, evaluator?.displayName, (x?.state.resolvedModel as { value?: unknown } | undefined)?.value];
		};
		expect(await named({}), 'its assessment’s evaluator, or its exchange, does not name the label devin ran the turn under').toEqual(['SWE-2 Max', 'devin (SWE-2 Max)', 'SWE-2 Max']);
		expect.soft(await named({ modelLabel: null }), 'where devin gives no label, they do not name the selected reviewer’s model').toEqual([
			'fixture-assurance-model',
			'devin (fixture-assurance-model)',
			'fixture-assurance-model'
		]);
	});

	// Item 10 (§39, Q3, Q4; `historian-part.ts`'s session facts) — A HISTORIAN CALL HELD TO ITS BOUND, THROUGH THE STAGE: its record holds the cancel, and
	// whether its turn ended after it — ended, as devin ends it at the cancel, and not, where devin ignores the cancel (the waits after the bound a few
	// milliseconds, through the seam).
	it('⛔ RED FIRST — L17b6 round 5 (the lead’s §47.7, item 10; §39, Q3, Q4): through the stage, a Historian call held to its bound fails, its record holding the cancel and whether its turn ended after it — it did, where devin ends the turn at the cancel, and it did not, where devin ignores the cancel', async () => {
		seam.historianWaits = { cancelGraceMs: 50, deleteWaitMs: 50, stopWaitMs: 20 };
		const heldTo = async (script: Readonly<Record<string, unknown>>): Promise<unknown[]> => {
			const r = await verificationRejected();
			const held = await historianRecordOf(() => pressWithHistorian(r, r.ids.source, () => ({ turn: [{ message: 'Reading.' }, { hold: true }], script }), undefined, '300'));
			const s = held.session as { cancelled?: unknown; turnEndedAfterCancel?: unknown } | undefined;
			return [String(held.failed ?? '').includes('at its time bound of 300 ms'), s?.cancelled, s?.turnEndedAfterCancel];
		};
		expect(await heldTo({}), 'its record does not hold the cancel, and that its turn ended after it').toEqual([true, true, true]);
		expect.soft(await heldTo({ onCancel: 'ignore' }), 'its record does not hold the cancel, and that its turn did not end after it').toEqual([true, true, false]);
	});

	// ⭐ RESTATED (L17b6, design D94; the lead's §39, Q9): ~~'⛔ RED FIRST — a read outside its folder, and a tool not allowed, are each a MATERIAL finding on
	// its assessment, naming the path or the tool, and lower its verdict; an export whose calls cannot be read is a finding too, never a clean bill (rulings
	// 2 (B), 17)'~~ — read from the session's notices: a call of a kind other than read or search, and a notice whose call cannot be read.
	it('⛔ RED FIRST — a read outside its folder, and a call of a kind other than read or search, are each a MATERIAL finding on its assessment, naming the path or the call, and lower its verdict; a notice whose call cannot be read is a finding too, never a clean bill (rulings 2 (B), 17; D94)', async () => {
		const seen: { codes: unknown[]; statements: string; verdict: unknown }[] = [];
		const notice = (toolCallId: string, name: string, kind: string, rawInput: Record<string, unknown>) => ({
			sessionUpdate: 'tool_call',
			toolCallId,
			kind,
			rawInput,
			_meta: { 'cognition.ai/inferenceToolName': name }
		});
		// ⭐ L17b6 — ~~`for (const exported of [JSON.stringify({ … tool_calls: [c0 read records/INDEX.md, c1 read ../outside.txt, c2 exec ls] … }), 'not json'])`~~
		for (const toolCalls of [
			[
				notice('c0', 'read', 'read', { file_path: 'records/INDEX.md' }),
				notice('c1', 'read', 'read', { file_path: '../outside.txt' }),
				notice('c2', 'exec', 'execute', { command: 'ls' })
			],
			[{ sessionUpdate: 'tool_call', toolCallId: 'c9', kind: 'read' }]
		]) {
			const r = await verificationRejected();
			await pressWithHistorian(r, r.ids.source, () => ({ stdout: historianAnswer(), toolCalls }));
			const made = historianAssessmentsOf(r.ids.verification)[0];
			const findings = listByType(getEngine(), 'ASSURANCE_OBSERVATION').filter((o) => made !== undefined && o.state.assessmentId === made.id);
			seen.push({
				codes: findings.map((o) => [o.state.findingCode, o.state.severity]),
				statements: findings.map((o) => String(o.state.statement)).join(' | '),
				verdict: made?.state.assessmentState
			});
		}
		expect.soft(
			seen.map((s) => s.codes),
			'a read outside its folder, a tool not allowed, or an unreadable export is not a MATERIAL finding on its assessment'
		).toEqual([
			[
				['HISTORIAN_READ_OUTSIDE_FOLDER', 'MATERIAL'],
				['HISTORIAN_TOOL_NOT_ALLOWED', 'MATERIAL']
			],
			[['HISTORIAN_TOOL_CALLS_UNREADABLE', 'MATERIAL']]
		]);
		expect.soft(seen[0]?.statements ?? '', 'the read outside its folder does not name its path').toContain('../outside.txt');
		expect.soft(seen[0]?.statements ?? '', 'the tool not allowed is not named').toContain('exec');
		// ⭐ L17b6 — ~~`'its tool calls could not be read from its export'`~~
		expect.soft(seen[1]?.statements ?? '', 'an unreadable export is not said').toContain('its tool calls could not be read from its notices');
		expect.soft(seen.map((s) => s.verdict), 'a finding did not lower its verdict, every criterion met').toEqual(['CONDITIONALLY_SATISFIED', 'CONDITIONALLY_SATISFIED']);
	});

	it('⛔ RED FIRST — Gate B: a recommended action the policy does not permit, or one that is not a string, refuses the completion — the Historian’s part recorded failing in Gate B’s words, nothing of its assessment left (one batch), and the rule reading it as not concluded (rulings 5, 22)', async () => {
		const seen: { status: unknown; why: string; left: readonly number[]; offers: readonly boolean[] }[] = [];
		for (const action of ['CHANGE_MODEL', 42] as const) {
			const r = await verificationRejected();
			const observations = listByType(getEngine(), 'ASSURANCE_OBSERVATION').length;
			const { done } = await pressWithHistorian(r, r.ids.source, () => ({
				stdout: historianAnswer({
					failed: ['HC-02'],
					recurrence: { recurs: true, statement: 'It comes back.', earlierRecords: [r.verdicts[0]!.assessmentId] },
					recommendedControlAction: { action, reason: 'Try another model.' }
				})
			}));
			const part = partOf(done, HISTORIAN_PART);
			const offers = wayBackOffersOf(r.u, r.ids.verification);
			seen.push({
				status: part?.status,
				why: part?.why ?? '',
				left: [historianAssessmentsOf(r.ids.verification).length, listByType(getEngine(), 'ASSURANCE_OBSERVATION').length - observations],
				offers: [offers.historianAgain !== undefined, offers.rerun !== undefined, offers.sendBack !== undefined]
			});
		}
		expect.soft(seen.map((s) => s.status), 'an action outside the policy’s list did not make the Historian’s part fail').toEqual(['failing', 'failing']);
		expect.soft(seen[0]?.why ?? '', 'Gate B’s words are not recorded').toContain('the validator recommended control action(s) [CHANGE_MODEL] that this policy does not permit (§11)');
		expect.soft(seen[1]?.why ?? '', 'an action that is not a string is not named as the others are').toContain('[42] that this policy does not permit (§11)');
		expect.soft(seen.map((s) => s.left), 'a refused completion left its assessment or its observations').toEqual([
			[0, 0],
			[0, 0]
		]);
		expect.soft(seen.map((s) => s.offers), 'a refused completion is not read as not concluded: the Historian asked again, and no way back').toEqual([
			[true, false, false],
			[true, false, false]
		]);
	});

	// ⭐ L17b2 addendum (the lead's §27, item 7) — two of the Historian's record files of one name: its folder is not written, and it is recorded not
	// run, saying why and naming the name. No record names collide as the stage names them (each by its own id), so the case hands the real check its
	// records with the first one twice, at the seam (`seam.historianRecordsChecked`).
	it('⛔ RED FIRST — two record files of one name: the Historian is recorded not run, with why naming the name — its folder never written, devin never called, nothing recorded of it', async () => {
		const r = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		let doubled = '';
		seam.historianRecordsChecked = (records) => {
			doubled = records[0]?.file ?? '';
			return [...records, ...records.slice(0, 1)];
		};
		const calls = seam.historianCalls.length;
		const exchanges = historianExchanges().length;
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, writerPrint: async (prompt: string) => chapterAnswering(prompt) ?? '' });
		const part = partOf(done, HISTORIAN_PART);
		expect
			.soft([part?.status, doubled !== '' && (part?.why ?? '').includes(`records/${doubled}`)], 'two record files of one name: the Historian is not recorded not run, naming the name')
			.toEqual(['not-run', true]);
		expect
			.soft(
				[seam.historianCalls.length - calls, historianExchanges().length - exchanges, historianAssessmentsOf(r.ids.verification).length],
				'its folder was written and devin called, or something of it recorded'
			)
			.toEqual([0, 0, 0]);
	});

	// ⭐ §7 (Q1) — RESTATED, its title with it: ~~"a shared workspace with no directory to copy"~~ not run → a shared workspace in memory is copied
	// through the port, file by file, and the Historian runs; and the two ways a copy would be partial are each not run (no partial copy).
	it('⛔ RED FIRST — where the Historian cannot run, it is recorded not run, saying why, and nothing of it is called or recorded: the selected reviewer agy; the stand-in with no Historian given; a refused selection; a replay; its time bound unset; devin’s version not the one measured; a file the shared workspace lists but cannot read, or a listing that fails (no partial copy) — while the stand-in with a Historian given runs it, and so does a shared workspace in memory, copied file by file (rulings 2 (A), 6, 16; §7, Q1)', async () => {
		const defaults = (): void => {
			vi.unstubAllEnvs();
			vi.stubEnv('PATH', noProgramsDirectory());
			for (const v of LIVE_BACKEND_VARIABLES) vi.stubEnv(v, undefined);
			vi.stubEnv('JPWB_ASSURANCE_TOOL', 'devin');
			vi.stubEnv('JPWB_ASSURANCE_MODEL', 'fixture-assurance-model');
			historianBoundSet();
		};
		// ⭐ L17b6 (D94) — ~~`const historianExec = async (_file, args) => { writeFileSync(args[args.indexOf('--export') + 1] ?? …); return { stdout:
		// historianAnswer() }; };`~~: the case’s own seam is a spawn of devin’s ACP server, the fake, answering it.
		const historianSpawn = (launch: import('../tools/devin-historian.js').HistorianLaunch) =>
			fakeAcp({ turn: [{ message: historianAnswer() }, { end: 'end_turn' }] }).spawn(launch);
		const GIVEN = 'the stand-in, a Historian given';
		// ⭐ §7 (Q1) — the shared workspace in memory, holding two files, for the three cases that read one: whole; a file it lists but cannot read; a
		// listing that fails.
		const IN_MEMORY = 'a shared workspace in memory';
		const IN_MEMORY_FILES: Readonly<Record<string, string>> = { 'src/reader.ts': 'export const read = () => "";\n', 'notes/plan.md': '# The plan\n' };
		const sharedInMemoryFor = async (name: string, undertakingId: string): Promise<Workspace | undefined> => {
			if (![IN_MEMORY, 'a file listed but not read', 'a listing that fails'].includes(name)) return undefined;
			const ws = createInMemoryWorkspace({ ownerKind: 'UNDERTAKING', ownerId: undertakingId, purgeability: 'RETAINED_BY_PARTICIPATION' });
			for (const [path, text] of Object.entries(IN_MEMORY_FILES)) await ws.writeFile(path, text);
			if (name === 'a file listed but not read') return { ...ws, readFile: async (path: string) => (path === 'src/reader.ts' ? undefined : ws.readFile(path)) };
			if (name === 'a listing that fails')
				return {
					...ws,
					list: async () => {
						throw new Error('the listing failed: EIO');
					}
				};
			return ws;
		};
		const cases: readonly (readonly [string, Readonly<Record<string, string | undefined>>, string])[] = [
			['agy', { JPWB_ASSURANCE_TOOL: 'agy', JPWB_JUDGE_MODEL: 'fixture-judge-model' }, 'the selected reviewer is agy'],
			['the stand-in, no Historian given', { JPWB_ASSURANCE_TOOL: undefined, JPWB_ASSURANCE_MODEL: undefined }, 'the selected reviewer is the stand-in'],
			['a refused selection', { JPWB_ASSURANCE_MODEL: undefined }, 'none can run'],
			['a replay', { JPWB_ASSURANCE_TOOL: undefined, JPWB_ASSURANCE_MODEL: undefined, JPWB_REPLAY: join(TMP, 'a-recording') }, 'a replay does not replay the assurance stage'],
			['its time bound unset', { JPWB_HISTORIAN_CALL_MS: undefined }, 'its time bound is not set: design D84 measures it'],
			['another devin version', {}, '3000.11.300'],
			// ⭐ §7 (Q1) — ~~`['no directory to copy', {}, 'no directory on disk to copy']`~~: a shared workspace in memory is copied through the port, file by
			// file, and the Historian runs; a file it lists but cannot read, or a listing that fails, leaves it not run, naming the file or why.
			[IN_MEMORY, {}, ''],
			['a file listed but not read', {}, 'src/reader.ts'],
			['a listing that fails', {}, 'the listing failed: EIO'],
			[GIVEN, { JPWB_ASSURANCE_TOOL: undefined, JPWB_ASSURANCE_MODEL: undefined }, '']
		];
		const seen: (readonly [string, unknown, boolean])[] = [];
		// ⭐ §7 (Q1) — what the Historian's `workspace/` held at its call, in the case whose shared workspace is in memory.
		let inMemoryCopy: Record<string, string> = {};
		const quiet: (readonly [string, number, number])[] = [];
		for (const [name, env, why] of cases) {
			defaults();
			const r = await verificationRejected();
			for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
			seam.historianVersion = name === 'another devin version' ? 'devin 3000.11.300 (abc)' : 'devin 3000.11.234 (92c83011d113)';
			seam.historianPassThrough = name === GIVEN;
			seam.review = chapterAnswering;
			const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
			const calls = seam.historianCalls.length;
			const inMemory = await sharedInMemoryFor(name, r.u.undertakingId);
			const exchanges = historianExchanges().length;
			const done = await runAssuranceStage(r.ids.verification, {
				...pi.deps,
				writerPrint: async (prompt: string) => chapterAnswering(prompt) ?? '',
				// ⭐ §7 (Q1) — ~~`name === 'no directory to copy' ? { sandboxOf: () => ({ workspace: createInMemoryWorkspace(…) }) } : {}`~~ the case's shared
				// workspace in memory, where it reads one.
				...(inMemory === undefined ? {} : { sandboxOf: () => ({ workspace: inMemory }) as never }),
				...(name === GIVEN ? { historianSpawn, historianVersionOf: async () => 'devin 3000.11.234 (92c83011d113)' } : {})
			});
			const part = partOf(done, HISTORIAN_PART);
			seen.push([name, part?.status, why === '' || (part?.why ?? '').includes(why)]);
			if (name === IN_MEMORY && seam.historianCalls.length > calls)
				inMemoryCopy = Object.fromEntries(Object.entries(seam.historianCalls.at(-1)?.files ?? {}).filter(([p]) => p.startsWith('workspace/')));
			if (why !== '')
				quiet.push([name, seam.historianCalls.length - calls + (historianExchanges().length - exchanges), historianAssessmentsOf(r.ids.verification).length]);
		}
		expect.soft(seen, 'a case is not recorded not run, saying why — or the stand-in with a Historian given does not run it').toEqual(
			cases.map(([name, , why]) => [name, why === '' ? 'recorded' : 'not-run', true])
		);
		expect.soft(quiet, 'a Historian that could not run was called, or recorded something').toEqual(
			cases.filter(([, , why]) => why !== '').map(([name]) => [name, 0, 0])
		);
		// ⭐ §7 (Q1) — and the shared workspace in memory reached the Historian's `workspace/` whole, each file at its path.
		expect.soft(inMemoryCopy, 'a shared workspace in memory was not copied, file by file, into the Historian’s workspace/').toEqual(
			Object.fromEntries(Object.entries(IN_MEMORY_FILES).map(([path, text]) => [`workspace/${path}`, text]))
		);
	// ⭐ Its own bound: ten Undertakings rejected, one per case, about five seconds each — past the file's 60 s under a loaded machine (L17b2
	// facts §8.4: 51.9 s, then 61.0 s and timed out).
	}, 240_000);

	it('⛔ RED FIRST — the Historian’s recurrence cites the records it rests on: one it was not given is left out of the observation’s `evidenceIds` and named in a MATERIAL finding on its assessment; and the units the cited records name, by their structure, reach the Unsticking Agent (ruling 10)', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const { pi } = await pressWithHistorian(r, r.ids.source, () => ({
			stdout: historianAnswer({
				recurrence: { recurs: true, statement: 'Lint’s reading of the input comes back.', earlierRecords: [roundId, r.ids.lint, 'asm_never_given'] }
			})
		}));
		const made = historianAssessmentsOf(r.ids.verification);
		expect(made.length, 'the Historian made no assessment of the rejected unit').toBe(1);
		const on = listByType(getEngine(), 'ASSURANCE_OBSERVATION').filter((o) => o.state.assessmentId === made[0]!.id);
		expect.soft(
			on.filter((o) => o.state.findingCode === 'KNOWN_FAILURE_RECURRENCE').map((o) => o.state.evidenceIds),
			'its recurrence does not cite exactly the records it was given'
		).toEqual([[roundId, r.ids.lint]]);
		expect.soft(
			on.filter((o) => o.state.findingCode === 'HISTORIAN_RECORD_NOT_GIVEN').map((o) => [o.state.severity, o.state.statement]),
			'the record it was not given is not named in a finding on its assessment'
		).toEqual([['MATERIAL', 'the recurrence cites asm_never_given, which is not among the records the Historian was given, so it is left out (design D73)']]);
		const fileOf = (title: string, id: string) => `${title.toLowerCase()}--${id}.md`;
		expect.soft(pi.asked[1]?.recordFiles, 'the Unsticking Agent is not given the records of the units the cited records name').toEqual(
			[fileOf('Verification', r.ids.verification), fileOf('Lint', r.ids.lint)].sort()
		);
	});

	it('⭑ CONTROL — a sign-off that accepts its unit runs no Historian: no stage is offered it, and nothing of a Historian is called or recorded (D73)', async () => {
		historianBoundSet();
		const u = await instantiated(TYPES());
		await acceptAll(u, ['Specification', 'Source', 'Tests', 'Lint', 'Build', 'Docs', 'Verification']);
		const verification = u.unitOf('Verification').id;
		expect(stageOffers(u)?.[verification], 'a unit its reviews accepted is offered the stage').toBeUndefined();
		expect(
			[seam.historianCalls.length, historianAssessmentsOf(verification).length, historianExchanges().length],
			'a Historian ran at a sign-off that accepted its unit'
		).toEqual([0, 0, 0]);
	});
});

// ⭑ L17c-7 (D79): each case is the ordinary viewer's, whose way back follows the round's records alone, as before. The admitted sponsor's acts on
// these rounds are L17c-7's cases below.
describe('⭐⭐ L17b2 (D72’s “When”, D73, D87; rulings 3, 4, 14) — the page’s way back follows the round’s records alone, for the ordinary viewer', () => {
	it('⛔ RED FIRST — before the stage has run: the stage alone — neither D71’s re-run nor the send-back is offered, and neither act is accepted', async () => {
		const r = await verificationRejected();
		const before = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft(before.stage, 'the stage is not offered').toEqual({ roundId: r.verdicts[0]!.assessmentId });
		expect.soft(before.rerun !== undefined, 'D71’s re-run is offered before the stage has run').toBe(false);
		expect.soft(before.sendBack !== undefined, 'the send-back is offered before the stage has run').toBe(false);
		expect.soft(
			(await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error ?? '',
			'D71’s re-run was accepted before the stage ran'
		).toContain('Re-running the work its declared reviews rejected refused');
		const s = await verificationRejected();
		expect.soft((await sendBackToSource(s)).error ?? '', 'the work was sent back before the stage ran').toContain('Sending the work back refused');
		expect.soft(getObject(getEngine(), s.ids.source)?.workLifecycleState, 'a unit was superseded before the stage ran').toBe('SATISFIED');
	});

	it('⛔ RED FIRST — after the stage, the diagnosis naming an earlier unit: the work sent back to that unit alone — no re-run in place, no other candidate — and the acts follow the offer', async () => {
		const r = await verificationRejected();
		await pressWithHistorian(r, r.ids.source);
		const after = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft(after.sendBack?.candidates.map((c) => c.title), 'the send-back does not offer the unit the diagnosis names, alone').toEqual(['Source']);
		expect.soft(after.rerun !== undefined, 'D71’s re-run is offered where the diagnosis names an earlier unit').toBe(false);
		expect.soft([after.historianAgain, after.sponsorDecides], 'the Historian is offered again, or the sponsor’s decision, after a concluded assessment').toEqual([undefined, undefined]);
		const tests = await press(r.u, 'sendWorkBack', { pwuId: r.ids.verification, targetId: r.ids.tests, rationale: TYPED });
		expect.soft(tests.error ?? '', 'the work was sent back to a unit the diagnosis does not name').toContain('Sending the work back refused');
		expect.soft(getObject(getEngine(), r.ids.tests)?.workLifecycleState, 'a unit the diagnosis does not name was superseded').not.toBe('SUPERSEDED');
		expect.soft(
			(await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error ?? '',
			'D71’s re-run was accepted where the diagnosis names an earlier unit'
		).toContain('Re-running the work its declared reviews rejected refused');
		expect.soft((await sendBackToSource(r)).advanced, 'the work was not sent back to the unit the diagnosis names').toBe('work-sent-back');
	});

	it('⛔ RED FIRST — after the stage, the diagnosis naming the rejected unit: its own work re-run in place alone; naming none: the person’s choice, the re-run beside every candidate, as before', async () => {
		const r = await verificationRejected();
		await pressWithHistorian(r, r.ids.verification);
		const own = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft(own.rerun !== undefined, 'D71’s re-run is not offered where the diagnosis names the rejected unit').toBe(true);
		expect.soft(own.sendBack !== undefined, 'the send-back is offered where the diagnosis names the rejected unit').toBe(false);
		expect.soft((await sendBackToSource(r)).error ?? '', 'the work was sent back where the diagnosis names the rejected unit').toContain('Sending the work back refused');
		const n = await verificationRejected();
		await pressWithHistorian(n, null);
		const none = wayBackOffersOf(n.u, n.ids.verification);
		expect.soft(
			[none.rerun !== undefined, none.sendBack?.candidates.map((c) => c.title).sort()],
			'the person’s choice is not the re-run beside every candidate'
		).toEqual([true, ['Build', 'Lint', 'Source', 'Specification', 'Tests']]);
	});

	it('the route exposes the typed distinction when each round offers the same sole send-back target', async () => {
		// Verification reads Source directly. Source consumes no earlier producer in this fixture.
		const types = TYPES().map((type) => {
			if (type.name === 'Source') return { ...type, inputs: [] };
			if (type.name === 'Verification') return { ...type, inputs: ['source'] };
			return type;
		});
		const offerOnVerification = (run: Rejected) => {
			const pwuId = run.ids.verification;
			const page = unitLoad({ params: { id: run.u.undertakingId } } as never) as unknown as {
				readonly wayBackKindByPwu: Readonly<Record<string, string>>;
				readonly sendBackByPwu: Readonly<Record<string, { readonly candidates: readonly { readonly id: string }[] }>>;
			};
			return { kind: page.wayBackKindByPwu[pwuId], targets: page.sendBackByPwu[pwuId]?.candidates.map(({ id }) => id) };
		};

		const named = await verificationRejected(types);
		await pressWithHistorian(named, named.ids.source);
		const namedOffer = offerOnVerification(named);
		const unnamed = await verificationRejected(types);
		await pressWithHistorian(unnamed, null);
		const personOffer = offerOnVerification(unnamed);

		expect(namedOffer.targets).toEqual([named.ids.source]);
		expect(personOffer.targets).toEqual([unnamed.ids.source]);
		expect([namedOffer.kind, personOffer.kind]).toEqual(['SEND_BACK', 'PERSON_CHOOSES']);
	}, 60_000);

	it('⛔ RED FIRST — the Historian recommending REQUEST_HUMAN_DECISION: no way back, the page saying the sponsor decides; recommending RESHAPE_PWU: the way back as when nothing is recommended (D87)', async () => {
		const r = await verificationRejected();
		await pressWithHistorian(r, r.ids.source, () => ({
			stdout: historianAnswer({ recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: 'The loop is stuck: the same failure, round on round.' } })
		}));
		const paused = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft([paused.rerun !== undefined, paused.sendBack !== undefined], 'a way back is offered where the Historian recommends the sponsor’s decision').toEqual([false, false]);
		expect.soft(paused.sponsorDecides?.because, 'the page does not say why no way back is offered').toBe('REQUEST_HUMAN_DECISION');
		expect.soft(String(paused.sponsorDecides?.said ?? ''), 'the page does not say the sponsor decides').toContain('the sponsor decides');
		const s = await verificationRejected();
		await pressWithHistorian(s, s.ids.source, () => ({
			stdout: historianAnswer({ recommendedControlAction: { action: 'RESHAPE_PWU', reason: 'Build the reader in parts, each checked against a pipe.' } })
		}));
		const reshape = wayBackOffersOf(s.u, s.ids.verification);
		expect.soft(
			[reshape.sendBack?.candidates.map((c) => c.title), reshape.rerun !== undefined, reshape.sponsorDecides],
			'RESHAPE_PWU does not offer the way back as when nothing is recommended'
		).toEqual([['Source'], false, undefined]);
	});
});

describe('⭐⭐ L17b2 (ruling 7) — “Ask the Historian again” (`rerunHistorian`), through the page, in the ordinary session', () => {
	it('⛔ RED FIRST — offered once per round where its Historian did not conclude, with no way back beside it; pressed, the Historian is asked once more; inconclusive again, no way back, the page saying the sponsor decides, and the act refused', async () => {
		const page = readFileSync(new URL('../../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		expect.soft(page, 'the page renders no form for asking the Historian again').toContain('action="?/rerunHistorian"');
		expect.soft(page, 'the page renders no button for asking the Historian again').toContain('data-testid="ask-historian-again"');
		expect.soft(page, 'the page does not say where the sponsor decides').toContain('data-testid="sponsor-decides"');
		seam.sharedOnDisk = true;
		const r = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) });
		const pressed = await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });
		expect(pressed.stage?.find((p) => p.part === HISTORIAN_PART)?.status, 'the Historian did not answer, through the page').toBe('recorded');
		expect.soft(historianAssessmentsOf(r.ids.verification).map((a) => a.state.assessmentState), 'its assessment is not inconclusive').toEqual(['INCONCLUSIVE']);
		const once = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft([once.historianAgain, once.rerun !== undefined, once.sendBack !== undefined], 'not concluded once: the Historian is not offered again, alone').toEqual([
			{ roundId: r.verdicts[0]!.assessmentId },
			false,
			false
		]);
		const again = await press(r.u, 'rerunHistorian', { pwuId: r.ids.verification });
		expect.soft(again.advanced, `the Historian was not asked again: ${again.error ?? ''}`).toBe('historian-asked-again');
		expect.soft(historianAssessmentsOf(r.ids.verification).length, 'the Historian was not asked a second time').toBe(2);
		const twice = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft([twice.historianAgain, twice.rerun !== undefined, twice.sendBack !== undefined], 'not concluded twice: a way back, or a third ask, is offered').toEqual([
			undefined,
			false,
			false
		]);
		expect.soft(twice.sponsorDecides?.because, 'the page does not say why no way back is offered').toBe('NOT_CONCLUDED_TWICE');
		expect.soft(String(twice.sponsorDecides?.said ?? ''), 'the page does not say the sponsor decides').toContain('the sponsor decides');
		expect.soft((await press(r.u, 'rerunHistorian', { pwuId: r.ids.verification })).error ?? '', 'a third ask was not refused').toContain('Asking the Historian again refused');
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 2 (`REG-F-677`; design D73 amended; the lead's §8.3 ruling 3, §8.4 ruling 13) — THE PAGE'S OWN ELEMENT
	// NAMING A HISTORIAN'S ASSESSMENT THAT NO STAGE RECORD NAMES, held as the test above holds `sponsor-decides`: the page's source, read as text. Its words
	// are the load's (`historianRecordMissingByPwu`), held in the L17c-2 describe below; the live lane does not read it in L17c-2 (ruling 13). At
	// `92108bdf` the page has no such element.
	it('⛔ RED FIRST — L17c-2 (row 2; ruling 3): the page renders an element of its own naming the Historian’s assessment that no record names, as it renders the sponsor’s case', () => {
		const page = readFileSync(new URL('../../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		expect(page, 'the page renders no element naming the missing record').toContain('data-testid="historian-record-missing"');
	});

	// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (1) (`REG-D-231`; `REG-F-540`) — T12b: THE STAGE'S FORM AND THE RE-ASK'S EACH NAME THE ONE
	// CALLBACK that does what the default `use:enhance` does and then, after a failure, reloads the page's data (`invalidateAll()`), as the page's markup
	// checks above read the page's source as text. ⭑ THE NAME PROPOSED, for the lead's check: `reloadAfterRefusal` (the design leaves it to the builder). At
	// `6fa6e5c2` both forms use the plain `use:enhance` (`+page.svelte` 447 and 456). It kills the mutant that gives either form back its plain
	// `use:enhance`, which T12, pressing the stage's form alone, cannot see for the re-ask's.
	it('⛔ RED FIRST — L17c-2b (D106 (1); `REG-F-540`): the stage’s form and the re-ask’s form each reload the page’s data after a refusal', () => {
		const page = readFileSync(new URL('../../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		/** The opening tag of the page's form that posts to `action`, whole, or '' where the page holds none. */
		const formTag = (action: string): string => new RegExp(String.raw`<form\b[^>]*\baction="\?/${action}"[^>]*>`).exec(page)?.[0] ?? '';
		const stage = formTag('runAssuranceStage');
		const again = formTag('rerunHistorian');
		expect([stage === '', again === ''], 'arrangement: the page holds no form for the stage, or none for the re-ask').toEqual([false, false]);
		expect.soft(stage, 'the stage’s form does not name the callback that reloads the page’s data after a refusal').toContain('use:enhance={reloadAfterRefusal}');
		expect.soft(again, 'the re-ask’s form does not name the callback that reloads the page’s data after a refusal').toContain('use:enhance={reloadAfterRefusal}');
	});

	it('⛔ RED FIRST — asked again and concluded: the way back by the diagnosis, as at a first answer — here the Hypothesizer not run, so the person’s choice', async () => {
		seam.sharedOnDisk = true;
		const r = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		let asked = 0;
		seam.historian = () => {
			asked += 1;
			return { stdout: asked === 1 ? historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) : historianAnswer() };
		};
		await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });
		const again = await press(r.u, 'rerunHistorian', { pwuId: r.ids.verification });
		expect(again.advanced, `the Historian was not asked again: ${again.error ?? ''}`).toBe('historian-asked-again');
		const after = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft(
			[after.rerun !== undefined, after.sendBack?.candidates.map((c) => c.title).sort(), after.historianAgain, after.sponsorDecides],
			'asked again and concluded, the way back is not the person’s choice'
		).toEqual([true, ['Build', 'Lint', 'Source', 'Specification', 'Tests'], undefined, undefined]);
	});

	// ⭐⭐ L17b2, Stage 3b (the lead's §33, item 4; brief-3b items 4 and 5) — TESTS THE MUTANTS OWED, each driven as a mutant first and each SURVIVING the
	// two tests above, the only ones that press the act: every re-ask they script answers INCONCLUSIVE or clean, so none records a recurrence; and the
	// one refusal they read is read for the page's prefix alone.
	it('⛔ RED FIRST — asked again, on Pi, its answer recording a recurrence, the round with no step-back record yet: the Unsticking Agent after it, shown that recurrence, its step-back recorded (§27, reading 5); ⭑ CONTROL: where the round already has a step-back record, it is not brought again', async () => {
		const inconclusive = () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) });
		const recurring = (roundId: string) => () => ({
			stdout: historianAnswer({ failed: ['HC-02'], recurrence: { recurs: true, statement: RECURRING, earlierRecords: [roundId] } })
		});
		// The stage's Historian did not conclude, and nothing recurs yet: no Unsticking Agent — the stage says its part not run, and records nothing of it.
		const r = await verificationRejected();
		const first = await pressWithHistorian(r, null, inconclusive);
		expect('parts' in first.done && first.done.parts.map((p) => [p.part, p.status]), 'arrangement: the stage brought no Unsticking Agent').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			[HISTORIAN_PART, 'recorded'],
			['step-back', 'not-run']
		]);
		seam.historian = recurring(r.verdicts[0]!.assessmentId);
		const again = await rerunHistorian(r.ids.verification, first.pi.deps);
		expect.soft('parts' in again ? again.parts.map((p) => [p.part, p.status]) : again.refusedBecause, 'the re-ask’s recurrence did not bring the Unsticking Agent').toEqual([
			[HISTORIAN_PART, 'recorded'],
			['step-back', 'recorded']
		]);
		expect.soft(first.pi.asked.at(-1)?.prompt ?? '', 'the Unsticking Agent was not shown the re-ask’s recurrence').toContain(RECURRING);
		// ⭑ CONTROL — a recurrence open on the round before its stage (L17b1's arrangement): the stage's own Unsticking Agent ran, so the round has its
		// step-back record; asked again, the Historian recording a recurrence too, the Unsticking Agent is not brought a second time.
		const s = await verificationRejected();
		const open = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: s.verdicts[0]!.assessmentId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: 'The standard-input mode fails again, as it did in the round before.'
		});
		expect(open.status, `arrangement: the recurrence — ${open.error?.message ?? ''}`).toBe('ACCEPTED');
		const staged = await pressWithHistorian(s, null, inconclusive);
		expect('parts' in staged.done && staged.done.parts.find((p) => p.part === 'step-back')?.status, 'arrangement: the stage’s own Unsticking Agent ran').toBe('recorded');
		const asked = staged.pi.asked.length;
		seam.historian = recurring(s.verdicts[0]!.assessmentId);
		const second = await rerunHistorian(s.ids.verification, staged.pi.deps);
		expect.soft(
			'parts' in second ? second.parts.map((p) => [p.part, p.status]) : second.refusedBecause,
			'⭑ CONTROL — the Unsticking Agent was brought again though the round already has a step-back record'
		).toEqual([[HISTORIAN_PART, 'recorded']]);
		expect.soft(staged.pi.asked.length, '⭑ CONTROL — a helper was asked again').toBe(asked);
	});

	it('⛔ RED FIRST — “Ask the Historian again” is refused, with why, wherever it is not offered, and nothing of a Historian is called: on a unit with no round, in the stage’s offer’s own words; before the round’s stage, after a Historian that concluded, after one that asks for the sponsor’s decision, and after two that did not conclude — each in the rule’s own words', async () => {
		const REFUSED = 'Asking the Historian again refused: ';
		/** The act pressed on `pwuId`: what the page said, and how many times the Historian's program was called by it. */
		const refusal = async (u: Fixture, pwuId: string) => {
			const calls = seam.historianCalls.length;
			const pressed = await press(u, 'rerunHistorian', { pwuId });
			return [pressed.error ?? `not refused: ${pressed.advanced ?? ''}`, seam.historianCalls.length - calls] as const;
		};
		seam.sharedOnDisk = true;
		seam.review = chapterAnswering;
		const r = await verificationRejected();
		const round = r.verdicts[0]!.assessmentId;
		const noRound = await refusal(r.u, r.ids.source);
		expect.soft(
			[
				noRound[0].startsWith(`${REFUSED}the unit is `),
				noRound[0].endsWith(
					'; the assurance stage runs on a unit its declared reviews rejected at its sign-off (UNDER_ASSURANCE, SUCCEEDED, REJECTED) (REG-D-166 (3); design D74 to D76)'
				),
				noRound[1]
			],
			`on a unit with no round: the act is not refused in the stage’s offer’s own words, or a Historian was called — ${noRound[0]}`
		).toEqual([true, true, 0]);
		expect.soft(await refusal(r.u, r.ids.verification), 'before the round’s stage: the act is not refused in the rule’s own words, or a Historian was called').toEqual([
			`${REFUSED}the assurance stage of this round (${round}) has not run: the Historian is asked again only where the stage's own ask did not conclude (design D73; L17b2 ruling 7)`,
			0
		]);
		await stageFirst(r.u, r.ids.verification);
		expect.soft(await refusal(r.u, r.ids.verification), 'after a Historian that concluded: the act is not refused in the rule’s own words, or a Historian was called').toEqual([
			`${REFUSED}the Historian of this round (${round}) concluded: it is asked again only where it did not (design D73; L17b2 ruling 7)`,
			0
		]);
		const s = await verificationRejected();
		seam.historian = () => ({
			stdout: historianAnswer({ recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: 'The loop is stuck: the same failure, round on round.' } })
		});
		await stageFirst(s.u, s.ids.verification);
		expect.soft(
			await refusal(s.u, s.ids.verification),
			'after one that asks for the sponsor’s decision: the act is not refused in the rule’s own words, or a Historian was called'
		).toEqual([
			`${REFUSED}the Historian of this round (${s.verdicts[0]!.assessmentId}) asks for the sponsor's decision: it is not asked again, and the sponsor decides (design D73, D87)`,
			0
		]);
		const t = await verificationRejected();
		seam.historian = () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) });
		await stageFirst(t.u, t.ids.verification);
		expect((await press(t.u, 'rerunHistorian', { pwuId: t.ids.verification })).advanced, 'arrangement: asked once more, and not concluded again').toBe('historian-asked-again');
		expect.soft(await refusal(t.u, t.ids.verification), 'after two that did not conclude: the act is not refused in the rule’s own words, or a Historian was called').toEqual([
			`${REFUSED}the Historian of this round (${t.verdicts[0]!.assessmentId}) was asked twice and did not conclude: it is not asked a third time, and the sponsor decides (design D73; L17b2 rulings 7, 14)`,
			0
		]);
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2 — row 2 (`REG-F-677`; design D73 amended; the lead's §8.3 rulings 1, 2 and 3): AN ASSESSMENT OF THE ROUND
// THAT NO STAGE RECORD NAMES IS AN ASK ─────────────────────────────────────────────────────────────────────────────────────────────────────────────
//
// ⭑ The Historian's part records its assessment in one batch, then its record (`historian-part.ts` 847 to 867); a record the store refuses keeps no
// record (`assurance-stage.ts` 789), so the assessment stands on the kernel and no `historical-assessment` stage record names it. At `92108bdf` the round's
// asks are its `historical-assessment` stage records alone (`historianAsksOf`, `assurance-stage-records.ts` 215 to 235): such an assessment is no ask, the
// rule offers the Historian again (`wayBackChoice`, `loop-rule.ts` 94 to 97), and the page names nothing missing. ⭑ Ruling 1: such an assessment —
// completed under the Historian's validator id, named by no `historical-assessment` stage record in any round, over a subject of the round's opening
// verdict, completed after that verdict and before the opening verdict of any later round over the unit — is an ask of the round. Ruling 2: read in the
// log's order, at its completion; with no record; its assessment's id and state; not concluded; its act from its completion event. Ruling 3: the page
// names it, one sentence for each, in the asks' order, except while the round's stage or its re-ask runs. ⭑ The refusal is arranged as `refusingStepBack`
// (below, in the describe of no way back before the round's step-back) arranges a step-back's: the stage's batch refused where it records a
// `historical-assessment` artifact, every other batch dispatched.
// ⭑ THE NAME PROPOSED, for the lead's check: the load's `historianRecordMissingByPwu`, by unit, ruling 3's sentences in the asks' order (a list); no entry
// for a unit whose round names none. An ask with no record is read here as having none, whether the reader leaves its `record` out or gives it null.
describe('⭐⭐ L17c-2 (row 2; D73 amended; the lead’s §8.3 rulings 1 to 3) — an assessment of the round that no stage record names is an ask (the page as the ordinary viewer’s, but where a title names the sponsor)', () => {
	const REASON = 'The loop is stuck: the same failure, round on round.';
	/** The store refuses the stage's batch that records the Historian's part, as `refusingStepBack` refuses a step-back's: the assessment's own batch, before it, commits. */
	const refusingHistorianRecord = (steps: Parameters<typeof runStepsHere>[0]) =>
		steps.some((s) => s[0] === 'RecordArtifact' && (s[3] as { artifactType?: unknown }).artifactType === HISTORIAN_PART)
			? 'the store refuses the Historian’s record, for the case'
			: runStepsHere(steps);
	/** Ruling 3's sentence, the lead's words, for the assessment `id`. */
	const recordMissing = (id: string): string =>
		`The Historian’s assessment ${id} has no historical-assessment record in this round: the round’s rule counts it as an ask that did not conclude.`;
	/**
	 * The round's asks as the rule reads them (`historianAsksOf`): each its record's status, or `none` where no record names it; its assessment and its
	 * state, or `none`; whether it concluded; and the act it recommended.
	 */
	const asksOf = (roundId: string) =>
		historianAsksOf(getEngine(), roundId).map((a) => {
			// ⭑ Read through a cast: at `92108bdf` every ask has its record; ruling 2's has none.
			const record = (a as { readonly record?: { readonly status?: unknown } | null }).record;
			return {
				record: record === undefined || record === null ? 'none' : String(record.status),
				assessmentId: a.assessmentId ?? 'none',
				assessmentState: a.assessmentState ?? 'none',
				concluded: a.concluded,
				recommendedControlAction: a.recommendedControlAction
			};
		});
	/** What the page's load names, by unit, of the round's Historian's assessments that no record names (`historianRecordMissingByPwu`; ruling 3). */
	const recordMissingByPwu = (u: Fixture): Record<string, unknown> | undefined =>
		(unitLoad({ params: { id: u.undertakingId } } as never) as unknown as Record<string, Record<string, unknown> | undefined>).historianRecordMissingByPwu;
	/** An assessment's completion, as its event holds it. */
	const completionOf = (id: string) =>
		(getEngine()
			.readAllEvents()
			.find((e) => e.eventType === 'AssuranceAssessmentCompleted' && e.aggregateId === id)?.payload ?? undefined) as
			| { readonly validatorId?: unknown; readonly recommendedControlActions?: unknown }
			| undefined;
	/** Where the event log records an assessment's completion: its index, or -1. */
	const completedAt = (id: string): number =>
		getEngine()
			.readAllEvents()
			.findIndex((e) => e.eventType === 'AssuranceAssessmentCompleted' && e.aggregateId === id);
	/** The Historian's program failing at its call, as execFile rejects one that exited 1: its part recorded failing, and no assessment made. */
	const failedCall = (): Error =>
		Object.assign(new Error('the Historian’s program exited 1, for the case'), { code: 1, killed: false, signal: null, stdout: '', stderr: '' });
	/** The unit's latest Historian's assessment, its id and state. */
	const latestHistorianOf = (pwuId: string): { readonly id: string; readonly state: string } => {
		const latest = historianAssessmentsOf(pwuId).at(-1);
		return { id: latest?.id ?? '(none)', state: String(latest?.state.assessmentState ?? '') };
	};
	/**
	 * The unit's latest Historian's assessment, checked as these cases need it: completed under the Historian's validator id, a verdict that would conclude
	 * had its record been kept, and no stage record naming it.
	 */
	const unrecordedOf = (pwuId: string): { readonly id: string; readonly state: string } => {
		const latest = latestHistorianOf(pwuId);
		expect(completionOf(latest.id)?.validatorId, 'arrangement: the Historian’s assessment is not completed under its validator id').toBe(HISTORIAN_VALIDATOR_ID);
		expect(['SATISFIED', 'CONDITIONALLY_SATISFIED', 'REJECTED'], 'arrangement: the Historian’s assessment is not a verdict that would conclude').toContain(latest.state);
		expect(
			stageEvidenceOf(HISTORIAN_PART).filter((e) => (e.state.contentReference as { stage?: { assessment?: unknown } } | undefined)?.stage?.assessment === latest.id),
			'arrangement: a stage record names the Historian’s assessment'
		).toEqual([]);
		return latest;
	};
	/**
	 * The round's stage on Pi, as `pressWithHistorian` presses it, the Hypothesizer naming `named`, the Historian answering `answer`, and the store refusing
	 * the Historian's record: its assessment committed, and no record of it.
	 */
	async function stageHistorianUnrecorded(r: Rejected, answer: string, named: string = r.ids.source) {
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: answer });
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', named), stepBack: STEP_BACK });
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: refusingHistorianRecord });
		expect(partOf(done, HISTORIAN_PART)?.why ?? '', 'arrangement: the Historian’s record is not refused').toContain('its record was refused');
		return { pi, assessment: unrecordedOf(r.ids.verification) };
	}
	/** The stage's ask failing, its program's call failed, so no assessment made; then the Historian asked again, recommending nothing, its record refused. */
	async function failedThenUnrecorded(r: Rejected) {
		const first = await pressWithHistorian(r, r.ids.source, () => ({ rejects: failedCall() }));
		expect(partOf(first.done, HISTORIAN_PART)?.status, 'arrangement: the stage’s ask is not recorded failing').toBe('failing');
		expect(historianAssessmentsOf(r.ids.verification), 'arrangement: the failed ask made an assessment').toEqual([]);
		seam.historian = () => ({ stdout: historianAnswer() });
		const again = await rerunHistorian(r.ids.verification, { ...first.pi.deps, runSteps: refusingHistorianRecord });
		expect(
			'parts' in again ? (again.parts.find((p) => p.part === HISTORIAN_PART)?.why ?? '') : again.refusedBecause,
			'arrangement: the re-ask’s record is not refused'
		).toContain('its record was refused');
		return { assessment: unrecordedOf(r.ids.verification) };
	}
	/** D71's re-run of the rejected unit's work, through the page, its producer writing its tactic record; its sign-off rejected again: the next round's id. */
	async function rejectedAgain(r: Rejected): Promise<string> {
		const before = verdictsOf(r.ids.verification, [COVERAGE])[0]!.assessmentId;
		seam.onTurn = writesItsTacticRecord(r.u);
		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error, 'arrangement: D71’s re-run').toBeUndefined();
		seam.onTurn = undefined;
		const cov = policyOf(COVERAGE).criteria.map((c) => c.id);
		seam.answer = (policyId) =>
			policyId === COVERAGE ? answerOf(COVERAGE, { 0: ['NOT_MET', 'The standard-input mode still exits 1.'] }, cov[0]) : answerOf(policyId);
		await press(r.u, 'recordAssurance', { pwuId: r.ids.verification });
		seam.answer = (policyId) => answerOf(policyId);
		expect(axesOf(r.ids.verification), 'arrangement: the re-run rejected again at its sign-off').toEqual(['UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED']);
		const next = verdictsOf(r.ids.verification, [COVERAGE])[0]!.assessmentId;
		expect(wayBackOffersOf(r.u, r.ids.verification).stage, 'arrangement: the page does not offer the next round’s stage').toEqual({ roundId: next });
		expect(next, 'arrangement: no next round').not.toBe(before);
		return next;
	}

	it('⛔ RED FIRST — L17c-2 (row 2; rulings 1, 2): the round’s Historian’s assessment, completed under its validator id and recommending REQUEST_HUMAN_DECISION with a reason, its record refused, is one ask of the round — with no record, that assessment’s id and state, not concluded, and the act and reason its completion holds', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const { assessment } = await stageHistorianUnrecorded(r, historianAnswer({ recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: REASON } }));
		expect(completionOf(assessment.id)?.recommendedControlActions, 'arrangement: its completion does not hold the act and its reason').toEqual([
			{ action: 'REQUEST_HUMAN_DECISION', reason: REASON }
		]);
		expect(asksOf(roundId), 'the round’s Historian’s assessment that no record names is not its one ask, with no record and not concluded').toEqual([
			{
				record: 'none',
				assessmentId: assessment.id,
				assessmentState: assessment.state,
				concluded: false,
				recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: REASON }
			}
		]);
	});

	it('⛔ RED FIRST — L17c-2 (row 2; ruling 2): that round on the page — the Historian’s assessment recommending REQUEST_HUMAN_DECISION, its record refused: the page says the sponsor decides, in the words of that case today with the Historian’s reason, and offers neither the Historian again nor a way back', async () => {
		const r = await verificationRejected();
		await stageHistorianUnrecorded(r, historianAnswer({ recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: REASON } }));
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect(offers.sponsorDecides, 'the page does not say the sponsor decides, in the words of the Historian’s request').toEqual({
			because: 'REQUEST_HUMAN_DECISION',
			said: `The Historian asks for the sponsor’s decision: “${REASON}”. No way back is offered: the sponsor decides.`
		});
		expect.soft([offers.historianAgain, offers.rerun !== undefined, offers.sendBack !== undefined], 'the Historian is offered again, or a way back').toEqual([
			undefined,
			false,
			false
		]);
	});

	it('⛔ RED FIRST — L17c-2 (row 2; ruling 3): that round on the page — the load names, for the rejected unit alone, the Historian’s assessment that no record names, in the lead’s sentence', async () => {
		const r = await verificationRejected();
		const { assessment } = await stageHistorianUnrecorded(r, historianAnswer({ recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: REASON } }));
		const missing = recordMissingByPwu(r.u);
		expect(missing?.[r.ids.verification], 'the page does not name the Historian’s assessment that has no record').toEqual([recordMissing(assessment.id)]);
		expect.soft(Object.keys(missing ?? {}), 'the page names a missing record for another unit').toEqual([r.ids.verification]);
	});

	it('⛔ RED FIRST — L17c-2 (row 2; ruling 2): the stage’s ask failing — its call failed, no assessment made — then the re-ask’s assessment committed, recommending nothing, its record refused: the round holds two asks, the recorded one first, neither concluded', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const { assessment } = await failedThenUnrecorded(r);
		expect(asksOf(roundId), 'the round’s asks are not the failed one, then the re-ask that no record names').toEqual([
			{ record: 'failing', assessmentId: 'none', assessmentState: 'none', concluded: false, recommendedControlAction: null },
			{ record: 'none', assessmentId: assessment.id, assessmentState: assessment.state, concluded: false, recommendedControlAction: null }
		]);
	});

	it('⛔ RED FIRST — L17c-2 (row 2; ruling 2): that round on the page — the asks end: neither the Historian again nor a way back offered, the page saying the sponsor decides, NOT_CONCLUDED_TWICE, and the re-ask, pressed, refused in the rule’s own words with nothing of a Historian called', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		await failedThenUnrecorded(r);
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft(offers.historianAgain, 'the Historian is offered a third ask').toBeUndefined();
		expect.soft([offers.rerun !== undefined, offers.sendBack !== undefined], 'a way back is offered').toEqual([false, false]);
		expect.soft(offers.sponsorDecides, 'the page does not say the sponsor decides, the Historian not concluding twice').toEqual({
			because: 'NOT_CONCLUDED_TWICE',
			said: 'The Historian did not reach a judgment of the loop twice: asked once, and asked once more. No way back is offered: the sponsor decides.'
		});
		const calls = seam.historianCalls.length;
		expect
			.soft((await press(r.u, 'rerunHistorian', { pwuId: r.ids.verification })).error ?? '', 'the third ask is not refused in the rule’s own words')
			.toBe(
				`Asking the Historian again refused: the Historian of this round (${roundId}) was asked twice and did not conclude: it is not asked a third time, and the sponsor decides (design D73; L17b2 rulings 7, 14)`
			);
		expect.soft(seam.historianCalls.length - calls, 'a Historian was called by the refused ask').toBe(0);
	});

	it('L17c-7 Row 11 — the admitted sponsor sees the exact unrecorded Historian assessment and current escalation; the ordinary viewer sees the notice only', async () => {
		const r = await verificationRejected();
		const pwuId = r.ids.verification;
		const roundId = r.verdicts[0]!.assessmentId;
		const { assessment } = await failedThenUnrecorded(r);
		const eventsBefore = getEngine().readAllEvents().length;
		const transportCounts = () => ({
			turns: seam.turns.length,
			reviewPrompts: seam.prompts.length,
			declaredReviews: seam.declared.length,
			historianCalls: seam.historianCalls.length
		});
		const callsBefore = transportCounts();

		const ordinary = await loadRow11(r, 'ordinary');
		const sponsor = await loadRow11(r, 'sponsor');

		const missing = { [pwuId]: [recordMissing(assessment.id)] };
		expect(ordinary).toHaveProperty('historianRecordMissingByPwu', missing);
		expect(sponsor).toHaveProperty('historianRecordMissingByPwu', missing);
		// The sponsor reads the case alone: their own ways back stand beside it.
		const said = 'The Historian did not reach a judgment of the loop twice: asked once, and asked once more.';
		expect(sponsor.sponsorDecidesByPwu).toEqual({ [pwuId]: { because: 'NOT_CONCLUDED_TWICE', said } });
		expect(ordinary.sponsorDecidesByPwu).toEqual({ [pwuId]: { because: 'NOT_CONCLUDED_TWICE', said: said + ' No way back is offered: the sponsor decides.' } });
		expect(ordinary.sponsorEscalationByPwu).toBeUndefined();
		expect(sponsor.sponsorEscalationByPwu).toEqual({ [pwuId]: expect.objectContaining({ roundId }) });
		expect(getEngine().readAllEvents()).toHaveLength(eventsBefore);
		expect(transportCounts()).toEqual(callsBefore);
	});

	it('⭑ CONTROL — L17c-2 (row 2; ruling 1, its first bound): an earlier round’s Historian’s assessment that no record names, completed before a later round’s opening verdict over the same unit, is no ask of that later round', async () => {
		const r = await verificationRejected();
		// ── Round 1: its stage's Historian's record refused, the Hypothesizer naming the rejected unit; asked again, concluding, recorded: D71's re-run offered.
		const first = await stageHistorianUnrecorded(r, historianAnswer(), r.ids.verification);
		seam.historian = () => ({ stdout: historianAnswer() });
		const again = await rerunHistorian(r.ids.verification, first.pi.deps);
		expect('parts' in again ? again.parts.map((p) => [p.part, p.status]) : again.refusedBecause, 'arrangement: round 1’s re-ask is not recorded').toEqual([
			[HISTORIAN_PART, 'recorded']
		]);
		expect(wayBackOffersOf(r.u, r.ids.verification).rerun !== undefined, 'arrangement: D71’s re-run is not offered in round 1').toBe(true);
		// ── D71's re-run, rejected again: round 2; its stage, its Historian INCONCLUSIVE and recorded.
		const round2 = await rejectedAgain(r);
		expect(completedAt(first.assessment.id), 'arrangement: round 1’s assessment that no record names is not completed before round 2’s opening verdict').toBeLessThan(
			completedAt(round2)
		);
		await pressWithHistorian(r, r.ids.verification, () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) }));
		const own = latestHistorianOf(r.ids.verification);
		expect(asksOf(round2), 'round 1’s assessment that no record names is read as an ask of round 2').toEqual([
			{ record: 'recorded', assessmentId: own.id, assessmentState: 'INCONCLUSIVE', concluded: false, recommendedControlAction: null }
		]);
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft([offers.historianAgain, offers.sponsorDecides], 'round 2 is not read by its own one ask').toEqual([{ roundId: round2 }, undefined]);
	});

	it('⭑ CONTROL — L17c-2 (row 2; ruling 1, its second bound): a later round’s Historian’s assessment that no record names, completed after that round’s opening verdict, is no ask of an earlier round over the same unit', async () => {
		const r = await verificationRejected();
		const round1 = r.verdicts[0]!.assessmentId;
		// ── Round 1: its Historian concluding and recorded, the Hypothesizer naming the rejected unit: D71's re-run offered.
		const first = await pressWithHistorian(r, r.ids.verification);
		expect(partOf(first.done, HISTORIAN_PART)?.status, 'arrangement: round 1’s Historian is not recorded').toBe('recorded');
		const own = latestHistorianOf(r.ids.verification);
		// ── D71's re-run, rejected again: round 2; its stage's Historian's record refused.
		const round2 = await rejectedAgain(r);
		const { assessment } = await stageHistorianUnrecorded(r, historianAnswer(), r.ids.verification);
		expect(completedAt(assessment.id), 'arrangement: round 2’s assessment that no record names is not completed after round 2’s opening verdict').toBeGreaterThan(
			completedAt(round2)
		);
		expect(asksOf(round1), 'round 2’s assessment that no record names is read as an ask of round 1').toEqual([
			{ record: 'recorded', assessmentId: own.id, assessmentState: 'SATISFIED', concluded: true, recommendedControlAction: null }
		]);
	});

	it('⭑ CONTROL — L17c-2 (row 2; ruling 1, its subject): another unit’s Historian’s assessment that no record names, completed after this round’s opening verdict, is no ask of this round', async () => {
		const a = await verificationRejected();
		const roundA = a.verdicts[0]!.assessmentId;
		const b = await verificationRejected();
		await pressWithHistorian(a, a.ids.source, () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) }));
		const own = latestHistorianOf(a.ids.verification);
		const { assessment } = await stageHistorianUnrecorded(b, historianAnswer());
		expect(completedAt(assessment.id), 'arrangement: the other unit’s assessment is not completed after this round’s opening verdict').toBeGreaterThan(completedAt(roundA));
		expect(asksOf(roundA), 'the other unit’s assessment that no record names is read as an ask of this round').toEqual([
			{ record: 'recorded', assessmentId: own.id, assessmentState: 'INCONCLUSIVE', concluded: false, recommendedControlAction: null }
		]);
		const offers = wayBackOffersOf(a.u, a.ids.verification);
		expect.soft([offers.historianAgain, offers.sponsorDecides], 'this round is not read by its own one ask').toEqual([{ roundId: roundA }, undefined]);
	});

	it('⭑ CONTROL — L17c-2 (row 2; ruling 1, its validator): a declared review’s assessment over the unit completed after the round’s opening verdict — the sign-off’s other rejecting verdict, under the declared reviewer’s id — is no ask', async () => {
		const r = await verificationRejected();
		const [opening, other] = r.verdicts;
		expect(
			[completedAt(opening!.assessmentId) >= 0, completedAt(other!.assessmentId) > completedAt(opening!.assessmentId)],
			'arrangement: the sign-off’s other verdict is not completed after the round’s opening verdict'
		).toEqual([true, true]);
		expect(completionOf(other!.assessmentId)?.validatorId, 'arrangement: the other verdict is completed under the Historian’s validator id').not.toBe(HISTORIAN_VALIDATOR_ID);
		await pressWithHistorian(r, r.ids.source);
		const own = latestHistorianOf(r.ids.verification);
		expect(asksOf(opening!.assessmentId), 'the declared review’s assessment is read as an ask of the round').toEqual([
			{ record: 'recorded', assessmentId: own.id, assessmentState: 'SATISFIED', concluded: true, recommendedControlAction: null }
		]);
	});

	it('⭑ CONTROL — L17c-2 (row 2; ruling 1, its record): a Historian’s assessment its record names is one ask, not two — the round’s one ask INCONCLUSIVE and recorded, and the Historian offered again', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		await pressWithHistorian(r, r.ids.source, () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) }));
		const own = latestHistorianOf(r.ids.verification);
		expect(
			stageEvidenceOf(HISTORIAN_PART).map((e) => (e.state.contentReference as { stage?: { assessment?: unknown } } | undefined)?.stage?.assessment),
			'arrangement: the Historian’s record does not name its assessment'
		).toEqual([own.id]);
		expect(asksOf(roundId), 'the Historian’s assessment its record names is read as more than one ask').toEqual([
			{ record: 'recorded', assessmentId: own.id, assessmentState: 'INCONCLUSIVE', concluded: false, recommendedControlAction: null }
		]);
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft([offers.historianAgain, offers.sponsorDecides], 'the round’s one ask is not read once').toEqual([{ roundId }, undefined]);
	});

	it('⭑ CONTROL — L17c-2 (row 2; ruling 3, its hold): while the round’s stage runs, its Historian’s assessment committed and its record not yet written, the load names no missing record for the unit, and no sponsor’s case', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: historianAnswer() });
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		let release: () => void = () => undefined;
		const held = new Promise<void>((settle) => {
			release = settle;
		});
		/** The Historian's record's bytes, as its part writes them once its assessment is committed: its answer's record, naming its exchange and its assessment. */
		const isHistorianRecord = (bytes: unknown): boolean => {
			if (typeof bytes !== 'string') return false;
			try {
				const read = JSON.parse(bytes) as { readonly assessmentId?: unknown; readonly exchangeId?: unknown };
				return typeof read.assessmentId === 'string' && typeof read.exchangeId === 'string';
			} catch {
				return false;
			}
		};
		// ⭑ The content store holds the Historian's record's bytes until released: its assessment is committed, and its record not yet written.
		const base = pi.deps.store;
		const store = new Proxy(base, {
			get(target, property) {
				if (property === 'put')
					return async (request: Parameters<typeof base.put>[0]) => {
						if (isHistorianRecord(request.bytes)) await held;
						return target.put(request);
					};
				const value: unknown = Reflect.get(target, property, target);
				return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
			}
		});
		const stage = runAssuranceStage(r.ids.verification, { ...pi.deps, store });
		try {
			await vi.waitFor(
				() => {
					expect(historianAssessmentsOf(r.ids.verification).length, 'arrangement: the Historian’s assessment is not committed').toBe(1);
				},
				{ timeout: 30_000, interval: 20 }
			);
			expect(stageEvidenceOf(HISTORIAN_PART), 'arrangement: the Historian’s record is written already').toEqual([]);
			// ⭑ The hold the round's rule reads (`wayBackOffer`, `loop-rule.ts` 189): STAGE_RUNNING, the case ruling 3 excepts.
			expect(stageIsRunning(roundId), 'arrangement: the round’s stage is not running').toBe(true);
			expect(recordMissingByPwu(r.u)?.[r.ids.verification], 'the page names a missing record while the round’s stage runs').toBeUndefined();
			expect.soft(wayBackOffersOf(r.u, r.ids.verification).sponsorDecides, 'the page says the sponsor decides while the round’s stage runs').toBeUndefined();
		} finally {
			release();
			await stage;
		}
		expect(stageEvidenceOf(HISTORIAN_PART).length, 'arrangement: the Historian’s record is not written once released').toBe(1);
	});

	it('⭑ CONTROL — L17c-2 (row 2; ruling 3): a round whose every ask has its record — the Historian concluding, recorded — the load names no missing record for any unit, and offers the way back as before: the send-back to the unit the diagnosis names, alone', async () => {
		const r = await verificationRejected();
		await pressWithHistorian(r, r.ids.source);
		expect(Object.keys(recordMissingByPwu(r.u) ?? {}), 'the page names a missing record').toEqual([]);
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect
			.soft(
				[offers.stage, offers.rerun !== undefined, offers.sendBack?.candidates.map((c) => c.title), offers.historianAgain, offers.sponsorDecides],
				'the load’s other fields are not as before'
			)
			.toEqual([undefined, false, ['Source'], undefined, undefined]);
	});
});

// ── ⭐⭐ `JAN-EXEC` Phase 7, package L17c-2b — design D106 (`REG-D-231`; `REG-F-677`; `REG-D-226` (14)): EACH ASK OF THE HISTORIAN LEAVES EXACTLY ONE
// THING THE ROUND'S RULE COUNTS, OR ITS PRESS IS ANSWERED AS REFUSED ─────────────────────────────────────────────────────────────────────────────
//
// ⭑ (1) A press of the stage or of "Ask the Historian again" reads the round's asks by the rule's one reader (`historianAsksOf`) before its parts and after
// them; where they did not grow by exactly one, its outcome carries why in a new field — the design's working name, `askNotCounted`, read here through a
// cast as L17c-2's `asksOf` reads `record`; the code round may rename it — and the page answers the press as refused. (2) The Historian's failing record
// names the assessment its ask committed, where the kernel holds it, so an ask that throws after its assessment commits is counted once. (3) The
// Historian's part never throws: where its failing record cannot be written either, it returns its part failing, both throws named, with no record.
// ⭑ Each ⛔ test is red at `6fa6e5c2` for the reason the design gives (§12.60, T1 to T10b; T8 in `loop-rule.test.ts`, T11 in D84's driver's route test,
// T12 in the e2e suite, T12b beside the page's markup checks above); each ⭑ CONTROL is green before and after. L17c-2's helpers, scoped to its describe
// above, are restated here as they are there: `refusingHistorianRecord`, `asksOf`, `failedCall`, `latestHistorianOf`, `recordMissingByPwu`,
// `rejectedAgain`, and its hold CONTROL's `isHistorianRecord`. ⛔ No model and no devin: the Historian's program is the case's (`seam.historian`).
describe('⭐⭐ L17c-2b (D106; `REG-D-231`) — each ask of the Historian leaves exactly one thing the round’s rule counts, or its press is answered as refused', () => {
	/** D106 (1)'s refusal of a stage press whose ask was not counted once, and of a re-ask's, the design's words, each before its field. */
	const STAGE_NOT_COUNTED = 'The assurance stage ran, and its ask of the Historian was not counted once: ';
	const AGAIN_NOT_COUNTED = 'The Historian was asked again, and the ask was not counted once: ';
	/** D106 (1)'s words for a press that left the round's asks at `n` (`historianAskCountRefusal(n, n)`'s, in part). */
	const noneAdded = (n: number): string => `numbered ${n} before this press and ${n} after it`;
	const REASON = 'The loop is stuck: the same failure, round on round.';
	/** The store's refusal of the Historian's record, L17c-2's words (`refusingHistorianRecord`). */
	const REFUSED_RECORD = 'the store refuses the Historian’s record, for the case';
	/** L17c-2's: the store refuses the stage's batch that records the Historian's part, in a direct press; every other batch dispatched. */
	const refusingHistorianRecord = (steps: Parameters<typeof runStepsHere>[0]) =>
		steps.some((s) => s[0] === 'RecordArtifact' && (s[3] as { artifactType?: unknown }).artifactType === HISTORIAN_PART) ? REFUSED_RECORD : runStepsHere(steps);
	/** Whether a batch the page dispatches records the Historian's part — of `status` alone, where a case names one — its payload read through a cast. */
	const recordsTheHistorian = (commands: readonly { readonly commandType: string }[], status?: string): boolean =>
		commands.some((c) => {
			const payload = (c as { readonly payload?: { readonly artifactType?: unknown; readonly status?: unknown } }).payload;
			return c.commandType === 'RecordArtifact' && payload?.artifactType === HISTORIAN_PART && (status === undefined || payload.status === status);
		});
	/** L17c-2's: the round's asks as the rule reads them (`historianAsksOf`), each its record's status or `none`, its assessment and state, and its act. */
	const asksOf = (roundId: string) =>
		historianAsksOf(getEngine(), roundId).map((a) => {
			const record = (a as { readonly record?: { readonly status?: unknown } | null }).record;
			return {
				record: record === undefined || record === null ? 'none' : String(record.status),
				assessmentId: a.assessmentId ?? 'none',
				assessmentState: a.assessmentState ?? 'none',
				concluded: a.concluded,
				recommendedControlAction: a.recommendedControlAction
			};
		});
	/** L17c-2's: the Historian's program failing at its call, as execFile rejects one that exited 1: its part failing, and no assessment made. */
	const failedCall = (): Error =>
		Object.assign(new Error('the Historian’s program exited 1, for the case'), { code: 1, killed: false, signal: null, stdout: '', stderr: '' });
	/** L17c-2's: the unit's latest Historian's assessment, its id and state. */
	const latestHistorianOf = (pwuId: string): { readonly id: string; readonly state: string } => {
		const latest = historianAssessmentsOf(pwuId).at(-1);
		return { id: latest?.id ?? '(none)', state: String(latest?.state.assessmentState ?? '') };
	};
	/** L17c-2's: what the page's load names, by unit, of the round's Historian's assessments that no record names (`historianRecordMissingByPwu`). */
	const recordMissingByPwu = (u: Fixture): Record<string, unknown> | undefined =>
		(unitLoad({ params: { id: u.undertakingId } } as never) as unknown as Record<string, Record<string, unknown> | undefined>).historianRecordMissingByPwu;
	/** L17c-2's: D71's re-run of the rejected unit's work through the page, its producer writing its tactic record; rejected again: the next round's id. */
	async function rejectedAgain(r: Rejected): Promise<string> {
		const before = verdictsOf(r.ids.verification, [COVERAGE])[0]!.assessmentId;
		seam.onTurn = writesItsTacticRecord(r.u);
		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error, 'arrangement: D71’s re-run').toBeUndefined();
		seam.onTurn = undefined;
		const cov = policyOf(COVERAGE).criteria.map((c) => c.id);
		seam.answer = (policyId) =>
			policyId === COVERAGE ? answerOf(COVERAGE, { 0: ['NOT_MET', 'The standard-input mode still exits 1.'] }, cov[0]) : answerOf(policyId);
		await press(r.u, 'recordAssurance', { pwuId: r.ids.verification });
		seam.answer = (policyId) => answerOf(policyId);
		expect(axesOf(r.ids.verification), 'arrangement: the re-run rejected again at its sign-off').toEqual(['UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED']);
		const next = verdictsOf(r.ids.verification, [COVERAGE])[0]!.assessmentId;
		expect(wayBackOffersOf(r.u, r.ids.verification).stage, 'arrangement: the page does not offer the next round’s stage').toEqual({ roundId: next });
		expect(next, 'arrangement: no next round').not.toBe(before);
		return next;
	}
	/** L17c-2's hold CONTROL's: the Historian's `recorded` record's bytes, as its part writes them — JSON naming its exchange and its assessment. */
	const isHistorianRecord = (bytes: unknown): boolean => {
		if (typeof bytes !== 'string') return false;
		try {
			const read = JSON.parse(bytes) as { readonly assessmentId?: unknown; readonly exchangeId?: unknown };
			return typeof read.assessmentId === 'string' && typeof read.exchangeId === 'string';
		} catch {
			return false;
		}
	};
	/** Why a press's ask was not counted once, as its outcome carries it (D106 (1)'s new field, by the design's working name), read through a cast. */
	const notCountedOf = (outcome: unknown): string | undefined => {
		const field = (outcome as { readonly askNotCounted?: unknown } | undefined)?.askNotCounted;
		return typeof field === 'string' ? field : undefined;
	};
	/** What a press came to: its outcome, or the words of what it threw (`saidOf`). */
	const settledOf = async <T,>(pressing: Promise<T>): Promise<{ readonly done: T } | { readonly thrown: string }> =>
		pressing.then(
			(done) => ({ done }),
			(e: unknown) => ({ thrown: saidOf(e) })
		);
	/** A direct press's arrangement on Pi, as `stageHistorianUnrecorded` makes it: the Historian's bound set, the writer answering, the Historian answering
	 *  `historian`, the Hypothesizer naming Source. */
	const piFor = (r: Rejected, historian: NonNullable<typeof seam.historian>) => {
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = historian;
		return onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
	};
	/**
	 * A direct press's `runSteps` that throws where its batch records the Historian's part — of `status` alone, where a case names one, else of every
	 * status, keyed on the artifact type as `refusingHistorianRecord` is — as a store that cannot be written throws; each throw's words numbered and kept
	 * (`thrown`); every other batch dispatched (`runStepsHere`).
	 */
	function throwingAtHistorianRecord(status?: string) {
		const thrown: string[] = [];
		const runSteps = (steps: Parameters<typeof runStepsHere>[0]): string | null => {
			const at = steps.find((s) => s[0] === 'RecordArtifact' && (s[3] as { artifactType?: unknown }).artifactType === HISTORIAN_PART);
			const its = String((at?.[3] as { status?: unknown } | undefined)?.status ?? '');
			if (at === undefined || (status !== undefined && its !== status)) return runStepsHere(steps);
			const words = `the store cannot write the Historian’s ${its} record (throw ${thrown.length + 1}), for the case`;
			thrown.push(words);
			throw new Error(words);
		};
		return { runSteps, thrown };
	}
	/** The content store, its `put` of the Historian's `recorded` record's bytes throwing (`isHistorianRecord`), as L17c-2's hold CONTROL proxies `put`. */
	function throwingAtHistorianBytes(base: ReturnType<typeof getArtifactStore>) {
		const thrown: string[] = [];
		const store = new Proxy(base, {
			get(target, property) {
				if (property === 'put')
					return async (request: Parameters<typeof base.put>[0]) => {
						if (!isHistorianRecord(request.bytes)) return target.put(request);
						const words = `the store cannot write the Historian’s record’s bytes (throw ${thrown.length + 1}), for the case`;
						thrown.push(words);
						throw new Error(words);
					};
				const value: unknown = Reflect.get(target, property, target);
				return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
			}
		});
		return { store, thrown };
	}
	/**
	 * The engine, the round's opening verdict `roundId` read with its producer the actor id `devin` — the Historian's evaluator's (`historian-part.ts` 802 at `6fa6e5c2`),
	 * as the CONTROL at `declared-policy-signoff.test.ts` 592 to 614 gives a reviewer the executor's agent id — by a proxy over `loadObject` of that id
	 * alone, as L17c-2's hold CONTROL proxies the store's `put`; every other read the engine's own.
	 */
	function producedByDevin(engine: ReturnType<typeof getEngine>, roundId: string): ReturnType<typeof getEngine> {
		const devin = { actorId: 'devin', actorType: 'AGENT', displayName: 'the rejected unit’s executor, under the Historian’s agent id' };
		return new Proxy(engine, {
			get(target, property) {
				if (property === 'loadObject')
					return (id: string) => {
						const object = target.loadObject(id);
						return id === roundId && object !== undefined ? { ...object, state: { ...(object.state as Record<string, unknown>), producer: devin } } : object;
					};
				const value: unknown = Reflect.get(target, property, target);
				return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
			}
		});
	}
	/** An escalation rule for CRITICAL, written as the kernel's tests write one (`assurance-independence.test.ts` 884 to 890). */
	const ESCALATE_CRITICAL = {
		trigger: 'critical open finding',
		escalationTarget: 'SECURITY_REVIEWER',
		requiredPackage: ['subject', 'finding'],
		escalateOnOpenSeverities: ['CRITICAL']
	};
	/** The Historian's stage records' statuses and the assessment each names (`none` where it names none), in the order recorded. */
	const historianRecordsNaming = () =>
		stageEvidenceOf(HISTORIAN_PART).map((e) => {
			const stage = (e.state.contentReference as { stage: { status?: unknown; assessment?: unknown } }).stage;
			return [String(stage.status), typeof stage.assessment === 'string' ? stage.assessment : 'none'];
		});
	/**
	 * T4's expectations, which T4b and T4c share: the round's one ask failing and naming the Historian's assessment, not concluded; the failing record's
	 * evidence naming it; the part's why beginning with D106 (2)'s words; and no field set.
	 */
	function expectOneAskNaming(done: Awaited<ReturnType<typeof runAssuranceStage>>, r: Rejected): void {
		const roundId = r.verdicts[0]!.assessmentId;
		const latest = latestHistorianOf(r.ids.verification);
		expect([partOf(done, HISTORIAN_PART)?.status, latest.state], 'arrangement: the Historian’s assessment is not committed, or its part not failing').toEqual([
			'failing',
			'SATISFIED'
		]);
		// ⛔ Red at `6fa6e5c2`: the catch records `{ failed }` naming none (`historian-part.ts` 633 to 634), so the rule's reader adds the assessment at its
		// completion (`assurance-stage-rows.ts` 173, 178 to 180): two asks, `record: 'none'` with the assessment, then `record: 'failing'` with none.
		expect(asksOf(roundId), 'the round does not hold one ask — failing, naming the Historian’s assessment, not concluded').toEqual([
			{ record: 'failing', assessmentId: latest.id, assessmentState: latest.state, concluded: false, recommendedControlAction: null }
		]);
		expect.soft(historianRecordsNaming(), 'the failing record’s evidence does not name the assessment').toEqual([['failing', latest.id]]);
		const why = partOf(done, HISTORIAN_PART)?.why ?? '';
		const begins = `the Historian failed after its assessment ${latest.id} was recorded: `;
		expect.soft(why.slice(0, begins.length), `the part’s why does not begin by naming the assessment its ask committed: ${why}`).toBe(begins);
		expect.soft(notCountedOf(done), 'the press carries why its ask was not counted').toBeUndefined();
	}
	/**
	 * The page's stage, pressed as the page's re-ask test presses it (at `6fa6e5c2`, 4903 to 4908), the Historian answering `answer`, and the page's batch that records its
	 * `recorded` record throwing, as a store that cannot be written throws (`seam.throwBatch`): its assessment, issued by `runMultiParty`, commits first.
	 */
	async function pageStageThrowingAtTheRecord(answer: string) {
		seam.sharedOnDisk = true;
		const r = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: answer });
		seam.throwBatch = { when: (commands) => recordsTheHistorian(commands, 'recorded'), error: new Error('the store cannot write the Historian’s record, for the case') };
		const pressed = await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });
		seam.throwBatch = undefined;
		expect(historianAssessmentsOf(r.ids.verification).length, 'arrangement: the Historian’s assessment is not committed, once').toBe(1);
		expect(historianRecordsNaming().map(([status]) => status), 'arrangement: the Historian’s record did not throw, its failing record kept').toEqual(['failing']);
		return { r, pressed };
	}

	it('⛔ RED FIRST — L17c-2b (D106 (1)): a press of the stage whose Historian was not run and whose record the store refuses is answered as refused through the page — the round’s asks 0 before it and 0 after it — its other parts recorded', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		// ⭑ As the kept not-run press (at `6fa6e5c2`, 1219 to 1229): the Historian's bound unset, so it is not run (`historianInputOf`, `historian-part.ts` 663 to 664 at `6fa6e5c2`), and the writer answering;
		// the store refuses the Historian's record (the page's batch, `stage-deps.ts` 69 to 81), so `assurance-stage.ts` 789 at `6fa6e5c2` keeps none.
		seam.review = chapterAnswering;
		seam.refuseBatch = (commands) => (recordsTheHistorian(commands) ? REFUSED_RECORD : undefined);
		const pressed = await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });
		seam.refuseBatch = undefined;
		// ⛔ Red at `6fa6e5c2`: the press resolves with its parts (`assurance-stage.ts` 317), and the page answers it with success (`+page.server.ts` 4960).
		expect(pressed.error ?? `answered with success: ${pressed.advanced ?? ''}`, 'the press is not answered as refused').toContain(STAGE_NOT_COUNTED);
		expect.soft(pressed.error ?? '', 'the refusal does not say the round’s asks numbered 0 before the press and 0 after it').toContain(noneAdded(0));
		expect
			.soft(pressed.error ?? '', 'the refusal does not say what the Historian part was to be recorded as, and why')
			.toContain('; the Historian part, to be recorded as not-run: its record was refused: ');
		expect.soft(pressed.advanced, 'the press is answered with success').toBeUndefined();
		expect.soft(historianAsksOf(getEngine(), roundId), 'the round holds an ask').toEqual([]);
		expect
			.soft(
				['narrative-chapter', 'fault-diagnosis'].map((part) =>
					stageEvidenceOf(part).map((e) => String((e.state.contentReference as { stage: { status?: unknown } }).stage.status))
				),
				'the press’s other parts are not recorded'
			)
			.toEqual([['recorded'], ['not-run']]);
	});

	it('⛔ RED FIRST — L17c-2b (D106 (1)): the Historian asked again through the page, its call run and its exchange recorded, its answer not read and its record refused, is answered as refused — 1 before and 1 after — the exchange recorded', async () => {
		// ⭑ As the page's re-ask test (at `6fa6e5c2`, 4903 to 4908): the stage's ask INCONCLUSIVE and recorded, so the Historian is offered again.
		seam.sharedOnDisk = true;
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) });
		const staged = await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });
		expect(staged.stage?.find((p) => p.part === HISTORIAN_PART)?.status, 'arrangement: the stage’s ask is not recorded').toBe('recorded');
		expect(historianAsksOf(getEngine(), roundId).length, 'arrangement: the round does not hold one ask').toBe(1);
		// ⭑ The re-ask: its call run and its exchange recorded (~~752~~ ⭐ `historian-part.ts` 762 at `6fa6e5c2`, the lead's ruling 40, `l17c-facts.md` §8.50), its answer no object (`historian-part.ts` 796 at `6fa6e5c2`, `failing`), and its record refused (`assurance-stage.ts` 789 at `6fa6e5c2`).
		seam.historian = () => ({ stdout: 'no answer object, for the case' });
		seam.refuseBatch = (commands) => (recordsTheHistorian(commands) ? REFUSED_RECORD : undefined);
		const exchanges = historianExchanges().length;
		const again = await press(r.u, 'rerunHistorian', { pwuId: r.ids.verification });
		seam.refuseBatch = undefined;
		// ⛔ Red at `6fa6e5c2`: the page answers the re-ask with success (`+page.server.ts` 4974).
		expect(again.error ?? `answered with success: ${again.advanced ?? ''}`, 'the re-ask is not answered as refused').toContain(AGAIN_NOT_COUNTED);
		expect.soft(again.error ?? '', 'the refusal does not say the round’s asks numbered 1 before the press and 1 after it').toContain(noneAdded(1));
		expect.soft(historianExchanges().length - exchanges, 'the re-ask’s exchange is not recorded, once').toBe(1);
		expect.soft(historianAsksOf(getEngine(), roundId).length, 'the round does not still hold one ask').toBe(1);
	});

	it('⛔ RED FIRST — L17c-2b (D106 (1)): a direct re-ask whose exchange the store refuses, whose answer is not read and whose record is refused carries why its ask was not counted — 1 before and 1 after — and no exchange is added', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const first = await pressWithHistorian(r, r.ids.source, () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) }));
		expect(partOf(first.done, HISTORIAN_PART)?.status, 'arrangement: the stage’s ask is not recorded').toBe('recorded');
		// ⭑ As T2, its answer not read, so it commits no assessment (`historian-part.ts` 796 at `6fa6e5c2`); and the store refuses its exchange and its record.
		seam.historian = () => ({ stdout: 'no answer object, for the case' });
		const exchanges = historianExchanges().length;
		const assessments = historianAssessmentsOf(r.ids.verification).length;
		const again = await rerunHistorian(r.ids.verification, { ...first.pi.deps, dispatchExchange: () => ({ status: 'REJECTED' }), runSteps: refusingHistorianRecord });
		expect('parts' in again ? again.parts.map((p) => p.part) : again.refusedBecause, 'arrangement: the re-ask did not run its Historian alone').toEqual([HISTORIAN_PART]);
		// ⛔ Red at `6fa6e5c2`: there is no such field (`assurance-stage.ts` 845 returns `historianAgainOfRound`'s outcome); the exchange's refusal is collected, not thrown
		// (`exchange-recorder.ts` 302 to 321).
		expect(notCountedOf(again) ?? '(no such field)', 'the re-ask does not carry why its ask was not counted').toContain(noneAdded(1));
		expect.soft(partOf(again, HISTORIAN_PART)?.why ?? '', 'the Historian part does not say its record was refused').toContain('its record was refused: ');
		expect.soft(historianExchanges().length - exchanges, 'an exchange is added').toBe(0);
		expect.soft(historianAssessmentsOf(r.ids.verification).length - assessments, 'a Historian assessment is added').toBe(0);
		expect.soft(historianAsksOf(getEngine(), roundId).length, 'the round does not still hold one ask').toBe(1);
	});

	it('⛔ RED FIRST — L17c-2b (D106 (2)): the Historian’s assessment committed and a throw at its record’s batch: the part’s failing record names that assessment, and the round holds one ask — failing, that assessment, not concluded — not two', async () => {
		const r = await verificationRejected();
		const pi = piFor(r, () => ({ stdout: historianAnswer() }));
		const throwing = throwingAtHistorianRecord('recorded');
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: throwing.runSteps });
		expect(throwing.thrown.length, 'arrangement: the Historian’s record’s batch did not throw, once').toBe(1);
		expectOneAskNaming(done, r);
	});

	// ⭑ T4b, as T4 (the lead's §8.42: written "as T4", its title in the same form, naming what differs): the throw at the record's bytes, `put` thrown on
	// the `recorded` record's bytes alone (`isHistorianRecord`) — the catch's bytes hold no `exchangeId`, and the `failing` helper's `assessmentId: null`.
	it('⛔ RED FIRST — L17c-2b (D106 (2)): the Historian’s assessment committed and a throw at its record’s bytes: the part’s failing record names that assessment, and the round holds one ask — failing, that assessment, not concluded — not two', async () => {
		const r = await verificationRejected();
		const pi = piFor(r, () => ({ stdout: historianAnswer() }));
		const bytes = throwingAtHistorianBytes(pi.deps.store);
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, store: bytes.store });
		expect(bytes.thrown.length, 'arrangement: the Historian’s record’s bytes did not throw, once').toBe(1);
		expectOneAskNaming(done, r);
	});

	// ⭑ T4c, as T4 (the lead's §8.42: written, not left optional): the throw after the assessment's own batch commits (`seam.throwAfterCommit`, on the batch
	// holding `CompleteAssuranceAssessment`) — a direct press sends that batch through `runSteps`, `pi.deps` having no `runReviewerSteps`. It pins the
	// kernel's read: a holder set only after the batch returns would fail it.
	it('⛔ RED FIRST — L17c-2b (D106 (2)): the Historian’s assessment committed and a throw after its own batch: the part’s failing record names that assessment, and the round holds one ask — failing, that assessment, not concluded — not two', async () => {
		const r = await verificationRejected();
		const pi = piFor(r, () => ({ stdout: historianAnswer() }));
		seam.throwAfterCommit = {
			when: (commands) => commands.some((c) => c.commandType === 'CompleteAssuranceAssessment'),
			error: new Error('the store threw after the Historian’s assessment’s batch committed, for the case')
		};
		const done = await runAssuranceStage(r.ids.verification, pi.deps);
		seam.throwAfterCommit = undefined;
		expectOneAskNaming(done, r);
	});

	it('⛔ RED FIRST — L17c-2b (D106 (2)): through the page, a throw at the Historian’s record after its INCONCLUSIVE assessment commits leaves one ask: the press answered with success, the Historian offered again, no sponsor’s case, and no missing record named', async () => {
		const { r, pressed } = await pageStageThrowingAtTheRecord(historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }));
		const roundId = r.verdicts[0]!.assessmentId;
		expect(pressed.advanced, `the press is not answered with success: ${pressed.error ?? ''}`).toBe('assurance-stage');
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		// ⛔ Red at `6fa6e5c2`: two asks that did not conclude give `NOT_CONCLUDED_TWICE` (`assurance-stage-rows.ts` 240 to 243; `loop-rule.ts` 252), and a
		// missing-record sentence (208, 266 to 275).
		expect(offers.historianAgain, 'the Historian is not offered again').toEqual({ roundId });
		expect.soft(offers.sponsorDecides, 'the page says the sponsor decides').toBeUndefined();
		expect.soft(Object.keys(recordMissingByPwu(r.u) ?? {}), 'the page names a missing record').toEqual([]);
	});

	it('⛔ RED FIRST — L17c-2b (D106 (2)): through the page, the same throw after an assessment recommending REQUEST_HUMAN_DECISION with a reason: the sponsor’s case is the Historian’s request, its reason quoted', async () => {
		const { r, pressed } = await pageStageThrowingAtTheRecord(
			historianAnswer({ failed: ['HC-02'], recommendation: 'REJECTED', recommendedControlAction: { action: 'REQUEST_HUMAN_DECISION', reason: REASON } })
		);
		expect(pressed.advanced, `the press is not answered with success: ${pressed.error ?? ''}`).toBe('assurance-stage');
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		// ⛔ Red at `6fa6e5c2`: the latest ask is the catch's record, which names no assessment and so has no act (`assurance-stage-rows.ts` 199 to 200, 206),
		// so the case is `NOT_CONCLUDED_TWICE`.
		expect(offers.sponsorDecides?.because, 'the sponsor’s case is not the Historian’s request').toBe('REQUEST_HUMAN_DECISION');
		expect.soft(String(offers.sponsorDecides?.said ?? ''), 'the sponsor’s case does not quote the Historian’s reason').toContain(REASON);
	});

	it('⛔ RED FIRST — L17c-2b (D106 (3)): the Historian’s assessment committed, and both its record’s batch and its failing record’s batch throw: the press resolves, the part failing with no record and both throws named, the assessment counted once, the step-back part still run', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const pi = piFor(r, () => ({ stdout: historianAnswer() }));
		const throwing = throwingAtHistorianRecord();
		const settled = await settledOf(runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: throwing.runSteps }));
		expect(throwing.thrown.length, 'arrangement: the Historian’s record’s batch and its failing record’s batch did not each throw').toBe(2);
		// ⛔ Red at `6fa6e5c2`: the catch's record (`historian-part.ts` 634) is in no `try`, so the press rejects through `assurance-stage.ts` 611 and 316 to 320.
		expect('thrown' in settled ? `it rejected: ${settled.thrown}` : 'it resolved', 'the press did not resolve').toBe('it resolved');
		if (!('done' in settled)) return;
		const latest = latestHistorianOf(r.ids.verification);
		const part = partOf(settled.done, HISTORIAN_PART) as StagePartSeen | undefined;
		expect.soft([part?.status, part?.artifactId], 'the Historian’s part is not failing with no record').toEqual(['failing', undefined]);
		expect
			.soft(part?.why, 'the part’s why does not name both throws')
			.toBe(`the Historian failed after its assessment ${latest.id} was recorded: ${throwing.thrown[0]}; and its record could not be written: ${throwing.thrown[1]}`);
		expect.soft(asksOf(roundId), 'the assessment is not counted once').toEqual([
			{ record: 'none', assessmentId: latest.id, assessmentState: latest.state, concluded: false, recommendedControlAction: null }
		]);
		expect.soft(notCountedOf(settled.done), 'the press carries why its ask was not counted').toBeUndefined();
		expect.soft(partOf(settled.done, 'step-back'), 'the step-back part is not run').toBeDefined();
	});

	// ⭑ T7b, as T7 (the lead's §8.42: written "as T7", its title in the same form, naming what differs): the Historian's call failed (as at `6fa6e5c2` 5119 and 5155),
	// no assessment made, so the first record written is the `failing` helper's (at `6fa6e5c2`, `historian-part.ts` 780 to 794, from 795) — T7's throws, keyed on the
	// artifact type alone, throw at it and at the catch's.
	it('⛔ RED FIRST — L17c-2b (D106 (3)): the Historian’s call failed, no assessment made, and both its record’s batch and its failing record’s batch throw: the press resolves, the part failing with no record and both throws named, and why its ask was not counted carried — the round’s asks 0 before it and 0 after it', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const pi = piFor(r, () => ({ rejects: failedCall() }));
		const throwing = throwingAtHistorianRecord();
		const settled = await settledOf(runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: throwing.runSteps }));
		expect(throwing.thrown.length, 'arrangement: the Historian’s failing record’s batch and the catch’s did not each throw').toBe(2);
		expect(historianAssessmentsOf(r.ids.verification), 'arrangement: the failed call made an assessment').toEqual([]);
		// ⛔ Red at `6fa6e5c2`: the press rejects (`historian-part.ts` 634 is in no `try`).
		expect('thrown' in settled ? `it rejected: ${settled.thrown}` : 'it resolved', 'the press did not resolve').toBe('it resolved');
		if (!('done' in settled)) return;
		expect.soft(notCountedOf(settled.done) ?? '(no such field)', 'the press does not carry why its ask was not counted').toContain(noneAdded(0));
		const part = partOf(settled.done, HISTORIAN_PART) as StagePartSeen | undefined;
		expect.soft([part?.status, part?.artifactId], 'the Historian’s part is not failing with no record').toEqual(['failing', undefined]);
		expect
			.soft(part?.why, 'the part’s why does not name both throws')
			.toBe(`the Historian failed: ${throwing.thrown[0]}; and its record could not be written: ${throwing.thrown[1]}`);
		expect.soft(historianAsksOf(getEngine(), roundId), 'the round holds an ask').toEqual([]);
		expect.soft(partOf(settled.done, 'step-back'), 'the step-back part is not run').toBeDefined();
	});

	it('⛔ RED FIRST — L17c-2b (D106 (3)): the Historian asked again, its answer recording a recurrence, the round with no step-back record yet, and both its record’s batch and its failing record’s batch throw: the press resolves, the part failing with no record and both throws named, the Unsticking Agent run after it', async () => {
		// ⭑ As the test at `6fa6e5c2` 4963 (asked again, on Pi, its answer recording a recurrence, the round with no step-back record yet), with T7's `runSteps`.
		const inconclusive = () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) });
		const r = await verificationRejected();
		const first = await pressWithHistorian(r, null, inconclusive);
		expect('parts' in first.done && first.done.parts.map((p) => [p.part, p.status]), 'arrangement: the stage brought no Unsticking Agent').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			[HISTORIAN_PART, 'recorded'],
			['step-back', 'not-run']
		]);
		seam.historian = () => ({
			stdout: historianAnswer({ failed: ['HC-02'], recurrence: { recurs: true, statement: RECURRING, earlierRecords: [r.verdicts[0]!.assessmentId] } })
		});
		const asked = first.pi.asked.length;
		const throwing = throwingAtHistorianRecord();
		const settled = await settledOf(rerunHistorian(r.ids.verification, { ...first.pi.deps, runSteps: throwing.runSteps }));
		expect(throwing.thrown.length, 'arrangement: the Historian’s record’s batch and its failing record’s batch did not each throw').toBe(2);
		// ⛔ Red at `6fa6e5c2`: the re-ask rejects through `assurance-stage.ts` 862 and 845, before 882.
		expect('thrown' in settled ? `it rejected: ${settled.thrown}` : 'it resolved', 'the re-ask did not resolve').toBe('it resolved');
		if (!('done' in settled)) return;
		const part = partOf(settled.done, HISTORIAN_PART) as StagePartSeen | undefined;
		expect.soft([part?.status, part?.artifactId], 'the Historian’s part is not failing with no record').toEqual(['failing', undefined]);
		expect.soft(part?.why ?? '', 'the part’s why does not name the first throw').toContain(`: ${throwing.thrown[0]}`);
		expect.soft(part?.why ?? '', 'the part’s why does not name the second throw').toContain(`; and its record could not be written: ${throwing.thrown[1]}`);
		expect.soft(partOf(settled.done, 'step-back')?.status, 'the Unsticking Agent is not run after it, its step-back recorded').toBe('recorded');
		expect.soft(first.pi.asked.slice(asked).at(-1)?.prompt ?? '', 'the Unsticking Agent was not shown the re-ask’s recurrence').toContain(RECURRING);
	});

	// ⭑ T9's round 1 is the one L17c-2's CONTROL of the rule's second bound (above; at `6fa6e5c2` 5279 to 5285) presses: its Historian concluding and recorded, the
	// Hypothesizer naming the rejected unit, so D71's re-run is offered.
	it('⛔ RED FIRST — L17c-2b (D106 (2)): an earlier round’s Historian assessment, committed before a throw stopped its record, is shown to a later round’s Historian as that round’s Historian’s assessment, its failing record naming it', async () => {
		const r = await verificationRejected();
		const round1 = r.verdicts[0]!.assessmentId;
		// ── 1. Round 1's stage, its Historian concluding and recorded.
		const first = await pressWithHistorian(r, r.ids.verification);
		expect(partOf(first.done, HISTORIAN_PART)?.status, 'arrangement: round 1’s Historian is not recorded').toBe('recorded');
		// ── 2. Round 2 (`rejectedAgain`), and its stage pressed, so it holds a chapter part.
		const round2 = await rejectedAgain(r);
		const second = await pressWithHistorian(r, r.ids.verification);
		expect(partOf(second.done, 'narrative-chapter')?.status, 'arrangement: round 2’s stage holds no chapter part').toBe('recorded');
		const round2Historian = latestHistorianOf(r.ids.verification).id;
		// ── 3. Round 1's ask again, direct, over round 1's context as D84's driver builds a round's (`d84-roles.ts` 365 and 580), its record's batch throwing
		// after its assessment commits (T4's).
		seam.historian = () => ({ stdout: historianAnswer() });
		const throwing = throwingAtHistorianRecord('recorded');
		const round = roundContextOf(r.ids.verification, round1, { ...second.pi.deps, runSteps: throwing.runSteps });
		const asked = await historianPart(historianContextOf(round, await hypothesizerInputOf(round)));
		expect([asked.status, throwing.thrown.length], 'arrangement: round 1’s ask did not end failing at one throw').toEqual(['failing', 1]);
		const r7 = latestHistorianOf(r.ids.verification);
		expect([r7.id === round2Historian, r7.state], 'arrangement: round 1’s ask committed no assessment of its own').toEqual([false, 'SATISFIED']);
		// ── 4. Round 2's Historian's input, over round 2's context built the same way (`historian-part.ts` 657 at `6fa6e5c2`; it writes and calls nothing).
		const round2Context = roundContextOf(r.ids.verification, round2, second.pi.deps);
		const input = await historianInputOf(historianContextOf(round2Context, await hypothesizerInputOf(round2Context)));
		expect(input.ok ? 'ok' : input.why, 'arrangement: round 2’s Historian is not shown its input').toBe('ok');
		if (!input.ok) return;
		const shown = input.records.files.find((f) => f.file === `${r7.id}.json`)?.what ?? '(no such file)';
		const begins = `the Historian's assessment of an earlier round (${round1})`;
		// ⛔ Red at `6fa6e5c2`: no record names that assessment, so `historianRecordsOf` leaves it out (`historian-part.ts` 329 to 333).
		expect(shown.slice(0, begins.length), 'round 1’s assessment its throw left is not shown to round 2’s Historian as round 1’s Historian’s').toBe(begins);
		expect
			.soft(
				historianRecordsNaming().filter(([status]) => status === 'failing'),
				'round 1’s failing record does not name its assessment'
			)
			.toEqual([['failing', r7.id]]);
	});

	it('⛔ RED FIRST — L17c-2b (D106 (1)): a press of the stage whose Historian’s assessment the kernel ends INDEPENDENCE_VIOLATION and whose record the store refuses carries why its ask was not counted — the round’s asks 0 before it and 0 after it', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		// ⭑ As `stageHistorianUnrecorded` presses (at `6fa6e5c2`, 5145 to 5150), without its `unrecordedOf`; the round's producer given the actor id `devin`.
		const pi = piFor(r, () => ({ stdout: historianAnswer() }));
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, engine: producedByDevin(pi.deps.engine, roundId), runSteps: refusingHistorianRecord });
		expect(partOf(done, HISTORIAN_PART)?.why ?? '', 'arrangement: the Historian’s record is not refused').toContain('its record was refused');
		expect(latestHistorianOf(r.ids.verification).state, 'arrangement: the kernel did not end the Historian’s assessment INDEPENDENCE_VIOLATION').toBe('INDEPENDENCE_VIOLATION');
		// ⛔ Red at `6fa6e5c2`: there is no such field, and the press resolves with its parts (`assurance-stage.ts` 317); the rule's reader counts the assessment at no completion.
		expect(notCountedOf(done) ?? '(no such field)', 'the press does not carry why its ask was not counted').toContain(noneAdded(0));
		expect.soft(historianAsksOf(getEngine(), roundId), 'the round holds an ask').toEqual([]);
	});

	it('⛔ RED FIRST — L17c-2b (D106 (1)): a press of the stage whose Historian’s assessment the kernel ends ESCALATED and whose record the store refuses carries why its ask was not counted — the round’s asks 0 before it and 0 after it', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		// ⭑ The Historian's policy edited in place, as `storedPolicyEdited` does (`d84-driver.route.test.ts` 1204 to 1206): an escalation rule for CRITICAL, and
		// its five criteria as stored, HC-02's `severityIfNotMet` CRITICAL.
		const stored = getObject(getEngine(), HISTORIAN_POLICY_ID) as unknown as { readonly criteria: readonly { readonly id: string }[] };
		const criteria = stored.criteria.map((c) => (c.id === 'HC-02' ? { ...c, severityIfNotMet: 'CRITICAL' } : c));
		expect(
			runStepsHere([['EditAssurancePolicy', 'ASSURANCE_POLICY', HISTORIAN_POLICY_ID, { policyId: HISTORIAN_POLICY_ID, escalationRules: [ESCALATE_CRITICAL], criteria }]]),
			'arrangement: the kernel refuses the Historian’s policy edited in place'
		).toBeNull();
		const pi = piFor(r, () => ({ stdout: historianAnswer({ failed: ['HC-02'], recommendation: 'REJECTED' }) }));
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: refusingHistorianRecord });
		expect(partOf(done, HISTORIAN_PART)?.why ?? '', 'arrangement: the Historian’s record is not refused').toContain('its record was refused');
		const latest = latestHistorianOf(r.ids.verification);
		expect(
			[latest.state, listByType(getEngine(), 'ASSURANCE_OBSERVATION').some((o) => o.state.assessmentId === latest.id && o.state.severity === 'CRITICAL')],
			'arrangement: the kernel did not end the Historian’s assessment ESCALATED over a CRITICAL observation'
		).toEqual(['ESCALATED', true]);
		// ⛔ Red at `6fa6e5c2`: as T10's — the kernel ends the assessment at Gate D (`assurance.ts` 2095 to 2107 and 2621 to 2627), so `historian-part.ts` 850 passes.
		expect(notCountedOf(done) ?? '(no such field)', 'the press does not carry why its ask was not counted').toContain(noneAdded(0));
		expect.soft(historianAsksOf(getEngine(), roundId), 'the round holds an ask').toEqual([]);
	});

	// ⭑ C1 — kills option (a) as worded ("answer a press as refused where the Historian's record, its own or the catch's, is refused"): an ask whose
	// assessment completed leaves one thing the rule counts (row 2), so its press is answered with success.
	it('⭑ CONTROL — L17c-2b (D106 (1); C1): through the page, the Historian’s assessment completed and its record refused is answered with success, with one ask — no record, that assessment, not concluded', async () => {
		seam.sharedOnDisk = true;
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: historianAnswer() });
		seam.refuseBatch = (commands) => (recordsTheHistorian(commands) ? REFUSED_RECORD : undefined);
		const pressed = await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });
		seam.refuseBatch = undefined;
		const latest = latestHistorianOf(r.ids.verification);
		expect(latest.state, 'arrangement: the Historian’s assessment is not completed').toBe('SATISFIED');
		expect([pressed.advanced, pressed.error], '⭑ CONTROL — the press is not answered with success').toEqual(['assurance-stage', undefined]);
		expect(asksOf(roundId), '⭑ CONTROL — the round does not hold one ask, with no record, naming the assessment').toEqual([
			{ record: 'none', assessmentId: latest.id, assessmentState: 'SATISFIED', concluded: false, recommendedControlAction: null }
		]);
	});

	// ⭑ C2 — kills naming without the kernel's read: the id is minted (`historian-part.ts` 846 at `6fa6e5c2`) and the batch throws before it is dispatched, so nothing is committed, and the
	// failing record names no assessment the store does not hold.
	it('⭑ CONTROL — L17c-2b (D106 (2); C2): a throw inside the Historian’s assessment’s own batch, nothing committed: its failing record’s bytes are `{ failed }` byte for byte, and its evidence names no assessment', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const pi = piFor(r, () => ({ stdout: historianAnswer() }));
		const THROWN = 'the store cannot write the Historian’s assessment, for the case';
		const done = await runAssuranceStage(r.ids.verification, {
			...pi.deps,
			runSteps: (steps) => {
				if (steps.some((s) => s[0] === 'CompleteAssuranceAssessment')) throw new Error(THROWN);
				return runStepsHere(steps);
			}
		});
		expect(historianAssessmentsOf(r.ids.verification), 'arrangement: the assessment’s batch committed').toEqual([]);
		const records = stageRecordsIn(getEngine()).filter((x) => x.part === HISTORIAN_PART && x.roundId === roundId);
		expect(records.map((x) => [x.status, x.assessmentId ?? 'none']), '⭑ CONTROL — the failing record names an assessment').toEqual([['failing', 'none']]);
		expect.soft(await stageBytesOf(getArtifactStore(), records[0]!), '⭑ CONTROL — the failing record’s bytes are not `{ failed }` byte for byte').toBe(
			JSON.stringify({ failed: `the Historian failed: ${THROWN}` })
		);
		expect.soft(partOf(done, HISTORIAN_PART)?.why, '⭑ CONTROL — the part’s why is not today’s').toBe(`the Historian failed: ${THROWN}`);
	});

	// ⭑ P1 — a pin, green at once: written in round 3, step 1, amendment a, by the lead's ruling 27 (`l17c-facts.md` §8.47). It reads the named bytes
	// (`historian-part.ts` 669), which T4 to T4c do not: an ask whose assessment the kernel holds leaves a failing record whose bytes name that assessment,
	// as its evidence does. Arranged as T4. The mutation round's mutant of 669 shows its red.
	it('⭑ CONTROL — L17c-2b (D106 (2); P1): the Historian’s assessment committed and a throw at its record’s batch: its failing record’s bytes are `{ failed, assessmentId }` byte for byte, naming that assessment', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const pi = piFor(r, () => ({ stdout: historianAnswer() }));
		const throwing = throwingAtHistorianRecord('recorded');
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: throwing.runSteps });
		const latest = latestHistorianOf(r.ids.verification);
		expect([throwing.thrown.length, latest.state], 'arrangement: the Historian’s record’s batch did not throw once, or its assessment is not committed').toEqual([1, 'SATISFIED']);
		const records = stageRecordsIn(getEngine()).filter((x) => x.part === HISTORIAN_PART && x.roundId === roundId);
		expect.soft(records.map((x) => [x.status, x.assessmentId ?? 'none']), '⭑ CONTROL — the round’s Historian records are not one failing record naming the assessment').toEqual([['failing', latest.id]]);
		const why = `the Historian failed after its assessment ${latest.id} was recorded: ${throwing.thrown[0]}`;
		expect
			.soft(records[0] === undefined ? '(no record)' : await stageBytesOf(getArtifactStore(), records[0]), '⭑ CONTROL — the failing record’s bytes are not `{ failed, assessmentId }` byte for byte')
			.toBe(JSON.stringify({ failed: why, assessmentId: latest.id }));
		expect.soft(partOf(done, HISTORIAN_PART)?.why, '⭑ CONTROL — the part’s why is not D106 (2)’s words').toBe(why);
	});

	// ⭑ P2 — a pin, green at once: written in round 3, step 1, amendment a, by the lead's ruling 26 (`l17c-facts.md` §8.47). It reads the kernel's read and
	// its `try` (`historian-part.ts` 641 to 644). Arranged as T4, the engine the press is given (`deps.engine`) wrapped as `producedByDevin` wraps it, so that
	// its `loadObject` throws once: at the first read of the Historian's assessment after its record's batch has thrown, which is the catch's read
	// (`heldAssessmentOf`, 642, from 660), as traced in amendment a; every other read the engine's own. So the part names no assessment, as where the kernel
	// holds none, and the round's rule counts that assessment at its completion beside the failing record: 0 asks before the press and 2 after it (D106 (1)).
	// The mutation round's mutants of 641 to 645 and of 644 show its red.
	it('⭑ CONTROL — L17c-2b (D106 (2) and (3); P2): the Historian’s assessment committed, a throw at its record’s batch, and the kernel’s read of that assessment throwing: the press resolves, its part failing and naming no assessment, its failing record `{ failed }` byte for byte, and why its ask was not counted carried — the round’s asks 0 before it and 2 after it', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const pi = piFor(r, () => ({ stdout: historianAnswer() }));
		const throwing = throwingAtHistorianRecord('recorded');
		const READ_THROWN = 'the kernel cannot read the Historian’s assessment, for the case';
		// The Historian's assessment, read where its record's batch throws; and the reads of it that threw — one, the first after that throw.
		let held: string | undefined;
		const readThrown: string[] = [];
		const engine = new Proxy(pi.deps.engine, {
			get(target, property) {
				if (property === 'loadObject')
					return (id: string) => {
						if (held === undefined || id !== held || readThrown.length > 0) return target.loadObject(id);
						readThrown.push(id);
						throw new Error(READ_THROWN);
					};
				const value: unknown = Reflect.get(target, property, target);
				return typeof value === 'function' ? (value as (...a: unknown[]) => unknown).bind(target) : value;
			}
		});
		const settled = await settledOf(
			runAssuranceStage(r.ids.verification, {
				...pi.deps,
				engine,
				runSteps: (steps) => {
					try {
						return throwing.runSteps(steps);
					} catch (e) {
						held = latestHistorianOf(r.ids.verification).id;
						throw e;
					}
				}
			})
		);
		const latest = latestHistorianOf(r.ids.verification);
		expect(
			[throwing.thrown.length, readThrown, latest.state],
			'arrangement: the Historian’s record’s batch did not throw once, or the kernel’s read of its committed assessment did not throw once'
		).toEqual([1, [latest.id], 'SATISFIED']);
		expect.soft('thrown' in settled ? `it rejected: ${settled.thrown}` : 'it resolved', '⭑ CONTROL — the press did not resolve').toBe('it resolved');
		if (!('done' in settled)) return;
		const why = `the Historian failed: ${throwing.thrown[0]}`;
		const part = partOf(settled.done, HISTORIAN_PART) as StagePartSeen | undefined;
		expect.soft([part?.status, part?.why], '⭑ CONTROL — the Historian’s part is not failing, its why the batch’s throw alone, naming no assessment').toEqual(['failing', why]);
		const records = stageRecordsIn(getEngine()).filter((x) => x.part === HISTORIAN_PART && x.roundId === roundId);
		expect.soft(records.map((x) => [x.status, x.assessmentId ?? 'none']), '⭑ CONTROL — the round’s Historian records are not one failing record naming no assessment').toEqual([['failing', 'none']]);
		expect
			.soft(records[0] === undefined ? '(no record)' : await stageBytesOf(getArtifactStore(), records[0]), '⭑ CONTROL — the failing record’s bytes are not `{ failed }` byte for byte')
			.toBe(JSON.stringify({ failed: why }));
		expect.soft(asksOf(roundId), '⭑ CONTROL — the round’s asks are not the assessment no record names, then the failing record naming none').toEqual([
			{ record: 'none', assessmentId: latest.id, assessmentState: 'SATISFIED', concluded: false, recommendedControlAction: null },
			{ record: 'failing', assessmentId: 'none', assessmentState: 'none', concluded: false, recommendedControlAction: null }
		]);
		expect
			.soft(notCountedOf(settled.done) ?? '(no such field)', '⭑ CONTROL — the press does not carry why its ask was not counted, the round’s asks 0 before it and 2 after it')
			.toBe(`the asks of the Historian in this round numbered 0 before this press and 2 after it, where a press adds exactly one (design D106); the Historian part, to be recorded as failing: ${why}`);
	});

	// ⭑ P3a — a pin, green at once: written in round 3, step 1, amendment a, by the lead's ruling 29 (`l17c-facts.md` §8.47). It reads the parts beside the
	// stage's refusal (`+page.server.ts` 4963), which the page shows (`+page.svelte` 235) and `press` drops (803 keeps a success's alone): read here from the
	// failure's `data`, the page's action called as `press` calls it (785 to 787). Arranged as T1. The mutation round's mutant of 4963 shows its red.
	it('⭑ CONTROL — L17c-2b (D106 (1); P3a): a press of the stage through the page, its Historian not run and its record refused, is refused with its parts beside the words — each part’s name, status, record and why, in the press’s order, the Historian part not-run', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		seam.review = chapterAnswering;
		seam.refuseBatch = (commands) => (recordsTheHistorian(commands) ? REFUSED_RECORD : undefined);
		const act = (unitPage as Record<string, ((e: never) => Promise<unknown>) | undefined>).runAssuranceStage!;
		const answered = (await act(event(`/undertakings/${r.u.undertakingId}`, 'runAssuranceStage', { pwuId: r.ids.verification }, r.u.undertakingId) as never)) as
			| { readonly data?: { readonly error?: string; readonly stage?: readonly StagePartSeen[] } }
			| undefined;
		seam.refuseBatch = undefined;
		expect(answered?.data?.error ?? 'answered with no refusal', 'arrangement: the press is not refused as T1’s is').toContain(STAGE_NOT_COUNTED);
		const recordOf = (part: string): string => stageRecordsIn(getEngine()).find((x) => x.part === part && x.roundId === roundId)?.artifactId ?? '(no record)';
		expect.soft(answered?.data?.stage ?? '(no stage)', '⭑ CONTROL — the refusal does not show the press’s parts, each as the page gives it').toEqual([
			{ part: 'narrative-chapter', status: 'recorded', artifactId: recordOf('narrative-chapter') },
			{
				part: 'fault-diagnosis',
				status: 'not-run',
				artifactId: recordOf('fault-diagnosis'),
				why: "the hypothesizer runs on Pi's harness alone — it needs write_file and run_command — and the executor selected is STAND_IN"
			},
			{ part: HISTORIAN_PART, status: 'not-run', why: `its record was refused: RecordArtifact: ${REFUSED_RECORD}` },
			{ part: 'step-back', status: 'not-run', why: 'the round has no open KNOWN_FAILURE_RECURRENCE observation (design D75)' }
		]);
	});

	// ⭑ P3b — a pin, green at once: written in round 3, step 1, amendment a, by the lead's ruling 29 (`l17c-facts.md` §8.47). It reads the part beside the
	// re-ask's refusal (`+page.server.ts` 4980), from the failure's `data` as P3a reads it. Arranged as T2. The mutation round's mutant of 4980 shows its red.
	it('⭑ CONTROL — L17c-2b (D106 (1); P3b): the Historian asked again through the page, its answer not read and its record refused, is refused with its part beside the words — the Historian part alone, failing, with no record, and its why', async () => {
		seam.sharedOnDisk = true;
		const r = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE' }) });
		const staged = await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });
		expect(staged.stage?.find((p) => p.part === HISTORIAN_PART)?.status, 'arrangement: the stage’s ask is not recorded').toBe('recorded');
		seam.historian = () => ({ stdout: 'no answer object, for the case' });
		seam.refuseBatch = (commands) => (recordsTheHistorian(commands) ? REFUSED_RECORD : undefined);
		const act = (unitPage as Record<string, ((e: never) => Promise<unknown>) | undefined>).rerunHistorian!;
		const answered = (await act(event(`/undertakings/${r.u.undertakingId}`, 'rerunHistorian', { pwuId: r.ids.verification }, r.u.undertakingId) as never)) as
			| { readonly data?: { readonly error?: string; readonly stage?: readonly StagePartSeen[] } }
			| undefined;
		seam.refuseBatch = undefined;
		expect.soft(answered?.data?.error ?? 'answered with no refusal', 'arrangement: the re-ask is not refused as T2’s is').toContain(AGAIN_NOT_COUNTED);
		expect.soft(answered?.data?.stage ?? '(no stage)', '⭑ CONTROL — the refusal does not show the re-ask’s part as the page gives it').toEqual([
			{ part: HISTORIAN_PART, status: 'failing', why: `its record was refused: RecordArtifact: ${REFUSED_RECORD}` }
		]);
	});
});

// ── ⭐⭐ L17b2 — design D87 with D77 (`REG-D-167` (1), (2); the lead's ruling 19, and §7's Q2) — THE HISTORIAN'S JUDGMENT, AND A RESHAPE_PWU REASON,
// READ FROM THE RECORD AND CARRIED TO THE NEXT WORKER ─────────────────────────────────────────────────────────────────────────────────────────
//
// ⭑ `stagePartsForTurn` reads, beside the chapters, the diagnosis and the step-back, the round's concluded Historian: its judgment — its verdict,
// each criterion with its result and rationale, and, where it recorded one, its recurrence with the earlier records it names — and, where it
// recommends RESHAPE_PWU, its reason. D71's re-run in place and the faulty unit's successor carry both in D77's two slots (after the step-back,
// before the tactic request); every other successor neither. ⭑ THE WORDS (ruling 19's content; the words mine, fixed here for item 3's turn pins,
// §7 Q2): the heading `The Historian’s judgment of the loop:` and the reason's heading are L17b1's (`successorFeedback`); the judgment's lines are
// `judgmentOf`'s below.

/** ⭐ L17b2 (ruling 19) — the Historian's judgment as a turn shows it: its verdict, each criterion with its result and rationale, and its recurrence. */
const judgmentOf = (
	assessmentId: string,
	verdict: string,
	rows: readonly (readonly [string, string, string])[],
	recurrence?: { readonly statement: string; readonly earlierRecords: readonly string[] }
): string =>
	[
		`Its verdict on the loop (assessment ${assessmentId}): ${verdict}.`,
		...rows.map(([id, result, rationale]) => `- ${id} ${result}: ${rationale}`),
		...(recurrence === undefined
			? []
			: [`It finds this round’s failure an earlier one’s coming back: ${recurrence.statement} (the earlier records it names: ${recurrence.earlierRecords.join(', ')})`])
	].join('\n');
const JUDGMENT_HEADING = 'The Historian’s judgment of the loop:';
const RESHAPE_HEADING = 'Why the Historian recommends reshaping how this unit’s work is done — feedback only; the unit’s definition does not change:';
const RESHAPE_REASON = 'Build the reader in parts, each checked against a pipe.';
const RECURRING = 'The standard-input failure of the round comes back.';
/** ⭐ L17b2 — the rows `historianAnswer({ failed: ['HC-02'] })` records: each criterion's result and its rationale, the answer's statement. */
const ROWS_HC02_NOT_MET = [
	['HC-01', 'MET', 'met'],
	['HC-02', 'NOT_MET', 'The standard-input failure of the round before comes back.'],
	['HC-03', 'MET', 'met'],
	['HC-04', 'MET', 'met'],
	['HC-05', 'MET', 'met']
] as const;
/** ⭐ L17b2 — a Historian that finds HC-02 not met, the round's failure coming back (citing the round's opening verdict), and recommends RESHAPE_PWU. */
const reshapingHistorian = (roundId: string) => () => ({
	stdout: historianAnswer({
		failed: ['HC-02'],
		recurrence: { recurs: true, statement: RECURRING, earlierRecords: [roundId] },
		recommendedControlAction: { action: 'RESHAPE_PWU', reason: RESHAPE_REASON }
	})
});
// ── ⭐⭐ L17b2 — §4.13's item 3 (ruling 3; §7 Q2; §9): THE ROUND'S STAGE FIRST, ITS HISTORIAN CONCLUDING, BEFORE EITHER WAY BACK ──────────────────────
//
// ⭑ After L17b2 neither D71's re-run nor D72's send-back is offered until the round's Historian assessment is recorded (ruling 3; D72's "When"), so each
// test of this file that presses either act straight after a rejection runs the round's stage first, through the page (`stageFirst`) or directly, its
// Historian's time bound set (ruling 16) so that it concludes — the seam's clean answer (`seam.historian` unset): every criterion met, nothing recurring,
// nothing recommended. The page's executor is the stand-in, or Pi over the page's in-memory shared workspace, so the Hypothesizer is not run
// (`stage-helper-run.ts`: "runs on Pi's harness alone", "no directory on disk to copy") and the way back is the person's choice: both acts offered, as
// before L17b2. ⭑ Every stage records its chapter part, recorded, failing or not run, and a turn names a chapter not recorded as failing, its statements
// left out (`successorFeedback`): so a turn after a stage whose writer failed carries the narrative's heading and that one line. ⭑ D71's re-run and the
// faulty unit's successor then carry the Historian's judgment, after the step-back's place and before the tactic request (ruling 19; §8.3's words).
/** ⭐ L17b2 — the rows a clean Historian records: HC-01 to HC-05, each met, its rationale the answer's statement, 'met'. */
const ROWS_ALL_MET = ['HC-01', 'HC-02', 'HC-03', 'HC-04', 'HC-05'].map((id) => [id, 'MET', 'met'] as const);
/** ⭐ L17b2 — a clean Historian's judgment of `pwuId`'s round as a turn shows it, its heading first; its assessment's id read from the record ('(none)' where none is). */
const cleanJudgmentOf = (pwuId: string): string =>
	`${JUDGMENT_HEADING}\n${judgmentOf(historianAssessmentsOf(pwuId)[0]?.id ?? '(none)', 'SATISFIED', ROWS_ALL_MET)}`;
/** ⭐ L17b2 — the round's stage pressed through the page, its Historian's time bound set so that it concludes; the parts the page returned. */
async function stageFirst(u: Fixture, pwuId: string): Promise<readonly StagePartSeen[]> {
	historianBoundSet();
	const pressed = await press(u, 'runAssuranceStage', { pwuId });
	expect(pressed.advanced, `arrangement: the round’s stage, first — ${pressed.error ?? ''}`).toBe('assurance-stage');
	return pressed.stage ?? [];
}

describe('⭐⭐ L17b2 (D87, D77; ruling 19; §7 Q2) — the Historian’s judgment, and a RESHAPE_PWU reason, read from the record and carried to the next worker', () => {
	it('⛔ RED FIRST — the round’s parts as a turn shows them hold the Historian’s judgment — its verdict, each criterion with its result and rationale, its recurrence with the earlier records it names — and, where it recommends RESHAPE_PWU, its reason (stagePartsForTurn)', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		await pressWithHistorian(r, r.ids.source, reshapingHistorian(roundId));
		const historianId = historianAssessmentsOf(r.ids.verification)[0]?.id ?? '(none)';
		const parts = await stagePartsForTurn(getEngine(), getArtifactStore(), r.u.undertakingId, roundId);
		expect((parts as { historian?: unknown }).historian, 'the round’s parts do not hold the Historian’s judgment and its reason').toEqual({
			assessmentId: historianId,
			judgment: judgmentOf(historianId, 'CONDITIONALLY_SATISFIED', ROWS_HC02_NOT_MET, { statement: RECURRING, earlierRecords: [roundId] }),
			reshapeReason: RESHAPE_REASON
		});
	});

	it('⛔ RED FIRST — D71’s re-run in place carries them, after the step-back and before the request for its tactic record (feedbackForRerun)', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		await pressWithHistorian(r, r.ids.verification, reshapingHistorian(roundId));
		const historianId = historianAssessmentsOf(r.ids.verification)[0]?.id ?? '(none)';
		const text = (await feedbackForRerun(getEngine(), getArtifactStore(), r.ids.verification, roundId))?.feedback.text ?? '';
		const stepBackAt = text.indexOf('The step-back (');
		const judgmentAt = text.indexOf(
			`${JUDGMENT_HEADING}\n${judgmentOf(historianId, 'CONDITIONALLY_SATISFIED', ROWS_HC02_NOT_MET, { statement: RECURRING, earlierRecords: [roundId] })}`
		);
		const reasonAt = text.indexOf(`${RESHAPE_HEADING}\n${RESHAPE_REASON}`);
		const requestAt = text.indexOf('Your tactic record:');
		expect.soft(stepBackAt, 'arrangement: the step-back, brought by the Historian’s recurrence, is in the turn').toBeGreaterThan(-1);
		expect.soft(judgmentAt, 'D71’s re-run does not carry the Historian’s judgment after the step-back').toBeGreaterThan(stepBackAt);
		expect.soft(reasonAt, 'D71’s re-run does not carry the RESHAPE_PWU reason after the judgment').toBeGreaterThan(judgmentAt);
		expect.soft(requestAt, 'the request for its tactic record is not after them').toBeGreaterThan(reasonAt);
	});

	it('⛔ RED FIRST — the faulty unit’s successor carries them too; every other successor neither (feedbackForSuccessor)', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		await pressWithHistorian(r, r.ids.source, reshapingHistorian(roundId));
		const historianId = historianAssessmentsOf(r.ids.verification)[0]?.id ?? '(none)';
		expect((await sendBackToSource(r)).error, 'arrangement: the work sent back to Source').toBeUndefined();
		const faulty = (await feedbackForSuccessor(getEngine(), getArtifactStore(), currentOf(r.u, 'Source').id))?.feedback?.text ?? '';
		const other = (await feedbackForSuccessor(getEngine(), getArtifactStore(), currentOf(r.u, 'Tests').id))?.feedback?.text ?? '';
		expect.soft(faulty, 'the faulty unit’s successor is not given the Historian’s judgment').toContain(
			`${JUDGMENT_HEADING}\n${judgmentOf(historianId, 'CONDITIONALLY_SATISFIED', ROWS_HC02_NOT_MET, { statement: RECURRING, earlierRecords: [roundId] })}`
		);
		expect.soft(faulty, 'the faulty unit’s successor is not given the RESHAPE_PWU reason').toContain(`${RESHAPE_HEADING}\n${RESHAPE_REASON}`);
		expect.soft(other !== '', 'arrangement: another successor is given its feedback').toBe(true);
		expect.soft([other.includes(JUDGMENT_HEADING), other.includes(RESHAPE_HEADING)], 'another successor is given the Historian’s judgment or its reason').toEqual([false, false]);
	});

	it('⭑ CONTROL (D87) — a round whose Historian recommends nothing, and whose diagnosis gives no guidance: the turn carries neither a reason nor a guidance part', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		await pressWithHistorian(r, r.ids.verification, undefined, DIAGNOSIS.replaceAll('SOURCE', r.ids.verification).replace(/"guidance":"[^"]*"/, '"guidance":""'));
		const text = (await feedbackForRerun(getEngine(), getArtifactStore(), r.ids.verification, roundId))?.feedback.text ?? '';
		expect(text, 'arrangement: D71’s re-run is given its feedback').toContain('Your tactic record:');
		expect([text.includes(RESHAPE_HEADING), text.includes('Its guidance on how you might proceed')], 'a reason or a guidance part is carried where none was given').toEqual([
			false,
			false
		]);
	});
});

// ── ⭐⭐ L17b2, after the independent review of the committed code (Codex's L17B2C-A01 and L17B2C-A02; the lead's r26 (1), (2)) ─────────────────────────
//
// ⭑ A01 — NO WAY BACK BEFORE THE ROUND'S STEP-BACK. An open `KNOWN_FAILURE_RECURRENCE` observation "brings the Unsticking Agent (D75) before the way back"
// (D82), but the round's rule counted the stage as run once its chapter was recorded, and neither recovery act read the stage's hold: once the Historian's
// record was made and before the step-back's, D71's re-run or D72's send-back could be taken — a re-run without the step-back's feedback, a Decision
// without its artifact. ⭑ Two readings now withhold the way back: the stage or its Historian's re-ask running in this process (r26 (1)(a)); and, read from
// the record as the stage and the re-ask read it, the round holding an open recurrence and no step-back record of any status — a stage that ended between
// the two, here its step-back's record refused — where the sponsor decides, a third case (r26a). ~~r26 (1)(b)'s "no step-back record of the round follows
// the latest concluded ask"~~, struck by r26a: a round has one step-back (D73), and the CONTROL below holds the round that reading would withhold for good.
// ⭑ A02 — TWO WORKSPACE FILES OF ONE NAME IN THE HISTORIAN'S COPY: compared as Windows compares names, `A.txt` and `a.txt` land on one file, and the index
// would say every file is copied. Refused before any folder is made, both paths named, the Historian not run.
// ⭑ L17c-7 (D73, D79): for the ordinary session, as before; the sponsor's own acts on a round with no step-back record are L17c-7's cases below.
describe('⭐⭐ L17b2 (D82, D75, D86; the lead’s r26 (1), (2)) — no way back before the round’s step-back, for the ordinary session; and no copy that writes one workspace file over another', () => {
	it('⛔ RED FIRST — the stage running, its Unsticking Agent’s turn held after the Historian’s record: no way back offered, no sponsor’s case, and each act refused, saying the round’s stage is running; released, the step-back recorded, the way back offered, and the Decision’s subjects and the next worker’s feedback hold the step-back', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: historianAnswer({ failed: ['HC-02'], recurrence: { recurs: true, statement: RECURRING, earlierRecords: [roundId] } }) });
		let release: () => void = () => undefined;
		const held = new Promise<void>((settle) => {
			release = settle;
		});
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK, stepBackHeld: held });
		const stage = runAssuranceStage(r.ids.verification, pi.deps);
		await vi.waitFor(
			() => {
				expect(pi.asked.filter((a) => !a.prompt.includes('You are the Hypothesizer')).length, 'arrangement: the Unsticking Agent’s turn has begun').toBe(1);
			},
			// ⭐ r28 — ~~`{ timeout: 60_000, interval: 20 }`~~: the turn was waited for as long as the test's own 60 s, so where it never begins (a mutant
			// that records no recurrence, or reads another record as the step-back) the test timed out, and the runner could not read the run. Now the
			// arrangement fails inside the test's time, saying the turn never began.
			{ timeout: 30_000, interval: 20 }
		);
		expect(stageEvidenceOf(HISTORIAN_PART).length, 'arrangement: the Historian’s record is made before the step-back’s').toBe(1);
		const during = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft([during.rerun !== undefined, during.sendBack !== undefined], 'a way back is offered while the round’s step-back is pending').toEqual([false, false]);
		// ⭑ (a) before (b): held here, the round holds an open recurrence and no step-back record as well, so "no way back" alone cannot
		// tell its stage running from r26a's sponsor's case — the page must show no sponsor's case while the stage runs.
		expect.soft(during.sponsorDecides, 'the page says the sponsor decides while the round’s stage runs').toBeUndefined();
		expect
			.soft((await sendBackToSource(r)).error ?? '', 'the work’s send-back is not refused as running while the round’s stage runs')
			.toContain(`the assurance stage of this round (${roundId}) is running now`);
		expect
			.soft(
				(await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error ?? '',
				'D71’s re-run is not refused as running while the round’s stage runs'
			)
			.toContain(`the assurance stage of this round (${roundId}) is running now`);
		expect
			.soft((await press(r.u, 'rerunHistorian', { pwuId: r.ids.verification })).error ?? '', 'the Historian’s re-ask is not refused as running while the round’s stage runs')
			.toBe(`Asking the Historian again refused: the assurance stage of this round (${roundId}) is running now: one press per round at a time, and this one is refused rather than run beside it`);
		release();
		const done = await stage;
		expect(partOf(done, 'step-back')?.status, 'arrangement: the step-back recorded once released').toBe('recorded');
		const stepBackId = String((stageEvidenceOf('step-back')[0]!.state.contentReference as { artifactId: string }).artifactId);
		const after = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft(after.sendBack?.candidates.map((c) => c.title), 'the way back is not offered once the step-back is recorded').toEqual(['Source']);
		expect((await sendBackToSource(r)).error, 'the work was not sent back once the step-back is recorded').toBeUndefined();
		const decision = listByType(getEngine(), 'DECISION').at(-1);
		expect.soft((decision?.state.subjectObjectIds as string[] | undefined) ?? [], 'the Decision’s subjects do not hold the step-back').toContain(stepBackId);
		const feedback = (await feedbackForSuccessor(getEngine(), getArtifactStore(), currentOf(r.u, 'Source').id))?.feedback?.text ?? '';
		expect.soft(feedback, 'the next worker’s feedback does not hold the step-back').toContain(`The step-back (${stepBackId}) — questions and facts to help you reconsider, never what to do:`);
	});

	it('⛔ RED FIRST — read from the record: the round holding an open recurrence and no step-back record of any status — here its record refused — nothing running: no way back offered, the page saying the sponsor decides, and each act refused in the sponsor’s case’s words', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: historianAnswer({ failed: ['HC-02'], recurrence: { recurs: true, statement: RECURRING, earlierRecords: [roundId] } }) });
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const refusingStepBack = (steps: Parameters<typeof runStepsHere>[0]) =>
			steps.some((s) => s[0] === 'RecordArtifact' && (s[3] as { artifactType?: unknown }).artifactType === 'step-back')
				? 'the store refuses the step-back’s record, for the case'
				: runStepsHere(steps);
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: refusingStepBack });
		expect(partOf(done, HISTORIAN_PART)?.status, 'arrangement: the Historian’s ask recorded').toBe('recorded');
		expect(partOf(done, 'step-back')?.why ?? '', 'arrangement: the step-back’s record refused').toContain('its record was refused');
		expect(stageEvidenceOf('step-back'), 'arrangement: no step-back record').toEqual([]);
		// ⭐ L17b7 round 4 (the lead's §75 ruling 1; the review's L7R-01) — this round is the case the proviso names: the Historian's answer concluded and was
		// recorded, but the step-back it brought was not, so no way back is offered and the sponsor decides. Its prompt's null line said so.
		const nullLine = (seam.historianCalls.at(-1)?.files['prompt.txt'] ?? '').split('\n').find((l) => l.startsWith(NULL_LINE_HEAD)) ?? '';
		expect.soft(nullLine.slice(-NULL_LINE_PROVISO.length), 'the Historian’s prompt did not end its null line with the proviso').toBe(NULL_LINE_PROVISO);
		const historian = historianAssessmentsOf(r.ids.verification)[0]?.id ?? '(none)';
		const recurrence = listByType(getEngine(), 'ASSURANCE_OBSERVATION').find((o) => o.state.assessmentId === historian && o.state.findingCode === 'KNOWN_FAILURE_RECURRENCE');
		expect(recurrence?.state.disposition, 'arrangement: the Historian’s recurrence is open').toBe('OPEN');
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft([offers.rerun !== undefined, offers.sendBack !== undefined], 'a way back is offered though the round’s step-back has no record').toEqual([false, false]);
		const said = 'The Historian found a known failure coming back, and the step-back it brings has no record in this round. No way back is offered: the sponsor decides.';
		expect.soft(offers.sponsorDecides, 'the page does not say the sponsor decides, in the step-back’s case').toEqual({ because: 'STEP_BACK_NOT_RECORDED', said });
		expect.soft((await sendBackToSource(r)).error ?? '', 'the work was sent back though the round’s step-back has no record').toBe(`Sending the work back refused: ${said}`);
		expect.soft(getObject(getEngine(), r.ids.source)?.workLifecycleState, 'a unit was superseded though the round’s step-back has no record').not.toBe('SUPERSEDED');
		expect
			.soft(
				(await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error ?? '',
				'D71’s re-run was accepted though the round’s step-back has no record'
			)
			.toBe(`Re-running the work its declared reviews rejected refused: ${said}`);
		const calls = seam.historianCalls.length;
		expect
			.soft((await press(r.u, 'rerunHistorian', { pwuId: r.ids.verification })).error ?? '', 'the Historian’s re-ask is not refused in the step-back’s case')
			.toBe(
				`Asking the Historian again refused: the Historian of this round (${roundId}) found a known failure coming back, and the step-back it brings has no record in this round: it is not asked again, and the sponsor decides (design D73, D82)`
			);
		expect.soft(seam.historianCalls.length, 'a Historian was called by a refused re-ask').toBe(calls);
	});

	// ⭑ CONTROL (r26a) — a step-back record of any status is the round's step-back, as the re-ask's `steppedBack` counts it: here the stage pressed
	// through the page, its executor the stand-in, so the Unsticking Agent its recurrence brings is recorded not run — and the way back is offered.
	it('⭑ CONTROL — the round’s step-back recorded not run (no executor can run it) is its step-back all the same: the way back offered, no sponsor’s case', async () => {
		seam.sharedOnDisk = true;
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: historianAnswer({ failed: ['HC-02'], recurrence: { recurs: true, statement: RECURRING, earlierRecords: [roundId] } }) });
		const pressed = await press(r.u, 'runAssuranceStage', { pwuId: r.ids.verification });
		expect(pressed.stage?.find((p) => p.part === HISTORIAN_PART)?.status, 'arrangement: the Historian concluded, through the page').toBe('recorded');
		expect(
			stageEvidenceOf('step-back').map((e) => (e.state.contentReference as { stage?: { status?: unknown } }).stage?.status),
			'arrangement: its step-back recorded not run'
		).toEqual(['not-run']);
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft([offers.rerun !== undefined, offers.sendBack !== undefined, offers.sponsorDecides], 'a step-back recorded not run is not the round’s step-back').toEqual([
			true,
			true,
			undefined
		]);
	});

	// ⭑ CONTROL (r26a) — against r26 (1)(b)'s struck reading, which would withhold this round for good: the stage's Historian INCONCLUSIVE with a recurrence,
	// its step-back recorded; asked again, concluding with a recurrence. The round has its one step-back: the way back is offered, and no second runs.
	it('⭑ CONTROL — the stage’s ask INCONCLUSIVE with a recurrence and its step-back recorded, then the re-ask concluding with a recurrence: the way back offered by the diagnosis, no sponsor’s case, and no second step-back run', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const recurrence = { recurs: true, statement: RECURRING, earlierRecords: [roundId] };
		const first = await pressWithHistorian(r, r.ids.source, () => ({ stdout: historianAnswer({ findings: [], recommendation: 'INCONCLUSIVE', recurrence }) }));
		expect('parts' in first.done && first.done.parts.map((p) => [p.part, p.status]), 'arrangement: the stage’s Historian inconclusive, its recurrence bringing the step-back').toEqual([
			['narrative-chapter', 'recorded'],
			['fault-diagnosis', 'recorded'],
			[HISTORIAN_PART, 'recorded'],
			['step-back', 'recorded']
		]);
		expect(historianAssessmentsOf(r.ids.verification).map((a) => a.state.assessmentState), 'arrangement: its assessment inconclusive').toEqual(['INCONCLUSIVE']);
		const asked = first.pi.asked.length;
		seam.historian = () => ({ stdout: historianAnswer({ failed: ['HC-02'], recurrence }) });
		const again = await rerunHistorian(r.ids.verification, first.pi.deps);
		expect('parts' in again ? again.parts.map((p) => [p.part, p.status]) : again.refusedBecause, 'arrangement: the re-ask concluded, and brought no step-back').toEqual([
			[HISTORIAN_PART, 'recorded']
		]);
		const recurrences = listByType(getEngine(), 'ASSURANCE_OBSERVATION').filter((o) => o.state.findingCode === 'KNOWN_FAILURE_RECURRENCE' && o.state.disposition === 'OPEN');
		expect(recurrences.length, 'arrangement: each ask recorded its recurrence').toBe(2);
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect.soft([offers.sendBack?.candidates.map((c) => c.title), offers.sponsorDecides], 'the round with its one step-back is not offered the way back').toEqual([['Source'], undefined]);
		expect.soft([stageEvidenceOf('step-back').length, first.pi.asked.length - asked], 'a second step-back ran').toEqual([1, 0]);
	});

	it('⛔ RED FIRST — a shared workspace in memory holding A.txt and a.txt: the Historian is not run, both paths named, and nothing of it is called or recorded', async () => {
		const r = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const ws = createInMemoryWorkspace({ ownerKind: 'UNDERTAKING', ownerId: r.u.undertakingId, purgeability: 'RETAINED_BY_PARTICIPATION' });
		await ws.writeFile('A.txt', 'upper');
		await ws.writeFile('a.txt', 'lower');
		const calls = seam.historianCalls.length;
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, sandboxOf: () => ({ workspace: ws }) as never });
		const part = partOf(done, HISTORIAN_PART);
		expect.soft(part?.status, 'the Historian ran over a copy that writes one workspace file over another').toBe('not-run');
		expect.soft(part?.why ?? '', 'its not running does not name both paths').toContain('workspace/A.txt and workspace/a.txt, case not told apart');
		expect
			.soft([seam.historianCalls.length - calls, historianAssessmentsOf(r.ids.verification).length], 'a Historian that could not run was called, or recorded an assessment')
			.toEqual([0, 0]);
	});

	// ⭐⭐ L17b2 (the lead's r27, r27a (A)) — A02'S GENERAL FORM THROUGH THE STAGE: a pair the case check cannot catch, refused at the copy's write, is
	// the same refusal as the case pair above, so the same status: the Historian not run, in the writer's words. ⚠ The port lists its names sorted, by
	// code unit: the long name is upper-case, so that `ABCDEFGHIJ.txt` sorts before `ABCDEF~1.TXT` and is written first. Lower-case, it would sort
	// after, be written second, take another short name, and nothing would clash. The arrangement checks the order and the volume both.
	it('⛔ RED FIRST — a shared workspace in memory holding ABCDEFGHIJ.txt and ABCDEF~1.TXT, its 8.3 short name, the port listing the long name first: the Historian is not run, in the writer’s words, the path as the workspace gave it, and nothing of it is called or recorded; skipped, saying why, where the volume of tmpdir() makes no short names', async (ctx) => {
		const volume = shortNameOpens('ABCDEFGHIJ.txt', 'ABCDEF~1.TXT');
		ctx.skip(!volume.made, `skipped: ${volume.found}`);
		const r = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const ws = createInMemoryWorkspace({ ownerKind: 'UNDERTAKING', ownerId: r.u.undertakingId, purgeability: 'RETAINED_BY_PARTICIPATION' });
		await ws.writeFile('ABCDEFGHIJ.txt', 'the long name');
		await ws.writeFile('ABCDEF~1.TXT', 'the short name');
		expect(
			(await ws.list()).map((e) => e.path).filter((p) => p === 'ABCDEFGHIJ.txt' || p === 'ABCDEF~1.TXT'),
			'arrangement: the port does not list the long name first, so the copy would not write it first'
		).toEqual(['ABCDEFGHIJ.txt', 'ABCDEF~1.TXT']);
		const calls = seam.historianCalls.length;
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, sandboxOf: () => ({ workspace: ws }) as never });
		const part = partOf(done, HISTORIAN_PART);
		expect.soft(part?.status, `the Historian is not recorded not run, though its copy lands two names on one file (${volume.found})`).toBe('not-run');
		expect
			.soft(part?.why ?? '', 'its not running is not said in the writer’s words, its path as the workspace gave it')
			.toBe(
				'a workspace file of its copy, workspace/ABCDEF~1.TXT, lands on a name its copy already holds, as this volume reads names: its folder is not written, so that neither is written over the other (design D86)'
			);
		expect
			.soft([seam.historianCalls.length - calls, historianAssessmentsOf(r.ids.verification).length], 'a Historian that could not run was called, or recorded an assessment')
			.toEqual([0, 0]);
	});
});

// ⭐⭐ L17b2, after the independent re-review of the committed fix (Codex's L17B2F-A01, L17B2F-A02; the lead's r28 (1), (2)) — ONE STEP-BACK A ROUND,
// WHICHEVER WAY ITS PART IS REACHED: the stage admits its round again while the round holds no chapter record, so a stage pressed again after its
// chapter's record was refused reached the step-back part a second time, and the Unsticking Agent ran again (D73: "A round keeps its one step-back").
// The part now reads the round's step-back first — one definition, a STEP_BACK stage record of the round of any status, which the re-ask's condition
// reads too. And the copy: a file of it at a folder of another's path, refused before any folder is made, or at the write where only the volume knows.
describe('⭐⭐ L17b2 (D73, D75, D86; the lead’s r28 (1), (2)) — one step-back a round, whichever way its part is reached; and no file of the copy at a folder of another’s path', () => {
	/** The stage's batch, the chapter's record refused for the case: the stage records its other parts and goes on (`partRecordersOf`). */
	const refusingChapter = (steps: Parameters<typeof runStepsHere>[0]) =>
		steps.some((s) => s[0] === 'RecordArtifact' && (s[3] as { artifactType?: unknown }).artifactType === 'narrative-chapter')
			? 'the store refuses the chapter’s record, for the case'
			: runStepsHere(steps);
	/** The Unsticking Agent's turns on Pi: every prompt but the Hypothesizer's. */
	const unstickingTurns = (pi: ReturnType<typeof onPi>) => pi.asked.filter((a) => !a.prompt.includes('You are the Hypothesizer')).length;
	/** The round's step-back records, of any status. */
	const stepBacksOf = (roundId: string) =>
		stageEvidenceOf('step-back').filter((e) => (e.state.contentReference as { stage?: { round?: string } } | undefined)?.stage?.round === roundId);
	/** The Historian's answer, a recurrence of the round recorded. */
	const recurringOf = (roundId: string) => () => ({ stdout: historianAnswer({ failed: ['HC-02'], recurrence: { recurs: true, statement: RECURRING, earlierRecords: [roundId] } }) });

	it('⛔ RED FIRST — the stage pressed again after its chapter’s record was refused, the round’s step-back recorded the first time: no second Unsticking Agent turn, one step-back record in the round, and the step-back part not run, naming the record', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		historianBoundSet();
		seam.review = chapterAnswering;
		// ⭐ RESTATED (L17b7; the lead's §68 ruling 4) — ~~`seam.historian = recurringOf(roundId);`~~ before the first press, whose recurrence brought its
		// step-back: a round with no chapter part runs no Historian (D96; §68 ruling 1). So the recurrence is recorded on the round before the press, as the
		// later chapter's test records one; the first press's Historian is not run, which the arrangement asserts; and the Historian's answer is set for the
		// second press, as it was.
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: roundId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: RECURRING
		});
		expect(recurrence.status, `arrangement: the recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const first = await runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: refusingChapter });
		expect(partOf(first, 'narrative-chapter')?.why ?? '', 'arrangement: the chapter’s record refused').toContain('its record was refused');
		expect(partOf(first, HISTORIAN_PART)?.status, 'arrangement: the first press’s Historian not run, its round holding no chapter part').toBe('not-run');
		expect(partOf(first, 'step-back')?.status, 'arrangement: the round’s step-back recorded').toBe('recorded');
		const held = stepBacksOf(roundId);
		expect(held.length, 'arrangement: one step-back record in the round').toBe(1);
		const id = String((held[0]!.state.contentReference as { artifactId: string }).artifactId);
		seam.historian = recurringOf(roundId);
		const turns = unstickingTurns(pi);
		const again = await runAssuranceStage(r.ids.verification, pi.deps);
		expect('parts' in again ? '' : again.refusedBecause, 'arrangement: the stage does not admit its round again, no chapter recorded').toBe('');
		expect.soft(unstickingTurns(pi) - turns, 'a second Unsticking Agent turn ran in the round').toBe(0);
		expect.soft(stepBacksOf(roundId).length, 'the round holds a second step-back record').toBe(1);
		expect
			.soft(partOf(again, 'step-back'), 'the step-back part is not said not run, naming the round’s step-back')
			.toEqual({ part: 'step-back', status: 'not-run', why: `the round has its step-back already (${id}, recorded): a round keeps its one step-back (design D73)` });
	});

	it('⛔ RED FIRST — the same, the round’s step-back recorded failing the first time, its answer not read: the stage pressed again runs no second Unsticking Agent turn and records no second step-back', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		historianBoundSet();
		seam.review = chapterAnswering;
		// ⭐ RESTATED (L17b7; the lead's §68 ruling 4) — ~~`seam.historian = recurringOf(roundId);`~~ before the first press: as the test above, the
		// recurrence recorded on the round before the press, the first press's Historian not run, and the Historian's answer set for the second press.
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: roundId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: RECURRING
		});
		expect(recurrence.status, `arrangement: the recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: 'not a step-back' });
		const first = await runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: refusingChapter });
		expect(partOf(first, 'narrative-chapter')?.why ?? '', 'arrangement: the chapter’s record refused').toContain('its record was refused');
		expect(partOf(first, HISTORIAN_PART)?.status, 'arrangement: the first press’s Historian not run, its round holding no chapter part').toBe('not-run');
		expect(partOf(first, 'step-back')?.status, 'arrangement: the round’s step-back recorded failing').toBe('failing');
		const held = stepBacksOf(roundId);
		expect(held.length, 'arrangement: one step-back record in the round').toBe(1);
		const id = String((held[0]!.state.contentReference as { artifactId: string }).artifactId);
		seam.historian = recurringOf(roundId);
		const turns = unstickingTurns(pi);
		const again = await runAssuranceStage(r.ids.verification, pi.deps);
		expect('parts' in again ? '' : again.refusedBecause, 'arrangement: the stage does not admit its round again, no chapter recorded').toBe('');
		expect.soft(unstickingTurns(pi) - turns, 'a second Unsticking Agent turn ran though the round’s step-back is recorded failing').toBe(0);
		expect.soft(stepBacksOf(roundId).length, 'the round holds a second step-back record').toBe(1);
		expect
			.soft(partOf(again, 'step-back'), 'the step-back part is not said not run, naming the round’s failing step-back')
			.toEqual({ part: 'step-back', status: 'not-run', why: `the round has its step-back already (${id}, failing): a round keeps its one step-back (design D73)` });
	});

	// ⭑ CONTROL — what is not the round's step-back: a part not run and not recorded (no recurrence), and a step-back of another round, recorded first.
	// ⭐ RESTATED (L17b7; the lead's §68 ruling 5): ~~'… the first stage’s chapter refused, its Historian recording no recurrence; pressed again, …'~~ (its
	// title's head and tail as they stand) — a round with no chapter part runs no Historian (D96; §68 ruling 1), so the first stage's Historian is not run.
	it('⭑ CONTROL — a step-back part not run and not recorded is no step-back of the round, nor is another round’s: the first stage’s chapter refused, its Historian not run; pressed again, its Historian recording one, the step-back runs once and is recorded', async () => {
		const other = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = recurringOf(other.verdicts[0]!.assessmentId);
		const otherPi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', other.ids.source), stepBack: STEP_BACK });
		expect(partOf(await runAssuranceStage(other.ids.verification, otherPi.deps), 'step-back')?.status, 'arrangement: another round’s step-back recorded').toBe('recorded');
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		// ⭐ L17b7 (§68 ruling 5) — ~~`seam.historian = () => ({ stdout: historianAnswer({ failed: ['HC-02'] }) });`~~ before the first stage: its Historian
		// is not run, which the arrangement asserts.
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const first = await runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: refusingChapter });
		expect(partOf(first, 'narrative-chapter')?.why ?? '', 'arrangement: the chapter’s record refused').toContain('its record was refused');
		expect(partOf(first, HISTORIAN_PART)?.status, 'arrangement: the first stage’s Historian not run, its round holding no chapter part').toBe('not-run');
		expect([partOf(first, 'step-back')?.status, stepBacksOf(roundId).length], 'arrangement: the first stage’s step-back not run, and not recorded').toEqual(['not-run', 0]);
		seam.historian = recurringOf(roundId);
		const turns = unstickingTurns(pi);
		const again = await runAssuranceStage(r.ids.verification, pi.deps);
		expect
			.soft([partOf(again, 'step-back')?.status, stepBacksOf(roundId).length, unstickingTurns(pi) - turns], 'the step-back did not run once and get recorded')
			.toEqual(['recorded', 1, 1]);
	});

	it('⛔ RED FIRST — a shared workspace in memory holding A and a/x.txt, the port listing A first: the Historian is not run, both paths named — A as a file and as a folder of a/x.txt — and nothing of it is called or recorded', async () => {
		const r = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const ws = createInMemoryWorkspace({ ownerKind: 'UNDERTAKING', ownerId: r.u.undertakingId, purgeability: 'RETAINED_BY_PARTICIPATION' });
		await ws.writeFile('A', 'a file');
		await ws.writeFile('a/x.txt', 'a file in a folder');
		expect(
			(await ws.list()).map((e) => e.path).filter((p) => p === 'A' || p === 'a/x.txt'),
			'arrangement: the port does not list A first, so the copy would not write it first'
		).toEqual(['A', 'a/x.txt']);
		const calls = seam.historianCalls.length;
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, sandboxOf: () => ({ workspace: ws }) as never });
		const part = partOf(done, HISTORIAN_PART);
		expect.soft(part?.status, 'the Historian is not recorded not run, though a file of its copy lands on a folder of another’s path').toBe('not-run');
		expect
			.soft(part?.why ?? '', 'its not running does not name both paths, the file first')
			.toBe(
				"two of the workspace's files land on one name in its copy, workspace/A as a file and as a folder of workspace/a/x.txt, case not told apart: its folder is not written, so that neither is written over the other (design D86)"
			);
		expect
			.soft([seam.historianCalls.length - calls, historianAssessmentsOf(r.ids.verification).length], 'a Historian that could not run was called, or recorded an assessment')
			.toEqual([0, 0]);
	});

	it('⛔ RED FIRST — a shared workspace in memory holding ABCDEFGHIJ.txt and ABCDEF~1.TXT/x.txt, a folder at its 8.3 short name, the port listing the long name first: the Historian is not run, in the writer’s words for a folder, the path as the workspace gave it, and nothing of it is called or recorded; skipped, saying why, where the volume of tmpdir() makes no short names', async (ctx) => {
		const volume = shortNameOpens('ABCDEFGHIJ.txt', 'ABCDEF~1.TXT');
		ctx.skip(!volume.made, `skipped: ${volume.found}`);
		const r = await verificationRejected();
		historianBoundSet();
		seam.review = chapterAnswering;
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const ws = createInMemoryWorkspace({ ownerKind: 'UNDERTAKING', ownerId: r.u.undertakingId, purgeability: 'RETAINED_BY_PARTICIPATION' });
		await ws.writeFile('ABCDEFGHIJ.txt', 'the long name');
		await ws.writeFile('ABCDEF~1.TXT/x.txt', 'a file under the short name');
		expect(
			(await ws.list()).map((e) => e.path).filter((p) => p === 'ABCDEFGHIJ.txt' || p === 'ABCDEF~1.TXT/x.txt'),
			'arrangement: the port does not list the long name first, so the copy would not write it first'
		).toEqual(['ABCDEFGHIJ.txt', 'ABCDEF~1.TXT/x.txt']);
		const calls = seam.historianCalls.length;
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, sandboxOf: () => ({ workspace: ws }) as never });
		const part = partOf(done, HISTORIAN_PART);
		expect.soft(part?.status, `the Historian is not recorded not run, though a folder of its copy lands on a name the copy holds (${volume.found})`).toBe('not-run');
		expect
			.soft(part?.why ?? '', 'its not running is not said in the writer’s words for a folder, its path as the workspace gave it')
			.toBe(
				'a folder of a workspace file of its copy, workspace/ABCDEF~1.TXT/x.txt, lands on a name its copy already holds, as this volume reads names: its folder is not written, so that neither is written over the other (design D86)'
			);
		expect
			.soft([seam.historianCalls.length - calls, historianAssessmentsOf(r.ids.verification).length], 'a Historian that could not run was called, or recorded an assessment')
			.toEqual([0, 0]);
	});
});

/** ⭐ r27 — whether the volume of tmpdir() makes 8.3 short names: `long` written in a fresh folder there, then opened by `short`; said as found. The
 * Historian's call module's test holds the same check (a test file cannot import another's: its tests would run there too). */
function shortNameOpens(long: string, short: string): { readonly made: boolean; readonly found: string } {
	const probe = mkdtempSync(join(tmpdir(), 'jpwb-short-names-'));
	try {
		writeFileSync(join(probe, long), 'the long name');
		let read = '';
		try {
			read = readFileSync(join(probe, short), 'utf8');
		} catch (e) {
			read = `(${(e as { code?: string }).code ?? 'unread'})`;
		}
		const made = read === 'the long name';
		return {
			made,
			found: made
				? `in a fresh folder on the volume of tmpdir(), ${short} opens ${long}: that volume makes 8.3 short names`
				: `in a fresh folder on the volume of tmpdir(), ${short} does not open ${long} ${read}: that volume makes no 8.3 short name for it, so the pair is two files there`
		};
	} finally {
		rmSync(probe, { recursive: true, force: true });
	}
}

// ⭐⭐ L17b4 — design D93 (`REG-F-685`, `REG-F-686`; the lead's L4-Q9) — THROUGH THE STAGE: a failed devin call is recorded by its kind alone in each
// record the stage keeps of it — from a fake devin whose error holds a command line under a home folder and devin's login banner — and the writer's
// exchange is timed around its call, as the helpers' and the Historian's are.
describe('⭐⭐ L17b4 (D93; REG-F-685, REG-F-686) — through the stage: a failed devin call recorded by its kind alone; the writer’s exchange timed around its call', () => {
	/** A home folder named `fixture`, its parts joined here, so that no line of this file holds an absolute path. */
	const home = ['C:', 'Users', 'fixture'].join('\\');
	const email = /[^\s@]+@[^\s@]+\.[^\s@]+/;
	const stderr = ' ✓ Logged in as fixture@example.invalid.\n ✓ Organization: Your Organization\nError: the session ended\n';
	/** execFile's rejection of a devin call that exited 1: its command line, under the home folder, and devin's stderr, its banner first, in its message. */
	const rejection = (folderName: string): Error => {
		const folder = [home, 'AppData', 'Local', 'Temp', folderName].join('\\');
		return Object.assign(
			new Error(`Command failed: devin --print --model fixture-assurance-model --prompt-file ${folder}\\prompt.txt --export ${folder}\\export.json\n${stderr}`),
			{ code: 1, killed: false, signal: null, stdout: '', stderr }
		);
	};
	/** What `devinPrint` and the Historian's call record of that failure: its kind alone, in the lead's words. */
	const RECORD =
		"devin invocation failed (exited with code 1). Its diagnostic is not recorded (PER-12): execFile's message holds devin's command line, which names " +
		"the call's folder, and devin's stderr, which holds its login banner (REG-F-685).";
	/** ⭐ L17b6 (D94; §39, Q10) — what the Historian's call records of that failure, thrown by its spawn: the ACP call's own record, its kind alone. */
	const HISTORIAN_RECORD =
		'devin acp failed (its program could not be started: exited with code 1). Its words are not recorded (PER-12): devin’s messages name its ' +
		'configuration’s path under the home folder, and its errors may hold its login banner (REG-F-685); its standard error is never read (REG-Q-066).';
	/** Each text holds the failure's kind, and none of the three. ⭐ L17b6 (D94) — ~~`(texts)`~~: and the record it is to hold, the writer's by
	 * default; the Historian's is the ACP call's own (§39, Q10). */
	const holdsTheKindAlone = (texts: readonly (readonly [string, string])[], record: string = RECORD): void => {
		for (const [what, text] of texts) {
			expect.soft(text, `${what} does not hold the failure’s kind`).toContain(record);
			expect.soft(text, `${what} holds execFile’s words`).not.toContain('Command failed');
			expect.soft(text, `${what} holds the home folder`).not.toContain(home);
			expect.soft(text, `${what} holds an e-mail address`).not.toMatch(email);
		}
	};
	/** The writer's exchange's span, in milliseconds, on a stage clock its writer advances by `takesMs` as it answers. */
	const writerSpanOver = async (r: Awaited<ReturnType<typeof verificationRejected>>, takesMs: number): Promise<number> => {
		let ms = Date.parse('2026-11-16T12:00:00.000Z');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const done = await runAssuranceStage(r.ids.verification, {
			...pi.deps,
			now: () => new Date(ms).toISOString(),
			writerPrint: async (prompt: string) => {
				ms += takesMs;
				return chapterAnswering(prompt) ?? '';
			}
		});
		expect('parts' in done, `arrangement: the stage ran — ${'refusedBecause' in done ? done.refusedBecause : ''}`).toBe(true);
		const writer = listByType(getEngine(), 'MODEL_EXCHANGE').filter((x) => x.state.invokerId === NARRATIVE_WRITER_INVOKER);
		expect(writer.length, 'arrangement: the writer’s exchange is recorded, once').toBe(1);
		return Date.parse(String(writer[0]!.state.respondedAt)) - Date.parse(String(writer[0]!.state.requestedAt));
	};

	it('⛔ RED FIRST — L17b4 (D93; REG-F-685; the lead’s L4-Q9): the writer’s devin fails, its error holding a command line under a home folder and a login banner: the chapter’s outcome, its exchange’s parse detail and its evidence’s limitations hold its kind, and no Command failed, no home folder and no e-mail address', async () => {
		const r = await verificationRejected();
		const thrown = rejection('jpwb-devin-fixture');
		expect([thrown.message.includes('Command failed'), thrown.message.includes(home), email.test(thrown.message)], 'arrangement: the error holds all three').toEqual([true, true, true]);
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		// ⭑ The writer's call is the stage's only devin call through `devinPrint`: its program throws the rejection.
		seam.review = () => {
			throw thrown;
		};

		const done = await runAssuranceStage(r.ids.verification, pi.deps);

		const chapter = 'parts' in done ? done.parts.find((p) => p.part === 'narrative-chapter') : undefined;
		expect(chapter?.status, 'arrangement: the chapter is recorded failing').toBe('failing');
		const writer = listByType(getEngine(), 'MODEL_EXCHANGE').filter((x) => x.state.invokerId === NARRATIVE_WRITER_INVOKER);
		expect(writer.length, 'arrangement: the writer’s exchange is recorded, once').toBe(1);
		const evidence = stageEvidenceOf('narrative-chapter');
		holdsTheKindAlone([
			['the chapter’s outcome', chapter?.why ?? ''],
			['its exchange’s parse detail', String((writer[0]?.state.parseOutcome as { detail?: unknown } | undefined)?.detail ?? '')],
			['its evidence’s limitations', ((evidence[0]?.state.limitations ?? []) as string[]).join(' | ')]
		]);
	});

	it('⛔ RED FIRST — L17b4 (D93; REG-F-685; the lead’s L4-Q9): the Historian’s devin fails, its error holding a command line under a home folder and a login banner: its record’s bytes, its outcome’s why, its evidence’s limitations and its exchange’s parse detail hold its kind, and no Command failed, no home folder and no e-mail address', async () => {
		const r = await verificationRejected();
		const thrown = rejection('jpwb-historian-fixture');
		expect([thrown.message.includes('Command failed'), thrown.message.includes(home), email.test(thrown.message)], 'arrangement: the error holds all three').toEqual([true, true, true]);

		const { done } = await pressWithHistorian(r, r.ids.source, () => ({ rejects: thrown }));

		const part = 'parts' in done ? done.parts.find((p) => p.part === HISTORIAN_PART) : undefined;
		expect(part?.status, 'arrangement: the Historian’s part is recorded failing').toBe('failing');
		const evidence = stageEvidenceOf(HISTORIAN_PART);
		expect(evidence.length, 'arrangement: its stage record is recorded, once').toBe(1);
		const artifact = getObject(getEngine(), String((evidence[0]?.state.contentReference as { artifactId?: string } | undefined)?.artifactId ?? '')) ?? {};
		const held = JSON.parse((await getArtifactStore().get(String(artifact.storageKey ?? ''))) ?? '{}') as { failed?: unknown };
		const exchanges = historianExchanges();
		expect(exchanges.length, 'arrangement: its exchange is recorded, once').toBe(1);
		holdsTheKindAlone([
			['its record’s bytes', String(held.failed ?? '')],
			['its outcome’s why', part?.why ?? ''],
			['its evidence’s limitations', ((evidence[0]?.state.limitations ?? []) as string[]).join(' | ')],
			['its exchange’s parse detail', String((exchanges[0]?.state.parseOutcome as { detail?: unknown } | undefined)?.detail ?? '')]
			// ⭐ L17b6 (D94; §39, Q10) — ~~`]);`~~ against the writer's `RECORD`: the Historian's failure is the ACP call's own record, the error thrown by its
			// spawn named by its kind alone.
		], HISTORIAN_RECORD);
	});

	it('⛔ RED FIRST — L17b4 (D93; REG-F-686): the writer’s exchange is timed around its call — its respondedAt follows its requestedAt by the time the writer took, on the stage’s clock', async () => {
		const r = await verificationRejected();
		expect(await writerSpanOver(r, 69_600), 'the writer’s exchange is not timed around its call').toBe(69_600);
	});

	it('⭑ CONTROL — L17b4 (D93; REG-F-686): a writer that takes no time shows 0 ms between its request and its response', async () => {
		const r = await verificationRejected();
		expect(await writerSpanOver(r, 0), 'the writer’s exchange shows a time the writer did not take').toBe(0);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7 — designs D96 and D98 (`REG-D-205` (1), `REG-F-692`; `REG-D-207` (4), `REG-F-693`) with the lead's §64 rulings 1,
// 2, 8, 9 and 10 — THROUGH THE STAGE: the Historian's prompt says what recommending no control action does, in the round's case, and that case is the way
// back the page then offers; the records it is given are each record file's id, each exchange a recorded conversation in its folder lists and each
// observation an assessment's file there holds — what its folder's files list, end to end; and a recurrence citing another unit's exchange, or an
// observation of a verdict over another unit, gives the Unsticking Agent that unit's conversation (Q11). ⛔ No model and no devin: the Historian's program
// is the case's (`seam.historian`), behind the real call, as above.

type Rejected = Awaited<ReturnType<typeof verificationRejected>>;
/** ⭐ L17b7 (D96) — the null line's head, the lead's (§64 ruling 2): the case's words follow it, with no final stop. */
const NULL_LINE_HEAD = '  - null, no action: ';
/** ⭐ L17b7 round 4 (the lead's §75 ruling 1; the review's L7R-01) — the null line's proviso, the lead's words, after the case's words. */
const NULL_LINE_PROVISO = ', if your answer concludes and is recorded, with any step-back it brings';
/** ⭐ L17b7 (D96) — the case's words, the lead's, in its four forms (§64 ruling 2), byte for byte. */
const NO_ACTION_CASE = {
	rerun: 'the way back that follows from the diagnosis is then offered — the rejected unit’s own work re-run in place, with its reviews’ findings — and the loop goes on',
	sendBack: (c: { readonly id: string; readonly title: string }): string =>
		`the way back that follows from the diagnosis is then offered — the work of "${c.title}" (${c.id}), and of every started unit its work reached, redone by replacement — and the loop goes on`,
	choice: 'no way back follows from the diagnosis, so a person then chooses the way back from what the round offers',
	none: 'no way back follows from the diagnosis and the round offers none, so a person then decides what happens next'
} as const;
/** ⭐ L17b7 (D96) — the case each null line of the Historian's latest prompt names, its head taken off, in order. */
const noActionCasesNamed = (): string[] =>
	(seam.historianCalls.at(-1)?.files['prompt.txt'] ?? '')
		.split('\n')
		.filter((l) => l.startsWith(NULL_LINE_HEAD))
		// ⭐ RESTATED (round 4; §75 ruling 1) — ~~`.map((l) => l.slice(NULL_LINE_HEAD.length));`~~ alone: and the proviso taken off its end; a line that does
		// not end with it is read with a mark, so a case's test sees it.
		.map((l) => l.slice(NULL_LINE_HEAD.length))
		.map((l) => (l.endsWith(NULL_LINE_PROVISO) ? l.slice(0, -NULL_LINE_PROVISO.length) : `${l} (no proviso)`));
/**
 * ⭐ L17b7 (D96) — the way back the page offers a unit, in the case's words, read from its offers alone: the re-run alone, its form; the send-back alone,
 * to one unit, its form naming that unit; anything else offered, a person's choice; nothing, a person's choice with none; and the Historian asked again,
 * or the sponsor deciding, said as such, since no way back follows there.
 * ⚠ WHAT IT CANNOT TELL APART (the lead's §66): the re-run in place from a person's choice that offers the re-run alone, and a send-back from a person's
 * choice that offers one candidate alone — the page offers the same in each pair. A case that reads it holds the arrangement that avoids both: a rejected
 * unit a model does the work of (so a person's choice offers its re-run), whose work used other units' (so it offers candidates).
 */
const caseOfPage = (o: ReturnType<typeof wayBackOffersOf>): string => {
	if (o.historianAgain !== undefined || o.sponsorDecides !== undefined) return '(the page offers no way back: the Historian asked again, or the sponsor deciding)';
	const to = o.sendBack?.candidates ?? [];
	if (o.rerun !== undefined && to.length === 0) return NO_ACTION_CASE.rerun;
	if (o.rerun === undefined && to.length === 1) return NO_ACTION_CASE.sendBack(to[0]!);
	return o.rerun !== undefined || to.length > 0 ? NO_ACTION_CASE.choice : NO_ACTION_CASE.none;
};
/** ⭐ L17b7 — a unit's own executor exchanges, by id, in the order recorded: the EXECUTION plane's, its subject the unit, the stage's left out. */
const executorExchangesOf = (pwuId: string): string[] =>
	listByType(getEngine(), 'MODEL_EXCHANGE')
		.filter((x) => x.state.plane === 'EXECUTION' && x.state.subjectObjectId === pwuId && !isAssuranceStageExchange(x.state))
		.map((x) => x.id);
/** ⭐ L17b7 — the observations recorded on an assessment, by id, in the order recorded. */
const observationsOn = (assessmentId: string): string[] =>
	listByType(getEngine(), 'ASSURANCE_OBSERVATION')
		.filter((o) => o.state.assessmentId === assessmentId)
		.map((o) => o.id);
/** ⭐ L17b7 — a unit's recorded conversation's file, by its name (`<slug>--<unit id>.md`). */
const conversationFileOf = (title: string, id: string): string => `${title.toLowerCase()}--${id}.md`;
/** ⭐ L17b7 — what the Historian's one assessment of a unit holds: each recurrence's cited records, and each record named not given, with its severity. */
function historianObservationsOf(pwuId: string): { readonly cited: readonly unknown[]; readonly notGiven: readonly unknown[] } {
	const made = historianAssessmentsOf(pwuId);
	expect(made.length, 'arrangement: the Historian made one assessment of the rejected unit').toBe(1);
	const on = listByType(getEngine(), 'ASSURANCE_OBSERVATION').filter((o) => o.state.assessmentId === made[0]!.id);
	return {
		cited: on.filter((o) => o.state.findingCode === 'KNOWN_FAILURE_RECURRENCE').map((o) => o.state.evidenceIds),
		notGiven: on.filter((o) => o.state.findingCode === 'HISTORIAN_RECORD_NOT_GIVEN').map((o) => [o.state.severity, o.state.statement])
	};
}
/** ⭐ L17b7 — the finding a cited record not given is named in (ruling 10's words, as the test of it above holds them). */
const notGivenFinding = (id: string): readonly [string, string] => [
	'MATERIAL',
	`the recurrence cites ${id}, which is not among the records the Historian was given, so it is left out (design D73)`
];
/** ⭐ L17b7 — the Historian's answer: a recurrence citing `earlierRecords`, every criterion met, no control action recommended. */
const recurrenceCiting = (earlierRecords: readonly string[]) => () => ({
	stdout: historianAnswer({ recurrence: { recurs: true, statement: 'The standard-input failure of the round comes back.', earlierRecords } })
});
/**
 * ⭐ L17b7 (D98; the lead's §64 ruling 8) — the ids the Historian's folder's files list, read from their text alone, in the folder's order: each record
 * file's id (`records/<id>.json`); each exchange a recorded conversation lists (`records/<slug>--<unit id>.md`, its list's lines, `- <id> — step <n>, try
 * <n>: part <n>`); and each observation an assessment's file holds (its `observations[].observationId`).
 */
function idsTheFolderLists(files: Readonly<Record<string, string>>): { readonly records: string[]; readonly exchanges: string[]; readonly observations: string[] } {
	const records: string[] = [];
	const exchanges: string[] = [];
	const observations: string[] = [];
	for (const path of Object.keys(files).sort((a, b) => a.localeCompare(b))) {
		const name = /^records\/([^/]+)$/.exec(path)?.[1];
		const text = files[path] ?? '';
		if (name === undefined || name === 'INDEX.md') continue;
		if (name.endsWith('.md')) for (const m of text.matchAll(/^- (\S+) — step \d+, try \d+: part \d+$/gm)) exchanges.push(m[1]!);
		if (!name.endsWith('.json')) continue;
		records.push(name.slice(0, -'.json'.length));
		let held: { assessmentId?: unknown; observations?: unknown } = {};
		try {
			held = JSON.parse(text) as typeof held;
		} catch {
			// ⭑ A file that is not JSON holds no observation.
		}
		if (typeof held.assessmentId === 'string' && Array.isArray(held.observations))
			for (const o of held.observations as { observationId?: unknown }[]) if (typeof o.observationId === 'string') observations.push(o.observationId);
	}
	return { records, exchanges, observations };
}
/**
 * ⭐ L17b7 (the lead's §68 ruling 3) — the stage's batch with the chapter's record refused for the case, as L17b2's r28 tests refuse it (`refusingChapter`,
 * inside their describe): the store refuses that one record, and the stage records its other parts and goes on.
 */
const chapterRecordRefused = (steps: Parameters<typeof runStepsHere>[0]) =>
	steps.some((s) => s[0] === 'RecordArtifact' && (s[3] as { artifactType?: unknown }).artifactType === 'narrative-chapter')
		? 'the store refuses the chapter’s record, for the case'
		: runStepsHere(steps);
/**
 * ⭐ L17b7 (Q11) — `verificationRejected`'s arrangement, Docs given Verification's two declared reviews and REJECTED by them at its sign-off before
 * Verification runs: a rejecting verdict over another unit, which the Historian's folder holds as an earlier rejecting verdict, its observation in its
 * file. Docs is the branch the fault did not reach, so Verification's candidates are as before.
 */
async function verificationRejectedBesideDocs(): Promise<Rejected> {
	const u = await instantiated(TYPES().map((t) => (t.name === 'Docs' ? { ...t, policies: [COVERAGE, INTENT], kind: 'REQUIREMENT_DEFINITION' } : t)));
	await acceptAll(u, ['Specification', 'Source', 'Tests', 'Lint', 'Build']);
	const cov = policyOf(COVERAGE).criteria.map((c) => c.id);
	const intent = policyOf(INTENT).criteria.map((c) => c.id);
	for (const title of ['Docs', 'Verification']) {
		const pwuId = u.unitOf(title).id;
		expect((await press(u, 'beginExecute', { pwuId })).error, `arrangement: ${title} ran`).toBeUndefined();
		seam.answer = (policyId) =>
			policyId === COVERAGE
				? answerOf(COVERAGE, { 0: ['NOT_MET', 'The standard-input mode exits 1: the reader Source wrote cannot read a pipe.'] }, cov[0])
				: answerOf(INTENT, { 0: ['NOT_MET', 'A documented usage does not work.'] }, intent[0]);
		const signed = await press(u, 'recordAssurance', { pwuId });
		expect(signed.error ?? '', `arrangement: the declared reviews rejected ${title}`).toContain("Assurance recorded, and the declared review did not conclude in this PWU's favour");
		expect(axesOf(pwuId), `arrangement: ${title} rejected at its sign-off`).toEqual(['UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED']);
		seam.answer = (policyId) => answerOf(policyId);
	}
	const unit = (title: string) => u.unitOf(title).id;
	return {
		u,
		ids: {
			product: unit('Product'),
			spec: unit('Specification'),
			build: unit('Build'),
			source: unit('Source'),
			tests: unit('Tests'),
			lint: unit('Lint'),
			verification: unit('Verification'),
			docs: unit('Docs')
		},
		verdicts: verdictsOf(unit('Verification'), [COVERAGE, INTENT])
	};
}

describe('⭐⭐ L17b7 (D96, D98; the lead’s §64) — through the stage: what recommending no control action does, the records the Historian is given, and the conversations a recurrence names', () => {
	// ⭑ Its own bound: four Undertakings rejected, one per case.
	it('⛔ RED FIRST — L17b7 (D96): through the stage, the Historian’s prompt says what recommending no control action does, in the round’s case — the rejected unit’s own work re-run in place where the diagnosis names it, the named unit’s work redone by replacement where it names an earlier unit, and a person’s choice where it names none or is not read', async () => {
		const cases: readonly { readonly name: string; readonly diagnosis: (r: Rejected) => string; readonly read: boolean; readonly words: (r: Rejected) => string }[] = [
			{ name: 'the rejected unit named', diagnosis: (r) => DIAGNOSIS.replaceAll('SOURCE', r.ids.verification), read: true, words: () => NO_ACTION_CASE.rerun },
			{
				name: 'an earlier unit named',
				diagnosis: (r) => DIAGNOSIS.replaceAll('SOURCE', r.ids.source),
				read: true,
				words: (r) => NO_ACTION_CASE.sendBack({ id: r.ids.source, title: 'Source' })
			},
			{ name: 'none named', diagnosis: () => DIAGNOSIS_NONE, read: true, words: () => NO_ACTION_CASE.choice },
			{ name: 'a diagnosis not read', diagnosis: () => 'The reader is at fault, I think.', read: false, words: () => NO_ACTION_CASE.choice }
		];
		const seen: (readonly [string, boolean, readonly string[]])[] = [];
		const wanted: (readonly [string, boolean, readonly string[]])[] = [];
		for (const c of cases) {
			const r = await verificationRejected();
			const calls = seam.historianCalls.length;
			const { done } = await pressWithHistorian(r, null, undefined, c.diagnosis(r));
			seen.push([c.name, partOf(done, 'fault-diagnosis')?.status === 'recorded', seam.historianCalls.length === calls + 1 ? noActionCasesNamed() : ['(the Historian was not called, once)']]);
			wanted.push([c.name, c.read, [c.words(r)]]);
		}
		expect(seen, 'the Historian’s prompt does not say what no action does, in the round’s case').toEqual(wanted);
	}, 120_000);

	// ⭑ Its own bound: three Undertakings rejected, one per case.
	it('⛔ RED FIRST — L17b7 (D96): the case the Historian’s prompt names is the way back the page then offers, the Historian concluding with no control action', async () => {
		const seen: (readonly [string, readonly string[]])[] = [];
		const page: (readonly [string, readonly string[]])[] = [];
		for (const [name, named] of [
			['the rejected unit named', 'verification'],
			['an earlier unit named', 'source'],
			['none named', null]
		] as const) {
			const r = await verificationRejected();
			await pressWithHistorian(r, named === null ? null : r.ids[named]);
			// ⭐ The lead's §66 — the arrangement that lets the page's offers tell each case apart (`caseOfPage`): Verification a model's unit, its re-run
			// offered, and its work used other units', so it has candidates.
			const sendBack = sendBackOffer(getEngine(), r.ids.verification);
			expect(
				[!('refusedBecause' in rejectedRerunOffer(getEngine(), r.ids.verification)), 'candidates' in sendBack ? sendBack.candidates.length > 0 : false],
				`arrangement (${name}): Verification is not a model’s unit with candidates, so the page’s offers cannot tell the cases apart`
			).toEqual([true, true]);
			seen.push([name, noActionCasesNamed()]);
			page.push([name, [caseOfPage(wayBackOffersOf(r.u, r.ids.verification))]]);
		}
		expect(seen, 'the prompt names no case, or a case the page does not then offer').toEqual(page);
	}, 120_000);

	it('⛔ RED FIRST — L17b7 (D98): through the stage, a recurrence citing an exchange a recorded conversation in the Historian’s folder lists, or an observation an assessment’s file there holds, keeps it with no finding; an id no file holds is still left out and named', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const exchangeId = executorExchangesOf(r.ids.verification)[0] ?? '(no exchange)';
		const observationId = observationsOn(roundId)[0] ?? '(no observation)';
		await pressWithHistorian(r, r.ids.source, recurrenceCiting([roundId, exchangeId, observationId, 'asm_never_given']));
		const files = seam.historianCalls.at(-1)?.files ?? {};
		expect(files[`records/${conversationFileOf('Verification', r.ids.verification)}`] ?? '', 'arrangement: the rejected unit’s recorded conversation in the folder lists the exchange').toContain(
			`- ${exchangeId} — `
		);
		expect(files[`records/${roundId}.json`] ?? '', 'arrangement: the round’s opening verdict’s file holds the observation').toContain(`"observationId": "${observationId}"`);
		const { cited, notGiven } = historianObservationsOf(r.ids.verification);
		expect.soft(cited, 'its recurrence does not keep the exchange and the observation its folder holds').toEqual([[roundId, exchangeId, observationId]]);
		expect.soft(notGiven, 'a record its folder holds is named not given, or the one no file holds is not named').toEqual([notGivenFinding('asm_never_given')]);
	});

	// ⭐ RESTATED (L17b7c, design D100; `REG-D-211` (1); `REG-F-708`; the lead's §101; `l17b4-facts.md` §100.6) — ~~⭑ CONTROL — D98's headline (the
	// lead's §64 ruling 10): a record file counts by its id, the `.json` files as today; a recorded conversation's file name, `<slug>--<unit id>.md`, is
	// not an id. Green at HEAD and after.~~ ⭐ D100 reverses its second half: a record file counts by its id, as today, and a recorded conversation's file
	// name, `<slug>--<unit id>.md`, as `records/INDEX.md` lists it, stands for its unit's id. Red at `0fff88d7`. Its CONTROL now, a name no record file of
	// the folder has, still left out and named, is L17b7c's (the describe below).
	// ~~'⭑ CONTROL — L17b7 (D98): a recurrence citing a record file keeps it by its id, as today, with no finding; a recorded conversation’s file name,
	// which is not an id, is left out and named'~~
	it('⛔ RED FIRST — L17b7c (D100; D98’s CONTROL restated): a recurrence citing a record file keeps it by its id, as today, with no finding; a recorded conversation’s file name is kept as its unit’s id, with no finding', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const conversation = conversationFileOf('Verification', r.ids.verification);
		await pressWithHistorian(r, r.ids.source, recurrenceCiting([roundId, r.ids.lint, conversation]));
		expect(Object.keys(seam.historianCalls.at(-1)?.files ?? {}), 'arrangement: the folder holds the conversation’s file').toContain(`records/${conversation}`);
		const { cited, notGiven } = historianObservationsOf(r.ids.verification);
		// ⭐ RESTATED (L17b7c, D100) — ~~`expect(cited, 'a record file is not kept by its id, as today').toEqual([[roundId, r.ids.lint]]);`~~: and the
		// conversation's file name kept as its unit's id, after them.
		expect(cited, 'a record file is not kept by its id, as today, or a recorded conversation’s file name is not kept as its unit’s id').toEqual([
			[roundId, r.ids.lint, r.ids.verification]
		]);
		// ⭐ RESTATED (L17b7c, D100) — ~~`expect.soft(notGiven, 'a conversation file’s name is kept as an id').toEqual([notGivenFinding(conversation)]);`~~
		expect.soft(notGiven, 'a recorded conversation’s file name is named not given').toEqual([]);
	});

	it('⛔ RED FIRST — L17b7 (D98): end to end, the records the Historian is given are what its folder’s files list — each record file’s id, each exchange each recorded conversation lists, each observation each assessment’s file holds — and nothing else', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		// ⭐ RESTATED (L17b7 round 3b; the lead's §72 ruling 1) — the stronger question, for each of the three kinds: beside the ids its folder lists and
		// one id from nowhere, the recurrence cites one REAL id of each kind that the engine holds and no file of the folder lists, each left out and named.
		// A test that checks only an id from nowhere cannot see over-giving (§72). The three: Source's acceptance verdict, a record not in records/ (it is
		// SATISFIED); the round's narrative writer's own exchange, which no conversation file lists; and an observation recorded on Source's acceptance
		// verdict before the press, which no assessment file holds.
		const realRecord = (listByType(getEngine(), 'ASSURANCE_ASSESSMENT').find((a) => ((a.state.subjectObjectIds as string[] | undefined) ?? []).includes(r.ids.source))
			?.id ?? '(no verdict over Source)') as string;
		const realObservation = mintUiId('obs');
		const recorded = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', realObservation, {
			assessmentId: realRecord,
			observationType: 'FINDING',
			findingCode: 'L17B7_NOT_IN_THE_FOLDER',
			severity: 'INFORMATIONAL',
			statement: 'An observation on an assessment the Historian’s folder does not hold.'
		});
		expect(recorded.status, `arrangement: an observation on Source’s acceptance verdict — ${recorded.error?.message ?? ''}`).toBe('ACCEPTED');
		let listed: { readonly records: string[]; readonly exchanges: string[]; readonly observations: string[] } = { records: [], exchanges: [], observations: [] };
		let realExchange = '(no writer’s exchange)';
		await pressWithHistorian(r, r.ids.source, () => {
			listed = idsTheFolderLists(seam.historianCalls.at(-1)?.files ?? {});
			realExchange =
				listByType(getEngine(), 'MODEL_EXCHANGE').find((x) => x.state.invokerId === NARRATIVE_WRITER_INVOKER && x.state.subjectObjectId === roundId)?.id ??
				realExchange;
			// ~~`return recurrenceCiting([...listed.records, ...listed.exchanges, ...listed.observations, 'asm_never_given'])();`~~ — and the three real ids.
			return recurrenceCiting([...listed.records, ...listed.exchanges, ...listed.observations, realRecord, realExchange, realObservation, 'asm_never_given'])();
		});
		expect([listed.records.length > 0, listed.exchanges.length > 0, listed.observations.length > 0], 'arrangement: its folder lists records, exchanges and observations').toEqual([
			true,
			true,
			true
		]);
		// ⭐ §72 ruling 1 — the arrangement: each of the three is real, of its kind, and no file of the folder lists it.
		const all = [...listed.records, ...listed.exchanges, ...listed.observations];
		expect(
			[
				[getObject(getEngine(), realRecord)?.objectType, getObject(getEngine(), realRecord)?.assessmentState, all.includes(realRecord)],
				[getObject(getEngine(), realExchange)?.objectType, isAssuranceStageExchange(getObject(getEngine(), realExchange) ?? {}), all.includes(realExchange)],
				[getObject(getEngine(), realObservation)?.objectType, getObject(getEngine(), realObservation)?.assessmentId === realRecord, all.includes(realObservation)]
			],
			'arrangement: the three are not each real, of its kind, and listed by no file of the folder'
		).toEqual([
			['ASSURANCE_ASSESSMENT', 'SATISFIED', false],
			['MODEL_EXCHANGE', true, false],
			['ASSURANCE_OBSERVATION', true, false]
		]);
		const { cited, notGiven } = historianObservationsOf(r.ids.verification);
		expect.soft(cited, 'the records it is given are not what its folder’s files list').toEqual([[...new Set(all)]]);
		// ~~`.toEqual([notGivenFinding('asm_never_given')])`~~ — and each of the three real ids, left out and named, in the order cited.
		expect.soft(notGiven, 'an id its folder lists is named not given, or one no file lists is not named').toEqual([
			notGivenFinding(realRecord),
			notGivenFinding(realExchange),
			notGivenFinding(realObservation),
			notGivenFinding('asm_never_given')
		]);
	});

	// ⭐ The lead's §68 (rulings 1 to 3) — THE PATH THAT REACHES THE REFUSAL: a press whose chapter's record the store refuses. The round then holds no
	// chapter part, so the Historian is not run and not called, its record saying why in the lead's words, and the page offers the round's stage again.
	// ⭑ At HEAD the Historian is called there.
	it('⛔ RED FIRST — L17b7 (D96; the lead’s §68): a press whose chapter’s record the store refuses runs no Historian — not called, its record not run, in the lead’s words — and the page then offers the round’s stage again', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		historianBoundSet();
		seam.review = chapterAnswering;
		seam.historian = () => ({ stdout: historianAnswer() });
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const calls = seam.historianCalls.length;
		const done = await runAssuranceStage(r.ids.verification, { ...pi.deps, runSteps: chapterRecordRefused });
		expect(partOf(done, 'narrative-chapter')?.why ?? '', 'arrangement: the chapter’s record refused').toContain('its record was refused');
		expect.soft(seam.historianCalls.length - calls, 'the Historian was called in a round that holds no chapter part').toBe(0);
		expect.soft([partOf(done, HISTORIAN_PART)?.status, partOf(done, HISTORIAN_PART)?.why], 'its record is not the Historian not run, in the lead’s words').toEqual([
			'not-run',
			'this round holds no chapter part, so the page offers its stage again whatever the Historian would answer: the Historian is not run (design D96)'
		]);
		expect.soft(historianAssessmentsOf(r.ids.verification).length, 'the Historian recorded an assessment of the round').toBe(0);
		expect.soft(stageOffers(r.u)?.[r.ids.verification], 'the page does not offer the round’s stage again').toEqual({ roundId });
	});

	it('⛔ RED FIRST — L17b7 (the lead’s §64 ruling 9, Q11): through the stage, a recurrence citing another unit’s exchange, or an observation of a verdict over another unit, gives the Unsticking Agent that unit’s conversation', async () => {
		const r = await verificationRejectedBesideDocs();
		const roundId = r.verdicts[0]!.assessmentId;
		const docsVerdict = verdictsOf(r.ids.docs, [COVERAGE])[0]!.assessmentId;
		const exchangeId = executorExchangesOf(r.ids.source)[0] ?? '(no exchange)';
		const observationId = observationsOn(docsVerdict)[0] ?? '(no observation)';
		const { pi } = await pressWithHistorian(r, r.ids.source, recurrenceCiting([roundId, exchangeId, observationId]));
		const files = seam.historianCalls.at(-1)?.files ?? {};
		expect(files[`records/${conversationFileOf('Source', r.ids.source)}`] ?? '', 'arrangement: Source’s recorded conversation in the folder lists its exchange').toContain(`- ${exchangeId} — `);
		expect(files[`records/${docsVerdict}.json`] ?? '', 'arrangement: Docs’s rejecting verdict’s file holds its observation').toContain(`"observationId": "${observationId}"`);
		const given = pi.asked[1]?.recordFiles ?? [];
		expect.soft(given, 'the Unsticking Agent is not given the conversation of the unit whose exchange the recurrence cites').toContain(conversationFileOf('Source', r.ids.source));
		expect.soft(given, 'the Unsticking Agent is not given the conversation of the unit a cited observation’s verdict is over').toContain(conversationFileOf('Docs', r.ids.docs));
		expect(given, 'the Unsticking Agent is not given exactly the conversations of the rejected unit and of the units the cited records name').toEqual(
			[conversationFileOf('Verification', r.ids.verification), conversationFileOf('Source', r.ids.source), conversationFileOf('Docs', r.ids.docs)].sort()
		);
	});

	// ⭐⭐ The lead's §72 ruling 2 (§64 ruling 9: a cited observation names its assessment's subjects) — AN OBSERVATION RECORDED ON A UNIT NAMES NO UNIT. The
	// kernel records an observation on any object that loads (§71.1), so an operator's recorded recurrence can cite one recorded on a unit, not on an
	// assessment. Such an observation has no assessment, so it names no unit: the Unsticking Agent is given no conversation of that unit, only the
	// rejected unit's. The Historian is not run here (its bound unset): the operator's recurrence alone brings the step-back.
	it('⛔ RED FIRST — L17b7 (the lead’s §72 ruling 2; §64 ruling 9): through the stage, an operator’s recurrence citing an observation recorded on a unit, not on an assessment, names no unit: the Unsticking Agent is given no conversation of that unit', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		seam.review = chapterAnswering;
		const onUnit = mintUiId('obs');
		const recorded = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', onUnit, {
			assessmentId: r.ids.docs,
			observationType: 'FINDING',
			findingCode: 'L17B7_ON_A_UNIT',
			severity: 'INFORMATIONAL',
			statement: 'An observation recorded on a unit, not on an assessment.'
		});
		expect(recorded.status, `arrangement: the kernel records an observation on a unit — ${recorded.error?.message ?? ''}`).toBe('ACCEPTED');
		expect([getObject(getEngine(), onUnit)?.assessmentId, getObject(getEngine(), r.ids.docs)?.objectType], 'arrangement: the observation is recorded on Docs, a unit').toEqual([
			r.ids.docs,
			'PROFESSIONAL_WORK_UNIT'
		]);
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: roundId,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: RECURRING,
			evidenceIds: [onUnit]
		});
		expect(recurrence.status, `arrangement: the operator’s recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const done = await runAssuranceStage(r.ids.verification, pi.deps);
		expect(partOf(done, 'step-back')?.status, 'arrangement: the Unsticking Agent ran on the operator’s recurrence').toBe('recorded');
		expect(executorExchangesOf(r.ids.docs).length, 'arrangement: Docs left an executor exchange, so it has a conversation to give').toBeGreaterThan(0);
		expect(pi.asked[1]?.recordFiles, 'an observation recorded on a unit named that unit: the Unsticking Agent is given its conversation').toEqual([
			conversationFileOf('Verification', r.ids.verification)
		]);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7c — design D100 (`REG-D-211` (1); `REG-F-708`; the lead's rulings on L17b7c's Stage 0, `l17b4-facts.md` §101) —
// THROUGH THE STAGE: THE HISTORIAN'S CITATIONS READ AS ITS FOLDER'S INDEX NAMES THEM, by one definition with the index. A recurrence citing the files
// `records/INDEX.md` lists, as the index names them or with `records/` before each, keeps each as the id it stands for — a record file's id, a recorded
// conversation as its unit's — once, with no `HISTORIAN_RECORD_NOT_GIVEN`; and so a unit a recurrence names by its conversation's file reaches the
// Unsticking Agent (D75). ⭑ CONTROL: a name no record file of the folder has, and a workspace file's path, still left out and named, in today's words.
// ⛔ No model and no devin: the Historian's program is the case's (`seam.historian`), behind the real call, as above.
describe('⭐⭐ L17b7c (D100; REG-F-708) — through the stage: the Historian’s citations read as its folder’s index names them', () => {
	/** The heading `records/INDEX.md` lists its record files under (`tools/devin-historian.ts`, `indexOf`), restated. */
	const LISTED_UNDER = 'Each file under records/, by the id of the record it holds, and what it is:';
	/**
	 * ⭐ L17b7c (D100) — the names `records/INDEX.md` lists under its heading, each with the id it stands for, read from the index's lines alone, in its
	 * order (`- <name> — <what>`): a record file's name, `<id>.json`, its id; a recorded conversation's, the unit its line names (`the recorded
	 * conversation of "<title>" (<unit id>), as the Governed Stream recorded it`).
	 */
	const indexedNames = (index: string): { readonly name: string; readonly id: string }[] => {
		const lines = index.split('\n');
		const from = lines.indexOf(LISTED_UNDER) + 1;
		const to = lines.indexOf('', from);
		const out: { name: string; id: string }[] = [];
		for (const line of from === 0 ? [] : lines.slice(from, to === -1 ? undefined : to)) {
			const m = /^- (\S+) — (.*)$/.exec(line);
			if (m === null) continue;
			const name = m[1]!;
			out.push({
				name,
				id: name.endsWith('.json') ? name.slice(0, -'.json'.length) : (/\((\S+)\), as the Governed Stream recorded it$/.exec(m[2]!)?.[1] ?? `(no unit named: ${name})`)
			});
		}
		return out;
	};

	// ⭑ Its own bound: two Undertakings rejected, one per form of citation.
	it('⛔ RED FIRST — L17b7c (D100; REG-F-708): through the stage, a recurrence citing every file its folder’s INDEX.md lists, as the index names it, keeps each as the id it stands for — each record file’s id, each recorded conversation as its unit’s — once, with no HISTORIAN_RECORD_NOT_GIVEN; and the same with records/ before each', async () => {
		for (const [how, before] of [
			['as the index names it', ''],
			['under records/', 'records/']
		] as const) {
			const r = await verificationRejected();
			let files: Readonly<Record<string, string>> = {};
			let listed: readonly { readonly name: string; readonly id: string }[] = [];
			await pressWithHistorian(r, r.ids.source, () => {
				files = seam.historianCalls.at(-1)?.files ?? {};
				listed = indexedNames(files['records/INDEX.md'] ?? '');
				return recurrenceCiting(listed.map((l) => `${before}${l.name}`))();
			});
			const names = listed.map((l) => l.name);
			const conversations = listed.filter((l) => l.name.endsWith('.md'));
			expect(
				[
					names.some((n) => n.endsWith('.json')),
					conversations.length > 0,
					names.filter((n) => files[`records/${n}`] === undefined),
					conversations.filter((l) => !l.name.endsWith(`--${l.id}.md`) || !names.includes(`${l.id}.json`)).map((l) => l.name)
				],
				`arrangement (${how}): the index does not list record files and recorded conversations, each a file of the folder, each conversation’s unit its file’s and with its record file`
			).toEqual([true, true, [], []]);
			const { cited, notGiven } = historianObservationsOf(r.ids.verification);
			expect.soft(cited, `${how}: the recurrence does not keep each file the index lists as the id it stands for, once`).toEqual([[...new Set(listed.map((l) => l.id))]]);
			expect.soft(notGiven, `${how}: a file the index lists is named not given`).toEqual([]);
		}
	}, 120_000);

	it('⛔ RED FIRST — L17b7c (D100): through the stage, a recurrence citing Source’s recorded conversation by its file’s name, beside the round’s verdict, gives the Unsticking Agent Source’s conversation', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		const source = conversationFileOf('Source', r.ids.source);
		const { done, pi } = await pressWithHistorian(r, r.ids.source, recurrenceCiting([roundId, source]));
		expect(seam.historianCalls.at(-1)?.files[`records/${source}`], 'arrangement: the Historian’s folder holds Source’s recorded conversation').toBeDefined();
		expect(partOf(done, 'step-back')?.status, 'arrangement: the Unsticking Agent ran on the recurrence').toBe('recorded');
		expect(pi.asked[1]?.recordFiles, 'the Unsticking Agent is not given the conversation of the unit the recurrence cites by its recorded conversation’s file name').toEqual(
			[conversationFileOf('Verification', r.ids.verification), source].sort()
		);
	});

	// ⭑ CONTROL — D100's (§100.5, T8): green at `0fff88d7` and after.
	it('⭑ CONTROL — L17b7c (D100): a bare id given is kept, as today; a name no record file of the folder has — a record file’s name, of a real record the folder does not hold, and a recorded conversation’s file name, of a real unit whose conversation it does not hold — and a workspace file’s path are each left out and named, in today’s words', async () => {
		const r = await verificationRejected();
		const roundId = r.verdicts[0]!.assessmentId;
		// ⭑ Source's acceptance verdict, SATISFIED, which records/ does not hold (as D98's test above reads it); Docs' conversation, Docs being no candidate.
		const sourceVerdict = (listByType(getEngine(), 'ASSURANCE_ASSESSMENT').find((a) => ((a.state.subjectObjectIds as string[] | undefined) ?? []).includes(r.ids.source))
			?.id ?? '(no verdict over Source)') as string;
		const outside = [`${sourceVerdict}.json`, conversationFileOf('Docs', r.ids.docs), 'workspace/src/reader.ts'];
		await pressWithHistorian(r, r.ids.source, recurrenceCiting([roundId, ...outside]));
		const files = Object.keys(seam.historianCalls.at(-1)?.files ?? {});
		expect(
			[
				getObject(getEngine(), sourceVerdict)?.objectType,
				executorExchangesOf(r.ids.docs).length > 0,
				files.includes(`records/${outside[0]}`),
				files.includes(`records/${outside[1]}`),
				files.includes(outside[2]!)
			],
			'arrangement: the two names are not of a real record and a real unit’s conversation, the folder holds a record file of either, or not the workspace file'
		).toEqual(['ASSURANCE_ASSESSMENT', true, false, false, true]);
		const { cited, notGiven } = historianObservationsOf(r.ids.verification);
		expect(cited, '⭑ CONTROL — a bare id given is not kept, as today, or a name no record file of the folder has is kept').toEqual([[roundId]]);
		expect.soft(notGiven, '⭑ CONTROL — a name no record file of the folder has, or a workspace file’s path, is not left out and named, in today’s words').toEqual(
			outside.map((c) => notGivenFinding(c))
		);
	});
});

// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7b — design D99 (`REG-D-209` (1); `REG-F-704`) and `REG-F-706` (the sponsor's ruling of 13:07:58Z, `l17b4-facts.md`
// §84; the lead's rulings in §86) — THROUGH THE STAGE, ITS STAND-IN PI ANSWERING AS THE REAL ONE DOES: `case9-7`'s recorded answer, the executor's
// envelope, read from inside it — its record naming the unit it names, the loop rule's way back the send-back to that unit, the Historian's null line
// stating it, and that unit's successor told it; the stand-in answering bare, read as before (the control); the successor told the named unit as the
// stage read it, by one reading of each field; and the Unsticking Agent shown each earlier round's diagnosis and tactic record whole, as design D75 says.
describe('⭐⭐ L17b7b (D99; REG-F-706) — through the stage: a stage helper’s answer read from inside the executor’s envelope, and the earlier rounds shown whole', () => {
	const fixture = (name: string): string =>
		readFileSync(new URL(`../../../../../../verif/fixtures/assurance-stage/case9-7/${name}`, import.meta.url), 'utf8');
	/** `case9-7`'s recorded answer, masked, and the 14 commands its host captured (the fixture: `assurance/hypothesizer.test.ts`'s header). */
	const CASE_ANSWER = fixture('hypothesizer-answer.masked.json');
	const CASE_CAPTURED = JSON.parse(fixture('hypothesizer-captured-argv.masked.json')) as readonly (readonly string[])[];
	/** Its three unit ids: the Technical Design it names, Source Construction and the E2E Test Suite — each `pwu_` and 26 characters, as this file's. */
	const CASE_UNITS = ['pwu_01M7ET0M852055C8BPZF2ZC0Z9', 'pwu_01M7ET0M852055C8BPZF2ZC0ZC', 'pwu_01M7ET0M852055C8BPZF2ZC0ZF'] as const;
	/** The answer with its three unit ids written as `named`, `second` and `third`, each of the same length, so every position in it stays. */
	const caseAnswerNaming = (named: string, second: string, third: string): string => {
		for (const id of [named, second, third]) expect(id.length, `arrangement: ${id} is not of the case’s ids’ length`).toBe(CASE_UNITS[0].length);
		return CASE_ANSWER.replaceAll(CASE_UNITS[0], named).replaceAll(CASE_UNITS[1], second).replaceAll(CASE_UNITS[2], third);
	};
	/** An answer's work product, read by `JSON.parse` alone: what the reader must give. */
	const workOf = (answer: string) =>
		(
			JSON.parse(answer) as {
				readonly workProduct: { readonly hypotheses: readonly { readonly candidate: string; readonly statement: string }[]; readonly guidance: string };
			}
		).workProduct;
	/** The one stage record of a part: its evidence's `stage`, and its limitations. */
	const recordOf = (part: string) => {
		const evidence = stageEvidenceOf(part);
		expect(evidence.length, `arrangement: one ${part} record`).toBe(1);
		return {
			stage: ((evidence[0]!.state.contentReference ?? {}) as { stage?: Record<string, unknown> }).stage ?? ({} as Record<string, unknown>),
			limitations: evidence[0]!.state.limitations
		};
	};
	/** The new Source's first turn, once the work is sent back to Source. */
	const sourceTurnAfterTheSendBack = async (r: Rejected): Promise<string> => {
		expect((await sendBackToSource(r)).error, 'arrangement: the work sent back to Source').toBeUndefined();
		const turns = seam.turns.length;
		expect((await press(r.u, 'beginExecute', { pwuId: currentOf(r.u, 'Source').id })).error, 'arrangement: the new Source ran').toBeUndefined();
		return seam.turns[turns] ?? '';
	};
	/** The guidance's heading, as a successor's turn gives it (`successorFeedback`). */
	const GUIDANCE_HEADING = 'Its guidance on how you might proceed — advice only, which changes nothing of this unit’s definition, its outputs or its criteria:';

	it('⛔ RED FIRST — L17b7b (D99): through the stage, case9-7’s recorded answer as its stand-in Pi gives it: the diagnosis’s record names the unit it names, its claimed checks held to the commands captured; the way back offered is the send-back to that unit alone, and the Historian’s null line states it; and that unit’s successor is told the unit, its hypotheses and its guidance', async () => {
		const r = await verificationRejected();
		// ⭑ The Technical Design it names written as Source's id; Source Construction as Tests', the E2E Test Suite as Lint's: each a candidate.
		const answer = caseAnswerNaming(r.ids.source, r.ids.tests, r.ids.lint);
		const work = workOf(answer);
		const { done } = await pressWithHistorian(r, null, undefined, answer, undefined, { asGiven: true, runs: CASE_CAPTURED });
		expect(partOf(done, HISTORIAN_PART)?.status, 'arrangement: the Historian’s part recorded').toBe('recorded');
		const diagnosis = recordOf('fault-diagnosis');
		expect
			.soft(
				[partOf(done, 'fault-diagnosis')?.status, diagnosis.stage.named, diagnosis.limitations],
				'the diagnosis’s record does not name the unit its answer names, or a claimed check is not among the commands captured'
			)
			.toEqual(['recorded', r.ids.source, []]);
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect
			.soft([offers.sendBack?.candidates.map((c) => c.title), offers.rerun !== undefined], 'the way back offered is not the send-back to the unit the answer names, alone')
			.toEqual([['Source'], false]);
		expect.soft(noActionCasesNamed(), 'the Historian’s null line does not state the send-back to the unit the answer names').toEqual([
			NO_ACTION_CASE.sendBack({ id: r.ids.source, title: 'Source' })
		]);
		const turn = await sourceTurnAfterTheSendBack(r);
		for (const part of [
			`It names ${r.ids.source} as the earliest unit whose work must change for the fault to go.`,
			...work.hypotheses.map((h) => `- ${h.statement} (points to ${h.candidate})`),
			`${GUIDANCE_HEADING}\n${work.guidance}`
		])
			expect.soft(turn, `the successor’s turn does not carry: ${part.slice(0, 100)}`).toContain(part);
	});

	it('⭑ CONTROL — L17b7b (D99): the stand-in answering bare, as before the package: the diagnosis’s record names the unit, the send-back to it alone is offered, and its successor is told it', async () => {
		const r = await verificationRejected();
		const { done } = await pressWithHistorian(r, r.ids.source, undefined, undefined, undefined, { asGiven: true });
		const diagnosis = recordOf('fault-diagnosis');
		expect
			.soft(
				[partOf(done, 'fault-diagnosis')?.status, diagnosis.stage.named, diagnosis.limitations],
				'a bare answer’s record does not name the unit it names, its one uncaptured check a finding, as before'
			)
			.toEqual(['recorded', r.ids.source, ['its check ["node","bin/wf.js","-"] is not among the commands the host captured it running (design D74)']]);
		const offers = wayBackOffersOf(r.u, r.ids.verification);
		expect
			.soft([offers.sendBack?.candidates.map((c) => c.title), offers.rerun !== undefined], 'a bare answer’s way back is not the send-back to the unit it names, alone')
			.toEqual([['Source'], false]);
		const turn = await sourceTurnAfterTheSendBack(r);
		for (const part of [
			`It names ${r.ids.source} as the earliest unit whose work must change for the fault to go.`,
			`- Source’s reader treats a pipe as a file. (points to ${r.ids.source})`,
			`${GUIDANCE_HEADING}\nBuild the reader in parts and check each against a pipe before the whole.`
		])
			expect.soft(turn, `the successor of a bare answer’s named unit is not told: ${part.slice(0, 100)}`).toContain(part);
	});

	it('⛔ RED FIRST — L17b7b (D99): the faulty unit’s successor is told the named unit as the stage read it, trimmed: one reading of each field', async () => {
		const r = await verificationRejected();
		const bare = DIAGNOSIS.replaceAll('SOURCE', r.ids.source);
		const padded = bare.replace(`"named":"${r.ids.source}"`, `"named":" ${r.ids.source} "`);
		expect(padded, 'arrangement: the named unit is not written with a space on each side').not.toBe(bare);
		await pressWithHistorian(r, null, undefined, padded, undefined, { asGiven: true });
		expect(recordOf('fault-diagnosis').stage.named, 'arrangement: the stage did not read the named unit trimmed, as before').toBe(r.ids.source);
		expect(
			wayBackOffersOf(r.u, r.ids.verification).sendBack?.candidates.map((c) => c.title),
			'arrangement: the send-back to Source is not offered alone'
		).toEqual(['Source']);
		const turn = await sourceTurnAfterTheSendBack(r);
		expect(turn, 'the successor is not told the named unit as the stage read it, trimmed').toContain(
			`It names ${r.ids.source} as the earliest unit whose work must change for the fault to go.`
		);
	});

	it('⛔ RED FIRST — L17b7b (REG-F-706; the sponsor’s ruling of 13:07:58Z): the Unsticking Agent is shown each earlier round’s diagnosis and tactic record whole: case9-7’s recorded diagnosis, its named unit and its guidance with it, and a tactic record past 2,000 characters, to its end', async () => {
		const r = await verificationRejected();
		const round1 = r.verdicts[0]!.assessmentId;
		// ── Round 1, on Pi: the recorded answer as given, the unit it names written as Verification's id — the rejected unit, so D71's re-run is offered.
		const answer = caseAnswerNaming(r.ids.verification, r.ids.tests, r.ids.lint);
		const first = await pressWithHistorian(r, null, undefined, answer, undefined, { asGiven: true });
		expect(partOf(first.done, 'fault-diagnosis')?.status, 'arrangement: round 1’s diagnosis recorded').toBe('recorded');
		const diagnosisRef = stageEvidenceOf('fault-diagnosis')[0]!.state.contentReference as { artifactId: string; storageKey: string };
		const stored = (await getArtifactStore().get(diagnosisRef.storageKey)) ?? '';
		expect(stored, 'arrangement: round 1’s diagnosis is not the answer as given').toBe(answer);
		expect(JSON.stringify(JSON.parse(stored)).length, 'arrangement: round 1’s diagnosis is not past 2,000 characters').toBeGreaterThan(2000);
		// ── D71's re-run, its producer writing a tactic record past 2,000 characters, a marker at its end; its sign-off rejected again: round 2.
		const tactic = JSON.stringify({
			priorTactic: 'read the whole input as a file',
			whatItProduced: `a reader that cannot read a pipe ${'R'.repeat(2400)}`,
			whyChange: 'the verification ran the tool on a pipe',
			newTactic: 'read standard input as a stream, in chunks',
			expectedImprovement: 'PAST-THE-CUT'
		});
		seam.onTurn = async (text: string) => {
			const path = askedTacticPath(text);
			if (path !== undefined) await workspaceOf(r.u).writeFile(path, tactic);
		};
		expect((await press(r.u, 'rerunRejectedWork', { pwuId: r.ids.verification, rationale: 'Re-run it with the findings.' })).error, 'arrangement: D71’s re-run').toBeUndefined();
		seam.onTurn = undefined;
		const taken = stageEvidenceOf('tactic-record');
		expect(
			taken.map((e) => (e.state.contentReference as { stage?: { round?: unknown } }).stage?.round),
			'arrangement: the re-run’s tactic record is not taken, once, in round 1'
		).toEqual([round1]);
		const tacticId = String((taken[0]!.state.contentReference as { artifactId: string }).artifactId);
		const cov = policyOf(COVERAGE).criteria.map((c) => c.id);
		seam.answer = (policyId) =>
			policyId === COVERAGE ? answerOf(COVERAGE, { 0: ['NOT_MET', 'The standard-input mode still exits 1.'] }, cov[0]) : answerOf(policyId);
		await press(r.u, 'recordAssurance', { pwuId: r.ids.verification });
		seam.answer = (policyId) => answerOf(policyId);
		expect(axesOf(r.ids.verification), 'arrangement: the re-run rejected again at its sign-off').toEqual(['UNDER_ASSURANCE', 'SUCCEEDED', 'REJECTED']);
		const round2 = verdictsOf(r.ids.verification, [COVERAGE])[0]!.assessmentId;
		expect(round2, 'arrangement: no second round').not.toBe(round1);
		// ── A recurrence open on round 2, so its stage brings the Unsticking Agent; then the stage, on Pi again.
		const recurrence = dispatch('RecordAssuranceObservation', 'ASSURANCE_OBSERVATION', mintUiId('obs'), {
			assessmentId: round2,
			observationType: 'FINDING',
			findingCode: 'KNOWN_FAILURE_RECURRENCE',
			severity: 'INFORMATIONAL',
			statement: 'The standard-input mode fails again, as it did in the round before.'
		});
		expect(recurrence.status, `arrangement: the recurrence — ${recurrence.error?.message ?? ''}`).toBe('ACCEPTED');
		const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
		const done = await runAssuranceStage(r.ids.verification, pi.deps);
		expect(partOf(done, 'step-back')?.status, 'arrangement: round 2’s Unsticking Agent did not run').toBe('recorded');
		const prompt = pi.asked.find((a) => a.prompt.startsWith('You are the Unsticking Agent'))?.prompt ?? '';
		expect.soft(prompt, 'round 1’s diagnosis is not shown whole').toContain(`- [${diagnosisRef.artifactId}] fault-diagnosis: ${JSON.stringify(JSON.parse(stored))}`);
		expect.soft(prompt, 'round 1’s tactic record is not shown whole').toContain(`- [${tacticId}] tactic-record: ${JSON.stringify(JSON.parse(tactic))}`);
		expect.soft(prompt, 'round 1’s diagnosis’s named unit is not shown').toContain(`"named":"${r.ids.verification}"`);
		expect.soft(prompt, 'round 1’s diagnosis’s guidance is not shown').toContain(workOf(answer).guidance);
	});
});

beforeEach(() => {
	resetEngine('reference');
	seam.prompts.length = 0;
	seam.review = undefined;
	seam.turns.length = 0;
	seam.workspaces.clear();
	seam.opens = 0;
	seam.declared.length = 0;
	seam.refuseWrite = undefined;
	seam.onTurn = undefined;
	seam.sessionsRoot = undefined;
	seam.sessionsRootThrows = undefined;
	seam.places.length = 0;
	seam.stepInputs.length = 0;
	seam.takes.length = 0;
	seam.takeAnswer = undefined;
	seam.refuseBatch = undefined;
	seam.refuseJoin = undefined;
	seam.listThrows = undefined;
	seam.viewThrows = undefined;
	seam.processRunsThrows = undefined;
	seam.disposes = 0;
	seam.disposeThrows = undefined;
	seam.throwBatch = undefined;
	// ⭐ L17b3 — the three seams this package adds, reset. ⭐ And the six the review's findings add (L17-05, L17-08, L17-10, L17-14).
	seam.contexts.length = 0;
	seam.gatheredFrom = undefined;
	seam.unreadable = undefined;
	seam.tampered = undefined;
	seam.answerShape = undefined;
	seam.runs = undefined;
	seam.documentOf = undefined;
	seam.throwAfterCommit = undefined;
	seam.trace.length = 0;
	seam.refuseStepOf = undefined;
	// ⭐ L17b3 — the lead's ruling 5 and §18.2: the four reads' seams, reset.
	seam.conversationThrows = undefined;
	seam.criteriaThrows = undefined;
	seam.attemptKeyThrows = undefined;
	seam.policyThrows = undefined;
	// ⭐ L17b3 — the lead's ruling 1 of §23: the opening's seam, reset.
	seam.openThrows = undefined;
	// ⭐ L17b2 — the Historian's seams, reset: a clean answer, the version measured, this file's program, the shared workspace in memory.
	seam.historian = undefined;
	seam.historianCalls.length = 0;
	seam.historianVersion = 'devin 3000.11.234 (92c83011d113)';
	seam.historianPassThrough = false;
	// ⭐ L17b6 round 5 (§47.7, item 10) — the waits after the bound, the named ones again.
	seam.historianWaits = undefined;
	seam.historianRecordsChecked = undefined;
	seam.sharedOnDisk = false;
	seam.answer = (policyId) => answerOf(policyId);
	vi.stubEnv('PATH', noProgramsDirectory());
	for (const v of LIVE_BACKEND_VARIABLES) vi.stubEnv(v, undefined);
	vi.stubEnv('JPWB_ASSURANCE_TOOL', 'devin');
	vi.stubEnv('JPWB_ASSURANCE_MODEL', 'fixture-assurance-model');
});
afterEach(() => {
	vi.unstubAllEnvs();
});

type RecoveryAction = 'rerunRejectedWork' | 'sendWorkBack';
type RecoveryResult = { advanced?: string; data?: { error?: string } };
type RecoveryEvent = ReturnType<ReturnType<typeof getEngine>['readAllEvents']>[number];

const recoverySponsor = {
	actorId: 'local-sponsor',
	actorType: 'HUMAN',
	executionInstanceId: 'jpwb-sponsor-session'
} as const;

/** What an act that names a round answers any session but the sponsor's. */
const ROUND_NAMED_WITHOUT_SPONSOR = 'Only the admitted sponsor may decide on this round. The page’s ordinary buttons name no round.';

async function authenticatedRecovery(
	r: Rejected,
	action: RecoveryAction,
	fields: Readonly<Record<string, string>>,
	role: keyof typeof recoveryBrowser
): Promise<RecoveryResult> {
	const url = new URL('https://localhost/undertakings/' + r.u.undertakingId + '?/' + action);
	const request = new Request(url, {
		method: 'POST',
		body: new URLSearchParams(fields),
		headers: { cookie: '__Host-jpwb-sponsor-session=' + recoveryBrowser[role] }
	});
	const requestEvent = {
		request,
		url,
		params: { id: r.u.undertakingId },
		locals: {},
		cookies: {
			get(name: string) {
				const entry = request.headers.get('cookie');
				const prefix = name + '=';
				return entry?.startsWith(prefix) ? entry.slice(prefix.length) : undefined;
			}
		}
	} as RequestEvent;

	let reply: RecoveryResult | undefined;
	await resolveRecoveryRequest({
		event: requestEvent,
		resolve: async (resolved) => {
			expect(resolved.locals.sponsorSession, 'fixture admission under the real request hook').toMatchObject(
				role === 'sponsor'
					? { ok: true, session: { actor: recoverySponsor } }
					: { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' }
			);
			reply = (await unitPage[action](resolved as never)) as RecoveryResult;
			return new Response(null, { status: 204 });
		}
	});
	if (reply === undefined) throw new Error('The request hook did not reach the recovery action.');
	return reply;
}

async function requireSponsorRecoveryPause(r: Rejected) {
	await pressWithHistorian(r, null, () => ({
		stdout: historianAnswer({
			recommendedControlAction: {
				action: 'REQUEST_HUMAN_DECISION',
				reason: 'The same failure keeps returning. Ask the sponsor how to proceed.'
			}
		})
	}));
	expect(wayBackOffersOf(r.u, r.ids.verification).sponsorDecides?.because).toBe('REQUEST_HUMAN_DECISION');
}

function recoverySubjectVersions(): ReadonlyMap<string, number> {
	const engine = getEngine();
	const versions = new Map<string, number>();
	const ids = new Set(engine.readAllEvents().map((e) => e.aggregateId));
	for (const id of ids) {
		const current = engine.loadObject(id);
		if (current) versions.set(id, current.semanticVersion);
	}
	return versions;
}

function expectSponsorRecoveryDecision(
	events: readonly RecoveryEvent[],
	option: 'RERUN_REJECTED_WORK' | 'REPLACE_REACHED_WORK',
	subjects: readonly string[],
	versions: ReadonlyMap<string, number>,
	rationale: string,
	citation: string
) {
	const proposed = events[0];
	const effective = events[1];
	expect(proposed).toMatchObject({
		eventType: 'DecisionProposed',
		actor: recoverySponsor,
		payload: { authority: recoverySponsor, decisionType: 'REPLAN', selectedOption: option, subjectObjectIds: subjects }
	});
	const decisionId = proposed!.aggregateId;
	const subjectSemanticVersions = Object.fromEntries(subjects.map((id) => {
		const version = versions.get(id);
		expect(version, 'pre-act subject version for ' + id).toBeDefined();
		return [id, version];
	}));
	expect(effective).toMatchObject({
		eventType: 'DecisionEffective',
		aggregateId: decisionId,
		actor: recoverySponsor,
		payload: { decisionId, decisionType: 'REPLAN', selectedOption: option, subjectObjectIds: subjects, subjectSemanticVersions }
	});
	expect(proposed!.commandId).toBeTruthy();
	expect(effective!.commandId).toBeTruthy();
	expect(proposed!.commandId).not.toBe(effective!.commandId);
	const decision = getObject(getEngine(), decisionId);
	expect(decision).toMatchObject({
		status: 'EFFECTIVE',
		authority: recoverySponsor,
		createdBy: recoverySponsor,
		updatedBy: recoverySponsor,
		subjectSemanticVersions
	});
	const persistedRationale = String(decision?.rationale ?? '');
	expect(persistedRationale.startsWith(rationale + '\n\n')).toBe(true);
	expect(persistedRationale).toContain(citation);
	return decisionId;
}

describe('L17c-7 (D79) authenticated sponsor recovery on a recorded pause', () => {
	it('red first D71 records the sponsor’s own in-place recovery Decision and starts the replacement plan', async () => {
		const r = await verificationRejected();
		await requireSponsorRecoveryPause(r);
		const pwuId = r.ids.verification;
		const originalPlan = listByType(getEngine(), 'EXECUTION_PLAN').find(
			(p) => p.state.workUnitId === pwuId && p.state.status === 'ACTIVE'
		);
		expect(originalPlan, 'fixture has the previously executed plan').toBeDefined();
		const planA = originalPlan!.id;
		const completion = getEngine().readAllEvents()
			.filter((e) => e.aggregateId === planA && e.eventType === 'ExecutionStepSucceeded').at(-1);
		const workProductId = (completion?.payload as { outputArtifactIds?: string[] } | undefined)?.outputArtifactIds?.[0];
		expect(workProductId, 'fixture has the reviewed work product').toBeTruthy();
		const verdicts = r.verdicts.map((v) => v.assessmentId);
		const subjects = [pwuId, planA, workProductId!, ...verdicts];
		const subjectVersions = recoverySubjectVersions();
		const rationale = 'Keep the current Verification unit.\nRe-run its work against the two recorded findings.';
		const fields = { pwuId, roundId: verdicts[0]!, rationale };
		const before = getEngine().readAllEvents();
		const turns = seam.turns.length;
		const ordinary = await authenticatedRecovery(r, 'rerunRejectedWork', fields, 'ordinary');
		expect(ordinary.data?.error).toBe('Re-running the work its declared reviews rejected refused: ' + ROUND_NAMED_WITHOUT_SPONSOR);
		// The page's ordinary button names no round, and is refused as the pause's rule has it.
		const unnamed = await authenticatedRecovery(r, 'rerunRejectedWork', { pwuId, rationale }, 'ordinary');
		expect(unnamed.data?.error).toContain('No way back is offered: the sponsor decides.');
		expect(getEngine().readAllEvents()).toEqual(before);
		expect(seam.turns.length).toBe(turns);

		const stale = await authenticatedRecovery(r, 'rerunRejectedWork', { ...fields, roundId: verdicts[1]! }, 'sponsor');
		expect(stale.data?.error).toContain('sponsor pause does not match');
		expect(getEngine().readAllEvents()).toEqual(before);
		expect(seam.turns.length).toBe(turns);

		seam.onTurn = writesItsTacticRecord(r.u);
		const reply = await authenticatedRecovery(r, 'rerunRejectedWork', fields, 'sponsor');
		expect(reply.advanced, reply.data?.error ?? 'authenticated D71 must run on the sponsor pause').toBe('rejected-work-rerun');

		const events = getEngine().readAllEvents().slice(before.length);
		const decisionId = expectSponsorRecoveryDecision(
			events, 'RERUN_REJECTED_WORK', subjects, subjectVersions, rationale, 'REG-D-163 (2)'
		);
		const back = events.find((e) =>
			e.eventType === 'PwuStateChanged' &&
			e.aggregateId === pwuId &&
			(e.payload as { newState?: string }).newState === 'PLANNED'
		);
		expect(back).toMatchObject({
			actor: recoverySponsor,
			payload: {
				previousState: 'UNDER_ASSURANCE',
				newState: 'PLANNED',
				executionState: 'PLANNED',
				assuranceState: 'UNASSESSED',
				supportingObjectIds: [decisionId, ...verdicts]
			}
		});
		expect(back?.commandId).toBeTruthy();
		expect(events.indexOf(back!)).toBeGreaterThan(1);
		const newPlan = listByType(getEngine(), 'EXECUTION_PLAN').find(
			(p) => p.state.workUnitId === pwuId && p.state.status === 'ACTIVE'
		);
		expect(newPlan?.id).toBeTruthy();
		expect(newPlan?.id).not.toBe(planA);
		expect(getObject(getEngine(), planA)?.status).toBe('SUPERSEDED');
		expect(events.find((e) => e.eventType === 'ExecutionPlanSuperseded' && e.aggregateId === planA)).toMatchObject({
			actor: recoverySponsor,
			payload: { supersedingExecutionPlanId: newPlan?.id }
		});
		expect(events.some((e) => e.eventType === 'ExecutionStepStarted' && e.aggregateId === newPlan?.id)).toBe(true);
		expect(axesOf(pwuId)).toEqual(['EXECUTING', 'SUCCEEDED', 'UNASSESSED']);
		expect(seam.turns.length).toBe(turns + 1);
	});

	it('red first D72 applies the sponsor’s selected earlier unit, linking the reached successors to the Decision', async () => {
		const r = await verificationRejected();
		await requireSponsorRecoveryPause(r);
		const pwuId = r.ids.verification;
		const targetId = r.ids.tests;
		const withoutPauseChoice = sendBackOffer(getEngine(), pwuId);
		expect('refusedBecause' in withoutPauseChoice).toBe(false);
		if ('refusedBecause' in withoutPauseChoice) throw new Error(withoutPauseChoice.refusedBecause);
		expect(withoutPauseChoice.candidates.map(({ id }) => id)).toEqual(expect.arrayContaining([targetId, r.ids.source]));
		const verdicts = r.verdicts.map((v) => v.assessmentId);
		const stageRecords = roundStageRecordIdsOf(getEngine(), verdicts[0]);
		expect(stageRecords.length).toBeGreaterThan(0);
		const subjectVersions = recoverySubjectVersions();
		const rationale = 'The evidence calls for a new Tests unit.\nKeep the accepted Source unit.';
		const fields = { pwuId, targetId, roundId: verdicts[0]!, rationale };
		const before = getEngine().readAllEvents();
		const ordinary = await authenticatedRecovery(r, 'sendWorkBack', fields, 'ordinary');
		expect(ordinary.data?.error).toBe('Sending the work back refused: ' + ROUND_NAMED_WITHOUT_SPONSOR);
		const unnamed = await authenticatedRecovery(r, 'sendWorkBack', { pwuId, targetId, rationale }, 'ordinary');
		expect(unnamed.data?.error).toContain('No way back is offered: the sponsor decides.');
		expect(getEngine().readAllEvents()).toEqual(before);

		const reply = await authenticatedRecovery(r, 'sendWorkBack', fields, 'sponsor');
		expect(reply.advanced, reply.data?.error ?? 'authenticated D72 must run on the sponsor pause').toBe('work-sent-back');

		const events = getEngine().readAllEvents().slice(before.length);
		const supersessions = events.filter((e) => e.eventType === 'PwuSuperseded');
		expect(supersessions.map((e) => e.aggregateId).sort()).toEqual([r.ids.build, pwuId, targetId].sort());
		const reachedSubjects = supersessions.map((e) => e.aggregateId).filter((id) => id !== pwuId);
		const decisionId = expectSponsorRecoveryDecision(
			events, 'REPLACE_REACHED_WORK', [pwuId, ...verdicts, ...stageRecords, ...reachedSubjects],
			subjectVersions, rationale, 'REG-D-166 (1)'
		);
		const historyScope = listPwus(getEngine(), r.u.undertakingId);
		const history = getEngine().readAllEvents();
		expect(recordedPriorRecoveries(history, historyScope)).toContainEqual({
			decisionId, roundId: verdicts[0], selectedOption: 'REPLACE_REACHED_WORK'
		});
		for (const required of [targetId, pwuId]) {
			const effect = supersessions.find((event) => event.aggregateId === required);
			if (!effect) throw new Error('A required replacement was not recorded.');
			expect(recordedPriorRecoveries(history.filter((event) => event.eventId !== effect.eventId), historyScope),
				'one missing effect must withhold the history, including the rejected unit when reached')
				.not.toContainEqual(expect.objectContaining({ decisionId }));
		}

		const currentTests = currentOf(r.u, 'Tests');
		expect(currentTests.id).not.toBe(targetId);
		for (const e of supersessions) {
			const successorId = getObject(getEngine(), e.aggregateId)?.supersedingWorkUnitId;
			expect(successorId).toBeTruthy();
			expect(e).toMatchObject({
				actor: recoverySponsor,
				payload: { supersedingWorkUnitId: successorId, supersessionDecisionId: decisionId }
			});
			expect(e.commandId).toBeTruthy();
			expect(events.indexOf(e)).toBeGreaterThan(1);
		}
		expect(getObject(getEngine(), targetId)?.supersedingWorkUnitId).toBe(currentTests.id);
		expect(currentOf(r.u, 'Source').id).toBe(r.ids.source);
		expect(currentOf(r.u, 'Docs').id).toBe(r.ids.docs);
		expect(axesOf(r.ids.source)[0]).toBe('SATISFIED');
		expect(axesOf(r.ids.docs)[0]).toBe('SATISFIED');
	});
});

const missingStepBackFact =
	/\b(?:no|missing)\b[^\r\n.]{0,40}\bstep-back\b|\bstep-back\b[^\r\n.]{0,80}\b(?:missing|not recorded|no record|no stored record|without a record)\b/i;

async function missingStepBackPause() {
	const r = await verificationRejected();
	const pwuId = r.ids.verification;
	const roundId = r.verdicts[0]!.assessmentId;
	historianBoundSet();
	seam.review = chapterAnswering;
	seam.historian = () => ({
		stdout: historianAnswer({
			failed: ['HC-02'],
			recurrence: { recurs: true, statement: RECURRING, earlierRecords: [roundId] }
		})
	});
	const pi = onPi({ diagnosis: DIAGNOSIS.replaceAll('SOURCE', r.ids.source), stepBack: STEP_BACK });
	const refuseStepBackRecord: typeof runStepsHere = (steps) =>
		steps.some((s) => s[0] === 'RecordArtifact' && (s[3] as { artifactType?: unknown }).artifactType === 'step-back')
			? 'the store refuses the step-back record for this fixture'
			: runStepsHere(steps);
	const done = await runAssuranceStage(pwuId, { ...pi.deps, runSteps: refuseStepBackRecord });

	expect(partOf(done, HISTORIAN_PART)?.status, 'the Historian concluded and its record was kept').toBe('recorded');
	expect(partOf(done, 'step-back')?.why, 'the stage ended with the exact step-back write refusal').toContain('its record was refused');
	expect(stageEvidenceOf('step-back'), 'no step-back record survived, of any status').toEqual([]);
	const historianId = historianAssessmentsOf(pwuId)[0]?.id;
	expect(historianId, 'the paused round’s Historian assessment exists').toBeDefined();
	const recurrence = listByType(getEngine(), 'ASSURANCE_OBSERVATION').find(
		(o) => o.state.assessmentId === historianId && o.state.findingCode === 'KNOWN_FAILURE_RECURRENCE'
	);
	expect(recurrence?.state.disposition, 'the same round has an open recorded recurrence').toBe('OPEN');
	expect(wayBackOffersOf(r.u, pwuId).sponsorDecides?.because, 'the finished round is paused in D73’s third case').toBe('STEP_BACK_NOT_RECORDED');
	return { r, pwuId, roundId };
}

function expectMissingStepBackDecision(
	events: readonly RecoveryEvent[],
	option: 'RERUN_REJECTED_WORK' | 'REPLACE_REACHED_WORK',
	pwuId: string,
	roundId: string,
	rationale: string
): string {
	const proposals = events.filter((e) => e.eventType === 'DecisionProposed');
	expect(proposals, 'the authenticated action proposes exactly one Decision').toHaveLength(1);
	const proposed = proposals[0]!;
	const decisionId = proposed.aggregateId;
	const effective = events.find((e) => e.eventType === 'DecisionEffective' && e.aggregateId === decisionId);
	const subjects = expect.arrayContaining([pwuId, roundId]);
	expect(proposed, 'the sponsor’s Decision names the rejected unit and the paused round').toMatchObject({
		actor: recoverySponsor,
		payload: { decisionType: 'REPLAN', selectedOption: option, authority: recoverySponsor, subjectObjectIds: subjects }
	});
	expect(effective, 'that exact Decision became effective under the sponsor').toMatchObject({
		actor: recoverySponsor,
		payload: { decisionId, decisionType: 'REPLAN', selectedOption: option, subjectObjectIds: subjects }
	});

	const decision = getObject(getEngine(), decisionId);
	expect(decision, 'the stored Decision is effective and carries the same unit and round').toMatchObject({
		status: 'EFFECTIVE',
		authority: recoverySponsor,
		selectedOption: option,
		subjectObjectIds: subjects
	});
	const recordedRationale = String(decision?.rationale ?? '');
	expect.soft(recordedRationale.startsWith(rationale + '\n\n'), 'the sponsor’s typed rationale is kept verbatim before the recorded fact').toBe(true);
	expect.soft(recordedRationale, 'the stored Decision must record the missing step-back fact').toMatch(missingStepBackFact);
	expect.soft(proposed.payload, 'the proposal event preserves the same rationale').toMatchObject({ rationale: recordedRationale });
	expect.soft(effective?.payload, 'the effective event preserves the same rationale').toMatchObject({ rationale: recordedRationale });
	return decisionId;
}

describe('L17c-7 (D73) sponsor recovery without a recorded step-back', () => {
	it('red first D73 D71 retains the missing step-back in the sponsor Decision and Verification’s first re-run turn', async () => {
		const { r, pwuId, roundId } = await missingStepBackPause();
		const rationale = 'Keep Verification in place.\nIt should check the standard-input mode again.';
		seam.onTurn = writesItsTacticRecord(r.u);
		const before = getEngine().readAllEvents().length;
		const [turns, inputs] = [seam.turns.length, seam.stepInputs.length];
		const reply = await authenticatedRecovery(r, 'rerunRejectedWork', { pwuId, roundId, rationale }, 'sponsor');
		expect(reply.advanced, 'D73 D71 sponsor re-run on the exact missing-step-back pause: ' + (reply.data?.error ?? 'no advancement')).toBe('rejected-work-rerun');

		const events = getEngine().readAllEvents().slice(before);
		const decisionId = expectMissingStepBackDecision(events, 'RERUN_REJECTED_WORK', pwuId, roundId, rationale);
		const transition = events.find((e) =>
			e.eventType === 'PwuStateChanged' && e.aggregateId === pwuId && (e.payload as { newState?: unknown }).newState === 'PLANNED'
		);
		expect(transition, 'the actual in-place recovery used the recorded sponsor Decision').toMatchObject({
			actor: recoverySponsor,
			payload: {
				previousState: 'UNDER_ASSURANCE',
				newState: 'PLANNED',
				supportingObjectIds: expect.arrayContaining([decisionId, roundId])
			}
		});
		expect(seam.stepInputs, 'the route resolved exactly one producer invocation').toHaveLength(inputs + 1);
		expect(seam.turns.length, 'the existing executor received exactly one re-run turn').toBe(turns + 1);
		const input = seam.stepInputs[inputs];
		const first = seam.turns[turns];
		if (!input || first === undefined) throw new Error('The fixture must capture both the resolved input and the sent first turn.');
		expect(input.subject.id, 'the resolved invocation belongs to the existing Verification unit').toBe(r.ids.verification);
		expect.soft(first, 'the actual Verification turn must receive the missing step-back fact').toMatch(missingStepBackFact);
		expect.soft(first, 'the worker still receives the tactic-record request').toContain('Your tactic record:');
		expect.soft(first, 'the turn does not present a step-back artifact that was never recorded').not.toContain('The step-back (');
	});

	it('red first D73 D72 retains the missing step-back in the sponsor Decision and the chosen Tests successor’s first turn', async () => {
		const { r, pwuId, roundId } = await missingStepBackPause();
		const targetId = r.ids.tests;
		const eligible = sendBackOffer(getEngine(), pwuId);
		if ('refusedBecause' in eligible) throw new Error(eligible.refusedBecause);
		expect(eligible.candidates.map((c) => c.id), 'Tests and the diagnosis’s Source are independently eligible').toEqual(
			expect.arrayContaining([targetId, r.ids.source])
		);
		const rationale = 'Replace Tests to correct the standard-input check.\nKeep the accepted Source unit.';
		const before = getEngine().readAllEvents().length;
		const reply = await authenticatedRecovery(r, 'sendWorkBack', { pwuId, targetId, roundId, rationale }, 'sponsor');
		expect(reply.advanced, 'D73 D72 sponsor send-back on the exact missing-step-back pause: ' + (reply.data?.error ?? 'no advancement')).toBe('work-sent-back');

		const events = getEngine().readAllEvents().slice(before);
		const decisionId = expectMissingStepBackDecision(events, 'REPLACE_REACHED_WORK', pwuId, roundId, rationale);
		const successor = currentOf(r.u, 'Tests');
		expect(successor.id, 'Tests was replaced rather than restarted').not.toBe(targetId);
		expect(events.find((e) => e.eventType === 'PwuSuperseded' && e.aggregateId === targetId),
			'the chosen Tests successor is linked to the recorded sponsor Decision').toMatchObject({
			actor: recoverySponsor,
			payload: { supersedingWorkUnitId: successor.id, supersessionDecisionId: decisionId }
		});
		expect(currentOf(r.u, 'Source').id, 'the sponsor’s different choice kept Source').toBe(r.ids.source);
		const other = await feedbackForSuccessor(getEngine(), getArtifactStore(), currentOf(r.u, 'Build').id);
		expect.soft(other?.feedback?.text ?? '', 'a downstream successor keeps its ordinary feedback').not.toMatch(missingStepBackFact);

		seam.onTurn = writesItsTacticRecord(r.u);
		const [turns, inputs] = [seam.turns.length, seam.stepInputs.length];
		expect((await press(r.u, 'beginExecute', { pwuId: successor.id })).error, 'the chosen Tests successor starts through the normal worker route').toBeUndefined();
		expect(seam.stepInputs, 'the route resolved exactly one producer invocation').toHaveLength(inputs + 1);
		expect(seam.turns.length, 'the existing executor received exactly one starting turn').toBe(turns + 1);
		const input = seam.stepInputs[inputs];
		const first = seam.turns[turns];
		if (!input || first === undefined) throw new Error('The fixture must capture both the resolved input and the sent first turn.');
		expect(input.subject.id, 'the resolved invocation belongs to the sponsor’s chosen Tests successor').toBe(successor.id);
		expect.soft(first, 'the actual Tests successor turn must receive the missing step-back fact').toMatch(missingStepBackFact);
		expect.soft(first, 'the worker still receives the tactic-record request').toContain('Your tactic record:');
		expect.soft(first, 'the turn does not present a step-back artifact that was never recorded').not.toContain('The step-back (');
	});

	it('L17c-7 D72 — a sponsor-chosen successor exposes the missing tactic record and session close failure beside successful execution', async () => {
		const { r, pwuId, roundId } = await missingStepBackPause();
		const targetId = r.ids.tests;
		const rationale = 'Replace Tests to correct the standard-input check.';
		const replacement = await authenticatedRecovery(r, 'sendWorkBack', { pwuId, targetId, roundId, rationale }, 'sponsor');
		expect(replacement.advanced, replacement.data?.error).toBe('work-sent-back');
		const successor = currentOf(r.u, 'Tests');
		expect(successor.id).not.toBe(targetId);

		// The fixture producer leaves its requested tactic record unwritten.
		const turnsBefore = seam.turns.length;
		const traceBefore = seam.trace.length;
		const closeFailure = 'the fixture producer session could not release its resources';
		const previousDisposeFault = seam.disposeThrows;
		seam.disposeThrows = { error: new Error(closeFailure) };
		let begun: Awaited<ReturnType<typeof press>>;
		try {
			begun = await press(r.u, 'beginExecute', { pwuId: successor.id });
		} finally {
			seam.disposeThrows = previousDisposeFault;
		}

		expect(seam.turns.slice(turnsBefore)).toEqual([expect.stringMatching(missingStepBackFact)]);
		expect(seam.turns[turnsBefore]).toContain('Your tactic record:');
		expect(begun.error).toBeUndefined();
		expect(begun.advanced).toBe('executed');
		expect(begun.tacticRecordNote).toContain('no tactic record was written at');
		expect(begun.sessionCloseNote).toBe("The executor's session could not be closed: " + closeFailure);
		expect(seam.trace.slice(traceBefore)).toEqual(['close', 'take-at-end']);

		const page = readFileSync(new URL('../../../routes/undertakings/[id]/+page.svelte', import.meta.url), 'utf8');
		expect(page).toContain('data-testid="tactic-record-note">The tactic record: {form.tacticRecordNote}</p>');
		expect(page).toContain('data-testid="session-close-note">{form.sessionCloseNote}</p>');
	});
});

type Row11Status = {
	readonly id: string;
	readonly title: string;
	readonly workLifecycleState: string;
	readonly executionState: string;
	readonly assuranceState: string;
};

type Row11Blocker = { readonly assessmentId: string; readonly criterionId: string; readonly rationale: string };

type Row11Escalation = {
	readonly roundId: string;
	readonly objective: string;
	readonly currentUnits: readonly Row11Status[];
	readonly blockers: readonly Row11Blocker[];
	readonly narrative: readonly {
		readonly artifactId: string;
		readonly roundId: string;
		readonly statements: readonly { readonly text: string; readonly cites: readonly string[] }[];
	}[];
	readonly tactics: readonly {
		readonly artifactId: string;
		readonly roundId: string;
		readonly record: Readonly<Record<string, unknown>>;
	}[];
	readonly priorRecoveries: readonly {
		readonly decisionId: string;
		readonly roundId: string;
		readonly selectedOption: string;
	}[];
	readonly evidence: readonly { readonly id: string }[];
	readonly options: {
		readonly rerunInPlace: boolean;
		readonly candidates: readonly { readonly id: string; readonly title: string }[];
		readonly stop: boolean;
	};
};

type Row11Load = {
	readonly sponsorEscalationByPwu?: Readonly<Record<string, Row11Escalation>>;
	readonly sponsorDecidesByPwu?: Readonly<Record<string, { readonly because: string }>>;
	readonly rejectedRerunByPwu?: Readonly<Record<string, unknown>>;
	readonly sendBackByPwu?: Readonly<Record<string, unknown>>;
};

type Row11Post = { readonly pwuId: string; readonly roundId: string; readonly rationale: string };

const row11Objective = 'Deliver Criteria and Rework';
const row11ChapterText = 'The earlier test repeated the file-only check and missed the piped input.';
const row11Tactic = {
	priorTactic: 'Verify file input before any stream checks.',
	whatItProduced: 'A passing file-input check and no pipe coverage.',
	whyChange: 'The recorded test left the stream input unexamined.',
	newTactic: 'Exercise a piped input with a separate check.',
	expectedImprovement: 'The pipe check reports the exact failing mode.'
} as const;

async function row11Fixture() {
	const r = await verificationRejected();
	const pwuId = r.ids.verification;
	const firstRound = r.verdicts[0]!.assessmentId;
	expect(getObject(getEngine(), r.u.undertakingId)?.objective, 'the fixture’s native Undertaking has the named objective').toBe(row11Objective);

	const initial = await pressWithHistorian(r, pwuId);
	expect(partOf(initial.done, 'narrative-chapter')?.status, 'round one recorded its narrative chapter').toBe('recorded');
	const firstChapter = stageEvidenceOf('narrative-chapter')[0]?.state.contentReference as { artifactId?: string } | undefined;
	if (!firstChapter?.artifactId) throw new Error('Round one has no narrative artifact.');
	const firstChapterId = firstChapter.artifactId;

	const before = getEngine().readAllEvents().length;
	seam.onTurn = async (text: string) => {
		const path = askedTacticPath(text);
		if (path !== undefined) await workspaceOf(r.u).writeFile(path, JSON.stringify(row11Tactic));
	};
	try {
		const rerun = await press(r.u, 'rerunRejectedWork', {
			pwuId,
			rationale: 'Try the same verification again with a separate pipe check.'
		});
		expect(rerun.error, 'the first round’s ordinary D71 recovery actually ran').toBeUndefined();
	} finally {
		seam.onTurn = undefined;
	}
	const recoveryEvents = getEngine().readAllEvents().slice(before);
	const prior = recoveryEvents.find((event) => event.eventType === 'DecisionEffective');
	const recoveryTry = recoveryEvents.find((event) => {
		if (event.eventType !== 'ModelExchangeRecorded' || event.aggregateType !== 'MODEL_EXCHANGE') return false;
		const exchange = getObject(getEngine(), event.aggregateId);
		return exchange?.plane === 'EXECUTION' && exchange.subjectObjectId === pwuId && !isAssuranceStageExchange(exchange);
	});
	if (!recoveryTry) throw new Error('Round one recovery did not record a Verification executor try.');
	const recoveryTryId = recoveryTry.aggregateId;
	expect(prior?.payload, 'the earlier recovery recorded the earlier round under a native Decision').toMatchObject({
		selectedOption: 'RERUN_REJECTED_WORK',
		subjectObjectIds: expect.arrayContaining([pwuId, firstRound])
	});
	const tacticRef = stageEvidenceOf('tactic-record')[0]?.state.contentReference as
		{ readonly artifactId?: string; readonly stage?: { readonly round?: string } } | undefined;
	expect(tacticRef?.stage?.round, 'the tactic was recorded in the first round').toBe(firstRound);
	if (!prior || !tacticRef?.artifactId) throw new Error('Round one did not leave its Decision and tactic artifact.');
	const tacticId = tacticRef.artifactId;

	const coverageCriterion = policyOf(COVERAGE).criteria[0]!.id;
	const intentCriterion = policyOf(INTENT).criteria[0]!.id;
	const coverageReason = 'The pipe check still fails when the input arrives in chunks.';
	const intentReason = 'The instructions still describe file input alone.';
	seam.answer = (policyId) => {
		if (policyId === COVERAGE) return answerOf(COVERAGE, { 0: ['NOT_MET', coverageReason] }, coverageCriterion);
		if (policyId === INTENT) return answerOf(INTENT, { 0: ['NOT_MET', intentReason] }, intentCriterion);
		return answerOf(policyId);
	};
	try {
		const signedAgain = await press(r.u, 'recordAssurance', { pwuId });
		expect(signedAgain.error, 'the second sign-off rejects on the current declared criteria').toContain('did not conclude in this PWU');
	} finally {
		seam.answer = (policyId) => answerOf(policyId);
	}
	const verdicts = verdictsOf(pwuId, [COVERAGE, INTENT]);
	const roundId = verdicts[0]!.assessmentId;
	expect(roundId, 'the second rejection opened a different round').not.toBe(firstRound);
	expect(verdicts.map(({ state }) => state)).toEqual(['REJECTED', 'REJECTED']);
	const blockers: readonly Row11Blocker[] = [
		{ assessmentId: roundId, criterionId: coverageCriterion, rationale: coverageReason },
		{ assessmentId: verdicts[1]!.assessmentId, criterionId: intentCriterion, rationale: intentReason }
	];

	historianBoundSet();
	let currentChapterCites: readonly string[] = [];
	seam.review = (prompt) => {
		if (!prompt.includes(WRITER_PROMPT)) return undefined;
		const ids = recordIdsOf(prompt);
		currentChapterCites = [tacticId, roundId, recoveryTryId].filter((id) => ids.includes(id));
		return JSON.stringify({
			chapter: 2,
			covers: ids,
			statements: [{ text: row11ChapterText, cites: currentChapterCites }],
			openItems: [],
			knownOmissions: [],
			previousChapter: firstChapterId
		});
	};
	seam.historian = () => ({
		stdout: historianAnswer({
			recommendedControlAction: {
				action: 'REQUEST_HUMAN_DECISION',
				reason: 'The current findings need the sponsor to choose the next step.'
			}
		})
	});
	const pi = onPi({ diagnosis: DIAGNOSIS_NONE, stepBack: STEP_BACK });
	const second = await runAssuranceStage(pwuId, pi.deps);
	expect(currentChapterCites, 'the writer was given the prior tactic, current verdict and native recovery try')
		.toEqual([tacticId, roundId, recoveryTryId]);
	expect(partOf(second, 'narrative-chapter')?.status, 'round two recorded a chapter covering the prior tactic and new findings').toBe('recorded');
	expect(partOf(second, HISTORIAN_PART)?.status, 'the pause follows a recorded Historian request').toBe('recorded');
	expect(wayBackOffersOf(r.u, pwuId).sponsorDecides?.because).toBe('REQUEST_HUMAN_DECISION');
	const secondChapter = stageEvidenceOf('narrative-chapter').at(-1)?.state.contentReference as { artifactId?: string } | undefined;
	if (!secondChapter?.artifactId) throw new Error('Round two has no narrative artifact.');
	expect(secondChapter.artifactId).not.toBe(firstChapterId);

	return { r, pwuId, firstRound, roundId, blockers, tacticId, firstChapterId,
		secondChapterId: secondChapter.artifactId, priorDecisionId: prior.aggregateId, recoveryTryId };
}

async function row11Request<T>(
	r: Rejected,
	role: keyof typeof recoveryBrowser,
	resolve: (event: RequestEvent) => T | PromiseLike<T>,
	fields?: Row11Post
): Promise<T> {
	const url = new URL('https://localhost/undertakings/' + r.u.undertakingId + (fields ? '?/stopSponsorRecovery' : ''));
	const request = new Request(url, {
		...(fields ? { method: 'POST', body: new URLSearchParams({ ...fields }) } : {}),
		headers: { cookie: '__Host-jpwb-sponsor-session=' + recoveryBrowser[role] }
	});
	const event = {
		request,
		url,
		params: { id: r.u.undertakingId },
		locals: {},
		cookies: {
			get(name: string) {
				const entry = request.headers.get('cookie');
				const prefix = name + '=';
				return entry?.startsWith(prefix) ? entry.slice(prefix.length) : undefined;
			}
		}
	} as RequestEvent;
	let reply: { readonly value: T } | undefined;
	await resolveRecoveryRequest({
		event,
		resolve: async (resolved) => {
			const admission = role === 'sponsor'
				? { ok: true, session: { actor: recoverySponsor } }
				: { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' };
			expect(resolved.locals.sponsorSession, 'the production hook admitted the synthetic request as its own actor').toMatchObject(admission);
			reply = { value: await resolve(resolved) };
			return new Response(null, { status: 204 });
		}
	});
	if (reply === undefined) throw new Error('The request hook did not reach the Row 11 route.');
	return reply.value;
}

const loadRow11 = (r: Rejected, role: keyof typeof recoveryBrowser) =>
	row11Request(r, role, async (event) => (await unitLoad(event as never)) as Row11Load);

function stopRow11(r: Rejected, role: keyof typeof recoveryBrowser, fields: Row11Post): Promise<RecoveryResult> {
	return row11Request(r, role, async (event) => {
		const action = (unitPage as Record<string, ((event: never) => Promise<unknown>) | undefined>).stopSponsorRecovery;
		if (!action) return { data: { error: 'The Undertaking has no stopSponsorRecovery action.' } };
		return (await action(event as never)) as RecoveryResult;
	}, fields);
}

describe('L17c-7 Row 11 sponsor escalation on the Undertaking route', () => {
	it('red first Row 11 gives only the admitted sponsor the six-part escalation for the current round', async () => {
		const { r, pwuId, firstRound, roundId, blockers, tacticId, firstChapterId, secondChapterId, priorDecisionId, recoveryTryId } = await row11Fixture();
		// An effective choice alone establishes neither a native reset nor a replacement.
		const choiceOnlyStart = getEngine().readAllEvents().length;
		const choiceOnly = await row11Request(r, 'sponsor', (event) => {
			const admission = event.locals.sponsorSession;
			if (!admission?.ok) throw new Error('The sponsor fixture was not admitted.');
			return (['RERUN_REJECTED_WORK', 'REPLACE_REACHED_WORK'] as const).map((selectedOption) => {
				const decisionId = mintUiId('dec');
				const subjectObjectIds = selectedOption === 'REPLACE_REACHED_WORK' ?
					[pwuId, roundId, r.ids.source] : [pwuId, roundId];
				const subjectSemanticVersions = Object.fromEntries(subjectObjectIds.map((id) =>
					[id, getEngine().loadObject(id)!.semanticVersion]));
				const rationale = 'A recorded recovery choice whose effects were never applied.';
				const result = admission.session.dispatchBatch([
					{
						commandType: 'ProposeDecision', targetAggregateType: 'DECISION', targetAggregateId: decisionId,
						payload: { decisionType: 'REPLAN', selectedOption, subjectObjectIds, rationale, authority: admission.session.actor }
					},
					{
						commandType: 'ApproveDecision', targetAggregateType: 'DECISION', targetAggregateId: decisionId,
						payload: { selectedOption, subjectSemanticVersions, rationale, consideredEvidenceIds: [], consideredObservationIds: [] }
					}
				], getEngine().readAllEvents().length);
				expect(result.ok, JSON.stringify(result)).toBe(true);
				return decisionId;
			});
		});
		expect(getEngine().readAllEvents().slice(choiceOnlyStart).map(({ eventType, aggregateId }) =>
			[eventType, aggregateId])).toEqual(choiceOnly.flatMap((id) =>
			[['DecisionProposed', id], ['DecisionEffective', id]]));

		const before = getEngine().readAllEvents().length;
		const ordinary = await loadRow11(r, 'ordinary');
		expect(ordinary.sponsorDecidesByPwu?.[pwuId]?.because, 'the ordinary lane still reads its pause').toBe('REQUEST_HUMAN_DECISION');
		expect(ordinary.sponsorEscalationByPwu?.[pwuId], 'the ordinary lane does not receive the sponsor package').toBeUndefined();
		expect(ordinary.rejectedRerunByPwu?.[pwuId]).toBeUndefined();
		expect(ordinary.sendBackByPwu?.[pwuId]).toBeUndefined();

		const sponsor = await loadRow11(r, 'sponsor');
		const escalation = sponsor.sponsorEscalationByPwu?.[pwuId];
		expect(escalation, 'Row 11 sponsor load must include the six-part escalation for its actual rejected unit').toBeDefined();
		if (!escalation) throw new Error('The sponsor escalation package is missing.');
		expect.soft(Object.keys(sponsor.sponsorEscalationByPwu ?? {}), 'only the paused unit receives a package').toEqual([pwuId]);
		expect.soft(escalation.roundId, 'the load names the current rejection round').toBe(roundId);
		expect.soft(escalation.objective, 'the package carries the exact Undertaking objective').toBe(row11Objective);

		const currentUnits = listPwus(getEngine(), r.u.undertakingId)
			.filter((unit) => unit.state.workLifecycleState !== 'SUPERSEDED')
			.map((unit) => ({
				id: unit.id,
				title: unit.state.title,
				workLifecycleState: unit.state.workLifecycleState,
				executionState: unit.state.executionState,
				assuranceState: unit.state.assuranceState
			}));
		expect.soft(escalation.currentUnits.map(({ id }) => id).sort(), 'the package includes every current unit once').toEqual(currentUnits.map(({ id }) => id).sort());
		expect.soft(escalation.currentUnits, 'each current unit carries all three recorded states').toEqual(expect.arrayContaining(currentUnits.map((unit) => expect.objectContaining(unit))));
		expect.soft(escalation.blockers, 'the blockers are exactly the two current rejecting criteria and their rationales').toHaveLength(blockers.length);
		expect.soft(escalation.blockers, 'each failed criterion binds to its current rejecting verdict').toEqual(expect.arrayContaining(blockers.map((blocker) => expect.objectContaining(blocker))));

		expect.soft(escalation.narrative, 'narrative memory carries the earlier chapter and the current cited chapter').toEqual(expect.arrayContaining([
			expect.objectContaining({ artifactId: firstChapterId, roundId: firstRound }),
			expect.objectContaining({
				artifactId: secondChapterId,
				roundId,
				statements: expect.arrayContaining([{ text: row11ChapterText, cites: [tacticId, roundId, recoveryTryId] }])
			})
		]));
		expect.soft(escalation.tactics, 'the tactic content comes from its original round and artifact').toEqual(expect.arrayContaining([
			expect.objectContaining({ artifactId: tacticId, roundId: firstRound, record: row11Tactic })
		]));
		expect.soft(escalation.priorRecoveries, 'only the earlier Decision with a native recovery effect belongs to the completed history').toEqual([
			{ decisionId: priorDecisionId, roundId: firstRound, selectedOption: 'RERUN_REJECTED_WORK' }
		]);
		expect.soft(escalation.evidence, 'the sponsor receives the native recovery try as an ID only')
			.toEqual(expect.arrayContaining([{ id: tacticId }, { id: roundId }, { id: recoveryTryId }]));

		const eligible = sendBackOffer(getEngine(), pwuId);
		if ('refusedBecause' in eligible) throw new Error(eligible.refusedBecause);
		expect.soft(escalation.options.rerunInPlace, 'the sponsor can choose D71 for this unit').toBe(true);
		expect.soft(escalation.options.candidates.map(({ id, title }) => ({ id, title })).sort((a, b) => a.id.localeCompare(b.id)),
			'the D72 candidates are exactly the native eligible targets').toEqual(eligible.candidates.map(({ id, title }) => ({ id, title })).sort((a, b) => a.id.localeCompare(b.id)));
		expect.soft(escalation.options.stop, 'the package offers Stop alongside the eligible ways back').toBe(true);
		expect(getEngine().readAllEvents()).toHaveLength(before);
	});

	it('red first Row 11 resolves only cited native work products belonging to this Undertaking', async () => {
		const { r, pwuId, roundId, tacticId } = await row11Fixture();
		const other = await instantiated(TYPES());
		expect(other.undertakingId).not.toBe(r.u.undertakingId);
		await acceptAll(other, ['Specification', 'Source']);

		const products = listByType(getEngine(), 'ARTIFACT').filter((row) => row.state.artifactType === 'work-product');
		const source = products.find((row) => row.state.producingPwuId === r.ids.source);
		const foreignSource = products.find((row) => row.state.producingPwuId === other.unitOf('Source').id);
		const uncited = products.find((row) => row.state.producingPwuId === r.ids.tests);
		if (!source || !foreignSource || !uncited) throw new Error('The fixture must record all three native work products.');
		const foreignTry = listByType(getEngine(), 'MODEL_EXCHANGE').find((row) =>
			row.state.plane === 'EXECUTION' && row.state.subjectObjectId === other.unitOf('Source').id
		);
		if (!foreignTry) throw new Error('The other Undertaking must also record a native source executor try.');

		// Seed a retained synthetic chapter to exercise the evidence reader independently of the writer's citation gate.
		const ownCites = [source.id, tacticId, roundId];
		const mixedCites = [source.id, foreignSource.id, foreignTry.id];
		const allowedStatement = 'The recorded source work product is cited within this Undertaking.';
		const mixedStatement = 'The fixture also names records from a different Undertaking.';
		const chapter = await recordStagePart(
			{ store: getArtifactStore(), tenantPrefix: 'tnt-local', newId: mintUiId, now: () => '2026-11-16T12:00:00.000Z', runSteps: runStepsHere },
			{
				part: 'narrative-chapter',
				roundId,
				undertakingId: r.u.undertakingId,
				unitId: pwuId,
				status: 'recorded',
				bytes: JSON.stringify({ statements: [
					{ text: allowedStatement, cites: ownCites },
					{ text: mixedStatement, cites: mixedCites }
				] }),
				producedBy: { actorId: 'model:fixture-row11-chapter', actorType: 'AGENT', displayName: 'Fixture narrative writer' },
				limitations: []
			}
		);
		if ('refusedBecause' in chapter) throw new Error('The synthetic retained chapter was refused: ' + chapter.refusedBecause);
		const parts = await stagePartsForTurn(getEngine(), getArtifactStore(), r.u.undertakingId, roundId);
		expect(parts.chapters.find(({ id }) => id === chapter.artifactId)?.statements).toEqual([
			{ text: allowedStatement, cites: ownCites },
			{ text: mixedStatement, cites: mixedCites }
		]);

		const before = getEngine().readAllEvents().length;
		const ordinary = await loadRow11(r, 'ordinary');
		expect(ordinary.sponsorEscalationByPwu?.[pwuId]).toBeUndefined();
		const sponsor = await loadRow11(r, 'sponsor');
		const escalation = sponsor.sponsorEscalationByPwu?.[pwuId];
		if (!escalation) throw new Error('The sponsor evidence list is missing.');
		const { evidence } = escalation;
		expect.soft(escalation.narrative.find(({ artifactId }) => artifactId === chapter.artifactId)?.statements,
			'the chapter presents only the statement supported by scoped citations'
		).toEqual([{ text: allowedStatement, cites: ownCites }]);
		expect.soft(evidence).toContainEqual({ id: source.id });
		expect.soft(evidence).toEqual(expect.arrayContaining([{ id: tacticId }, { id: roundId }]));
		const evidenceIds = evidence.map(({ id }) => id);
		expect.soft(evidenceIds).not.toContain(foreignSource.id);
		expect.soft(evidenceIds).not.toContain(foreignTry.id);
		expect.soft(evidenceIds).not.toContain(uncited.id);
		expect(getEngine().readAllEvents()).toHaveLength(before);
	});

	it('red first Row 11 Stop records only the sponsor’s native Decision on the current round', async () => {
		const { r, pwuId, firstRound, roundId } = await row11Fixture();
		const rationale = 'Stop after the unresolved pipe failure.\nKeep this paused record for inspection.';
		const fields = { pwuId, roundId, rationale };
		const before = getEngine().readAllEvents().length;
		const turns = seam.turns.length;
		const historianCalls = seam.historianCalls.length;
		const beforeAxes = axesOf(pwuId);
		const beforeUndertaking = getEngine().loadObject(r.u.undertakingId)?.revision;

		expect((await stopRow11(r, 'ordinary', fields)).data?.error, 'the ordinary actor cannot record a sponsor Stop').toBeTruthy();
		expect(getEngine().readAllEvents()).toHaveLength(before);
		expect((await stopRow11(r, 'sponsor', { ...fields, roundId: firstRound })).data?.error, 'the former round cannot authorize a Stop now').toBeTruthy();
		expect(getEngine().readAllEvents()).toHaveLength(before);

		const reply = await stopRow11(r, 'sponsor', fields);
		expect(reply.data?.error, 'Row 11 must record Stop through the admitted sponsor’s real Undertaking action').toBeUndefined();
		const events = getEngine().readAllEvents().slice(before);
		const proposals = events.filter((e) => e.eventType === 'DecisionProposed');
		expect(proposals, 'Stop proposes exactly one native Decision').toHaveLength(1);
		const decisionId = proposals[0]!.aggregateId;
		expect(reply).toMatchObject({ sponsorStop: { pwuId, decisionId } });
		const subjects = expect.arrayContaining([pwuId, roundId]);
		expect(proposals[0]).toMatchObject({
			actor: recoverySponsor,
			payload: { authority: recoverySponsor, selectedOption: 'STOP_RUN', subjectObjectIds: subjects }
		});
		expect(events.find((e) => e.eventType === 'DecisionEffective' && e.aggregateId === decisionId)).toMatchObject({
			actor: recoverySponsor,
			payload: { decisionId, selectedOption: 'STOP_RUN', subjectObjectIds: subjects }
		});
		const decision = getObject(getEngine(), decisionId);
		expect(decision).toMatchObject({ status: 'EFFECTIVE', authority: recoverySponsor, selectedOption: 'STOP_RUN', subjectObjectIds: subjects });
		expect(String(decision?.rationale ?? '').split('\n\n')[0], 'the native Decision keeps the sponsor’s rationale verbatim').toBe(rationale);
		expect(new Set(events.map((e) => e.aggregateId)), 'Stop writes only the native Decision aggregate').toEqual(new Set([decisionId]));
		expect(axesOf(pwuId), 'Stop leaves the paused work’s three axes unchanged').toEqual(beforeAxes);
		expect(getEngine().loadObject(r.u.undertakingId)?.revision, 'Stop introduces no Undertaking lifecycle transition').toBe(beforeUndertaking);
		expect(seam.turns.length, 'Stop starts no rework').toBe(turns);
		expect(seam.historianCalls.length, 'Stop starts no further assurance role').toBe(historianCalls);

		const repeated = await stopRow11(r, 'sponsor', fields);
		expect(repeated.data?.error, 'submitting the same Stop returns the existing Decision').toBeUndefined();
		expect(getEngine().readAllEvents()).toHaveLength(before + events.length);
		const later = await loadRow11(r, 'sponsor');
		expect(later.sponsorEscalationByPwu?.[pwuId],
			'a later session sees the recorded Stop and the currently lawful recovery').toMatchObject({
			stoppedDecisionId: decisionId, options: { rerunInPlace: true }
		});
	});
});
// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79, amended 2026-12-19 (`REG-D-240` (5); `REG-F-754`; the lead's rulings 183 and 194) — THE
// WORKHORSE CASE: on a round whose way back is the person's choice (`PERSON_CHOOSES`), the admitted sponsor is shown the escalation package and takes
// the person's choice as the sponsor's own Decision, on that round alone, as in the sponsor's three cases. The ordinary session's acts there are as before.
async function personChoiceRound() {
	const r = await verificationRejected();
	await pressWithHistorian(r, null);
	const pwuId = r.ids.verification;
	const page = unitLoad({ params: { id: r.u.undertakingId } } as never) as unknown as {
		readonly wayBackKindByPwu: Readonly<Record<string, string>>;
	};
	expect(page.wayBackKindByPwu[pwuId], 'the fixture’s round is the person’s choice').toBe('PERSON_CHOOSES');
	return { r, pwuId, roundId: r.verdicts[0]!.assessmentId };
}

/**
 * ⭐ L17c-7 — a round that offers no re-run in place: `TYPES()` with Verification a unit composed of others that the operator runs (its work HUMAN),
 * over one leaf a model works, Check, accepted before it; Verification's declared reviews judge the work below it (`REG-D-111` (2)). D71 re-runs only
 * the work of a unit a model works (`rejectedRerunOffer`), so a round on Verification offers no re-run in place.
 */
const COMPOSITE_VERIFICATION = (): readonly FixtureType[] => [
	...TYPES().map((t) =>
		t.name === 'Verification' ? { name: 'Verification', children: ['Check'], policies: [COVERAGE, INTENT], kind: 'REQUIREMENT_DEFINITION' } : t
	),
	{ name: 'Check', inputs: ['build'], outputs: ['verdict'], model: true }
];

describe('L17c-7 (D79; the lead’s rulings 183 and 194) the sponsor’s acts on the person’s choice', () => {
	it('red first the admitted sponsor alone is shown the six-part escalation on the person’s choice, its options the round’s', async () => {
		const { r, pwuId, roundId } = await personChoiceRound();
		const before = getEngine().readAllEvents().length;
		const ordinary = await loadRow11(r, 'ordinary');
		expect.soft(ordinary.sponsorEscalationByPwu?.[pwuId], 'the ordinary viewer receives the sponsor’s package').toBeUndefined();
		expect.soft(ordinary.sponsorDecidesByPwu?.[pwuId], 'the person’s choice is read as one of the sponsor’s cases').toBeUndefined();
		expect.soft(ordinary.rejectedRerunByPwu?.[pwuId], 'the ordinary re-run is not offered on the person’s choice').toBeDefined();
		expect.soft(ordinary.sendBackByPwu?.[pwuId], 'the ordinary send-back is not offered on the person’s choice').toBeDefined();

		const sponsor = await loadRow11(r, 'sponsor');
		const escalation = sponsor.sponsorEscalationByPwu?.[pwuId];
		expect(escalation, 'the admitted sponsor is not shown the escalation package on the person’s choice').toBeDefined();
		if (!escalation) throw new Error('The sponsor escalation package is missing.');
		expect.soft(Object.keys(sponsor.sponsorEscalationByPwu ?? {}), 'only the rejected unit receives a package').toEqual([pwuId]);
		expect.soft(sponsor.sponsorDecidesByPwu?.[pwuId], 'the person’s choice is read as one of the sponsor’s cases').toBeUndefined();
		expect.soft(escalation.roundId, 'the package names another round').toBe(roundId);
		expect.soft(escalation.objective, 'the objective is not the Undertaking’s').toBe(String(getObject(getEngine(), r.u.undertakingId)?.objective ?? ''));
		const current = listPwus(getEngine(), r.u.undertakingId).filter((unit) => unit.state.workLifecycleState !== 'SUPERSEDED');
		expect.soft(escalation.currentUnits.map(({ id }) => id).sort(), 'the current state is not every current unit').toEqual(current.map(({ id }) => id).sort());
		const blockers = rejectingCriteriaOf(getEngine(), pwuId);
		expect.soft(blockers.length, 'the fixture’s round has no failed criterion').toBeGreaterThan(0);
		expect.soft(escalation.blockers, 'what blocks it is not the round’s failed criteria').toEqual(blockers);
		expect.soft(escalation.narrative.map((chapter) => chapter.roundId), 'the narrative memory lacks the round’s chapter').toContain(roundId);
		expect.soft([Array.isArray(escalation.tactics), escalation.priorRecoveries], 'the tactics tried are not listed, or a way back is shown as taken').toEqual([true, []]);
		expect.soft(escalation.evidence.map(({ id }) => id), 'the evidence lacks the round’s rejecting verdict').toContain(roundId);
		const eligible = sendBackOffer(getEngine(), pwuId);
		if ('refusedBecause' in eligible) throw new Error(eligible.refusedBecause);
		expect.soft(escalation.options, 'the options are not the round’s: the re-run in place, each candidate, and Stop').toEqual({
			rerunInPlace: true,
			candidates: eligible.candidates,
			stop: true
		});
		expect(getEngine().readAllEvents(), 'showing the package recorded something').toHaveLength(before);
	});

	it('red first the sponsor’s send-back on the person’s choice is the sponsor’s own Decision, on that round alone', async () => {
		const { r, pwuId, roundId } = await personChoiceRound();
		const targetId = r.ids.tests;
		const verdicts = r.verdicts.map((v) => v.assessmentId);
		const stageRecords = roundStageRecordIdsOf(getEngine(), roundId);
		const subjectVersions = recoverySubjectVersions();
		const rationale = 'The person’s choice: a new Tests unit.\nKeep the accepted Source unit.';
		const fields = { pwuId, targetId, roundId, rationale };
		const before = getEngine().readAllEvents();
		const stale = await authenticatedRecovery(r, 'sendWorkBack', { ...fields, roundId: verdicts[1]! }, 'sponsor');
		expect(stale.data?.error, 'the sponsor’s send-back was taken on another round').toContain('sponsor pause does not match');
		expect(getEngine().readAllEvents()).toEqual(before);

		const reply = await authenticatedRecovery(r, 'sendWorkBack', fields, 'sponsor');
		expect(reply.advanced, reply.data?.error ?? 'the sponsor’s send-back must run on the person’s choice').toBe('work-sent-back');
		const events = getEngine().readAllEvents().slice(before.length);
		const reached = events.filter((e) => e.eventType === 'PwuSuperseded').map((e) => e.aggregateId).filter((id) => id !== pwuId);
		expect(reached, 'the unit the sponsor chose was not sent back').toContain(targetId);
		expectSponsorRecoveryDecision(
			events, 'REPLACE_REACHED_WORK', [pwuId, ...verdicts, ...stageRecords, ...reached], subjectVersions, rationale, 'REG-D-166 (1)'
		);
	});

	it('red first the sponsor’s re-run in place on the person’s choice is the sponsor’s own Decision, on that round alone (the lead’s ruling 194)', async () => {
		const { r, pwuId, roundId } = await personChoiceRound();
		const planA = listByType(getEngine(), 'EXECUTION_PLAN').find((p) => p.state.workUnitId === pwuId && p.state.status === 'ACTIVE')?.id;
		if (!planA) throw new Error('The fixture has no active plan for the rejected unit.');
		const completion = getEngine().readAllEvents().filter((e) => e.aggregateId === planA && e.eventType === 'ExecutionStepSucceeded').at(-1);
		const workProductId = (completion?.payload as { outputArtifactIds?: string[] } | undefined)?.outputArtifactIds?.[0];
		if (!workProductId) throw new Error('The fixture has no reviewed work product.');
		const verdicts = r.verdicts.map((v) => v.assessmentId);
		const subjectVersions = recoverySubjectVersions();
		const rationale = 'The person’s choice: keep this Verification unit.\nRe-run its work against the recorded findings.';
		const fields = { pwuId, roundId, rationale };
		const before = getEngine().readAllEvents();
		const turns = seam.turns.length;
		const stale = await authenticatedRecovery(r, 'rerunRejectedWork', { ...fields, roundId: verdicts[1]! }, 'sponsor');
		expect(stale.data?.error, 'the sponsor’s re-run was taken on another round').toContain('sponsor pause does not match');
		expect(getEngine().readAllEvents()).toEqual(before);
		expect(seam.turns.length).toBe(turns);

		seam.onTurn = writesItsTacticRecord(r.u);
		const reply = await authenticatedRecovery(r, 'rerunRejectedWork', fields, 'sponsor');
		expect(reply.advanced, reply.data?.error ?? 'the sponsor’s re-run must run on the person’s choice').toBe('rejected-work-rerun');
		const events = getEngine().readAllEvents().slice(before.length);
		expectSponsorRecoveryDecision(events, 'RERUN_REJECTED_WORK', [pwuId, planA, workProductId, ...verdicts], subjectVersions, rationale, 'REG-D-163 (2)');
		expect(seam.turns.length, 'the re-run did not send its one turn').toBe(turns + 1);
	});

	it('red first Stop on the person’s choice records the sponsor’s REJECTION, STOP_RUN, naming the unit and the round, and moves nothing', async () => {
		const { r, pwuId, roundId } = await personChoiceRound();
		const rationale = 'Stop here: the person’s choice is to end the run.';
		const fields = { pwuId, roundId, rationale };
		const before = getEngine().readAllEvents().length;
		const beforeAxes = axesOf(pwuId);
		expect((await stopRow11(r, 'ordinary', fields)).data?.error, 'the ordinary actor recorded the sponsor’s Stop').toBeTruthy();
		expect((await stopRow11(r, 'sponsor', { ...fields, roundId: r.verdicts[1]!.assessmentId })).data?.error, 'Stop was taken on another round')
			.toContain('sponsor pause does not match');
		expect(getEngine().readAllEvents()).toHaveLength(before);

		const reply = await stopRow11(r, 'sponsor', fields);
		expect(reply.data?.error, 'the sponsor’s Stop must be recorded on the person’s choice').toBeUndefined();
		const events = getEngine().readAllEvents().slice(before);
		const proposals = events.filter((e) => e.eventType === 'DecisionProposed');
		expect(proposals, 'Stop proposes exactly one Decision').toHaveLength(1);
		const decisionId = proposals[0]!.aggregateId;
		expect(getObject(getEngine(), decisionId), 'Stop is not the sponsor’s effective REJECTION, STOP_RUN, naming the unit and the round').toMatchObject({
			status: 'EFFECTIVE',
			decisionType: 'REJECTION',
			selectedOption: 'STOP_RUN',
			authority: recoverySponsor,
			subjectObjectIds: [pwuId, roundId]
		});
		expect(new Set(events.map((e) => e.aggregateId)), 'Stop wrote more than its Decision').toEqual(new Set([decisionId]));
		expect(axesOf(pwuId), 'Stop moved the unit').toEqual(beforeAxes);
	});

	// ⭑ A CONTROL (the lead's rulings 202 and 204): it holds on the code at its parent by design, so it is shown able to fail by a mutant of the code it
	// guards — the ordinary session given the sponsor's round check in `sendWorkBack` and in `rerunRejectedWork` — named before the package runs.
	it('the ordinary session’s send-back and re-run on the person’s choice are as before (a control)', async () => {
		const s = await personChoiceRound();
		const sent = await press(s.r.u, 'sendWorkBack', { pwuId: s.pwuId, targetId: s.r.ids.source, rationale: TYPED });
		expect(sent.advanced, sent.error ?? 'the ordinary send-back on the person’s choice was refused').toBe('work-sent-back');
		const n = await personChoiceRound();
		seam.onTurn = writesItsTacticRecord(n.r.u);
		const rerun = await press(n.r.u, 'rerunRejectedWork', { pwuId: n.pwuId, rationale: 'Re-run it with the findings.' });
		expect(rerun.advanced, rerun.error ?? 'the ordinary re-run on the person’s choice was refused').toBe('rejected-work-rerun');
	});

	// ⭐ RED FIRST at `aa8e9feba`, whose page reads no session, takes the send-back and has no Stop; and shown able to fail by `personDecides` made true
	// of every round, named before the package runs: on a round whose way back the round's rule chooses, the sponsor is shown no package and each of the
	// sponsor's acts is refused.
	it('red first the sponsor’s acts on a round whose way back the round’s rule chooses, the send-back or the re-run in place, are refused, nothing recorded', async () => {
		for (const kind of ['SEND_BACK', 'RERUN_IN_PLACE'] as const) {
			const r = await verificationRejected();
			await pressWithHistorian(r, kind === 'SEND_BACK' ? r.ids.source : r.ids.verification);
			const pwuId = r.ids.verification;
			const roundId = r.verdicts[0]!.assessmentId;
			const page = unitLoad({ params: { id: r.u.undertakingId } } as never) as unknown as { readonly wayBackKindByPwu: Readonly<Record<string, string>> };
			expect(page.wayBackKindByPwu[pwuId], 'the fixture’s round is the rule’s way back').toBe(kind);
			expect((await loadRow11(r, 'sponsor')).sponsorEscalationByPwu?.[pwuId], `${kind}: the sponsor was shown the package on the rule’s way back`).toBeUndefined();
			const before = getEngine().readAllEvents();
			const turns = seam.turns.length;
			const rationale = 'The sponsor’s words on the rule’s way back.';
			const rerun = await authenticatedRecovery(r, 'rerunRejectedWork', { pwuId, roundId, rationale }, 'sponsor');
			expect(rerun.data?.error, `${kind}: the sponsor’s re-run was taken on the rule’s way back`).toContain('sponsor pause does not match');
			const sent = await authenticatedRecovery(r, 'sendWorkBack', { pwuId, targetId: r.ids.source, roundId, rationale }, 'sponsor');
			expect(sent.data?.error, `${kind}: the sponsor’s send-back was taken on the rule’s way back`).toContain('sponsor pause does not match');
			expect((await stopRow11(r, 'sponsor', { pwuId, roundId, rationale })).data?.error, `${kind}: the sponsor’s Stop was taken on the rule’s way back`)
				.toContain('sponsor pause does not match');
			expect(getEngine().readAllEvents()).toEqual(before);
			expect(seam.turns.length).toBe(turns);
		}
	});

	// ⭑ A CONTROL (the lead's rulings 202 and 204), shown able to fail by the send-back's check of its target among the offer's candidates made false
	// (`sendWorkBack`), named before the package runs: the sponsor's form posts the same act, which refuses a unit the round does not offer before it
	// reads the round.
	it('the sponsor’s send-back to a unit the round does not offer is refused, on the sponsor’s case and on the person’s choice, nothing recorded (a control)', async () => {
		for (const pause of ['SPONSOR_DECIDES', 'PERSON_CHOOSES'] as const) {
			const r = await verificationRejected();
			if (pause === 'SPONSOR_DECIDES') await requireSponsorRecoveryPause(r);
			else await pressWithHistorian(r, null);
			const fields = { pwuId: r.ids.verification, targetId: r.ids.docs, roundId: r.verdicts[0]!.assessmentId, rationale: 'Send it to Docs.' };
			const before = getEngine().readAllEvents();
			const reply = await authenticatedRecovery(r, 'sendWorkBack', fields, 'sponsor');
			expect(reply.data?.error, `${pause}: the sponsor’s send-back to a unit the round does not offer`).toContain(
				`Sending the work back refused: ${r.ids.docs} is not among the units whose work this unit’s work used`
			);
			expect(getEngine().readAllEvents(), `${pause}: the refused send-back recorded something`).toEqual(before);
		}
	});

	it('red first on the person’s choice whose round offers no re-run in place, the package offers none and the sponsor’s re-run is refused, nothing recorded', async () => {
		const r = await verificationRejected(COMPOSITE_VERIFICATION(), ['Check']);
		await pressWithHistorian(r, null);
		const pwuId = r.ids.verification;
		const roundId = r.verdicts[0]!.assessmentId;
		const page = unitLoad({ params: { id: r.u.undertakingId } } as never) as unknown as { readonly wayBackKindByPwu: Readonly<Record<string, string>> };
		expect(page.wayBackKindByPwu[pwuId], 'the fixture’s round is the person’s choice').toBe('PERSON_CHOOSES');
		const escalation = (await loadRow11(r, 'sponsor')).sponsorEscalationByPwu?.[pwuId];
		expect(escalation?.options.rerunInPlace, 'the package offers a re-run in place the round does not offer').toBe(false);
		const before = getEngine().readAllEvents();
		const turns = seam.turns.length;
		const reply = await authenticatedRecovery(r, 'rerunRejectedWork', { pwuId, roundId, rationale: 'Re-run it.' }, 'sponsor');
		expect(reply.data?.error, 'the sponsor’s re-run where the round offers none').toContain('its type does not say a model does its work');
		expect(getEngine().readAllEvents()).toEqual(before);
		expect(seam.turns.length).toBe(turns);
	});

	// ⭐ RED FIRST at `aa8e9feba`, whose load gives no package; its refusal's half held there, and is shown able to fail by the re-run's offer check made
	// false (`rerunRejectedWork`), named before the package runs.
	it('red first on the sponsor’s case whose round offers no re-run in place, the package offers none and the sponsor’s re-run is refused, nothing recorded', async () => {
		const r = await verificationRejected(COMPOSITE_VERIFICATION(), ['Check']);
		await requireSponsorRecoveryPause(r);
		const pwuId = r.ids.verification;
		const escalation = (await loadRow11(r, 'sponsor')).sponsorEscalationByPwu?.[pwuId];
		expect(escalation?.options.rerunInPlace, 'the package offers a re-run in place the round does not offer').toBe(false);
		const before = getEngine().readAllEvents();
		const turns = seam.turns.length;
		const reply = await authenticatedRecovery(r, 'rerunRejectedWork', { pwuId, roundId: r.verdicts[0]!.assessmentId, rationale: 'Re-run it.' }, 'sponsor');
		expect(reply.data?.error, 'the sponsor’s re-run where the round offers none').toContain('its type does not say a model does its work');
		expect(getEngine().readAllEvents()).toEqual(before);
		expect(seam.turns.length).toBe(turns);
	});
});


/** Close the writing engine, then read only the synthetic record store through a new SQLite connection. */
async function withReopenedRecoveryRecord<T>(
	enact: () => Promise<T>,
	check: (reopened: SqliteStorageAdapter, expected: T) => void
) {
	const directory = mkdtempSync(join(TMP, 'sponsor-recovery-record-'));
	const filename = join(directory, 'workbench.sqlite');
	durableRecoveryStore.nextFile = filename;
	let writerNeedsClose = true;

	try {
		resetEngine('reference');
		expect(durableRecoveryStore.nextFile).toBeUndefined();
		expect(existsSync(filename), 'the writing workbench opened the synthetic file').toBe(true);
		expect(getEngine().admitStipulatedAnswers).toBe(false);
		const expected = await enact();
		const eventCount = getEngine().readAllEvents().length;

		// In this test-only fixture reset closes the prior engine and supplies a fresh in-memory one.
		// It does not open the SQLite file a second time or change its governed records.
		resetEngine('bare');
		writerNeedsClose = false;

		const reopened = new SqliteStorageAdapter({ filename });
		try {
			expect(reopened.readAllEvents()).toHaveLength(eventCount);
			check(reopened, expected);
		} finally {
			reopened.close();
		}
	} finally {
		durableRecoveryStore.nextFile = undefined;
		if (writerNeedsClose) resetEngine('bare');
	}
}

function reopenedSponsorRecoveryDecision(
	reopened: SqliteStorageAdapter,
	before: number,
	option: 'RERUN_REJECTED_WORK' | 'REPLACE_REACHED_WORK',
	subjectVersions: ReadonlyMap<string, number>,
	requiredSubjects: string[],
	rationale: string
) {
	const events = reopened.readAllEvents().slice(before);
	const proposals = events.filter((event) => event.eventType === 'DecisionProposed');
	expect(proposals).toHaveLength(1);
	const proposal = proposals[0]!;
	const decisionId = proposal.aggregateId;
	const subjects = (proposal.payload as { subjectObjectIds: string[] }).subjectObjectIds;
	const pinned = Object.fromEntries(subjects.map((id) => [id, subjectVersions.get(id)]));
	expect(subjects).toEqual(expect.arrayContaining(requiredSubjects));
	for (const version of Object.values(pinned)) expect(version).toBeDefined();

	const effective = events.find(
		(event) => event.eventType === 'DecisionEffective' && event.aggregateId === decisionId
	);
	expect(proposal).toMatchObject({
		actor: recoverySponsor,
		payload: { authority: recoverySponsor, decisionType: 'REPLAN', selectedOption: option }
	});
	expect(effective).toMatchObject({
		actor: recoverySponsor,
		payload: { decisionId, decisionType: 'REPLAN', selectedOption: option, subjectSemanticVersions: pinned }
	});
	expect(proposal.commandId).toBeTruthy();
	expect(effective?.commandId).toBeTruthy();
	expect(effective?.commandId).not.toBe(proposal.commandId);

	const decision = reopened.loadObject(decisionId)?.state as Record<string, unknown> | undefined;
	expect(decision).toMatchObject({
		status: 'EFFECTIVE',
		decisionType: 'REPLAN',
		authority: recoverySponsor,
		createdBy: recoverySponsor,
		updatedBy: recoverySponsor,
		selectedOption: option,
		subjectObjectIds: subjects,
		subjectSemanticVersions: pinned
	});
	expect(String(decision?.rationale ?? '').split('\n\n')[0]).toBe(rationale);
	return { events, decisionId, effective };
}

describe('L17c-7 authenticated recovery reopens the governed SQLite records', () => {
	it('reopens the D71 sponsor Decision and the linked in-place execution', async () => {
		await withReopenedRecoveryRecord(
			async () => {
				const recovery = await verificationRejected();
				await requireSponsorRecoveryPause(recovery);
				const pwuId = recovery.ids.verification;
				const plan = listByType(getEngine(), 'EXECUTION_PLAN')
					.find(({ state }) => state.workUnitId === pwuId && state.status === 'ACTIVE');
				expect(plan, 'the rejected unit has its original active plan').toBeDefined();
				const roundId = recovery.verdicts[0]!.assessmentId;
				const rationale = 'Re-run Verification against the recorded findings.';
				const subjectVersions = recoverySubjectVersions();
				const before = getEngine().readAllEvents().length;
				seam.onTurn = writesItsTacticRecord(recovery.u);
				const reply = await authenticatedRecovery(recovery, 'rerunRejectedWork', { pwuId, roundId, rationale }, 'sponsor');
				expect(reply.advanced, reply.data?.error).toBe('rejected-work-rerun');
				return { pwuId, roundId, planId: plan!.id, rationale, subjectVersions, before };
			},
			(reopened, expected) => {
				const { pwuId, roundId, planId, rationale, subjectVersions, before } = expected;
				const { events, decisionId, effective } = reopenedSponsorRecoveryDecision(
					reopened, before, 'RERUN_REJECTED_WORK', subjectVersions, [pwuId, roundId, planId], rationale
				);
				const startAgain = events.find(
					(event) => event.eventType === 'PwuStateChanged' && event.aggregateId === pwuId &&
						(event.payload as { newState?: string }).newState === 'PLANNED'
				);
				expect(startAgain).toMatchObject({
					actor: recoverySponsor,
					payload: {
						previousState: 'UNDER_ASSURANCE',
						newState: 'PLANNED',
						supportingObjectIds: expect.arrayContaining([decisionId, roundId])
					}
				});
				expect(startAgain?.commandId).toBeTruthy();
				expect(events.indexOf(startAgain!)).toBeGreaterThan(events.indexOf(effective!));

				const superseded = events.find(
					(event) => event.eventType === 'ExecutionPlanSuperseded' && event.aggregateId === planId
				);
				expect(superseded).toMatchObject({ actor: recoverySponsor });
				const newPlanId = (superseded?.payload as { supersedingExecutionPlanId?: string } | undefined)?.supersedingExecutionPlanId;
				expect(newPlanId).toBeTruthy();
				expect(newPlanId).not.toBe(planId);
				expect(reopened.loadObject(planId)?.state).toMatchObject({ status: 'SUPERSEDED' });
				expect(reopened.loadObject(newPlanId!)?.state).toMatchObject({ workUnitId: pwuId, status: 'ACTIVE' });
				expect(events.some((event) => event.eventType === 'ExecutionStepStarted' && event.aggregateId === newPlanId)).toBe(true);
				expect(reopened.loadObject(pwuId)?.state).toMatchObject({
					workLifecycleState: 'EXECUTING',
					executionState: 'SUCCEEDED',
					assuranceState: 'UNASSESSED'
				});
			}
		);
	});

	it('reopens the D72 sponsor Decision and the linked successor records', async () => {
		await withReopenedRecoveryRecord(
			async () => {
				const recovery = await verificationRejected();
				await requireSponsorRecoveryPause(recovery);
				const pwuId = recovery.ids.verification;
				const targetId = recovery.ids.tests;
				const affected = [recovery.ids.build, pwuId, targetId];
				const untouched = recovery.ids.source;
				const roundId = recovery.verdicts[0]!.assessmentId;
				const rationale = 'Replace Tests to address the recorded verification findings.';
				const subjectVersions = recoverySubjectVersions();
				const before = getEngine().readAllEvents().length;
				const reply = await authenticatedRecovery(
					recovery, 'sendWorkBack', { pwuId, targetId, roundId, rationale }, 'sponsor'
				);
				expect(reply.advanced, reply.data?.error).toBe('work-sent-back');
				return { pwuId, targetId, affected, untouched, roundId, rationale, subjectVersions, before, undertakingId: recovery.u.undertakingId };
			},
			(reopened, expected) => {
				const { pwuId, targetId, affected, untouched, roundId, rationale, subjectVersions, before, undertakingId } = expected;
				const { events, decisionId, effective } = reopenedSponsorRecoveryDecision(
					reopened, before, 'REPLACE_REACHED_WORK', subjectVersions, [pwuId, targetId, roundId], rationale
				);
				const supersessions = events.filter((event) => event.eventType === 'PwuSuperseded');
				expect(supersessions.map((event) => event.aggregateId).sort()).toEqual([...affected].sort());
				for (const supersession of supersessions) {
					const original = reopened.loadObject(supersession.aggregateId)?.state as Record<string, unknown> | undefined;
					const successorId = original?.supersedingWorkUnitId;
					expect(typeof successorId).toBe('string');
					expect(original).toMatchObject({ workLifecycleState: 'SUPERSEDED' });
					expect(supersession).toMatchObject({
						actor: recoverySponsor,
						payload: { supersedingWorkUnitId: successorId, supersessionDecisionId: decisionId }
					});
					expect(events.indexOf(supersession)).toBeGreaterThan(events.indexOf(effective!));
					expect(supersession.commandId).toBeTruthy();
					const successor = reopened.loadObject(String(successorId))?.state;
					expect(successor).toMatchObject({
						undertakingId,
						pwuTypeId: original?.pwuTypeId,
						workLifecycleState: 'PROPOSED'
					});
				}
				expect(reopened.loadObject(untouched)?.state).toMatchObject({ workLifecycleState: 'SATISFIED' });
			}
		);
	});
});
