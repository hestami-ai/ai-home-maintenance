import type { BaselineAcceptanceCandidateConfirmedPayload } from '@janumipwb/rph-contracts';
import { canonicalJson } from '@janumipwb/rph-contracts/hash';
import type { CreateEngineDeps } from '@janumipwb/rph-engine';
import { isStandaloneSponsorActor } from './identity.js';

export interface BaselineCandidateConfirmationAuthority {
	readonly authorize: NonNullable<CreateEngineDeps['authorizeBaselineAcceptanceCandidate']>;
	confirming<T>(candidate: BaselineAcceptanceCandidateConfirmedPayload, dispatch: () => T): T;
}

/**
 * D79 — the server's authority to confirm a release candidate, which the engine asks before it records a confirmation (`authorize`): it admits the
 * sponsor's own command for exactly the candidate handed to `confirming`, once, while `confirming` runs. At any other time it admits nothing.
 */
export function createBaselineCandidateConfirmationAuthority(): BaselineCandidateConfirmationAuthority {
	let permitted: string | undefined;
	return {
		authorize(actor, candidate) {
			const admitted = isStandaloneSponsorActor(actor) && canonicalJson(candidate) === permitted;
			if (admitted) permitted = undefined;
			return admitted;
		},
		confirming(candidate, dispatch) {
			permitted = canonicalJson(candidate);
			try {
				return dispatch();
			} finally {
				permitted = undefined;
			}
		}
	};
}
