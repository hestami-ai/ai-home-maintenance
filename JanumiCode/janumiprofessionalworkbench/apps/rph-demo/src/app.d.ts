// See https://svelte.dev/docs/kit/types#app.d.ts
import type { SponsorAdmission } from './lib/server/workbench.js';

declare global {
	namespace App {
		// interface Error {}
		interface Locals {
			sponsorSession: SponsorAdmission;
		}
		// interface PageData {}
		// interface PageState {}
		// interface Platform {}
	}
}

export {};
