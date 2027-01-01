// JAN-EXEC Phase 7 D79 (L17c-7): the materials a sponsor judges — the delivery's text, the results of the commands behind it, and the other work
// they selected — reviewed together from the record the Workbench's own acts made (`person-record.testing.ts`), as it is or with one fact told otherwise.
import { vi } from 'vitest';

const presentation = await vi.hoisted(async () => {
	const { createHash, randomBytes } = await import('node:crypto');
	const issued = randomBytes(32).toString('base64url');
	vi.stubEnv('RPH_DEMO_MODE', 'test');
	vi.stubEnv('STANDALONE_SPONSOR_SESSION_DIGEST', createHash('sha256').update(issued, 'utf8').digest('hex'));
	return issued;
});

import { beforeAll, describe, expect, it } from 'vitest';
import { offerPersonDeliveryProducts } from './person-delivery-work-product.js';
import { offerPersonSupportingEvidence, reviewPersonDeliveryMaterials, type SelectedPersonEvidence } from './person-supporting-evidence.js';
import {
	admittedByHand, again, allOf, DELIVERY_TEXT, eventAt, grown, hostOf, moved, onContent, onEvent, onPayload, onState, openPersonStep, recordOf, replacedAtItsEnd,
	withObject, withoutEvent, withoutObject, type PersonRecord, type RecordEdit, type Which
} from './person-record.testing.js';

let step: Awaited<ReturnType<typeof openPersonStep>>;
/** The record as a live run leaves it, its Evidence reviewed and not admitted; and the same once the Workbench's user has admitted that Evidence. */
let record: PersonRecord;
let admitted: PersonRecord;
beforeAll(async () => {
	step = await openPersonStep(presentation);
	record = await recordOf(step.engine);
	admittedByHand(step.work.evidenceId, step.work.pwuId, step.work.identityReviewId);
	admitted = await recordOf(step.engine);
});

const completion = (): Which => ['ExecutionStepSucceeded', step.work.planId];
const proposal = (): Which => ['EvidenceProposed', step.work.evidenceId];
const admission = (): Which => ['EvidenceAdmitted', step.work.evidenceId];
const identified = (): Which => ['AssuranceAssessmentCompleted', step.work.identityReviewId];
const evidence = () => ({ evidenceId: step.work.evidenceId, semanticVersion: record.objects.get(step.work.evidenceId)!.semanticVersion });
const admittedChoice = () => ({ ...evidence(), evidenceType: 'OBSERVATION', producingPwuId: step.work.pwuId });
const choice = () => ({ ...admittedChoice(), admission: {
	admissibilityAssessmentId: step.work.identityReviewId, admittedScope: 'commands run by the executing model for work unit ' + step.work.pwuId, admittedClaimIds: []
} });
const supporting = () => ({ artifactId: step.supporting.artifactId, semanticVersion: 1, contentHash: step.supporting.contentHash });
/** The review of the Evidence's identity once more, over its own ID, with what differs. */
const reviewedAgain = (change: object): RecordEdit => (now) => again(identified(), { aggregateId: 'asm_again',
	payload: { ...(eventAt(now, identified()).payload as object), assessmentId: 'asm_again', ...change } })(now);
/** Another Evidence of the same attempt, its ID before the first one's, recorded and reviewed as that one was. */
const earlierId = 'evd_' + '0'.repeat(26);
const earlier: RecordEdit = (now) => allOf(
	withObject(earlierId, proposal()), reviewedAgain({ subjectObjectIds: [earlierId] }),
	onPayload(completion(), { proposedEvidenceIds: [step.work.evidenceId, earlierId, step.work.evidenceId] })
)(now);

const review = (host: ReturnType<typeof hostOf>, change: {
	readonly delivery?: object; readonly evidence?: readonly SelectedPersonEvidence[]; readonly supporting?: readonly ReturnType<typeof supporting>[];
} = {}) => reviewPersonDeliveryMaterials(host.engine, host.content, { ...step.delivery, ...change.delivery }, change.evidence ?? [evidence()], change.supporting);

