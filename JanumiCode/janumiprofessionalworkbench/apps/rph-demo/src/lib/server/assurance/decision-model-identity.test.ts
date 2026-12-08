// ⭐⭐ `JAN-EXEC` Phase 7, package L18, round 3a — design D105 (`REG-D-222`; `DESIGN-data-flow-order-and-deliverable-review.md`
// §12.59) — THE ONE RULE: a server version is accepted when it is the records' version or a later one, `isSameOrLaterVersion(version,
// recordsVersion)`, held in `decision-model-identity.ts`, pure and importing nothing, and imported by the client, the records script and
// the records reader (paired guards share one definition).
//   · A version reads as exactly three parts joined by dots, each part `0` or ASCII digits with no leading zero, so that no two
//     spellings name one version.
//   · The parts are compared as whole numbers, exactly, never as text: the major first, then the minor where the majors are equal,
//     then the patch where both are equal. Equal is accepted.
//   · Anything else is refused, failing closed: a leading `v`, two parts or four, a suffix such as `-rc1`, a leading zero, a space.
// ⛔ PREDICTED RED, written first (round 3a, step 1): at the base the module exports no such rule, so every test here is red at its
// first call. ⭑ Each case D105 lists is a test of its own, so that each mutant of the rule can have one victim. The records' version is
// written here as D105's cases state it, 0.40.15, and not read from `DECISION_MODEL_RECORDS_IDENTITY`: the rule is tested alone.
import { describe, expect, it } from 'vitest';
import { isSameOrLaterVersion } from './decision-model-identity.js';

/** The records' server version, as D105's cases name it. */
const RECORDS = '0.40.15';

describe('⭐⭐ L18 round 3a (D105; REG-D-222) — the one rule: the records’ version or a later one, read exactly, compared as numbers', () => {
	it('⭐ equal is accepted: 0.40.15 against the records’ 0.40.15', () => {
		expect(isSameOrLaterVersion('0.40.15', RECORDS)).toBe(true);
	});

	it('⭐ a later major is accepted: 1.40.15', () => {
		expect(isSameOrLaterVersion('1.40.15', RECORDS)).toBe(true);
	});

	it('⭐ a later minor is accepted: 0.41.15', () => {
		expect(isSameOrLaterVersion('0.41.15', RECORDS)).toBe(true);
	});

	it('⭐ a later patch is accepted: 0.40.16', () => {
		expect(isSameOrLaterVersion('0.40.16', RECORDS)).toBe(true);
	});

	it('⭐ the parts’ order — a higher major outranks lower minor and patch: 1.0.0 is later than 0.40.15', () => {
		expect(isSameOrLaterVersion('1.0.0', RECORDS)).toBe(true);
	});

	it('⭐ the parts’ order — a higher minor outranks a lower patch: 0.41.0 is later than 0.40.15', () => {
		expect(isSameOrLaterVersion('0.41.0', RECORDS)).toBe(true);
	});

	it('⛔ the parts’ order — a lower minor outranks a higher patch: 0.39.99 is earlier than 0.40.15, and refused', () => {
		expect(isSameOrLaterVersion('0.39.99', RECORDS)).toBe(false);
	});

	it('⭐ numbers, not text: 0.40.100 is later than 0.40.15, though its text sorts before it', () => {
		expect(['0.40.15', '0.40.100'].sort(), 'arrangement: as text, 0.40.100 sorts first').toEqual(['0.40.100', '0.40.15']);
		expect(isSameOrLaterVersion('0.40.100', RECORDS)).toBe(true);
	});

	it('⛔ an earlier version is refused: 0.40.14', () => {
		expect(isSameOrLaterVersion('0.40.14', RECORDS)).toBe(false);
	});

	it('⛔ a leading “v” is refused: v0.40.19', () => {
		expect(isSameOrLaterVersion('v0.40.19', RECORDS)).toBe(false);
	});

	it('⛔ two parts are refused: 0.40', () => {
		expect(isSameOrLaterVersion('0.40', RECORDS)).toBe(false);
	});

	it('⛔ four parts are refused: 0.40.19.1', () => {
		expect(isSameOrLaterVersion('0.40.19.1', RECORDS)).toBe(false);
	});

	it('⛔ a suffix is refused: 0.40.19-rc1', () => {
		expect(isSameOrLaterVersion('0.40.19-rc1', RECORDS)).toBe(false);
	});

	it('⛔ a leading zero is refused: 0.40.015, though as a number its patch equals the records’', () => {
		expect(isSameOrLaterVersion('0.40.015', RECORDS)).toBe(false);
	});

	it('⛔ the empty string is refused', () => {
		expect(isSameOrLaterVersion('', RECORDS)).toBe(false);
	});

	it('⛔ a space is refused: “0.40.19 ”, a later version but for the space after it', () => {
		expect(isSameOrLaterVersion('0.40.19 ', RECORDS)).toBe(false);
	});

	// ⭐⭐ The lead's amendment before step 2 (facts §164.5 (a)) — THE RULE'S RECORDS-VERSION SIDE: the rule fails closed on both of its
	// arguments. A records version that does not read as one refuses every version; and equal text that does not read as a version is
	// refused, as a check of equal text made before the form would accept that malformed pair.
	it('⛔ a records version that does not read as one refuses every version: 0.40.19 against a records version of 0.40', () => {
		expect(isSameOrLaterVersion('0.40.19', '0.40')).toBe(false);
	});

	it('⛔ equal text that does not read as a version is refused: 0.40 against a records version of 0.40', () => {
		expect(isSameOrLaterVersion('0.40', '0.40')).toBe(false);
	});
});
