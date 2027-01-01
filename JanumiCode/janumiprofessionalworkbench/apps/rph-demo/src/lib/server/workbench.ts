// The server-side engine host. The RPH engine runs ONLY here (Node; better-sqlite3) — never in the browser. A
// single lazily-seeded in-memory engine backs every request: on first use it seedWorkbench()s one PUBLISHED
// Product Realization PWA + the Field Service Management Undertaking + its live Professional Work Graph. Route
// `load()`s read the current state through the query surface; form actions dispatch real commands into this same
// engine, so authoring (create a PWA, advance a PWU, …) mutates live state.
//
// TEST MODE (RPH_DEMO_MODE=test, set by the Playwright webServer): the engine additionally runs on a deterministic
// clock + id sequence and can be reset between specs (see resetEngine + the /test-api endpoints), so the E2E
// harness gets stable, isolated state. Test mode is NEVER enabled in a normal `bun run dev` / production boot.
import {
	createEngine,
	getConversation,
	getObject,
	listPwuTypes,
	seedPolicyLibrary,
	seedWorkbench,
	type AuthedEngineHandle,
	type EngineHandle
} from '@janumipwb/rph-engine';
import { ontology, validateOntology } from '@janumipwb/rph-product-realization-pwa';
import { SqliteArtifactStore, SqliteStorageAdapter } from '@janumipwb/rph-persistence';
import {
	createInMemoryArtifactStore,
	type ArtifactStore,
	type Credential
} from '@janumipwb/rph-ports';
import { PwaAuthoringBroker } from '@janumipwb/rph-authoring';
import type { BatchResult } from '@janumipwb/rph-application';
import { buildPwaGraphExport, type PwaGraphExport, type PwaGraphNode } from '@janumipwb/rph-projections';
import {
	makeRphError,
	type ActorReference,
	type BaselineAcceptanceCandidateConfirmedPayload,
	type BoundaryContract,
	type CommandResult,
	type ContextSpecification,
	type DomainCommand,
	type PermittedChildRule,
	type PromptTemplate
} from '@janumipwb/rph-contracts';
import { monotonicFactory } from 'ulid';
import {
	AGENT_CREDENTIAL,
	REFERENCE_OWNER_CREDENTIAL,
	ASSURANCE_REVIEWER_CREDENTIAL,
	SESSION_CREDENTIAL,
	SYSTEM_CREDENTIAL,
	actingActor,
	standaloneAuthenticator
} from './identity.js';
import { openDraftOn } from './open-drafts.js';
import { clearStipulations } from './stipulations.js';
import { markLaneSegment } from './lane-control.js';
import { createBaselineCandidateConfirmationAuthority } from './baseline-candidate-confirmation-authority.js';

// Optional private startup verifiers for the host-provisioned browser sessions (D79, row 12).
const authentication = standaloneAuthenticator({
	sponsor: process.env.STANDALONE_SPONSOR_SESSION_DIGEST,
	workbench: process.env.STANDALONE_WORKBENCH_SESSION_DIGEST
});

const TEST_MODE = process.env.RPH_DEMO_MODE === 'test';
/**
 * ⛔ THE PROCESS DECLARES THAT IT IS SERVING, and only that declaration buys a durable store — see `DB_PATH`.
 *
 * It is deliberately NOT the negation of `TEST_MODE`: those two are different questions. `TEST_MODE` asks
 * whether the harness endpoints exist, and a process that is neither a harness nor a server (a unit runner, a
 * script, a future tool) must answer NO to both.
 */
const SERVING = process.env.RPH_DEMO_MODE === 'server';
/**
 * ⭐⭐ DOES THIS PROCESS EXPOSE THE HARNESS — the SECOND question, asked separately for the first time
 * (`JAN-EXEC` `R24`, design §4.17).
 *
 * ⛔ THE COMMENT ABOVE `SERVING` HAD ALREADY NAMED TWO QUESTIONS AND THERE WAS ONLY ONE VARIABLE TO ANSWER
 * THEM WITH. `RPH_DEMO_MODE` is single-valued, so a process could say `test` (the harness exists) or `server`
 * (durable store, durable workspace, REAL process runner) and never both — and `JAN-EXEC` Phase 7, which builds
 * a product in a durable workspace and runs its tests, needs both. It was not unbuilt; it was UNSAYABLE.
 *
 * ⚠ AFFIRMATIVE AND EXACT, NEVER TRUTHY. `'0'`, `'false'` and `'no'` are all truthy strings, so
 * `Boolean(env.JPWB_HARNESS)` would answer YES to an operator who wrote the word for no. The comparison is to
 * the one value that means yes.
 *
 * ⛔ AND IT IS STILL A LIST NOBODY HAS TO MAINTAIN: `vitest.config.ts` declares neither key, so this runner —
 * and every future one — gets no harness and no durability BY CONSTRUCTION. That is the ruling
 * `workbench-durable-store-declaration.test.ts` records, not reopened here.
 */
const HARNESS = process.env.JPWB_HARNESS === '1';
/**
 * ⭐⭐ WHICH SEED A FRESH STORE IS BORN WITH — a BOOT decision, because a serving process may not reset.
 *
 * ⛔ THE LANE THAT NEEDED THIS FAILED IN 76ms TO PROVE IT. `R24` lets one process be durable AND expose the
 * harness, which is what the live execution lane requires; `R24` also refuses `resetEngine` on a durable store,
 * because a reset would close the durable handle and keep answering from an empty in-memory one. Both are
 * right, and together they leave a lane that cannot choose its starting state the only way the harness offers.
 *
 * ⭑ SO IT CHOOSES AT BOOT INSTEAD, AND THE VOCABULARY IS NOT NEW: `resetEngine` has always taken exactly
 * these three seeds. This exposes the same choice to a process that gets ONE fresh store and no second chance.
 * A harness RESETS; a server BOOTS — the same distinction `R24` drew, one level down.
 *
 * ⚠ OMISSION CHANGES NOTHING. Unset means `reference`, which is what every existing host already gets, so no
 * deployment and no test moves by this arriving. An unrecognised value is REFUSED rather than defaulted: a
 * typo silently seeding the wrong workbench is the class of fiction this module keeps refusing.
 */
const SEEDS = ['reference', 'empty', 'bare'] as const;
type SeedChoice = (typeof SEEDS)[number];
const configuredSeed = process.env.JPWB_SEED?.trim();
if (configuredSeed !== undefined && configuredSeed !== '' && !SEEDS.includes(configuredSeed as SeedChoice))
	throw new Error(
		`JPWB_SEED='${configuredSeed}' is not a seed this workbench knows. Use one of ${SEEDS.join(' | ')}, ` +
			'or leave it unset for `reference`. Refusing rather than defaulting: a typo that silently seeded the ' +
			'wrong workbench would be discovered as a missing object three layers away.'
	);