describe('D79 — the materials a sponsor judges, reviewed together', () => {
	it('gives the delivery’s text, what was offered and selected, and the count of events they were read from', async () => {
		const host = hostOf(record);
		const { producingPwuId, contentHash } = step.work;
		const other = { ...supporting(), producingPwuId: step.supporting.pwuId, acceptedDelivery: false };
		expect(await review(host, { supporting: [supporting()] })).toEqual({
			product: { artifactId: step.work.artifactId, semanticVersion: 1, contentHash, producingPwuId, bytes: DELIVERY_TEXT },
			availableEvidence: [choice()], selectedEvidence: [choice()], availableSupportingProducts: [other], selectedSupportingProducts: [other]
		});
		expect(host.reads).toEqual([step.work.storageKey, step.supporting.storageKey]);
	});

	it('gives each Evidence once, in the order of their IDs, and the selected ones in the order of the selection', async () => {
		const both = await review(hostOf(earlier(record)), { evidence: [evidence(), { ...evidence(), evidenceId: earlierId }] });
		expect(both?.availableEvidence.map(({ evidenceId }) => evidenceId)).toEqual([earlierId, step.work.evidenceId]);
		expect(both?.selectedEvidence.map(({ evidenceId }) => evidenceId)).toEqual([step.work.evidenceId, earlierId]);
	});

	it('needs no Evidence and no other work', async () => {
		expect(await review(hostOf(record), { evidence: [] })).toMatchObject({
			availableEvidence: [choice()], selectedEvidence: [], selectedSupportingProducts: []
		});
	});

	const refused: readonly (readonly [string, () => RecordEdit])[] = [
		['the delivery’s unit is no longer accepted', () => onState(step.work.pwuId, { workLifecycleState: 'PROPOSED' })],
		['the step began already', () => onState(step.personId, { workLifecycleState: 'EXECUTING' })],
		['the delivery’s content is gone', () => onContent(step.work.artifactId, undefined)]
	];
	it.each(refused)('answers nothing when %s', async (_name, edit) => {
		expect(await review(hostOf(edit()(record)), { evidence: [] })).toBeUndefined();
	});

	it('answers nothing when a selected thing is named twice, is not on offer, or has another version', async () => {
		const host = hostOf(record);
		expect(await review(host, { evidence: [evidence(), evidence()] })).toBeUndefined();
		expect(await review(host, { evidence: [{ ...evidence(), evidenceId: step.supporting.evidenceId }] })).toBeUndefined();
		expect(await review(host, { evidence: [{ ...evidence(), semanticVersion: evidence().semanticVersion + 1 }] })).toBeUndefined();
		expect(await review(host, { supporting: [{ ...supporting(), semanticVersion: 2 }] })).toBeUndefined();
		expect(await review(host, { delivery: { semanticVersion: 2 } })).toBeUndefined();
		expect(host.reads).toEqual([]);
	});

	it('answers nothing when the content of the selected other work is gone', async () => {
		const lost = hostOf(onContent(step.supporting.artifactId, undefined)(record));
		expect(await review(lost)).toBeDefined();
		expect(await review(lost, { supporting: [supporting()] })).toBeUndefined();
	});

	it.each([['grew', grown], ['ends with another event', replacedAtItsEnd]])('answers nothing when the record %s before its last look', async (_name, change) => {
		const base = hostOf(record);
		expect(await review(base)).toBeDefined();
		expect(await review(hostOf(record, { record: change(record), from: base.looks() }))).toBeUndefined();
	});
});

