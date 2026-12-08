// ⭐⭐ `JAN-EXEC` Phase 7, THE REVIEW OF AN AUTHORED PWA IN PARTS, B3 and B4 (`REG-D-125`; DESIGN-authoring-review-in-parts.md
// D1, D5, D6, D7, D8; roadmap 9a.4, 9a.5) — THE FLOOR, ONE ROUND, RECORDED PART BY PART, AND READ BACK AS ONE ROUND.
//
// `runPwaFloor` reviewed a PWA as ONE graph, in one prompt, and one reviewer saw about half of a 16-type PWA once each
// type's prompt and policies were exported (`REG-F-571`). Now it runs the two deterministic policies once over the PWA
// and the Reasoning Review once over each type, its subject the type; it composes each part on its own, folds them to
// the strictest unresolved part's, and records the round under one floor-run token. `loadPwaFloor` reads the latest
// round back with its complete expected part inventory.
//
// ⭑ A REAL ENGINE, THE REAL RECORDER, THE REAL VALIDATOR — its model replaced at the `print` seam by a reply chosen per
// part, read off the part's own subject line. No model is called.
import { vi } from 'vitest';

vi.hoisted(() => {
	process.env.RPH_DEMO_MODE = 'test';
});

import { listByType, type AuthedEngineHandle } from '@janumipwb/rph-engine';
import type { DomainCommand } from '@janumipwb/rph-contracts';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { SESSION_CREDENTIAL } from './identity.js';
import { getEngine, mintUiId, resetEngine } from './workbench.js';
import {
	classifyFloorRemediation,
	escalationRecommendationNote,
	floorBlockedHint,
	floorFailedReviews,
	loadPwaFloor,
	loadSubjectFloor,
	partsDisposition,
	reasoningReviewCriteria,
	refineDirective,
	runPwaFloor,
	type FloorObservationView,
	type FloorPartView,
	type FloorProducer,
	type FloorView
} from './floor.js';
import { clearingJudgement, withLiveReviewerSeam } from './assurance/clearing-reviewer.testing.js';
import { DEMO_POLICY_ID, DEMO_POLICY_PAYLOAD } from './assurance/demo-policy.js';
import { registerStipulation } from './stipulations.js';
import {
	beginAuthoringTurn,
	clearAuthoringTurns,
	hashAuthoringSubject,
	markAuthoringTurnAssured,
	markAuthoringTurnValid
} from './authoring-turn.js';

// ⭐⭐ `JAN-EXEC` Phase 7, package Z1 — D50 (`REG-D-146`): the product's configured decision model, whose potential
// indications every review asks for before its first reviewer call, stood in for by a double that calls no model —
// as the reviewer's program is. ~~⛔ Production configures none until package Z2, and refuses the review.~~ ⛔ MOVED 2026-11-07
// (`JAN-EXEC` Phase 7, package Z2b): production configures the client from its settings since package Z2a — the server and the
// model (`decision-model.ts`), held to D54's records' identity — and, unconfigured, refuses the review.
vi.mock('./assurance/decision-model.js', async (importOriginal) => {
	const { TEST_INDICATIONS } = await import('./assurance/indications.testing.js');
	// ⭑ Package L8 (D63): the module's own exports kept — the floor registry reads ~~DECISION_MODEL_ALSO_ACCEPTED~~ DECISION_MODEL_ACCEPTS_LATER_VERSIONS from it (D105; restated 2026-12-07) — and the client alone stood in for.
	return { ...(await importOriginal<typeof import('./assurance/decision-model.js')>()), configuredIndications: () => TEST_INDICATIONS };
});

const PWA = 'pwa_01ARZ3NDEKTSV4RRFFQ69G5Q00';
/** Three types, defined in this order — the export's, and so the parts'. */
const ROOT = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5Q10';
const BUILD = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5Q11';
const CHECK = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5Q12';
const PRODUCER: FloorProducer = {
	agentId: 'jpwb-authoring-agent',
	modelId: 'pi-authoring',
	providerId: 'janumi'
};
const REVIEW = 'floor.reasoning-review';

let session: AuthedEngineHandle;
let sequence = 0;

function send(commandType: string, aggregateType: string, id: string, payload: unknown, correlationId = 'setup') {
	sequence += 1;
	const command: DomainCommand = {
		commandId: `parts-setup-${sequence}`,
		commandType,
		commandSchemaVersion: 1,
		targetAggregateType: aggregateType,
		targetAggregateId: id,
		issuedAt: '2026-10-23T09:00:00Z',
		correlationId,
		idempotencyKey: `parts-setup-${sequence}`,
		payload
	};
	const r = session.dispatch(command);
	expect(r.status, `arrangement: ${commandType} ${id} — ${r.error?.message ?? ''}`).toBe('ACCEPTED');
}

function defineType(id: string, name: string, isRoot: boolean, children: string[] = []) {
	send('DefinePwuType', 'PWU_TYPE', id, {
		pwuTypeId: id,
		pwaId: PWA,
		pwuKind: name.toUpperCase(),
		name,
		purpose: `${name} the work`,
		isRoot,
		permittedChildTypeIds: children,
		requiredInputs: [],
		requiredOutputs: [],
		requiredAssurancePolicyIds: []
	});
}