const BOOT_SEED: SeedChoice = (configuredSeed || 'reference') as SeedChoice;
const productionUlid = monotonicFactory();

/**
 * Where the durable store lives, or undefined for the in-memory one.
 *
 * ⛔ A PROCESS THAT HAS NOT DECLARED ITSELF A SERVER GETS NO FILE, WHATEVER IT HAS CONFIGURED — and the
 * inversion is the fix rather than a tightening. This read used to be `TEST_MODE ? undefined :
 * process.env.JPWB_DEMO_DB`, i.e. durable for every process that was not the Playwright harness. `vitest.
 * config.ts` sets no mode, so `vitest run --project app:rph-demo` with `JPWB_DEMO_DB` set was NOT test mode by
 * that predicate: driven, it produced a durable 2,719,744-byte `demo.sqlite` and reddened
 * `undertaking-loader-object-type.test.ts`'s CONTROL — exactly the order-dependence `resetEngine` exists to
 * prevent, arriving through the one runner the predicate did not name.
 *
 * ⚠ A SECOND ENV CHECK WOULD HAVE CLOSED THAT RUNNER AND NOT THE NEXT ONE: a blocklist of runners is a list
 * that rots. The affirmative form needs no list — it is what the original sentence here already claimed and
 * could not deliver: "in-memory by construction, not by configuration". `workspace-host.ts` reads the same
 * declaration for the workspace plane, and its header carries the full argument.
 */
const DB_PATH = SERVING ? process.env.JPWB_DEMO_DB : undefined;

let handle: EngineHandle | null = null;
/** D79 — admits the sponsor's confirmation of a release candidate while the sponsor's session dispatches it, and nothing else. */
const candidateConfirmation = createBaselineCandidateConfirmationAuthority();
let cmdSeq = 0;
let idSeq = 0;

// Bridge: a fresh Undertaking's originating Intent id, remembered until its first PWU exists (after which the
// intent is resolvable from any of the Undertaking's PWUs — they all carry intentId). Cleared on reset.
const undertakingIntent = new Map<string, string>();

/** Remember the originating Intent id for a newly created Undertaking (so its first PWU can bind to it). */
export function registerUndertakingIntent(undertakingId: string, intentId: string): void {
	undertakingIntent.set(undertakingId, intentId);
}

/** The remembered originating Intent id for an Undertaking created this process that has no PWU yet. */
export function getRegisteredIntent(undertakingId: string): string | undefined {
	return undertakingIntent.get(undertakingId);
}

// Deterministic monotonic clock for test mode: stable event timestamps => diffable screenshots + reproducible logs.
const TEST_EPOCH = Date.UTC(2026, 0, 1);
let clockTick = 0;
function testNow(): string {
	clockTick += 1;
	return new Date(TEST_EPOCH + clockTick * 1000).toISOString();
}

/** The host clock as an ISO string: the deterministic monotonic test clock under E2E, wall-clock otherwise. */
export function hostNow(): string {
	return TEST_MODE ? testNow() : new Date().toISOString();
}

/**
 * The engine, with the PWA's OWN ontology validator (OVR) WIRED.
 *
 * `createEngine` has always thrown on any issue `validateOntology` reports — but nothing ever supplied it, so
 * the check was a dead seam. It could not be wired, either: it reported **21** unresolved references, because
 * the ratified conformance profiles and PWU templates name **12** policies and the ontology shipped **6**.
 * HIGH_ASSURANCE — the profile for security-sensitive, regulated, hard-to-reverse work — listed 12 mandatory
 * policies of which half did not exist, so the profile intended for high-consequence work was unsatisfiable.
 * A test pinned that as a known gap ("references to the not-yet-authored core policies").
 *
 * The catalog is now complete (DOC-004 §18/§20/§22/§24/§25/§26 seeded), the OVR reports 0, and the seam is
 * live. That is what makes the completion permanent instead of a snapshot: deleting a policy, or adding a
 * profile/template reference to one that does not exist, now fails engine construction rather than silently
 * producing an unsatisfiable profile.
 */
function newEngine(dbPath?: string): EngineHandle {
	const base = {
		ontology,
		validateOntology,
		// THE TRUST BOUNDARY. Standalone still AUTHENTICATES — the sponsor's own framing — so this is a real
		// local identity table, not a bypass (REG-D-027; `./identity.ts`).
		authenticate: authentication,
		authorizeBaselineAcceptanceCandidate: candidateConfirmation.authorize,
		...(dbPath ? { store: new SqliteStorageAdapter({ filename: dbPath }) } : {})
	};
	// ⚠ THE HOST RETURNS AN UNAUTHENTICATED HANDLE, DELIBERATELY. Callers open their own session with the
	// credential that matches WHO THEY ARE — SESSION for the surface, AGENT for the broker, SYSTEM for the
	// seed. Binding one here would give every caller the same identity, which is REG-F-054's defect restored
	// one layer up. (A codemod briefly wired the TEST authenticator into this production path; it is removed.)
	// ⭐ ONLY A TEST PROCESS ADMITS A TEST-STIPULATED ANSWER (`REG-D-071` Q5). The engine cannot know it is a test
	// engine — that is this host's fact — but it does refuse the flag over any durable store, so the two locks are
	// separate: this line says "tests only", the `Engine` says "never durable".
	return createEngine(TEST_MODE ? { ...base, now: testNow, admitStipulatedAnswers: true } : base);
}

/**
 * Open the workbench engine, seeding it ONLY if its store is empty (DR-002 W-2).
 *
 * `dbPath` undefined keeps the pre-W-2 behaviour exactly: an in-memory store, seeded on creation. Given a path,
 * the store is a file and everything a professional authors survives a restart — which is what `recordConversation`
 * below has promised in a comment since it was written ("survives reloads and, when the engine is backed by a
 * durable store, restarts").
 *
 * THE SEED GUARD IS THE LOAD-BEARING HALF, and it is easy to omit because omitting it still passes a round-trip
 * test: `getEngine()` seeded unconditionally on first use, so making the store durable without this check would
 * mint a whole second reference workbench on every boot, and the authored object a round-trip looks for would
 * still be there — among the duplicates. A store that doubles its seed each restart is a worse defect than the
 * volatile one it replaces. `workbench-durability.test.ts` names it as a CONTROL for that reason.
 */
