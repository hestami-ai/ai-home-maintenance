/**
 * `bun run monthly:due` — the monthly Sonar sweep, run by the gate when it is due (JAN-SONARCM D-4; roadmap S4; the
 * sponsor's ruling of 2026-11-18, "gate runs it when due as you recommend"). `gate:tail` runs it after its own steps,
 * so it runs only when the whole gate has passed.
 *
 * When a month has passed since the baseline's last sweep (the same day of the next month, or that month's last day),
 * on a clean, committed tree, outside the floor lane, with the engine installed, and with no other worktree of this
 * clone sweeping for the same due date, it runs `bun run sonar:sweep -- --write`. The sweep writes its record, the
 * falls and a line of the operations page into the tree, for this session to commit: `bun run mutants` refuses a
 * changed tree until then. New findings are listed and fail nothing; an agent named by the sponsor manages what the
 * sweep found. Otherwise it prints that the sweep is due and why it did not run. It exits 0 whatever the sweep found
 * or refused: only a defect in this step itself fails the gate. The gate fails on no date; this one step's work starts
 * on one.
 *
 * The currency review stays out of the gate (the sponsor's ruling; REG-Q-049): `bun run toolchain:review` is the
 * managing agent's command. This step is a marked interim carrier (REG-D-012 (3)): its authority-transfer plan is a
 * scheduled CI job, in the sponsor's words "It might move to the continuous integration (CI) once that is setup".
 */

import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { isAbsolute, join } from 'node:path';
import { BASELINE_FILE, dueDate, OPERATIONS_PAGE, parseBaseline, RECORDS_DIR, type Baseline } from './sonar/baseline.js';
import { JPWB_ROOT } from './sonar/census.js';
import { gitOut } from './sonar/git.js';

/** A claim on one due date's sweep, kept in the clone's shared git folder so that every worktree sees it. */
export interface Claim {
	readonly worktree: string;
	readonly head: string;
	readonly startedAt: string;
	readonly status: 'running' | 'written' | 'failed';
	readonly record?: string;
	readonly reason?: string;
}

export interface ClaimStore {
	read(due: string): Claim | undefined;
	/** Takes the claim, only where none is held (`replace` false), or over a claim found not to hold. */
	take(due: string, claim: Claim, replace: boolean): boolean;
	update(due: string, claim: Claim): void;
}

export interface DueDeps {
	readonly today: string;
	readonly now: number;
	readonly floorLane: boolean;
	readonly worktree: string;
	readonly readBaseline: () => Baseline | undefined;
	readonly uncommitted: () => number;
	readonly head: () => string;
	readonly engineProblem: () => string | undefined;
	readonly claims: ClaimStore;
	readonly recordPresent: (claim: Claim) => boolean;
	readonly sweep: () => number;
	readonly out: (s: string) => void;
}

/** A running claim older than this did not finish: its sweep died, and another gate may run it. */
export const STALE_CLAIM_MS = 3 * 60 * 60 * 1000;

/** Why an existing claim stops this gate from sweeping, or undefined when it does not hold. */
export function claimHolds(claim: Claim, now: number, recordPresent: boolean): string | undefined {
	if (claim.status === 'running' && now - Date.parse(claim.startedAt) < STALE_CLAIM_MS) {
		return `${claim.worktree} began this sweep at ${claim.startedAt} and is running it`;
	}
	if (claim.status === 'written' && recordPresent) {
		return `${claim.worktree} ran it at ${claim.startedAt}; its record, ${claim.record ?? '?'}, lands with that branch`;
	}
	return undefined;
}

const PREFIX = 'monthly:due —';

function notRun(d: DueDeps, due: string, why: string): number {
	d.out(`${PREFIX} the Sonar sweep has been due since ${due}; not run here: ${why}\n`);
	return 0;
}

function banner(d: DueDeps, record: string, code: number): void {
	const lines = [
		`${PREFIX} the monthly Sonar sweep ran (the sponsor's ruling of 2026-11-18). It wrote:`,
		`    ${record}/`,
		`    ${BASELINE_FILE}`,
		`    ${OPERATIONS_PAGE} (one line)`,
		'  Commit these files in their own commit: `bun run mutants` refuses a changed tree until then.',
		code === 0 ? '  It found nothing new.' : '  It found what its record lists; nothing here fails on it.',
		'  An agent named by the sponsor manages what the sweep found.'
	];
	d.out(`${lines.join('\n')}\n`);
}

/** The sweep's exits after which its record is written (0 nothing new, 1 new findings, 4 not as the rules expect). */
const WRITTEN = new Set([0, 1, 4]);

/** Takes this due date's claim; or why another worktree's claim holds it. */
function claimed(d: DueDeps, due: string, mine: Claim): string | undefined {
	if (d.claims.take(due, mine, false)) return undefined;
	const held = d.claims.read(due);
	const why = held === undefined ? undefined : claimHolds(held, d.now, d.recordPresent(held));
	if (why === undefined) d.claims.take(due, mine, true);
	return why;
}

