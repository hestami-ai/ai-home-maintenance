// ⭐ `JAN-EXEC` Phase 7, package L17c-7 (design D79) — THE SPONSOR'S BROWSER BESIDE THE WORKBENCH'S ORDINARY ONE. The server takes a browser for the sponsor's
// where its cookie matches the digest the server was started with (`hooks.server.ts`; `standaloneAuthenticator`). `playwright.config.ts` starts the test
// server with this digest. The presentation is the tests' own and opens nothing but that throwaway server.
//
// ⚠ NOTHING HERE TAKES PLAYWRIGHT'S `test` (`verif/e2e-harness-import-census.test.ts`).
import { createHash } from 'node:crypto';
import type { Browser, Page } from '@playwright/test';

const PRESENTATION = Buffer.alloc(32, 'the sponsor of the browser tests').toString('base64url');

export const SPONSOR_SESSION_DIGEST = createHash('sha256').update(PRESENTATION, 'utf8').digest('hex');

/** A page in a browser context of the sponsor's own, which holds their session; the caller closes the context. */
export async function sponsorPage(browser: Browser, baseURL: string): Promise<Page> {
	const context = await browser.newContext({ baseURL });
	// ⚠ By its host, not by `url`: from an http URL Playwright takes the cookie as not secure, and a `__Host-` cookie must be.
	await context.addCookies([
		{ name: '__Host-jpwb-sponsor-session', value: PRESENTATION, domain: new URL(baseURL).hostname, path: '/', secure: true, httpOnly: true, sameSite: 'Strict' }
	]);
	return context.newPage();
}