export function openWorkbench(dbPath?: string): EngineHandle {
	const engine = newEngine(dbPath);
	// ⚠ SYSTEM, NOT THE USER. Seeding runs at construction before any session exists, and it is ~80% of all
	// dispatches by volume. Handing it the human's credential would put a fiction into `createdBy` on every
	// seeded object and would defeat D-2 at the largest site in the system.
	// ⭐ THE SEED IS A CHOICE, AND IT IS MADE HERE BECAUSE A DURABLE STORE IS SEEDED ONCE, EVER. `BOOT_SEED` is
	// `reference` unless the host declared otherwise, so this line means exactly what it meant before for every
	// existing caller.
	if (engine.readAllEvents().length === 0) {
		if (BOOT_SEED === 'reference') seedWorkbench(engine.as(REFERENCE_OWNER_CREDENTIAL));
		else if (BOOT_SEED === 'empty') seedPolicyLibrary(engine.as(SYSTEM_CREDENTIAL));
		// `bare` seeds NOTHING — the genuine cold-start state of a standalone install (REG-F-108).
	}
	// A DURABLE HOST SHALL RECOVER ITS PENDING OUTBOX AT STARTUP — `EngineHandle.recoverOutbox`, WP-2-007. The
	// obligation has existed since the engine gained a durable store; until W-2 the demo had none, so it bound
	// nothing and no one noticed. Measured before this line existed: a restart left **300** entries PENDING and
	// never re-drove them. Guarded on `dbPath` because only a durable store carries work across a restart — a
	// fresh in-memory store has nothing to recover, and draining the seed's own enqueue at construction would
	// change the in-memory host's behaviour to no purpose.
	if (dbPath) engine.recoverOutbox();
	return engine;
}

/** The shared, seeded engine (created + seeded once per server process). */
/**
 * The CONTENT plane — where retained artifact bytes live, as distinct from the record plane above.
 *
 * ⭑ A SEPARATE DATABASE, DELIBERATELY. The two planes have opposite retention semantics: the record is
 * permanent (`PER-8`) and the content is purgeable at retention expiry (`PER-12`). Sharing a schema would put
 * a purge path inside the store whose whole guarantee is that nothing is deleted, and would add a table to
 * Section 10's typed persistence, which §10.1 says these information requirements are "not permission" to do.
 *
 * ⚠ AND THE FALLBACK IS DISCLOSED, NOT SILENT. Without a configured database this is the process-local store,
 * whose bytes do not survive a restart — which is lawful only because the store DECLARES its durability and
 * every record copies that onto its refs (`REG-F-342`). A durable record naming process-local content then
 * says so on its face instead of looking intact and being empty.
 *
 * §31 was long cited here as making S3-compatible storage normative. It does not: *"Large binary and document
 * Artifacts SHOULD use S3-compatible storage"* — SHOULD, and scoped to LARGE BINARY AND DOCUMENT artifacts.
 * §31's actual SHALLs are tenant-scoped key prefixes (§31.2) and cryptographic content hashes (§31.3), which
 * both adapters honour. A judge prompt is neither large nor binary.
 */
let artifacts: ArtifactStore | undefined;
export function getArtifactStore(): ArtifactStore {
	if (!artifacts)
		artifacts = DB_PATH
			? new SqliteArtifactStore({ filename: `${DB_PATH}.content.sqlite` })
			: createInMemoryArtifactStore();
	return artifacts;
}

export function getEngine(): EngineHandle {
	if (handle === null) {
		handle = openWorkbench(DB_PATH);
		// ⭐ THE LANE CONTROL'S BOOT MARK (`JAN-CRITREAD` J1-3; `REG-D-072` D8), taken AFTER the boot seed: a run whose
		// first spec never resets still has a segment to check, and the seed's own records fall before the mark.
		if (TEST_MODE) markLaneSegment(handle, 'boot');
	}
	return handle;
}

/**
 * Whether the host is the DETERMINISTIC fixture (RPH_DEMO_MODE=test) — mock agent/executor, stable ids.
 *
 * ⚠ IT NO LONGER GUARDS THE `/test-api` ENDPOINTS, AND THE DOC LINE THAT SAID SO IS WHY THIS SPLIT EXISTS.
 * Those are `harnessExposed()`'s business now. This predicate keeps the callers that are genuinely about the
 * FIXTURE — and that question was already orthogonalised by configuration, since ~~`model.ts` reads
 * `TEST_MODE && !resolveExecutorToolId()`~~ ⭐ (`JAN-SELRES` D4) the executor selector answers the stand-in only when
 * this says test mode AND no executor tool is named (`execution/executor-selection.ts`, handed `isTestMode()` by
 * `beginExecute`), so naming a real executor overrides the fixture without touching the mode. ⭑ This is now the ONE
 * test-mode read the executor sees: `model.ts`'s own load-time copy is gone.
 */
export function isTestMode(): boolean {
	return TEST_MODE;
}

/**
 * ⭐⭐ Whether the `/test-api` harness endpoints exist. The question `RPH_DEMO_MODE` could not ask on its own.
 *
 * ⭑ `test` STILL ANSWERS YES, and that limb is load-bearing rather than politeness: every gated browser spec
 * reaches `/test-api/reset` and `/introspect` under `RPH_DEMO_MODE=test`, so a split that stopped answering yes
 * there would take the whole e2e suite with it.
 */
export function harnessExposed(): boolean {
	return TEST_MODE || HARNESS;
}

/**
 * ⭐⭐ WHY A DESTRUCTIVE HARNESS ACT IS REFUSED HERE, OR `undefined` — ASKABLE BEFORE ANYTHING MUTATES.
 *
 * ⛔ IT IS A SEPARATE FUNCTION BECAUSE PUTTING THE CHECK INSIDE `resetEngine` PUT IT ONE FUNCTION TOO DEEP, AND
 * AN ADVERSARIAL REVIEW MEASURED THE COST. `/test-api/reset` calls `clearAuthoringTurns()` FIRST — which closes
 * every in-flight authoring turn's engine and deletes it — and only then calls `resetEngine`, where the refusal
 * lived. So a refused reset had already destroyed every uncommitted candidate a professional had in flight, and
 * `discardAuthoringTurn`'s own docblock says nothing records it: *"No compensating Command is needed because
 * canonical state never changed."*
 *
 * ⚠ THAT IS THE SHAPE `resetEngine`'s OWN COMMENT NAMES — *"a destructive act that leaves the process looking
 * healthy is the one a caller cannot detect"* — committed by the guard against it, and it is `SPEC-001-INV-14`'s
 * partial application one layer up. A guard that refuses AFTER the first destructive step is not a guard.
 *
 * ⭑ THE RULE ITSELF IS UNCHANGED and is the repository's own: a durable store and a reset are contradictory,
 * because *"a durable store shared across specs would make them order-dependent, which is the failure mode
 * `resetEngine` exists to prevent."*
 */
export function durableStateRefusal(): string | undefined {
	if (DB_PATH === undefined || DB_PATH === '') return undefined;
	return (
		`This process declared itself a server with a DURABLE store (${DB_PATH}), and destructive harness ` +
		'affordances do not compose with durability. Reset would close the durable store and continue from an ' +
		'empty in-memory one, so the data would still be on disk with nothing reading it. Point JPWB_DEMO_DB at ' +
		'a fresh path per run, or drop the serving declaration.'
	);
}

