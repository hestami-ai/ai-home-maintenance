// ⭐ `JAN-EXEC` Phase 7, package L17c-7 — design D79 (`JAN-EXEC` package L17c-6, its rulings 152 to 155) — WHOM THE STANDALONE HOST ADMITS: a browser's
// presentation, and the verifier the host configured for it, each wrong in one way at a time.
// ⚠ In every refused presentation the configured verifier is the digest of the very text presented, so nothing but the check named refuses it.
import { createHash, randomBytes } from 'node:crypto';
import { asCredential } from '@janumipwb/rph-ports';
import { describe, expect, it } from 'vitest';
import { SESSION_CREDENTIAL, standaloneAuthenticator } from './identity.js';

const digestOf = (presentation: string) => createHash('sha256').update(presentation, 'utf8').digest('hex');
const sponsors = randomBytes(32).toString('base64url');
const ordinary = randomBytes(32).toString('base64url');
const host = standaloneAuthenticator({ sponsor: digestOf(sponsors), workbench: digestOf(ordinary) });
const UNKNOWN = { ok: false, reason: 'UNKNOWN_CREDENTIAL' };

/** The same 32 bytes spelled otherwise: the last character with a bit set that the encoding leaves unused. */
const respelled = (presentation: string) => {
	const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
	return presentation.slice(0, -1) + alphabet[alphabet.indexOf(presentation.slice(-1)) + 1];
};

describe('L17c-7 (D79) the standalone host’s admission', () => {
	it('admits each browser session as its own person, and only the sponsor’s as the sponsor', () => {
		expect(host.browserSession(sponsors)).toEqual({ credential: sponsors, sponsor: true });
		expect(host.browserSession(ordinary)).toEqual({ credential: ordinary, sponsor: false });
		expect(host.authenticate(asCredential(sponsors))).toMatchObject({ ok: true, principal: { actorId: 'local-sponsor', executionInstanceId: 'jpwb-sponsor-session' } });
		expect(host.authenticate(asCredential(ordinary))).toMatchObject({ ok: true, principal: { actorId: 'local-professional' } });
	});

	it('admits an internal session by its name, which no browser can present', () => {
		expect(host.authenticate(SESSION_CREDENTIAL)).toMatchObject({ ok: true, principal: { actorId: 'local-professional' } });
		expect(standaloneAuthenticator({ sponsor: digestOf(SESSION_CREDENTIAL) }).browserSession(SESSION_CREDENTIAL)).toBeUndefined();
	});

	it.each([
		['one character short', sponsors.slice(0, -1)],
		['one character long', sponsors + 'A'],
		['with a character the encoding has not', sponsors.slice(0, -1) + '!'],
		['another spelling of the same bytes', respelled(sponsors)]
	])('refuses a presentation %s, its own digest configured', (_wrong, presented) => {
		const configured = standaloneAuthenticator({ sponsor: digestOf(presented) });
		expect(configured.browserSession(presented)).toBeUndefined();
		expect(configured.authenticate(asCredential(presented))).toEqual(UNKNOWN);
	});

	it('takes another spelling for what it is: the same bytes, not the same text', () => {
		expect(respelled(sponsors)).not.toBe(sponsors);
		expect(Buffer.from(respelled(sponsors), 'base64url')).toEqual(Buffer.from(sponsors, 'base64url'));
	});

	it('refuses a request that presents nothing, one that presents neither session, and a name every object has', () => {
		expect(host.browserSession(undefined)).toBeUndefined();
		expect(host.browserSession(randomBytes(32).toString('base64url'))).toBeUndefined();
		expect(host.authenticate(asCredential('constructor'))).toEqual(UNKNOWN);
	});

	it.each([
		['none', undefined],
		['one character short', digestOf(sponsors).slice(0, -1)],
		['one character long', digestOf(sponsors) + 'a'],
		['one character no hexadecimal digit', digestOf(sponsors).slice(0, -1) + 'g']
	])('admits nobody as the sponsor where the configured verifier is %s', (_wrong, sponsor) => {
		expect(standaloneAuthenticator({ sponsor, workbench: digestOf(ordinary) }).browserSession(sponsors)).toBeUndefined();
		expect(standaloneAuthenticator({ sponsor: digestOf(sponsors), workbench: sponsor }).browserSession(ordinary)).toBeUndefined();
	});

	it('reads a verifier in capitals as the same digest', () => {
		expect(standaloneAuthenticator({ sponsor: digestOf(sponsors).toUpperCase() }).browserSession(sponsors)).toEqual({ credential: sponsors, sponsor: true });
	});

	it('refuses a presentation that both sessions’ verifiers claim', () => {
		expect(standaloneAuthenticator({ sponsor: digestOf(sponsors), workbench: digestOf(sponsors) }).browserSession(sponsors)).toBeUndefined();
	});
});