/** The type a part's prompt reviews: its subject line's type id, which the export writes first. */
const partOf = (prompt: string): string | undefined => /\{"subject":\{"type":\{"id":"([^"]+)"/.exec(prompt)?.[1];

/** A reply faulting the policy's first criterion with `statement`, every other criterion answered unfailed. */
const rejecting = (statement: string): string =>
	JSON.stringify({
		findings: reasoningReviewCriteria(session).map((c, i) => ({
			criterionId: c.id,
			failed: i === 0,
			statement: i === 0 ? statement : 'evaluated; the failure class is absent'
		})),
		recommendation: 'REJECTED',
		residualUncertainty: []
	});
/** A clean reply its reviewer recommends ESCALATED — rule (a)'s subject (`REG-D-089`). */
const escalatingClean = (): string =>
	JSON.stringify({ ...JSON.parse(clearingJudgement(reasoningReviewCriteria(session))), recommendation: 'ESCALATED' });

/** Run the floor on canonical with a reply per part (`answers[typeId]`, a clean one otherwise); the prompts in order. */
async function runRound(
	answers: Record<string, string | (() => never)> = {},
	opts: { readonly priorFindings?: readonly FloorObservationView[]; readonly candidateSubjectHash?: string } = {}
): Promise<{ readonly floor: FloorView | undefined; readonly prompts: string[] }> {
	const prompts: string[] = [];
	const floor = await withLiveReviewerSeam(() =>
		runPwaFloor(
			PWA,
			{
				prompt: 'Author the realization of wordfreq.',
				producer: PRODUCER,
				canonical: session,
				...opts,
				print: async (prompt) => {
					prompts.push(prompt);
					const answer = answers[partOf(prompt) ?? ''];
					if (typeof answer === 'function') return answer();
					return answer ?? clearingJudgement(reasoningReviewCriteria(session));
				}
			},
			session
		)
	);
	return { floor, prompts };
}

/** The classifier's guidance for valid subject findings, verbatim (`floor.ts`) — restated, so a change to it reddens here. */
const REFINE_GUIDANCE =
	'PublishPwa remains blocked while valid Reasoning Review findings are open. Revise the reviewed PWA graph and/or its recorded professional rationale as the coded findings require, then rerun assurance.';
/** ⭐ Package E, E1 — what the guidance adds beside parts whose reviews failed operationally, each named as the host names it. */
const failedBeside = (...parts: string[]): string => {
	const named: string[] = [];
	for (let i = 0; i < parts.length; i += 2) named.push(`"${parts[i + 1]}" (${parts[i]})`);
	return `The Reasoning Review of ${named.join(', ')} failed operationally and recorded no finding: that failure is not a defect in the PWA, and every type, the failed ones included, is reviewed again when assurance reruns.`;
};
/** The classifier's guidance for a review that did not execute, verbatim. */
const EXECUTION_FAILED_GUIDANCE =
	'PublishPwa remains blocked because the mandatory Reasoning Review did not execute. Configure or retry the reviewer; if it remains unavailable, change to a permitted independent validator and rerun assurance. Do not revise the PWA or record a waiver in response to this execution failure.';
/** A call that got no reply — the reviewing tool's throw, which the validator records `VALIDATOR_EXECUTION_FAILED`. */
const noResponse = (): never => {
	throw new Error('the reviewing tool did not respond');
};

const review = (f: FloorView | undefined) => f?.policies.find((p) => p.policyId === REVIEW);
const assessments = () => listByType(session, 'ASSURANCE_ASSESSMENT');
const subjectOf = (row: { readonly state: Record<string, unknown> }) => (row.state.subjectObjectIds as string[])[0];
const firstEventOf = (id: string) => session.readAllEvents().find((e) => e.aggregateId === id)!;

beforeEach(() => {
	sequence = 0;
	process.env.JPWB_ASSURANCE_TOOL = 'agy';
	process.env.JPWB_JUDGE_MODEL = 'test-judge-model';
	clearAuthoringTurns();
	resetEngine('empty');
	session = getEngine().as(SESSION_CREDENTIAL);
	send('CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', PWA, {
		pwaId: PWA,
		name: 'wordfreq',
		description: 'A PWA reviewed in parts.',
		domain: 'software',
		version: '1.0.0'
	});
	defineType(BUILD, 'Build', false);
	defineType(CHECK, 'Check', false);
	defineType(ROOT, 'Realize', true, [BUILD, CHECK]);
});
afterEach(() => {
	clearAuthoringTurns();
	delete process.env.JPWB_ASSURANCE_TOOL;
	delete process.env.JPWB_JUDGE_MODEL;
});

describe('⭐⭐ B3 — one round, one review per type, recorded part by part under one token', () => {
	it('⭐ RED — the round records each type’s review under the type at its stored version, the two deterministic policies under the PWA, all under one floor-run token', async () => {
		// PREDICTED RED BEFORE B3: one reasoning-review assessment, its subject the PWA, and one prompt over the whole graph.
		const { floor, prompts } = await runRound({}, { candidateSubjectHash: 'sha256:candidate' });
		expect(prompts.map(partOf), 'one prompt per part, sequentially, in export order').toEqual([BUILD, CHECK, ROOT]);
		const rows = assessments();
		expect(
			rows.map((a) => `${String(a.state.assurancePolicyId)}@${subjectOf(a)}`).sort(),
			'one review per type, the deterministic policies over the PWA'
		).toEqual(
			[
				`floor.identity-provenance@${PWA}`,
				`floor.schema-invariant@${PWA}`,
				`${REVIEW}@${BUILD}`,
				`${REVIEW}@${CHECK}`,
				`${REVIEW}@${ROOT}`
			].sort()
		);
		for (const a of rows.filter((x) => x.state.assurancePolicyId === REVIEW)) {
			const typeId = subjectOf(a);
			expect(
				(a.state.subjectSemanticVersions as Record<string, number>)[typeId],
				'the review is bound to the version the store holds of its type'
			).toBe(session.loadObject(typeId)!.semanticVersion);
		}
		const tokens = new Set(rows.map((a) => firstEventOf(a.id).correlationId));
		expect([...tokens], 'one token for the whole round').toHaveLength(1);
		expect([...tokens][0]).toMatch(/^authoring-floor:sha256:candidate:floorrun_/);
		// ⛔ A COMMAND PREFIX OF ITS OWN FOR EACH PLAN: the recorder numbers its commands from one in every plan, and a
		// repeated idempotency key is answered DUPLICATE — accepted by the recorder, and never applied. So every plan's
		// review is there above, and each is concluded here.
		expect(rows.map((a) => a.state.assessmentState), 'a plan’s commands were answered for another’s').toEqual(
			rows.map(() => 'SATISFIED')
		);
		expect(floor?.parts?.map((p) => [p.typeId, p.typeName, p.disposition])).toEqual([
			[BUILD, 'Build', 'SATISFIED'],
			[CHECK, 'Check', 'SATISFIED'],
			[ROOT, 'Realize', 'SATISFIED']
		]);
		expect(floor?.satisfied).toBe(true);
	});

	it('⭐ each part’s reviewer exchanges are recorded under the part’s own subject, with the round’s token', async () => {
		await runRound();
		const exchanges = listByType(session, 'MODEL_EXCHANGE').map((r) => r.state as Record<string, unknown>);
		expect(
			exchanges.map((e) => [e.subjectObjectId, e.subjectObjectType, e.subjectSemanticVersion]),
			'an exchange recorded under the PWA instead of its type'
		).toEqual(
			[BUILD, CHECK, ROOT].map((id) => [id, 'PWU_TYPE', session.loadObject(id)!.semanticVersion])
		);
		const token = firstEventOf(assessments()[0]!.id).correlationId;
		expect(new Set(exchanges.map((e) => e.runToken)), 'the exchanges carry the round’s token').toEqual(new Set([token]));
	});

	it('⛔ ONE REJECTED PART AMONG SATISFIED ONES KEEPS THE PWA REJECTED — its findings carry its type, from the host', async () => {
		const { floor } = await runRound({ [CHECK]: rejecting('The check reports runs it never made.') });
		expect(floor?.parts?.map((p) => p.disposition)).toEqual(['SATISFIED', 'REJECTED', 'SATISFIED']);
		expect(review(floor)?.disposition, 'the strictest part').toBe('REJECTED');
		expect(floor?.aggregate).toBe('REJECTED');
		expect(floor?.satisfied).toBe(false);
		const remediation = classifyFloorRemediation(floor!);
		expect(remediation.action).toBe('REFINE_SUBJECT');
		expect(remediation.findings.map((f) => [f.typeId, f.typeName, f.statement])).toEqual([
			[CHECK, 'Check', 'The check reports runs it never made.']
		]);
		// ⭐ AND THE READ-BACK IS THE SAME ROUND, PART BY PART.
		const back = loadPwaFloor(PWA, session);
		expect(back?.parts?.map((p) => p.disposition)).toEqual(['SATISFIED', 'REJECTED', 'SATISFIED']);
		expect(back?.aggregate).toBe('REJECTED');
		expect(review(back)?.observations.map((o) => o.typeId)).toEqual([CHECK]);
	});

	it('⛔ an OPERATIONAL failure of one part leaves the review incomplete, and never becomes a graph-edit instruction of its own — ⭐ beside another part’s finding, the round is answered by revision (package E, E1)', async () => {
		// ⭐ A DELIBERATE EXPECTATION CHANGE (the lead's decision on package B's check): this held the round to
		// RETRY_OR_CONFIGURE_REVIEWER, no finding and no refinement — while the panel listed Check's finding. Now Check's finding
		// goes back, Build's failed review is named beside it, and neither is a finding about Build.
		const { floor } = await runRound({
			[BUILD]: () => {
				throw new Error('the reviewing tool did not respond');
			},
			[CHECK]: rejecting('The check reports runs it never made.')
		});
		expect(floor?.parts?.map((p) => p.disposition)).toEqual(['INCONCLUSIVE', 'REJECTED', 'SATISFIED']);
		expect(
			floor?.parts?.[0]?.observations.map((o) => o.code),
			'arrangement: Build’s review did not fail operationally'
		).toContain('VALIDATOR_EXECUTION_FAILED');
		expect(floor?.satisfied, 'the round was treated as SATISFIED').toBe(false);
		const remediation = classifyFloorRemediation(floor!);
		expect(remediation.action, 'the rejected part’s finding was not answered by revision').toBe('REFINE_SUBJECT');
		expect(remediation.autoRefine, 'the one automatic refinement does not run').toBe(true);
		expect(
			remediation.findings.map((f) => [f.typeId, f.typeName, f.code, f.statement]),
			'a failed part’s record became a finding'
		).toEqual([[CHECK, 'Check', reasoningReviewCriteria(session)[0]!.id, 'The check reports runs it never made.']]);
		expect(remediation.failedParts, 'the failed part is not named').toEqual([{ typeId: BUILD, typeName: 'Build' }]);
		expect(remediation.guidance).toBe(`${REFINE_GUIDANCE} ${failedBeside(BUILD, 'Build')}`);
	});

	it('⛔ an independence-invalid review blocks the round, and is answered by changing the reviewer', async () => {
		// The producer named as the reviewer's own model: every part's review fails §8.12's DIFFERENT_MODEL.
		const prompts: string[] = [];
		const floor = await withLiveReviewerSeam(() =>
			runPwaFloor(
				PWA,
				{
					prompt: 'Author it.',
					producer: { ...PRODUCER, modelId: 'test-judge-model', providerId: 'google' },
					canonical: session,
					print: async (prompt) => {
						prompts.push(prompt);
						return clearingJudgement(reasoningReviewCriteria(session));
					}
				},
				session
			)
		);
		expect(prompts, 'arrangement: every part was reviewed').toHaveLength(3);
		expect(floor?.parts?.every((p) => !p.independenceOk)).toBe(true);
		expect(floor?.satisfied).toBe(false);
		expect(classifyFloorRemediation(floor!).action).toBe('CHANGE_REVIEWER');
	});

	it('⭑ rule (a) across the round — a clean part its reviewer escalates beside a REJECTED part stays SATISFIED, its recommendation recorded beside it', async () => {
		const { floor } = await runRound({
			[BUILD]: escalatingClean(),
			[CHECK]: rejecting('The check reports runs it never made.')
		});
		expect(floor?.parts?.map((p) => p.disposition), 'the escalation was put in place of the block').toEqual([
			'SATISFIED',
			'REJECTED',
			'SATISFIED'
		]);
		expect(floor?.parts?.[0]?.observations.map((o) => o.code)).toEqual(['REVIEWER_RECOMMENDED_ESCALATION']);
		expect(classifyFloorRemediation(floor!).action).toBe('REFINE_SUBJECT');
		// CONTROL — nothing else blocking in the round: the same clean reply escalates its part, and the round routes to a human.
		const clean = await runRound({ [BUILD]: escalatingClean() });
		expect(clean.floor?.parts?.map((p) => p.disposition)).toEqual(['ESCALATED', 'SATISFIED', 'SATISFIED']);
		expect(review(clean.floor)?.disposition).toBe('ESCALATED');
		expect(classifyFloorRemediation(clean.floor!).action).toBe('ESCALATE_REVIEW');
	});

	it('⭐ B6 — each part is asked about with its PWA: a part’s own registration answers that part, the PWA’s every part', async () => {
		delete process.env.JPWB_ASSURANCE_TOOL;
		registerStipulation(getEngine(), { pwaId: PWA, framing: 'PWA_TYPE', typeId: CHECK, remaining: 'CLEAN' });
		const one = await runPwaFloor(PWA, { prompt: 'Author it.', producer: PRODUCER }, session);
		expect(one?.parts?.map((p) => p.disposition), 'only the registered part was stipulated').toEqual([
			'INCONCLUSIVE',
			'SATISFIED',
			'INCONCLUSIVE'
		]);
		registerStipulation(getEngine(), { pwaId: PWA, framing: 'PWA_TYPE', remaining: 'CLEAN' });
		const every = await runPwaFloor(PWA, { prompt: 'Author it.', producer: PRODUCER }, session);
		expect(every?.parts?.map((p) => p.disposition)).toEqual(['SATISFIED', 'SATISFIED', 'SATISFIED']);
	});
});

describe('⭐⭐ B3 — the round read back: the complete expected inventory, never an older part’s result', () => {
	it('⛔ a partial newer round borrows nothing: its missing parts are MISSING, and the floor is not satisfied', async () => {
		await runRound();
		expect(loadPwaFloor(PWA, session)?.satisfied, 'arrangement: round one satisfied').toBe(true);
		// A newer round that recorded its deterministic policy and nothing else — as a round whose recording stopped.
		const assessmentId = mintUiId('asmt');
		const version = session.loadObject(PWA)!.semanticVersion;
		send(
			'RequestAssuranceAssessment',
			'ASSURANCE_ASSESSMENT',
			assessmentId,
			{
				assessmentId,
				assurancePolicyId: 'floor.schema-invariant',
				policyVersion: '1',
				subjectObjectIds: [PWA],
				subjectSemanticVersions: { [PWA]: version },
				claimIds: []
			},
			'authoring-floor:floorrun_partial'
		);
		const back = loadPwaFloor(PWA, session);
		expect(back?.reasoningReviewRunToken, 'the round with no part names no reviewer run').toBeUndefined();
		expect(back?.parts?.map((p) => p.disposition), 'an older round’s part was borrowed').toEqual([
			'MISSING',
			'MISSING',
			'MISSING'
		]);
		expect(back?.satisfied).toBe(false);
		expect(back?.aggregate).toBe('UNASSESSED');
	});

	it('⛔ a review bound to another version of its type is stale, and a type added since the round is missing: the inventory is the store’s now', async () => {
		await runRound();
		const round = loadPwaFloor(PWA, session)?.reasoningReviewRunToken;
		// The round's latest review of BUILD, bound to a version the store does not hold.
		const assessmentId = mintUiId('asmt');
		const stale = session.loadObject(BUILD)!.semanticVersion + 1;
		send(
			'RequestAssuranceAssessment',
			'ASSURANCE_ASSESSMENT',
			assessmentId,
			{
				assessmentId,
				assurancePolicyId: REVIEW,
				policyVersion: '1',
				subjectObjectIds: [BUILD],
				subjectSemanticVersions: { [BUILD]: stale },
				claimIds: []
			},
			round
		);
		const after = loadPwaFloor(PWA, session);
		expect(after?.parts?.map((p) => [p.typeId, p.disposition])).toEqual([
			[BUILD, 'MISSING'],
			[CHECK, 'SATISFIED'],
			[ROOT, 'SATISFIED']
		]);
		expect(after?.satisfied).toBe(false);
		const added = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5Q13';
		defineType(added, 'Report', false);
		expect(loadPwaFloor(PWA, session)?.parts?.map((p) => p.typeId)).toEqual([BUILD, CHECK, ROOT, added]);
		expect(loadPwaFloor(PWA, session)?.parts?.at(-1)?.disposition).toBe('MISSING');
	});

	it('⭐ the execution plane’s reader of ONE subject’s floor lists its review’s findings and never the reviewer’s recommendation', async () => {
		// `loadSubjectFloor` is the per-policy reader `loadPwaFloor` was before the review in parts — the stopped-unit
		// recovery reads a work product's floor through it. Asked of one reviewed type, it reads that review alone.
		const escalatedFault = JSON.stringify({ ...JSON.parse(rejecting('The check reports runs it never made.')), recommendation: 'ESCALATED' });
		await runRound({ [CHECK]: escalatedFault });
		const one = loadSubjectFloor(CHECK, session);
		expect(review(one)?.observations.map((o) => o.code), 'arrangement: a finding and the recommendation').toEqual([
			reasoningReviewCriteria(session)[0]!.id,
			'REVIEWER_RECOMMENDED_ESCALATION'
		]);
		expect(one?.reasoningGaps).toEqual(['The check reports runs it never made.']);
		expect(one?.parts, 'a subject’s floor is no round of parts').toBeUndefined();
	});

	it('⭐ the fold — strictest unresolved, a PWA with no part UNASSESSED, an escalation kept as itself only alone', () => {
		const of = (...ds: string[]) => partsDisposition(ds.map((disposition) => ({ disposition })));
		expect(of(), 'the fold of nothing is not a pass').toBe('UNASSESSED');
		expect(of('SATISFIED', 'SATISFIED')).toBe('SATISFIED');
		expect(of('SATISFIED', 'REJECTED', 'MISSING')).toBe('REJECTED');
		expect(of('SATISFIED', 'MISSING')).toBe('UNASSESSED');
		expect(of('SATISFIED', 'ASSESSING')).toBe('UNASSESSED');
		expect(of('SATISFIED', 'CONDITIONALLY_SATISFIED')).toBe('CONDITIONALLY_SATISFIED');
		expect(of('SATISFIED', 'ESCALATED')).toBe('ESCALATED');
		expect(of('INCONCLUSIVE', 'ESCALATED')).toBe('INCONCLUSIVE');
	});
});

describe('⭐⭐ B4 — the turn: findings by type, the whole inventory again after refinement, acceptance of the exact candidate', () => {
	const finding = (typeId: string, typeName: string, statement: string, code = 'RR-01-no-problem-substitution') => ({
		code,
		severity: 'BLOCKING',
		statement,
		typeId,
		typeName
	});

	it('⭐ RED — the refinement directive groups the findings by the type the HOST names, whatever the prose names', () => {
		// PREDICTED RED BEFORE B4: a flat, numbered list of the round's first six findings, no type named.
		const directive = refineDirective('Build wordfreq.', [
			finding(BUILD, 'Build', 'The type "Check" skips its failure paths.'),
			finding(CHECK, 'Check', 'Reports a run it never made.')
		]);
		expect(directive).toContain(
			`Findings about the type "Build" (${BUILD}):\n1. [RR-01-no-problem-substitution] The type "Check" skips its failure paths.`
		);
		expect(directive).toContain(
			`Findings about the type "Check" (${CHECK}):\n1. [RR-01-no-problem-substitution] Reports a run it never made.`
		);
		expect(directive.indexOf('"Build"'), 'the types in the order their findings came').toBeLessThan(
			directive.indexOf('"Check" (')
		);
	});

	it('⛔ a bound on a type’s findings says what it left out — and a later type’s findings are never dropped', () => {
		const many = Array.from({ length: 8 }, (_, i) => finding(BUILD, 'Build', `Build finding ${i + 1}.`));
		const directive = refineDirective('Build wordfreq.', [...many, finding(ROOT, 'Realize', 'The root claims too much.')]);
		expect(directive).toContain('6. [RR-01-no-problem-substitution] Build finding 6.');
		expect(directive).not.toContain('Build finding 7.');
		expect(directive).toContain('(2 further finding(s) about this type are not listed here.)');
		expect(directive, 'a later type’s finding was dropped').toContain(
			`Findings about the type "Realize" (${ROOT}):\n1. [RR-01-no-problem-substitution] The root claims too much.`
		);
		// CONTROL — a type within its bound says nothing of omissions.
		expect(refineDirective('x', [finding(ROOT, 'Realize', 'One.')])).not.toContain('not listed here');
	});

	it('⭐ the re-review shows each part its OWN prior findings, never another type’s', async () => {
		const { prompts } = await runRound({}, {
			priorFindings: [finding(CHECK, 'Check', 'Reports a run it never made.')]
		});
		const shown = prompts.map((p) => [partOf(p), p.includes('Reports a run it never made.')]);
		expect(shown).toEqual([
			[BUILD, false],
			[CHECK, true],
			[ROOT, false]
		]);
	});

	it('⭐ after a refinement that removes one type and adds another, the round reviews the refined inventory under a new token, and no earlier result survives', async () => {
		await runRound({ [CHECK]: rejecting('Reports a run it never made.') });
		const first = new Set(assessments().map((a) => firstEventOf(a.id).correlationId));
		// The refinement: the check is removed, a report is added.
		send('EditPwuType', 'PWU_TYPE', ROOT, { pwuTypeId: ROOT, permittedChildTypeIds: [BUILD] });
		send('RemovePwuType', 'PWU_TYPE', CHECK, { pwuTypeId: CHECK });
		const report = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5Q14';
		defineType(report, 'Report', false);
		send('EditPwuType', 'PWU_TYPE', ROOT, { pwuTypeId: ROOT, permittedChildTypeIds: [BUILD, report] });
		const { floor, prompts } = await runRound();
		expect(prompts.map(partOf), 'the refined inventory, the removed type not reviewed').toEqual([BUILD, ROOT, report]);
		const second = [...new Set(assessments().map((a) => firstEventOf(a.id).correlationId))].filter((t) => !first.has(t));
		expect(second, 'a new round token').toHaveLength(1);
		expect(floor?.parts?.map((p) => [p.typeId, p.disposition])).toEqual([
			[BUILD, 'SATISFIED'],
			[ROOT, 'SATISFIED'],
			[report, 'SATISFIED']
		]);
		const back = loadPwaFloor(PWA, session);
		expect(back?.parts?.map((p) => p.typeId)).toEqual([BUILD, ROOT, report]);
		expect(back?.reasoningReviewRunToken).toBe(second[0]);
		expect(back?.satisfied, 'an earlier round’s rejection survived into the new one').toBe(true);
	});

	it('⛔ acceptance binds the complete candidate: a type changed after its round was reviewed is refused as stale', async () => {
		const turn = beginAuthoringTurn(PWA);
		const reviewed = markAuthoringTurnValid(turn);
		const floor = await withLiveReviewerSeam(() =>
			runPwaFloor(
				PWA,
				{
					prompt: 'Author it.',
					producer: PRODUCER,
					candidateSubjectHash: reviewed,
					print: async () => clearingJudgement(reasoningReviewCriteria(session))
				},
				turn.engine
			)
		);
		expect(floor?.satisfied, 'arrangement: the round satisfied the candidate').toBe(true);
		expect(turn.broker.editType(CHECK, { purpose: 'Check something else' }).ok).toBe(true);
		expect(hashAuthoringSubject(turn), 'arrangement: the candidate changed').not.toBe(reviewed);
		expect(() => markAuthoringTurnAssured(turn, reviewed)).toThrow(
			`Assurance is stale: reviewer subject ${reviewed}, current candidate ${hashAuthoringSubject(turn)}.`
		);
	});
});

// ⭐⭐ The review in parts, PACKAGE E — what the checks of packages B and C left to the lead, as the lead decided it
// (DESIGN-authoring-review-in-parts.md D5, D6, D8). E1: a round whose concluded parts ask for revision is answered by revision
// beside parts whose reviews failed operationally, the failed parts named and reviewed again. E3: a PWA with no type had
// nothing to review. E2: a waiver of a part's finding names the part's type, and the PWA's floor reads it as covering the PWA.

/** One part of a round as a reader hands it, each observation carrying the part's type. */
const partView = (
	typeId: string,
	typeName: string,
	disposition: string,
	observations: readonly { readonly code: string; readonly severity: string; readonly statement: string }[],
	independenceOk = true
): FloorPartView => ({
	typeId,
	typeName,
	semanticVersion: 1,
	disposition,
	independenceOk,
	observations: observations.map((o) => ({ ...o, typeId, typeName }))
});
/** A round over `parts`, folded as the floor folds one, beside two deterministic policies that passed. */
const roundOf = (parts: readonly FloorPartView[]): FloorView => ({
	subjectId: PWA,
	aggregate: partsDisposition(parts),
	satisfied: false,
	waived: false,
	policies: [
		{ policyId: 'floor.schema-invariant', disposition: 'SATISFIED', independenceOk: true, observations: [] },
		{ policyId: 'floor.identity-provenance', disposition: 'SATISFIED', independenceOk: true, observations: [] },
		{
			policyId: REVIEW,
			disposition: partsDisposition(parts),
			independenceOk: parts.every((p) => p.independenceOk),
			observations: parts.flatMap((p) => p.observations)
		}
	],
	reasoningGaps: [],
	parts
});

describe('⭐⭐ Package E, E1 — revision beside parts whose reviews failed operationally', () => {
	it('⭐ the read-back says it, and so do the hint and the directive: revise for the concluded part’s finding, the failed part named and reviewed again', async () => {
		await runRound({ [BUILD]: noResponse, [CHECK]: rejecting('The check reports runs it never made.') });
		const back = loadPwaFloor(PWA, session)!;
		const remediation = classifyFloorRemediation(back);
		expect([remediation.action, remediation.autoRefine, remediation.failedParts]).toEqual([
			'REFINE_SUBJECT',
			true,
			[{ typeId: BUILD, typeName: 'Build' }]
		]);
		expect(remediation.findings.map((f) => f.typeId), 'a finding not the concluded part’s').toEqual([CHECK]);
		expect(floorBlockedHint(back), 'the hint said revising does not address it').toBe('REVISE_BESIDE_FAILED_REVIEWS');
		expect(floorFailedReviews(back)).toBe(`"Build" (${BUILD})`);
		const directive = refineDirective('Build wordfreq.', remediation.findings, remediation.failedParts);
		expect(directive).toContain(`Findings about the type "Check" (${CHECK}):\n1. [`);
		expect(directive, 'the directive does not name the failed part').toContain(
			`\n\nThe review of 1 type(s) failed operationally and recorded no finding about them; every type, these included, is reviewed again after this revision. Do not change them on account of that failure:\n- "Build" (${BUILD})\n\nOriginal intent: Build wordfreq.`
		);
		expect(directive, 'the failed part’s record was sent as a finding').not.toContain('the reviewing tool did not respond');
	});

	it('⭑ CONTROL — every part’s review failed: the retry answer stands, whole, and no part is named', async () => {
		const { floor } = await runRound({ [BUILD]: noResponse, [CHECK]: noResponse, [ROOT]: noResponse });
		expect(floor?.parts?.map((p) => p.disposition), 'arrangement: every part failed').toEqual([
			'INCONCLUSIVE',
			'INCONCLUSIVE',
			'INCONCLUSIVE'
		]);
		expect(classifyFloorRemediation(floor!)).toEqual({
			action: 'RETRY_OR_CONFIGURE_REVIEWER',
			autoRefine: false,
			findings: [],
			guidance: EXECUTION_FAILED_GUIDANCE
		});
		expect(floorBlockedHint(floor!)).toBe('NOT_BY_REVISION');
		expect(floorFailedReviews(floor!)).toBeUndefined();
	});

	it('⭑ CONTROL — one part’s review failed and the rest SATISFIED: the retry answer stands, whole', async () => {
		const { floor } = await runRound({ [BUILD]: noResponse });
		expect(floor?.parts?.map((p) => p.disposition)).toEqual(['INCONCLUSIVE', 'SATISFIED', 'SATISFIED']);
		expect(classifyFloorRemediation(floor!)).toEqual({
			action: 'RETRY_OR_CONFIGURE_REVIEWER',
			autoRefine: false,
			findings: [],
			guidance: EXECUTION_FAILED_GUIDANCE
		});
		expect(floorBlockedHint(floor!)).toBe('NOT_BY_REVISION');
	});

	it('⭑ CONTROL — one REJECTED part and the rest SATISFIED: the revision answer as before — no part named, by the guidance, the hint or the directive', async () => {
		const { floor } = await runRound({ [CHECK]: rejecting('The check reports runs it never made.') });
		const remediation = classifyFloorRemediation(floor!);
		expect([remediation.action, remediation.autoRefine, remediation.guidance]).toEqual([
			'REFINE_SUBJECT',
			true,
			REFINE_GUIDANCE
		]);
		expect(remediation.failedParts).toBeUndefined();
		expect(floorBlockedHint(floor!)).toBe('REVISE');
		expect(floorFailedReviews(floor!)).toBeUndefined();
		expect(refineDirective('Build wordfreq.', remediation.findings, remediation.failedParts)).not.toContain(
			'failed operationally'
		);
	});

	it('⛔ the concluded parts’ reviews not independent of the producer: the faulting reply is no valid verdict, and the retry answer stands', async () => {
		// The producer named as the reviewer's own model, as the independence case above names it: Check's faulting reply then
		// concludes nothing (an independence-invalid result is no authoritative finding), so nothing asks for revision.
		const floor = await withLiveReviewerSeam(() =>
			runPwaFloor(
				PWA,
				{
					prompt: 'Author it.',
					producer: { ...PRODUCER, modelId: 'test-judge-model', providerId: 'google' },
					canonical: session,
					print: async (prompt) => {
						const typeId = partOf(prompt);
						if (typeId === BUILD) return noResponse();
						return typeId === CHECK
							? rejecting('The check reports runs it never made.')
							: clearingJudgement(reasoningReviewCriteria(session));
					}
				},
				session
			)
		);
		expect(floor?.parts?.map((p) => [p.disposition, p.independenceOk]), 'arrangement').toEqual([
			['INCONCLUSIVE', false],
			['INCONCLUSIVE', false],
			['INCONCLUSIVE', false]
		]);
		expect(
			floor?.parts?.[1]?.observations.map((o) => o.code),
			'arrangement: Check’s reply faulted a criterion'
		).toContain(reasoningReviewCriteria(session)[0]!.id);
		const remediation = classifyFloorRemediation(floor!);
		expect(remediation.action, 'a finding of a review not independent of the producer went back').toBe(
			'RETRY_OR_CONFIGURE_REVIEWER'
		);
		expect([remediation.findings, remediation.failedParts]).toEqual([[], undefined]);
	});

	it('⛔ the reviewer’s recommendation beside the rejected part is no finding, and the panel’s line is said beside the findings', async () => {
		const escalatedFault = JSON.stringify({
			...JSON.parse(rejecting('The check reports runs it never made.')),
			recommendation: 'ESCALATED'
		});
		const { floor } = await runRound({ [BUILD]: noResponse, [CHECK]: escalatedFault });
		expect(floor?.parts?.[1]?.observations.map((o) => o.code), 'arrangement: the recommendation is recorded').toContain(
			'REVIEWER_RECOMMENDED_ESCALATION'
		);
		const remediation = classifyFloorRemediation(floor!);
		expect(remediation.findings.map((f) => f.code), 'the recommendation was sent back as a finding').toEqual([
			reasoningReviewCriteria(session)[0]!.id
		]);
		expect(escalationRecommendationNote(floor!), 'the line beside the findings was not said').toBe('BESIDE_FINDINGS');
	});

	it('⛔ a part refused for a substituted model beside a rejected part: the substitution’s own remedy, never revision', () => {
		const floor = roundOf([
			partView(
				BUILD,
				'Build',
				'INCONCLUSIVE',
				[
					{ code: 'VALIDATOR_EXECUTION_FAILED', severity: 'MATERIAL', statement: 'Another model answered.' },
					{ code: 'VALIDATOR_MODEL_SUBSTITUTED', severity: 'MATERIAL', statement: 'Another model answered.' }
				],
				false
			),
			partView(CHECK, 'Check', 'REJECTED', [
				{ code: 'RR-01-no-problem-substitution', severity: 'BLOCKING', statement: 'Reports a run it never made.' }
			]),
			partView(ROOT, 'Realize', 'SATISFIED', [])
		]);
		expect(classifyFloorRemediation(floor).action, 'a refused substitute was answered by revising the graph').toBe(
			'REQUALIFY_OR_RESELECT_REVIEWER'
		);
		// CONTROL — the same round, the part's review failing for no substitution, is answered by revision.
		const failed = roundOf([
			partView(
				BUILD,
				'Build',
				'INCONCLUSIVE',
				[{ code: 'VALIDATOR_EXECUTION_FAILED', severity: 'MATERIAL', statement: 'No reply.' }],
				false
			),
			...floor.parts!.slice(1)
		]);
		expect(classifyFloorRemediation(failed).action).toBe('REFINE_SUBJECT');
	});
});

// ⭐⭐ Package E's check, the MATERIAL finding (REG-D-059; design D5; the lead's E1: "the refine directive carries those parts'
// findings") — ONLY A PART THAT ITSELF CONCLUDED REJECTED OR CONDITIONALLY_SATISFIED SENDS ITS OBSERVATIONS BACK. The classifier
// read the disposition of the FOLD, and the fold is REJECTED beside one rejected part, so every part's observations went back
// as findings: an INCONCLUSIVE part's — the boundary-rejected reply below, which recommends SATISFIED over a criterion it
// faults — and a SATISFIED part's INFORMATIONAL one.
// ⭐⭐ `JAN-EXEC` Phase 7, package L13 — design D68 (`REG-D-157`; `REG-F-630`) — RESTATED, THE CONSTRUCT NARROWED BY THE SPONSOR: that
// boundary-rejected reply is the sixth paid run's held type, which NAMED a problem — a check the review declares, failed — and the
// floor, not the reviewer, made it INCONCLUSIVE. Such a part's failed declared checks now go back beside the concluded parts' findings
// (`REG-D-059`'s note on INCONCLUSIVE is the lead's, and the sponsor narrowed it); its other observations, a SATISFIED part's, and an
// INCONCLUSIVE part's that could not tell still never do (the CONTROL added at the end of this block).
describe('⭐⭐ Package E’s check — the findings sent back are the concluded parts’ own, never ~~an INCONCLUSIVE or~~ a SATISFIED part’s ⭐ — and of an INCONCLUSIVE part only its failed declared checks (package L13, D68)', () => {
	/** A reply that faults the policy's second criterion and still recommends SATISFIED: the boundary rejects it, so its part
	 *  concludes INCONCLUSIVE with the fault recorded beside it. */
	const boundaryRejected = (statement: string): string =>
		JSON.stringify({
			findings: reasoningReviewCriteria(session).map((c, i) => ({
				criterionId: c.id,
				failed: i === 1,
				statement: i === 1 ? statement : 'evaluated; the failure class is absent'
			})),
			recommendation: 'SATISFIED',
			residualUncertainty: []
		});

	// ⭐ L13 (D68) — RESTATED: it asserted the held part's check was NOT sent back, nor in the directive; both are now the opposite, each
	// asserted, and the held part's check is pinned under its own type in the directive. Its arrangement is unchanged.
	it('⭐ RED — a boundary-rejected part beside a rejected one: ~~the rejected part’s finding alone goes back~~ ⭐ its failed declared check goes back beside the rejected part’s finding, each under its type (package L13, D68)', async () => {
		const { floor } = await runRound({
			[BUILD]: boundaryRejected('The build is said to pass a suite it never ran.'),
			[CHECK]: rejecting('The check reports runs it never made.')
		});
		expect(floor?.parts?.map((p) => p.disposition), 'arrangement').toEqual(['INCONCLUSIVE', 'REJECTED', 'SATISFIED']);
		expect(
			floor?.parts?.[0]?.observations.map((o) => o.code),
			'arrangement: Build’s INCONCLUSIVE review records something other than its one fault'
		).toEqual([reasoningReviewCriteria(session)[1]!.id]);
		const remediation = classifyFloorRemediation(floor!);
		expect(remediation.action).toBe('REFINE_SUBJECT');
		expect(
			remediation.findings.map((f) => [f.typeId, f.code]),
			'the held part’s failed check did not go back beside the rejected part’s finding'
		).toEqual([
			[BUILD, reasoningReviewCriteria(session)[1]!.id],
			[CHECK, reasoningReviewCriteria(session)[0]!.id]
		]);
		expect(refineDirective('Build wordfreq.', remediation.findings, remediation.failedParts)).toContain(
			`Findings about the type "Build" (${BUILD}):\n1. [${reasoningReviewCriteria(session)[1]!.id}] The build is said to pass a suite it never ran.\n`
		);
	});

	// ⭐ L13 (D68) — RESTATED as the one above: the held part's check now goes back beside the rejected part's, the failed part still named.
	it('⭐ RED — and beside a part whose review failed operationally: ~~the rejected part’s finding alone goes back~~ ⭐ the held part’s failed declared check goes back beside the rejected part’s finding (package L13, D68), the failed part named', async () => {
		const { floor } = await runRound({
			[BUILD]: boundaryRejected('The build is said to pass a suite it never ran.'),
			[CHECK]: rejecting('The check reports runs it never made.'),
			[ROOT]: noResponse
		});
		expect(floor?.parts?.map((p) => p.disposition), 'arrangement').toEqual(['INCONCLUSIVE', 'REJECTED', 'INCONCLUSIVE']);
		const remediation = classifyFloorRemediation(floor!);
		expect([remediation.action, remediation.failedParts]).toEqual([
			'REFINE_SUBJECT',
			[{ typeId: ROOT, typeName: 'Realize' }]
		]);
		expect(
			remediation.findings.map((f) => [f.typeId, f.code]),
			'the held part’s failed check did not go back beside the rejected part’s finding'
		).toEqual([
			[BUILD, reasoningReviewCriteria(session)[1]!.id],
			[CHECK, reasoningReviewCriteria(session)[0]!.id]
		]);
	});

	// ⭐ L13 (D68) — RESTATED: the INCONCLUSIVE part's observation is coded by a check the review declares (`RR-02`), so it now goes back,
	// at the severity it was recorded with; the SATISFIED part's INFORMATIONAL one still stays, and so does the failed part's record.
	it('⭐ RED — the check’s round: ~~an INCONCLUSIVE part’s MATERIAL observation and~~ a SATISFIED part’s INFORMATIONAL one stays ⭐ and an INCONCLUSIVE part’s failed declared check, at MATERIAL, goes back (package L13, D68), with and without a failed part', () => {
		const FOURTH = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5Q13';
		const concluded = [
			partView(CHECK, 'Check', 'REJECTED', [
				{ code: 'RR-01-no-problem-substitution', severity: 'BLOCKING', statement: 'Reports a run it never made.' }
			]),
			partView(ROOT, 'Realize', 'INCONCLUSIVE', [
				{ code: 'RR-02-no-obligation-elision', severity: 'MATERIAL', statement: 'An obligation may be dropped.' }
			]),
			partView(FOURTH, 'Report', 'SATISFIED', [
				{ code: 'RR-08-evidence-integrity', severity: 'INFORMATIONAL', statement: 'A note on the evidence.' }
			])
		];
		const failed = partView(
			BUILD,
			'Build',
			'INCONCLUSIVE',
			[{ code: 'VALIDATOR_EXECUTION_FAILED', severity: 'MATERIAL', statement: 'No reply.' }],
			false
		);
		for (const [label, parts] of [
			['beside a failed part', [failed, ...concluded]],
			['with no failed part', concluded]
		] as const) {
			const remediation = classifyFloorRemediation(roundOf(parts));
			expect(remediation.action, label).toBe('REFINE_SUBJECT');
			expect(
				remediation.findings.map((f) => [f.typeId, f.code, f.severity]),
				`${label}: the SATISFIED part’s observation was sent back, or the held part’s check was not`
			).toEqual([
				[CHECK, 'RR-01-no-problem-substitution', 'BLOCKING'],
				[ROOT, 'RR-02-no-obligation-elision', 'MATERIAL']
			]);
		}
	});

	it('⭑ CONTROL — two parts that each concluded with findings: both go back, in export order, each carrying its type', () => {
		const remediation = classifyFloorRemediation(
			roundOf([
				partView(BUILD, 'Build', 'CONDITIONALLY_SATISFIED', [
					{ code: 'RR-03-no-unjustified-scope-reduction', severity: 'MATERIAL', statement: 'Scope narrowed.' }
				]),
				partView(CHECK, 'Check', 'REJECTED', [
					{ code: 'RR-01-no-problem-substitution', severity: 'BLOCKING', statement: 'Reports a run it never made.' }
				]),
				partView(ROOT, 'Realize', 'SATISFIED', [])
			])
		);
		expect(remediation.findings.map((f) => [f.typeId, f.code])).toEqual([
			[BUILD, 'RR-03-no-unjustified-scope-reduction'],
			[CHECK, 'RR-01-no-problem-substitution']
		]);
	});

	// ⭑ L13 (D68) — ADDED: the promise the restated tests above no longer make, kept where it holds. An INCONCLUSIVE part that could not
	// tell — its one observation coded by no check the review declares, as the waiver e2e stages one — sends nothing back beside a
	// rejected part, whose finding alone goes back. Green at 230574f3 and after; its mutants: an INCONCLUSIVE part's observations sent
	// back whatever they are (`ARP-E-M27`, re-anchored), and any code taken for a declared check.
	it('⭑ CONTROL — an INCONCLUSIVE part that could not tell, beside a rejected one: the rejected part’s finding alone goes back, with and without a failed part', () => {
		const rejected = partView(CHECK, 'Check', 'REJECTED', [
			{ code: 'RR-01-no-problem-substitution', severity: 'BLOCKING', statement: 'Reports a run it never made.' }
		]);
		const couldNotTell = partView(ROOT, 'Realize', 'INCONCLUSIVE', [
			{ code: 'RR-04', severity: 'BLOCKING', statement: 'Staged blocking reasoning-review finding.' }
		]);
		const failed = partView(
			BUILD,
			'Build',
			'INCONCLUSIVE',
			[{ code: 'VALIDATOR_EXECUTION_FAILED', severity: 'MATERIAL', statement: 'No reply.' }],
			false
		);
		for (const [label, parts] of [
			['beside a failed part', [failed, rejected, couldNotTell]],
			['with no failed part', [rejected, couldNotTell]]
		] as const) {
			const remediation = classifyFloorRemediation(roundOf(parts));
			expect(remediation.action, label).toBe('REFINE_SUBJECT');
			expect(
				remediation.findings.map((f) => [f.typeId, f.code]),
				`${label}: an INCONCLUSIVE part that could not tell sent its observation back`
			).toEqual([[CHECK, 'RR-01-no-problem-substitution']]);
		}
	});
});

describe('⭐ Package E, E3 — a PWA with no type had nothing to review', () => {
	const EMPTY = 'pwa_01ARZ3NDEKTSV4RRFFQ69G5Q01';
	/** The guidance, verbatim — restated, so a change to it reddens here. */
	const NO_TYPE_GUIDANCE =
		"PublishPwa remains blocked because the PWA defines no PWU Type, so the mandatory Reasoning Review, which reviews each of the PWA's types, had nothing to review. Author the PWA's types, then rerun assurance. The reviewer did not fail: do not configure or change it, or record a waiver, in response.";

	it('⭐ RED — answered by authoring the types, never by configuring or changing the reviewer, and the hint says to revise', async () => {
		send('CreatePwa', 'PROFESSIONAL_WORK_ARCHITECTURE', EMPTY, {
			pwaId: EMPTY,
			name: 'empty',
			description: 'A PWA with no type yet.',
			domain: 'software',
			version: '1.0.0'
		});
		const prompts: string[] = [];
		const floor = await withLiveReviewerSeam(() =>
			runPwaFloor(
				EMPTY,
				{
					prompt: 'Author it.',
					producer: PRODUCER,
					canonical: session,
					print: async (prompt) => {
						prompts.push(prompt);
						return clearingJudgement(reasoningReviewCriteria(session));
					}
				},
				session
			)
		);
		expect(prompts, 'arrangement: a reviewer was called').toEqual([]);
		expect([floor?.parts, review(floor)?.disposition], 'arrangement: no part, the fold of none').toEqual([
			[],
			'UNASSESSED'
		]);
		const expected = {
			action: 'RESOLVE_OTHER_FLOOR_FINDINGS',
			autoRefine: false,
			findings: [],
			guidance: NO_TYPE_GUIDANCE
		};
		expect(classifyFloorRemediation(floor!), 'a PWA with no type was answered as the reviewer’s failure').toEqual(expected);
		expect(floorBlockedHint(floor!), 'the hint said revising does not address it').toBe('REVISE');
		expect(classifyFloorRemediation(loadPwaFloor(EMPTY, session)!), 'the read-back').toEqual(expected);
	});

	it('⭑ CONTROL — a round that holds none of the parts the store holds: the review is incomplete, and the reviewer’s remedy stands', async () => {
		await runRound();
		const version = session.loadObject(PWA)!.semanticVersion;
		const assessmentId = mintUiId('asmt');
		send(
			'RequestAssuranceAssessment',
			'ASSURANCE_ASSESSMENT',
			assessmentId,
			{
				assessmentId,
				assurancePolicyId: 'floor.schema-invariant',
				policyVersion: '1',
				subjectObjectIds: [PWA],
				subjectSemanticVersions: { [PWA]: version },
				claimIds: []
			},
			'authoring-floor:floorrun_partial'
		);
		const back = loadPwaFloor(PWA, session)!;
		expect(back.parts?.map((p) => p.disposition), 'arrangement').toEqual(['MISSING', 'MISSING', 'MISSING']);
		expect(classifyFloorRemediation(back).action).toBe('RETRY_OR_CONFIGURE_REVIEWER');
	});
});

describe('⭐ Package E, E2 — a waiver of a part names its type, and the PWA’s floor reads it as covering the PWA', () => {
	it('⭐ a waiver naming one type: the round run and the round read back are each waived — and neither before it', async () => {
		const { floor: before } = await runRound({ [CHECK]: rejecting('The check reports runs it never made.') });
		expect([before?.waived, loadPwaFloor(PWA, session)?.waived], 'arrangement: waived before any waiver').toEqual([
			false,
			false
		]);
		const waiverId = 'dec_01ARZ3NDEKTSV4RRFFQ69G5Q20';
		const criterion = reasoningReviewCriteria(session)[0]!.id;
		send('RequestWaiver', 'DECISION', waiverId, {
			subjectObjectIds: [CHECK],
			scope: criterion,
			rationale: 'Accepted: the check’s gap is understood and owned.',
			duration: 'until superseded',
			affectedObjectIds: [PWA],
			waivedPolicyId: REVIEW,
			waivedCriterionId: criterion,
			waivedFindingIds: [],
			compensatingControls: [],
			reviewConditions: []
		});
		send('GrantWaiver', 'DECISION', waiverId, { waiverDecisionId: waiverId, duration: 'until superseded' });
		expect(loadPwaFloor(PWA, session)?.waived, 'the read-back of a PWA a part of which a waiver names').toBe(true);
		const { floor: after } = await runRound({ [CHECK]: rejecting('The check reports runs it never made.') });
		expect(after?.waived, 'the round run over a PWA a part of which a waiver names').toBe(true);
	});
});

// ── ⭐⭐ D3a (`REG-D-127`; `REG-F-573`) — THE FLOOR HANDS EACH PART THE LIBRARY OF THE ENGINE IT REVIEWS ────────────────────
const IMPLEMENT = 'pwut_01ARZ3NDEKTSV4RRFFQ69G5Q13';
/** A part's line of JSON, as its prompt carries it inside the fence: the subject's, or the context's. */
function partLine(prompt: string, key: 'subject' | 'context'): Record<string, unknown> {
	const line = prompt.split('\n').find((l) => l.startsWith(`{"${key}":`));
	expect(line, `the prompt carries the part's ${key} line`).toBeDefined();
	return (JSON.parse(line!) as Record<string, Record<string, unknown>>)[key]!;
}

describe('⭐⭐ D3a (REG-D-127) — the floor hands each part the policy library of the engine it reviews: the declared policies named, and those the kind may take', () => {
	it('⛔ RED FIRST — through the materialized prompt: a PRODUCT_IMPLEMENTATION type declaring Intent Preservation alone shows its declared policy named, and Test Adequacy’s id, name and purpose among those its kind may take; ⛔ CONTROLS: no floor policy, and not a suspended one; a policy naming no kind listed for every type', async () => {
		// An inactive policy its kind names (Assumption Disclosure, suspended), and an ACTIVE one naming no kind (the demo's).
		send('SuspendAssurancePolicy', 'ASSURANCE_POLICY', 'pol_assumption_disclosure', { policyId: 'pol_assumption_disclosure' });
		send('CreateAssurancePolicy', 'ASSURANCE_POLICY', DEMO_POLICY_ID, DEMO_POLICY_PAYLOAD);
		send('ActivateAssurancePolicy', 'ASSURANCE_POLICY', DEMO_POLICY_ID, { policyId: DEMO_POLICY_ID });
		send('DefinePwuType', 'PWU_TYPE', IMPLEMENT, {
			pwuTypeId: IMPLEMENT,
			pwaId: PWA,
			pwuKind: 'PRODUCT_IMPLEMENTATION',
			name: 'Implementation',
			purpose: 'Build wordfreq with its unit tests.',
			isRoot: false,
			permittedChildTypeIds: [],
			requiredInputs: [],
			requiredOutputs: [],
			requiredAssurancePolicyIds: ['pol_intent_preservation']
		});
		const { prompts } = await runRound();
		const implementation = prompts.find((p) => partOf(p) === IMPLEMENT)!;
		expect(partLine(implementation, 'subject').declaredPolicies, 'its declared policy, named as the library holds it').toEqual([
			{
				id: 'pol_intent_preservation',
				name: 'Intent Preservation',
				purpose: 'Determine whether a transformation of professional work remains faithful to the authorized intent.'
			}
		]);
		const applicable = partLine(implementation, 'context').applicablePolicies as { id: string }[];
		expect(applicable, 'Test Adequacy, which it does not declare, among those its kind may take').toContainEqual({
			id: 'pol_test_adequacy',
			name: 'Test Adequacy',
			purpose: 'Determine whether the available tests are sufficient to support the claims being made.'
		});
		// ⭐ RESTATED (`JAN-EXEC` Phase 7, package L17b2 — design D78; `REG-D-166` (3)): the seeded Historian names no kind now, so it
		// is among those every kind may take, in the library's order — ~~the three~~ four. The rule is the same: the library's ACTIVE
		// non-floor policies its kind names, or that name none.
		expect(applicable.map((p) => p.id), 'the library’s ACTIVE non-floor policies its kind names, or that name none').toEqual([
			'pol_historical_consistency',
			'pol_intent_preservation',
			'pol_test_adequacy',
			DEMO_POLICY_ID
		]);
		// ⭑ CONTROL — a type of a kind no seeded policy names is shown the ~~no-kind policy alone~~ policies that name no kind alone:
		// the Historian's, after D78, and the demo's.
		const build = prompts.find((p) => partOf(p) === BUILD)!;
		expect((partLine(build, 'context').applicablePolicies as { id: string }[]).map((p) => p.id)).toEqual(['pol_historical_consistency', DEMO_POLICY_ID]);
		expect(partLine(build, 'subject').declaredPolicies, 'a type that declares none, named as none').toEqual([]);
	});
});