/** TEST MODE ONLY — tear down and recreate the engine so each E2E spec starts from a known state.
 *
 *  - `reference` re-seeds the FSM reference workbench (published PWA + Undertaking + graph);
 *  - `empty` seeds the POLICY LIBRARY only, so authoring flows can be driven from scratch against a populated
 *    policy manager and picker;
 *  - `bare` seeds NOTHING.
 *
 *  ⚠ `bare` EXISTS BECAUSE `empty` IS NOT EMPTY (REG-F-108). It seeds the policy library, so an `empty` workbench
 *  still holds ASSURANCE_POLICY and PWU_TYPE objects — which are GOVERNED OBJECTS, and therefore selectable
 *  subjects for a Decision. `/decisions` guards against rendering a propose form with an empty subject catalog,
 *  and that branch was unreachable from either seed: I wrote its e2e, watched it fail for that reason, and
 *  deleted the test rather than relax it into one that passed for a different reason than its name claimed.
 *
 *  AND IT IS NOT A TEST-ONLY FICTION, which is why it is worth adding rather than working around. A workbench
 *  with no authored objects and no installed policy library is the genuine COLD-START state of a standalone
 *  install — day one, before anyone has done anything. A branch that only that state can reach is a branch a real
 *  first-time user meets first.
 *
 *  Throws outside the harness, and throws for a DURABLE store even inside it — see `durableStateRefusal`. */
export function resetEngine(seed: 'reference' | 'empty' | 'bare'): void {
	if (!harnessExposed())
		throw new Error(
			'resetEngine is only available to a process that declares the harness (RPH_DEMO_MODE=test or JPWB_HARNESS=1).'
		);
	// ⚠ DEFENCE IN DEPTH, NOT THE PRIMARY GUARD. The route asks `durableStateRefusal()` BEFORE it destroys
	// anything, because this check is one function too deep to stop `clearAuthoringTurns()`. It stays because
	// `resetEngine` is an exported function and the route is not its only possible caller — but a caller that
	// reaches this throw has already been allowed to do whatever it did first.
	const refusal = durableStateRefusal();
	if (refusal !== undefined) throw new Error(`resetEngine refused: ${refusal}`);
	handle?.close();
	cmdSeq = 0;
	idSeq = 0;
	clockTick = 0;
	undertakingIntent.clear();
	// ⭐ A TEST'S STIPULATIONS DIE WITH ITS ENGINE (`JAN-CRITREAD` J1-2): ids restart at every reset, so a registration
	// that survived would answer a LATER test's PWA that happened to get the same id.
	clearStipulations();
	// ⭐⭐ `JAN-EXEC` Phase 7, package O (design D22, D23) — AND SO DOES ITS CONTENT PLANE, NAMES AND ALL: the host binds a name it
	// derives from ids — a step and a try, a unit — ONCE (`ArtifactStore.bindName`), and ids restart at every reset, so a name
	// bound by an earlier test would refuse a later test's binding of the same name, or answer that test's reader with the
	// earlier test's entry. ⚠ Only the in-memory plane reaches here: a durable store refuses the reset above
	// (`durableStateRefusal`), so no durable content is ever dropped. The next `getArtifactStore()` makes a fresh one.
	artifacts = undefined;
	handle = newEngine();
	// SYSTEM, for the same reason as the boot seed: this runs with no user session in scope.
	if (seed === 'reference') seedWorkbench(handle.as(REFERENCE_OWNER_CREDENTIAL));
	else if (seed === 'empty') seedPolicyLibrary(handle.as(SYSTEM_CREDENTIAL));
	// ⭐ THE LANE CONTROL'S MARK, AT THE END OF EVERY RESET, AFTER ITS SEED (`JAN-CRITREAD` J1-3; §4.8). Kept by the
	// SERVER, not by a spec: a fixture's own setup runs before the test's reset and would read the previous test's
	// state, and a retry's new worker would lose anything kept worker-side.
	markLaneSegment(handle, 'reset');
}

/** The command fields a UI action supplies; this host owns the common command envelope. */
export interface UiCommandInput {
	readonly commandType: string;
	readonly targetAggregateType: string;
	readonly targetAggregateId: string;
	readonly payload: unknown;
	/** The aggregate revision the PAGE WAS RENDERED FROM, round-tripped through the form. Declaring it
	 *  is what makes a surface dispatch optimistic rather than last-write-wins (PER-4; SPEC-001
	 *  §11.4.22 item 2). Omit it only where the caller genuinely never read the subject — never to
	 *  avoid a conflict. */
	readonly expectedRevision?: number;
	/**
	 * ⭐ The review in parts, B3 (`REG-D-125`) — the correlation to dispatch under, when the caller names one; otherwise
	 * the UI's own. Named only by `/test-api/dispatch`, which stages a review record INTO a recorded floor round (the
	 * round's records share its floor-run token, which the round's readers ask for).
	 */
	readonly correlationId?: string;
}

/** Build one UI-authored command with the same envelope policy used by single and atomic dispatch. */
function uiCommand(
	input: UiCommandInput,
	correlationId = 'ui',
	idempotencyKey?: string
): DomainCommand {
	cmdSeq += 1;
	return {
		commandId: `ui-${cmdSeq}`,
		commandType: input.commandType,
		commandSchemaVersion: 1,
		targetAggregateType: input.targetAggregateType,
		targetAggregateId: input.targetAggregateId,
		issuedAt: TEST_MODE ? testNow() : new Date().toISOString(),
		// NO `issuedBy`. The engine stamps the authenticated principal (REG-D-027). This line used to
		// hardcode `ui-user` — the SIXTH such site, and the one that would have refused every action in
		// the running app once the session became `local-professional`.
		correlationId: input.correlationId ?? correlationId,
		idempotencyKey:
			idempotencyKey ??
			(TEST_MODE ? `ui-idem-${cmdSeq}` : `ui-idem-${cmdSeq}-${Math.floor(performance.now())}`),
		// ── THE REVISION THE PAGE WAS RENDERED FROM (SPEC-001 §11.4.22 item 2; DOC-003 §9 PER-4) ────────
		// Set only when the caller supplies one, because a value invented here would be exactly the
		// tautology REG-F-050 records: the engine comparing a number against the read it came from.
		// What makes this meaningful is that the caller's value originated in the EARLIER read that
		// produced the page and travelled back through the form.
		//
		// The ruling's trigger is "a Projection whose `freshness` is not `FRESH`", and the ratified
		// default for `freshness` is `UNKNOWN` (§2.5.2) — which is not `FRESH` — so a surface carrying
		// no ProjectionEnvelope (none exists; §5.9 says so itself) is IN SCOPE by default. Passing it
		// whenever it is known is the literal reading, not a strengthening.
		...(input.expectedRevision === undefined ? {} : { expectedRevision: input.expectedRevision }),
		payload: input.payload
	};
}

