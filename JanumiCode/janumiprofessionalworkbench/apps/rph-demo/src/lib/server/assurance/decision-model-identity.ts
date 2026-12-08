// ⭐⭐ `JAN-EXEC` Phase 7, package Z2b — D51 and D54 (`REG-D-146`; `DESIGN-data-flow-order-and-deliverable-review.md` §12.3 and
// §12.6, revision 9) — THE IDENTITY THE DECISION MODEL IS HELD TO: the model, its served digest and the Ollama server's version that
// D54's records were made on (`docs/tracking/reviewer-qualification/decision-model/`, each file's `IDENTITY` line).
//   · the product's client is held to it before a review's first request (D51: *"The served digest and server version must equal
//     D54's records"*; `decision-model.ts`);
//   · the static source ~~refuses records of any other identity, never reading them~~ reads the original files under it, and each
//     labelled file under its model and digest on the version the file's name labels (§20; D105), refusing records of any other
//     identity, never reading them (`scripts/reviewer-qual/recorded-indications.ts`; restated 2026-12-07);
//   · the reviewer fingerprint's pointer component covers it, so another identity moves the fingerprint (D54).
// ⛔ ONE PLACE, AND HELD TO THE RECORDS BY A TEST: `verif/recorded-indications.test.ts` reads the committed records' identity lines
// and requires this, byte for byte. ~~A server update changes the scoring identity (`REG-F-608`): new records, this restated with
// them, and qualification owed again.~~ ⭐⭐ RESTATED 2026-12-06 (`JAN-EXEC` Phase 7, package L18, round 3a — design D105;
// `REG-D-222`): a later server version is accepted without re-measurement, by the one rule below (`isSameOrLaterVersion`); this
// identity, the records and the scores the reviewer was measured with stay 0.40.15's (`REG-F-608` measured scores moving between two
// earlier server versions). Another model or digest still owes new records, this restated with them, and qualification again.
// ⚠ PURE, IMPORTING NOTHING.

/** A decision model's scoring identity: the model as the server names it, its served digest (64 hex) and the server's version. */
export interface DecisionModelRecordsIdentity {
	readonly model: string;
	readonly digest: string;
	readonly serverVersion: string;
}

/**
 * ⭐ THE RECORDS' IDENTITY. ⚠ PACKAGE Z2b, PHASE 1: the identity the screen's canary measured on this host (2026-11-07,
 * `z2a-facts.md` item 7) — the server D54's records are being made on. Phase 2 holds it to the committed records' own lines.
 */
export const DECISION_MODEL_RECORDS_IDENTITY: DecisionModelRecordsIdentity = Object.freeze({
	model: 'pplx-decider:27b-q4_K_M',
	digest: '733585a9ebb6205d2d5b64a13748f0b1c9f1285885dd267780cfdb1c4c8ef141',
	serverVersion: '0.40.15'
});

/** The identity in words, as a refusal names it: the model, the digest's first twelve characters and the server's version. */
export const identityWords = (i: DecisionModelRecordsIdentity): string => `${i.model} ${i.digest.slice(0, 12)} on Ollama ${i.serverVersion}`;

/** ⭐⭐ D105 — a version, read: exactly three parts joined by dots, each `0` or ASCII digits with no leading zero. */
const VERSION = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

/** ⭐⭐ D105 — a version's three parts as whole numbers, exactly, the major first — or none, where the text does not read as a version. */
function versionParts(text: string): readonly bigint[] | undefined {
	const parts = VERSION.exec(text);
	return parts === null ? undefined : parts.slice(1).map((part) => BigInt(part));
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L18, round 3a — design D105 (`REG-D-222`; `DESIGN-data-flow-order-and-deliverable-review.md` §12.59) —
 * THE ONE RULE: a server version is accepted when it is the records' version or a later one, without re-measurement.
 *   · A version reads as exactly three parts joined by dots, each part `0` or ASCII digits with no leading zero, so that no two
 *     spellings name one version (`VERSION`).
 *   · The parts are compared as whole numbers, exactly, never as text: the major first, then the minor where the majors are equal,
 *     then the patch where both are equal — so 0.40.100 is later than 0.40.15. Equal is accepted.
 *   · ⛔ Anything else is refused, failing closed on BOTH arguments (the lead's amendment, facts §164.5 (a)): a version that does not
 *     read as one — a leading `v`, two parts or four, a suffix such as `-rc1`, a leading zero, a space, the empty string — and a
 *     records version that does not read as one, which refuses every version, its own text included. No text is compared before
 *     both are read.
 * ⭑ The client (`decision-model-client.ts`) and the records reader (`scripts/reviewer-qual/recorded-indications.ts`) import this rule, and
 * the records script applies it through the reader's `isLabelledVersion`; none restates it (paired guards share one definition).
 */
export function isSameOrLaterVersion(version: string, recordsVersion: string): boolean {
	const served = versionParts(version);
	if (served === undefined) return false;
	const records = versionParts(recordsVersion);
	if (records === undefined) return false;
	// ⭐ The first part that differs decides, the major first: the later version is the one whose part is the greater number.
	for (let part = 0; part < served.length; part += 1)
		if (served[part] !== records[part]) return served[part]! > records[part]!;
	// ⭐ Every part equal: the records' own version, accepted.
	return true;
}