function sweepNow(d: DueDeps, due: string, mine: Claim): void {
	const record = `${RECORDS_DIR}/sweep-${d.today}`;
	const code = d.sweep();
	if (WRITTEN.has(code)) {
		d.claims.update(due, { ...mine, status: 'written', record });
		banner(d, record, code);
		return;
	}
	d.claims.update(due, { ...mine, status: 'failed', reason: `the sweep exited ${code}` });
	d.out(`${PREFIX} the Sonar sweep did not finish (it exited ${code}, its reason above); nothing was written, and the next gate tries again\n`);
}

/** The step: whether the sweep is due and may run here, and if so, the sweep. Always 0. */
export function runDue(d: DueDeps): number {
	const b = d.readBaseline();
	if (b === undefined) {
		d.out(`${PREFIX} no engine baseline yet; the first sweep is \`bun run sonar:sweep -- --first\`\n`);
		return 0;
	}
	const due = dueDate(b.lastSweep.date);
	if (d.today < due) {
		d.out(`${PREFIX} the Sonar sweep is next due on ${due} (last swept ${b.lastSweep.date})\n`);
		return 0;
	}
	if (d.floorLane) return notRun(d, due, 'the floor lane runs the floor Node, and the runner runs only on the day-to-day one');
	const dirty = d.uncommitted();
	if (dirty > 0) return notRun(d, due, `the tree has ${dirty} uncommitted path(s), and a sweep's record names a commit`);
	const engine = d.engineProblem();
	if (engine !== undefined) return notRun(d, due, engine);
	const mine: Claim = { worktree: d.worktree, head: d.head(), startedAt: new Date(d.now).toISOString(), status: 'running' };
	const held = claimed(d, due, mine);
	if (held !== undefined) return notRun(d, due, held);
	sweepNow(d, due, mine);
	return 0;
}

// ── The step on a checkout ───────────────────────────────────────────────────────────────────────────────────────

function claimFolder(root: string): string {
	const common = gitOut(root, ['rev-parse', '--git-common-dir']).trim();
	return join(isAbsolute(common) ? common : join(root, common), 'jpwb-monthly');
}

function fileClaims(folder: string): ClaimStore {
	const path = (due: string): string => join(folder, `sonar-sweep-${due}.json`);
	return {
		read(due) {
			try {
				return JSON.parse(readFileSync(path(due), 'utf8')) as Claim;
			} catch {
				return undefined;
			}
		},
		take(due, claim, replace) {
			mkdirSync(folder, { recursive: true });
			try {
				writeFileSync(path(due), JSON.stringify(claim), { flag: replace ? 'w' : 'wx' });
				return true;
			} catch {
				return false;
			}
		},
		update(due, claim) {
			writeFileSync(path(due), JSON.stringify(claim));
		}
	};
}

function engineProblem(root: string): string | undefined {
	const core = createRequire(import.meta.url)('./sonar/runner-core.cjs') as {
		pinsFromMatrix: (m: unknown) => unknown;
		sonarLintPaths: (m: unknown) => unknown;
		findEngine: (paths: unknown, pins: unknown) => unknown;
	};
	try {
		const matrix = JSON.parse(readFileSync(join(root, 'scripts/toolchain/matrix.json'), 'utf8')) as unknown;
		const machine = JSON.parse(readFileSync(join(root, 'scripts/toolchain/machine-paths.json'), 'utf8')) as unknown;
		core.findEngine(core.sonarLintPaths(machine), core.pinsFromMatrix(matrix));
		return undefined;
	} catch (e) {
		return `the engine is not here (${e instanceof Error ? e.message : String(e)})`;
	}
}

/** The baseline, or undefined where none is; a baseline that fails its form is a defect, and throws. */
function readBaseline(root: string): Baseline | undefined {
	const path = join(root, BASELINE_FILE);
	if (!existsSync(path)) return undefined;
	const parsed = parseBaseline(readFileSync(path, 'utf8'));
	if (parsed.baseline === undefined) throw new Error(`monthly:due: ${parsed.problems.join('; ')}`);
	return parsed.baseline;
}

function recordPresent(root: string, claim: Claim): boolean {
	if (claim.record === undefined) return false;
	if (existsSync(join(claim.worktree, claim.record, 'run.json'))) return true;
	return gitOut(root, ['log', '--all', '--format=%H', '-1', '--', `${claim.record}/run.json`]).trim() !== '';
}

export function main(root = JPWB_ROOT, out: (s: string) => void = (s) => process.stdout.write(s)): number {
	return runDue({
		today: new Date().toISOString().slice(0, 10),
		now: Date.now(),
		floorLane: process.env.JPWB_TOOLCHAIN_FLOOR_LANE === '1',
		worktree: root,
		readBaseline: () => readBaseline(root),
		uncommitted: () => gitOut(root, ['status', '--porcelain', '--', '.']).split('\n').filter((l) => l.trim() !== '').length,
		head: () => gitOut(root, ['rev-parse', 'HEAD']).trim(),
		engineProblem: () => engineProblem(root),
		claims: fileClaims(claimFolder(root)),
		recordPresent: (c) => recordPresent(root, c),
		sweep: () => spawnSync(process.execPath, ['run', 'sonar:sweep', '--write'], { cwd: root, stdio: 'inherit', windowsHide: true }).status ?? 1,
		out
	});
}

if (import.meta.main) process.exit(main());