/**
 * Dispatch a command into the shared engine with sensible envelope defaults. Returns the CommandResult.
 *
 * ── `expectedRevision` IS THE FIFTH ARGUMENT, AND ITS ABSENCE WAS A HOLLOW ONE LAYER UP ────────────────────
 * `UiCommandInput.expectedRevision` was added and reachable from NOTHING: this function is the funnel for 25
 * of the 28 surface dispatch sites and had four positional parameters with no slot for it, so the field was
 * declared, honoured by the engine, and unreachable from almost every caller. A field only a minority of
 * callers can express is the same defect as a field nobody reads — see REG-F-051 and `ObjectRow.revision`,
 * which was the identical mistake in the same increment.
 *
 * ⚠ OPTIONAL, AND THE OMISSION IS NOT NEUTRAL. Passing nothing means "no expectation", which is
 * last-write-wins — legitimate ONLY for a pure creation (JPWB-DOC-003 §9 PER-4's NON-EXAMPLE: *"Command types
 * explicitly exempted by contract (pure creations) need no expected revision"*) or where the caller genuinely
 * never read the subject. It is NOT a way to avoid a conflict, and a caller that has the value and withholds
 * it has silently opted the professional out of the protection PER-4 requires.
 *
 * ⚠ AND THE VALUE MUST COME FROM THE RENDER, NOT FROM HERE. A revision fetched at dispatch is always current
 * and can never conflict — it satisfies PER-4's letter and none of its purpose. `optimistic-concurrency-
 * surface.test.ts` holds a standing test pinning exactly that distinction, because it is invisible in review.
 */
export function dispatch(
	commandType: string,
	targetAggregateType: string,
	targetAggregateId: string,
	payload: unknown,
	expectedRevision?: number,
	correlationId?: string
): CommandResult {
	const input = {
		commandType,
		targetAggregateType,
		targetAggregateId,
		payload,
		expectedRevision,
		...(correlationId === undefined ? {} : { correlationId })
	};
	const command = uiCommand(input);
	return heldByOpenDraft([input], [command])?.refusal ?? uiSession().dispatch(command);
}

/** Dispatch a multi-command UI operation atomically. A rejection rolls the entire operation back. */
export function dispatchBatch(commands: readonly UiCommandInput[]) {
	const built = commands.map((command) => uiCommand(command));
	const held = heldByOpenDraft(commands, built);
	if (held) return { ok: false, results: [held.refusal], failedIndex: 0 };
	return uiSession().dispatchBatch(built);
}

// ── ONE CHOKE POINT: A PWA WITH AN OPEN AUTHORING DRAFT TAKES NO MANUAL WRITE (`JAN-CRITREAD` `DD-4`, `REG-D-070` §5.6) ──
//
// While a draft is open the page renders the draft's FORK, so a manual edit to canonical would be invisible there —
// and would then refuse the draft at acceptance, destroying the work. Every page action and `test-api/dispatch` reach
// canonical through `dispatch`, `dispatchBatch` and `dispatchMultiPartyBatch`. These helpers and the
// sponsor's single dispatch (D79, L17c-6 ruling 153) and atomic batch all check here before dispatch.
// The check is synchronous with dispatch, so a turn opened while the action awaits form data is checked too.
//
// ⚠ A turn's OWN acceptance never comes through here: it replays through the turn's canonical handle
// (`commitAuthoringTurn`), so the refusal cannot refuse the draft it protects. Writes that are not a PWA's structure —
// a policy edit, a review record — are not refused: a draft that depends on them is refused at acceptance, naming
// the change (§5.6, "not refused, disclosed").

/** The PWA whose STRUCTURE a command writes, if any: the PWA itself, one of its types, or its conversation. A type or
 *  conversation that already exists belongs to the PWA its canonical state names; a new one, to its payload's. */
function owningPwa(input: UiCommandInput): string | undefined {
	if (input.targetAggregateType === 'PROFESSIONAL_WORK_ARCHITECTURE') return input.targetAggregateId;
	if (input.targetAggregateType !== 'PWU_TYPE' && input.targetAggregateType !== 'AUTHORING_CONVERSATION')
		return undefined;
	const existing = getEngine().loadObject(input.targetAggregateId)?.state as { pwaId?: unknown } | undefined;
	const pwaId = existing?.pwaId ?? (input.payload as { pwaId?: unknown } | undefined)?.pwaId;
	return typeof pwaId === 'string' ? pwaId : undefined;
}

/** The first command that writes to a PWA an open draft holds, as the refusal to return in its place. */
function heldByOpenDraft(
	inputs: readonly UiCommandInput[],
	commands: readonly DomainCommand[]
): { readonly refusal: CommandResult } | undefined {
	for (const [index, input] of inputs.entries()) {
		const pwaId = owningPwa(input);
		const turnId = pwaId === undefined ? undefined : openDraftOn(pwaId);
		if (pwaId === undefined || turnId === undefined) continue;
		const command = commands[index]!;
		return {
			refusal: {
				commandId: command.commandId,
				status: 'REJECTED',
				producedEventIds: [],
				error: makeRphError('RPH_INVARIANT_VIOLATION', {
					message:
						`PWA ${pwaId} has an open authoring draft (${turnId}). A change made here now would not be in ` +
						'the draft, and would refuse it at acceptance. Accept or discard the draft first.',
					correlationId: command.correlationId,
					targetObjectIds: [command.targetAggregateId]
				})
			}
		};
	}
	return undefined;
}

/**
 * ⭐⭐ ONE ATOMIC OPERATION, MORE THAN ONE ACTING PARTY (`JAN-EXEC` `R23`, design §4.16).
 *
 * ⛔ THIS REPLACED A `dispatchReviewerBatch` THAT WAS A REAL REGRESSION. Issuing the reviewer's assessments in
 * their own transaction and the controller's hops in another left three committed assessments behind a refused
 * affordance — `undertaking-atomicity.e2e.ts` measured 39 before and 42 after — which is verbatim the defect
 * `SPEC-001-INV-14` pins: *"a partially-applied sequence SHALL NOT leave committed state behind."*
 *
 * ⚠ THE ENVELOPE HAD TO CHANGE, NOT THE ORDERING. `SPEC-001-INV-14` wants one transaction and DOC-004 §39
 * invariant 8 wants two parties; `dispatchBatch` stamps ONE principal per transaction, so the two ratified rules
 * were incompatible for every assurance act. Nothing had to notice while this surface reviewed its own work.
 *
 * Each entry carries the credential it is issued under (omitted = this workbench session's own), and the engine
 * stamps every command from ITS OWN resolved principal — so the record says truthfully which party did which
 * half, and a refusal anywhere unwinds both halves together.
 */
