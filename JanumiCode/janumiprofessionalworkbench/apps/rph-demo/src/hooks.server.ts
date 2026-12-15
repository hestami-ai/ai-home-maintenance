import type { Handle } from '@sveltejs/kit';
import { admitSponsorSession } from './lib/server/workbench.js';

// The host provisions the cookie. Keep the guarded session on this request's server-side locals.
export const handle: Handle = ({ event, resolve }) => {
	event.locals.sponsorSession = admitSponsorSession(event.cookies.get('__Host-jpwb-sponsor-session'));
	return resolve(event);
};
