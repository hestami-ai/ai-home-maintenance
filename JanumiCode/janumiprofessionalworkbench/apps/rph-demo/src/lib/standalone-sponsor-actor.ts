import type { ActorReference } from '@janumipwb/rph-contracts';

/** Public identity of the existing standalone sponsor profile; this carries no credential or grant. */
export const STANDALONE_SPONSOR_ACTOR = Object.freeze({
	actorId: 'local-sponsor',
	actorType: 'HUMAN' as const,
	displayName: 'Workbench Sponsor',
	executionInstanceId: 'jpwb-sponsor-session'
});

/** Compare durable actor identity with the independently configured standalone public profile. */
export function isStandaloneSponsorActor(actor: Partial<ActorReference> | undefined): boolean {
	return actor?.actorId === STANDALONE_SPONSOR_ACTOR.actorId &&
		actor.actorType === STANDALONE_SPONSOR_ACTOR.actorType &&
		actor.executionInstanceId === STANDALONE_SPONSOR_ACTOR.executionInstanceId;
}