export function dispatchMultiPartyBatch(
	entries: readonly { readonly command: UiCommandInput; readonly as?: Credential }[]
) {
	const built = entries.map(({ command }) => uiCommand(command));
	const held = heldByOpenDraft(
		entries.map(({ command }) => command),
		built
	);
	if (held) return { ok: false, results: [held.refusal], failedIndex: 0 };
	return uiSession().dispatchMultiPartyBatch(
		entries.map(({ as }, index) => ({
			command: built[index]!,
			...(as === undefined ? {} : { as })
		}))
	);
}

const sponsorSessionBrand = Symbol('SponsorSession');

export interface SponsorSession {
	readonly [sponsorSessionBrand]: true;
	readonly actor: ActorReference;
	dispatch(input: UiCommandInput): CommandResult;
	/** The sponsor's acts in one transaction, refused whole if the record no longer holds exactly `expectedEventCount` events: those recorded before the act read it. */
	dispatchBatch(inputs: readonly UiCommandInput[], expectedEventCount: number): BatchResult;
	/** The independent reviewer's assurance acts and then the sponsor's own, in one such transaction. */
	dispatchAssuranceBatch(
		reviewerInputs: readonly UiCommandInput[],
		sponsorInputs: readonly UiCommandInput[],
		expectedEventCount: number
	): BatchResult;
	/** The sponsor's confirmation of exactly this release candidate, in one such transaction: the only act that `candidateConfirmation` admits. */
	confirmBaselineAcceptanceCandidate(
		candidate: BaselineAcceptanceCandidateConfirmedPayload,
		expectedEventCount: number
	): BatchResult;
}

export type SponsorAdmission =
	| { readonly ok: true; readonly session: SponsorSession }
	| {
			readonly ok: false;
			readonly code: 'RPH_AUTHENTICATION_REQUIRED' | 'RPH_AUTHORITY_INSUFFICIENT';
	  };

/** Bind the sponsor's guarded dispatch for this request, after browser admission and before any write. */
export function admitSponsorSession(presentation: string | undefined): SponsorAdmission {
	const session = authentication.browserSession(presentation);
	if (!session) return { ok: false, code: 'RPH_AUTHENTICATION_REQUIRED' };
	if (!session.sponsor) return { ok: false, code: 'RPH_AUTHORITY_INSUFFICIENT' };

	const { principal, dispatch, dispatchBatchGuarded, dispatchMultiPartyBatchGuarded } = getEngine().as(session.credential);
	/** A batch of any commands, refused where one writes a PWA that an open draft holds (`heldByOpenDraft`). */
	const unlessHeld = (inputs: readonly UiCommandInput[], run: (commands: readonly DomainCommand[]) => BatchResult): BatchResult => {
		const commands = inputs.map((input) => uiCommand(input));
		const held = heldByOpenDraft(inputs, commands);
		return held ? { ok: false, results: [held.refusal], failedIndex: 0 } : run(commands);
	};
	return {
		ok: true,
		session: {
			[sponsorSessionBrand]: true,
			actor: actingActor({ principal }),
			dispatch(input) {
				const command = uiCommand(input);
				return heldByOpenDraft([input], [command])?.refusal ?? dispatch(command);
			},
			dispatchBatch(inputs, expectedEventCount) {
				return unlessHeld(inputs, (commands) => dispatchBatchGuarded(commands, [], expectedEventCount));
			},
			dispatchAssuranceBatch(reviewerInputs, sponsorInputs, expectedEventCount) {
				return unlessHeld([...reviewerInputs, ...sponsorInputs], (commands) =>
					// The canonical engine's sessions supply it (`AuthedEngine`).
					dispatchMultiPartyBatchGuarded!(
						commands.map((command, at) => (at < reviewerInputs.length ? { command, as: ASSURANCE_REVIEWER_CREDENTIAL } : { command })),
						[],
						expectedEventCount
					)
				);
			},
			confirmBaselineAcceptanceCandidate(candidate, expectedEventCount) {
				const { pwuId, ...payload } = candidate;
				const confirmation = uiCommand({
					commandType: 'ConfirmBaselineAcceptanceCandidate',
					targetAggregateType: 'PROFESSIONAL_WORK_UNIT',
					targetAggregateId: pwuId,
					payload
				});
				return candidateConfirmation.confirming(candidate, () => dispatchBatchGuarded([confirmation], [], expectedEventCount));
			}
		}
	};
}

/**
 * The workbench user's authenticated session — the ONE place `SESSION_CREDENTIAL` is presented for UI work.
 *
 * Routes need it for more than dispatch: a handful of ratified payloads must NAME the acting professional
 * (`authority`, `executedBy`, `evaluator`), and `actingActor()` reads that off this session rather than letting
 * each route write a literal. Exported so those routes derive the identity from the same authenticated context
 * their commands are stamped from — two sources for one actor is how they drift apart (REG-F-061).
 */
export function uiSession(): AuthedEngineHandle {
	return getEngine().as(SESSION_CREDENTIAL);
}

/**
 * The independent assurance reviewer's authenticated session — the ONE place `ASSURANCE_REVIEWER_CREDENTIAL` is
 * presented, mirroring `uiSession()` exactly so neither becomes the special case.
 *
 * ⭑ The reviewer is a REAL SECOND PARTY in this workbench, not a label on the operator: `identity.ts` resolves
 * it to its own principal with its own `actorId` and its own `executionInstanceId`, which are the two dimensions
 * the declared ontology policies compare. `actingActor(reviewerSession())` is therefore the evaluator identity
 * AND the stamped issuer of the commands that carry it.
 */
export function reviewerSession(): AuthedEngineHandle {
	return getEngine().as(ASSURANCE_REVIEWER_CREDENTIAL);
}

/** A PwaAuthoringBroker scoped to one DRAFT PWA, wired to the shared engine + this host's id/clock policy. Both the
 *  agent tools and (future) UI "scaffold" actions go through it. The sessionId namespaces its command/idempotency
 *  keys so concurrent authoring runs never collide. */
export function makeAuthoringBroker(
	pwaId: string,
	engine: EngineHandle = getEngine(),
	sessionId: string = mintUiId('sess')
): PwaAuthoringBroker {
	return new PwaAuthoringBroker({
		// ⚠ THE AGENT'S OWN SESSION, and this line is why D-1 does not make forgeability live. The broker used
		// to carry `actorType: 'AGENT'` as a DEFAULT FIELD; once the engine stamps from the session, that field
		// falls dead and an agent's commands would silently acquire the human's identity unless the broker
		// holds its own credential. REG-E-027 keeps delegation human-to-deputy; this keeps agents out of it.
		engine: engine.as(AGENT_CREDENTIAL),
		pwaId,
		mintId: mintUiId,
		now: TEST_MODE ? testNow : undefined,
		sessionId
	});
}