describe('D79 — the Evidence of the commands behind a delivery', () => {
	const offers = async (host: ReturnType<typeof hostOf>, personId = step.personId) => {
		const products = await offerPersonDeliveryProducts(host.engine, host.content, step.undertakingId, step.personId);
		return offerPersonSupportingEvidence(host.engine, step.undertakingId, personId, products, host.engine.readAllEvents());
	};

	it('L17c-7 (red first): is offered with what the sponsor’s Decision would admit it by, or without where it was admitted before, in the order of its IDs', async () => {
		expect(await offers(hostOf(record))).toEqual([choice()]);
		expect(await offers(hostOf(admitted))).toEqual([admittedChoice()]);
		expect(await review(hostOf(admitted))).toMatchObject({ availableEvidence: [admittedChoice()], selectedEvidence: [admittedChoice()] });
		expect((await offers(hostOf(earlier(record)))).map(({ evidenceId }) => evidenceId)).toEqual([earlierId, step.work.evidenceId]);
	});

	it('is not offered to a unit that is no person’s step, nor to a step that is not current', async () => {
		expect(await offers(hostOf(record), step.supporting.pwuId)).toEqual([]);
		const host = hostOf(record);
		const products = await offerPersonDeliveryProducts(host.engine, host.content, step.undertakingId, step.personId);
		const retired = hostOf(onState(step.personId, { workLifecycleState: 'SUPERSEDED' })(record));
		expect(offerPersonSupportingEvidence(retired.engine, step.undertakingId, step.personId, products, record.events)).toEqual([]);
		expect(offerPersonSupportingEvidence(host.engine, 'und_other', step.personId, products, record.events)).toEqual([]);
	});

	it.each<readonly [string, () => RecordEdit]>([
		['completed', () => onState(step.work.planId, { status: 'COMPLETED' })],
		['cancelled', () => allOf(onState(step.work.planId, { status: 'CANCELLED' }), again(['ExecutionPlanActivated', step.work.planId],
			{ eventType: 'ExecutionTerminated', payload: { reason: 'No longer needed.', status: 'CANCELLED' } }, 'after', completion()))],
		['replaced', () => allOf(onState(step.work.planId, { status: 'SUPERSEDED' }), withObject('plan_next', ['ExecutionPlanProposed', step.work.planId]))]
	])('L17c-7 (red first): is offered, and reviewed with its delivery, also where the plan of that accepted work was %s since', async (_became, edit) => {
		const host = hostOf(edit()(record));
		expect(await offers(host)).toEqual([choice()]);
		expect(await review(host)).toMatchObject({ product: { artifactId: step.work.artifactId, bytes: DELIVERY_TEXT }, selectedEvidence: [choice()] });
	});

	const withheld: readonly (readonly [string, () => RecordEdit])[] = [
		['there is no such object', () => withoutObject(step.work.evidenceId)],
		['it is malformed', () => onState(step.work.evidenceId, { capturedAt: undefined })],
		['its scope is another unit’s', () => onState(step.work.evidenceId, { scope: 'commands run by the executing model for work unit pwu_other' })],
		['it is of another attempt', () => (now) => onState(step.work.evidenceId, { contentReference: {
			...(now.objects.get(step.work.evidenceId)!.state as { contentReference: object }).contentReference, producingExecutionAttemptId: 'step_other#1' } })(now)]
	];
	it.each(withheld)('is not offered, nor on offer in the review, when %s', async (_name, edit) => {
		expect(await offers(hostOf(edit()(record)))).toEqual([]);
		expect(await review(hostOf(edit()(record)), { evidence: [] })).toMatchObject({ availableEvidence: [] });
	});

	it.each<readonly [string, () => RecordEdit]>([
		['another Evidence was proposed and expired', () => allOf(again(proposal(), { aggregateId: 'evd_other' }), again(proposal(), { aggregateId: 'evd_other', eventType: 'EvidenceExpired' }))],
		['an earlier review had found its identity unsound', () => (now) => again(identified(), { aggregateId: 'asm_again',
			payload: { ...(eventAt(now, identified()).payload as object), assessmentId: 'asm_again', disposition: 'REJECTED' } }, 'before', identified())(now)],
		['another policy has rejected it since', () => reviewedAgain({ assurancePolicyId: 'floor.reasoning-review', disposition: 'REJECTED' })],
		['the identity of another record was found unsound since', () => reviewedAgain({ subjectObjectIds: ['evd_other'], disposition: 'REJECTED' })]
	])('is on offer in the review when %s', async (_name, edit) => {
		expect(await review(hostOf(edit()(record)))).toMatchObject({ availableEvidence: [choice()] });
	});

	const proposed = (change: Readonly<Record<string, unknown>>): RecordEdit => (now) => onPayload(proposal(), change)(now);
	const since = (eventType: string): RecordEdit => again(proposal(), { eventType }, 'after', completion());
	const unsubstantiated: readonly (readonly [string, () => RecordEdit])[] = [
		['it was never proposed', () => withoutEvent(proposal())],
		['it was proposed twice', () => again(proposal(), {})],
		['it was proposed on an object of another type', () => onEvent(proposal(), { aggregateType: 'ARTIFACT' })],
		['what was recorded of it first is no proposal', () => onEvent(proposal(), { eventType: 'EvidenceCited' })],
		...['EvidenceInvalidated', 'EvidenceExpired', 'EvidenceRejected'].map((eventType) => [`it has an ${eventType} since`, () => since(eventType)] as const),
		['it was proposed after the work was completed', () => moved(proposal(), 'after', completion())],
		['its proposal is malformed', () => proposed({ capturedAt: undefined })],
		['its proposal says it was admitted', () => proposed({ status: 'ADMISSIBLE' })],
		['its proposal has another scope', () => proposed({ scope: 'commands of another unit' })],
		['its proposal is of another attempt', () => (now) => proposed({ contentReference: {
			...(eventAt(now, proposal()).payload as { contentReference: object }).contentReference, producingExecutionAttemptId: 'step_other#1' } })(now)],
		['the work’s completion does not name it', () => onPayload(completion(), { proposedEvidenceIds: [] })],
		['its identity was never reviewed', () => withoutEvent(identified())],
		['the review of its identity has not concluded', () => onEvent(identified(), { eventType: 'AssuranceAssessmentStarted' })],
		['the review of its identity found it unsound', () => onPayload(identified(), { disposition: 'REJECTED' })],
		['a later review of its identity found it unsound', () => reviewedAgain({ disposition: 'REJECTED' })],
		['its schema alone was reviewed', () => onPayload(identified(), { assurancePolicyId: 'floor.schema-invariant' })],
		['its identity was reviewed with another record’s', () => onPayload(identified(), { subjectObjectIds: [step.work.evidenceId, 'evd_other'] })]
	];
	it.each(unsubstantiated)('is not on offer in the review when %s', async (_name, edit) => {
		expect(await review(hostOf(edit()(record)), { evidence: [] })).toMatchObject({ availableEvidence: [] });
		expect(await review(hostOf(edit()(record)))).toBeUndefined();
	});

	it.each<readonly [string, () => RecordEdit]>([
		['its last event is EvidenceInvalidated', () => again(admission(), { eventType: 'EvidenceInvalidated' })],
		['it was invalidated and admitted again', () =>
			allOf(again(admission(), { eventType: 'EvidenceInvalidated' }), again(admission(), {}, 'after', ['EvidenceInvalidated', step.work.evidenceId]))],
		['it was admitted before it was proposed', () => moved(admission(), 'before', proposal())],
		['it was rejected, not admitted', () => onEvent(admission(), { eventType: 'EvidenceRejected' })],
		['its admission is malformed', () => onPayload(admission(), { admissibilityAssessmentId: undefined })],
		['its admission names another Evidence', () => onPayload(admission(), { evidenceId: 'evd_other' })],
		['its admission does not say it is admissible', () => onPayload(admission(), { status: 'PROPOSED' })],
		['its admission has another scope', () => onPayload(admission(), { admittedScope: 'commands of another unit' })]
	])('L17c-7: once admitted, is not on offer in the review when %s', async (_name, edit) => {
		expect(await review(hostOf(edit()(admitted)), { evidence: [] })).toMatchObject({ availableEvidence: [] });
		expect(await review(hostOf(edit()(admitted)))).toBeUndefined();
	});
});

// red first: the events were looked at after the units, so a unit read before something else was recorded stood beside a count of events taken after it.
it('D79 — the materials a sponsor judges are none where the record moved between any two looks at it', async () => {
	const base = hostOf(record);
	expect(await review(base)).toBeDefined();
	for (let from = 1; from <= base.looks(); from += 1) {
		const ended = allOf(grown, onState(step.personId, { workLifecycleState: 'ABANDONED' }))(record);
		expect(await review(hostOf(record, { record: ended, from })), String(from)).toBeUndefined();
	}
});