/** One durable authoring-conversation transcript entry (event-sourced domain state — see the AUTHORING_CONVERSATION
 *  aggregate). role = USER | AGENT | SYSTEM; kind = message | thinking | tool_call | tool_result | error. */
export interface ConversationEntry {
	readonly role: string;
	readonly kind: string;
	readonly text: string;
	readonly success?: boolean;
}

/** Append entries to a DRAFT PWA's durable authoring conversation (through the engine — critical domain state, a
 *  precursor to the governed stream, NOT a side store). One conversation per PWA: its id is minted once and reused,
 *  so the transcript survives reloads (and, when the engine is backed by a durable store, restarts). */
export function recordConversation(
	pwaId: string,
	entries: ConversationEntry[],
	// ⚠ AN AUTHED HANDLE, AND THE CALLER'S SESSION IS THE POINT (D-1, defect C).
	// This used to re-bind to SESSION_CREDENTIAL. Inside an authoring turn that is WRONG: the turn's fork runs
	// as the AGENT, so the conversation object would be created in the fork by the agent and re-created on
	// canonical by the human — and `commitAuthoringTurn` guards the replay with per-object CONTENT HASHES, so
	// the two would diverge and the turn would fail its own postcondition. Dispatching through the handle it is
	// GIVEN keeps the fork write and the canonical replay under one principal.
	engine: AuthedEngineHandle = getEngine().as(SESSION_CREDENTIAL),
	correlationId = 'ui'
): void {
	if (entries.length === 0) return;
	const existing = getConversation(engine, pwaId);
	const conversationId = existing?.id ?? mintUiId('conv');
	const prior = Array.isArray(existing?.state.entries) ? existing.state.entries.length : 0;
	const result = engine.dispatch(
		uiCommand(
			{
				commandType: 'AppendConversationEntries',
				targetAggregateType: 'AUTHORING_CONVERSATION',
				targetAggregateId: conversationId,
				payload: { conversationId, pwaId, entries }
			},
			correlationId,
			// ⭑ TURN-SCOPED WHEN A TURN NAMES ITSELF (`JAN-CRITREAD` `DD-3`, `REG-D-070` §3.1). A turn's append is RECORDED and
			// REPLAYED at acceptance under its original key; the process-wide counter restarts at 1 with the process, so
			// after a restart a replayed append could meet an older receipt under the same key and be refused as a reused
			// key. The turn's id, the conversation and its length before this append name the act and nothing else.
			correlationId === 'ui' ? undefined : `${correlationId}:conversation:${conversationId}:${String(prior)}`
		)
	);
	if (result.status !== 'ACCEPTED' && result.status !== 'DUPLICATE') {
		throw new Error(result.error?.message ?? `AppendConversationEntries ${result.status}`);
	}
}

/** The DRAFT PWA's persisted authoring conversation entries (empty if none yet). */
export function loadConversation(
	pwaId: string,
	engine: EngineHandle = getEngine()
): ConversationEntry[] {
	const entries = getConversation(engine, pwaId)?.state.entries;
	return Array.isArray(entries) ? (entries as ConversationEntry[]) : [];
}

/** Which authoring agent the SSE route should use. Explicit JPWB_AGENT wins ('pi' forces the live agent even under
 *  the E2E harness, so a live-Pi test keeps reset/introspect/deterministic ids while exercising the real model;
 *  'mock' forces the offline agent). Otherwise: the deterministic mock under E2E (RPH_DEMO_MODE=test), live Pi in
 *  dev/prod. */
export function agentMode(): 'mock' | 'pi' {
	if (process.env.JPWB_AGENT === 'pi') return 'pi';
	if (process.env.JPWB_AGENT === 'mock') return 'mock';
	return TEST_MODE ? 'mock' : 'pi';
}

/** A sortable id for new aggregates the UI creates (matches the RphId `<prefix>_<26-char>` format).
 *  Production uses one process-wide monotonic ULID factory, which remains unique and ordered during same-millisecond
 *  bursts. Test mode retains the padded base32 sequence so authored ids are stable across E2E runs. */
export function mintUiId(prefix: string): string {
	const alphabet = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
	idSeq += 1;
	if (TEST_MODE) {
		let n = idSeq;
		let s = '';
		while (n > 0) {
			s = alphabet[n % 32] + s;
			n = Math.floor(n / 32);
		}
		return `${prefix}_${s.padStart(26, '0')}`;
	}
	return `${prefix}_${productionUlid()}`;
}

// ── Canonical PWA graph export ──────────────────────────────────────────────────────────────────────────────────
// The DRAFT PWA's PWU-Type graph, serialized as the engine-truth export a de minimis assurance floor Reasoning
// Review reads (exec != assurance — the reviewer is a validator distinct from the authoring executor).

const arr = (v: unknown): string[] => (Array.isArray(v) ? (v as string[]) : []);

/** EG-07d — WHO does the work, as a spread-ready fragment. Returns `{}` when the type was never asked.
 *  ⚠ ABSENT ≠ `'UNDECLARED'`: one predates the question, the other is a deferral the author chose. */
const dischargePart = (
	state: Readonly<Record<string, unknown>>
): { workDischarge?: 'MODEL' | 'HUMAN' | 'UNDECLARED' } => {
	const v = state.workDischarge;
	return v === 'MODEL' || v === 'HUMAN' || v === 'UNDECLARED' ? { workDischarge: v } : {};
};

/** EG-07d — the prompt template's armed state, as a spread-ready fragment. `{}` when none was ever authored.
 *  ⚠ THREE-WAY DELIBERATELY: absent ≠ `'DRAFT'`. A type with no template has not been written; a `'DRAFT'`
 *  template has been written and NOT armed, and only `'ACTIVE'` renders an instruction. Reading a missing
 *  template as `'DRAFT'` would report authored-but-unarmed work that does not exist. */
const promptPart = (
	state: Readonly<Record<string, unknown>>
): { promptStatus?: 'ACTIVE' | 'DRAFT' } => {
	const status = (state.promptTemplate as { status?: unknown } | undefined)?.status;
	return status === 'ACTIVE' || status === 'DRAFT' ? { promptStatus: status } : {};
};

/**
 * ⭐⭐ `JAN-EXEC` Phase 7 after P6's third run, package P, F1 (`REG-F-503` remedy 1; `REG-D-123` Q25) — WHAT THE TYPE
 * DECLARES ABOUT ITS WORK, as a spread-ready fragment: its purpose, its declared policy ids, its child rules and its prompt
 * template, each read from the stored type. ⛔ The whole-PWA reviewer was shown none of them (`REG-F-503`).
 * ⚠ ABSENT STAYS ABSENT, AND AN AUTHORED EMPTY VALUE STAYS AUTHORED: a field the stored type does not hold is left out, and
 * a stored `''` or `[]` is carried as it is. A type with no template carries none — an empty one would report an
 * instruction nobody wrote. Of the template, its text and output contract with its status and version.
 * ⭐⭐ The review in parts, B1 (`REG-D-125`) — then the rest of what the type declares, after the four (`remainderPart`).
 */
const declaredPart = (
	state: Readonly<Record<string, unknown>>
): Pick<
	PwaGraphNode,
	| 'purpose'
	| 'requiredAssurancePolicyIds'
	| 'permittedChildren'
	| 'promptTemplate'
	| 'completionRule'
	| 'boundaryContract'
	| 'contextSpecification'
> => {
	const template = state.promptTemplate as PromptTemplate | undefined;
	return {
		...(typeof state.purpose === 'string' ? { purpose: state.purpose } : {}),
		...(Array.isArray(state.requiredAssurancePolicyIds)
			? { requiredAssurancePolicyIds: [...(state.requiredAssurancePolicyIds as string[])] }
			: {}),
		...(Array.isArray(state.permittedChildren)
			? {
					permittedChildren: (state.permittedChildren as PermittedChildRule[]).map((r) => ({
						typeId: r.typeId,
						cardinality: r.cardinality,
						...(r.applicabilityNote !== undefined ? { applicabilityNote: r.applicabilityNote } : {})
					}))
				}
			: {}),
		...(template !== undefined
			? {
					promptTemplate: {
						templateText: template.templateText,
						...(template.outputContract !== undefined ? { outputContract: template.outputContract } : {}),
						status: template.status,
						templateVersion: template.templateVersion
					}
				}
			: {}),
		...remainderPart(state)
	};
};

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, the review in parts, B1 (`REG-D-125`; DESIGN-authoring-review-in-parts.md D3; `REG-F-503`'s
 * remainder) — THE REST OF WHAT THE TYPE DECLARES, as a spread-ready fragment after `declaredPart`'s four: its completion
 * rule, a delegated type's boundary contract and its context specification, each read from the stored type. ⛔ F1 carried
 * none of them, and a type reviewed as a part is reviewed on its whole stored definition. ⚠ The same two rules: a field the
 * stored type does not hold is left out, and a stored `''` or `[]` is carried as it is.
 */
const remainderPart = (
	state: Readonly<Record<string, unknown>>
): Pick<PwaGraphNode, 'completionRule' | 'boundaryContract' | 'contextSpecification'> => {
	const contract = state.boundaryContract as BoundaryContract | undefined;
	const context = state.contextSpecification as ContextSpecification | undefined;
	return {
		...(typeof state.completionRule === 'string' ? { completionRule: state.completionRule } : {}),
		...(contract !== undefined
			? {
					boundaryContract: {
						counterpartyLabel: contract.counterpartyLabel,
						attestedAssurancePolicyIds: [...contract.attestedAssurancePolicyIds],
						...(contract.applicabilityNote !== undefined ? { applicabilityNote: contract.applicabilityNote } : {})
					}
				}
			: {}),
		...(context !== undefined
			? {
					contextSpecification: {
						requiredElements: [...context.requiredElements],
						constraintDispositions: context.constraintDispositions.map((d) => ({
							constraintId: d.constraintId,
							fate: d.fate,
							...(d.rationale !== undefined ? { rationale: d.rationale } : {})
						}))
					}
				}
			: {})
	};
};

/** The current PWA's PWU-Type graph as the canonical export a judge reads (engine truth, not the render model).
 *  `pwaVersion` (optional) scopes the node set to ONE version of the PWA: `listPwuTypes` filters by pwaId only, but a
 *  PWU_TYPE binds to a VERSIONED PWA (RPH-CON-009), so a republished PWA has two versions' types under one pwaId —
 *  passing the bound pwaVersion keeps the graph to that version (JAN-EXECPLAN §19 L3-C2). Omitted ⇒ all versions. */
export function buildPwaExport(
	pwaId: string,
	engine: EngineHandle = getEngine(),
	pwaVersion?: string
): PwaGraphExport | undefined {
	const pwa = getObject(engine, pwaId);
	if (!pwa) return undefined;
	const nodes = listPwuTypes(engine, pwaId)
		.filter((t) => pwaVersion === undefined || String((t.state.pwaVersion ?? '') as string) === pwaVersion)
		.map((t) => ({
		id: t.id,
		name: String((t.state.name ?? t.id) as string),
		pwuKind: String((t.state.pwuKind ?? '') as string),
		isRoot: Boolean(t.state.isRoot),
		permittedChildTypeIds: arr(t.state.permittedChildTypeIds),
		requiredInputs: arr(t.state.requiredInputs),
		requiredOutputs: arr(t.state.requiredOutputs),
		executionBoundary:
			t.state.executionBoundary === 'DELEGATED_EXTERNAL'
				? ('DELEGATED_EXTERNAL' as const)
				: ('INTERNAL' as const),
		// ⭑⭑ JAN-EXECGOV EG-07d (sponsor decision `G-5`: *"Add both to the export, no new criterion"*). The
		// Reasoning Review is the ONE assurance act that reads the whole PWA, and until now its subject stopped
		// at eight fields — so the reviewer approving a PWA could not see how any of its work would be
		// discharged, while `undertakings/[id]/+page.server.ts` decides `isModelStep` from exactly that value.
		//
		// ⛔ CONDITIONAL SPREADS, NOT DEFAULTS, AND THAT IS THE WHOLE CARE IN THIS EDIT. `?? 'UNDECLARED'` here
		// would tell every reviewer that a type PREDATING the question had been ASKED and DEFERRED — the exact
		// collapse `workDischarge` was introduced to remove, re-created at the surface that reports it.
		...dischargePart(t.state),
		...promptPart(t.state),
		// ⭐⭐ package P F1 (`REG-F-503` remedy 1) — and what the type declares about its work, after the fields above, each
		// carried as stored or left out (`declaredPart`).
		...declaredPart(t.state)
	}));
	return buildPwaGraphExport(
		{
			id: pwaId,
			name: String((pwa.name ?? pwaId) as string),
			domain: String((pwa.domain ?? '') as string),
			version: String((pwa.version ?? '') as string),
			publicationStatus: String((pwa.publicationStatus ?? 'DRAFT') as string),
			// ⭐⭐ The review in parts, B1 (`REG-D-125`; design D3) — and its description, which the root type's review is
			// shown: as stored, or left out.
			...(typeof pwa.description === 'string' ? { description: pwa.description } : {})
		},
		nodes
	);
}
