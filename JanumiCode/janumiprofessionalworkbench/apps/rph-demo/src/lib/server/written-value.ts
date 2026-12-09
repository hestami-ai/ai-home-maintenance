// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — `REG-F-658` (the lead's remedy; roadmap L17c-1, row 1; the lead's ruling N8 (b), `l17c-facts.md` §4; design
// D73, amended 2026-11-19) — A VALUE, WRITTEN: the one writer of a value read from a record or from a call's arguments (`writtenValue`), moved here whole
// from `execution/earlier-attempt-record.ts`, its body and its doc comment as they were (its § numbers package L17b3's facts), beside the one describer
// of a thrown value whose words it quotes (`described-throw.ts`), so that every reader that names such a value writes it by this one.
//
// ⛔ IT CANNOT THROW, WHATEVER VALUE IT IS GIVEN: `JSON.parse` reads an array nested far past what `JSON.stringify` can write, and `String` of such an
// array throws too (`REG-F-658`, Node v24.22.3), so a value it cannot write is said to be one, and why — never thrown where it was to be named.
// ⭑ ITS USERS: the record's reader and the read record's writer (`execution/earlier-attempt-record.ts`: a dropped reply's field, a record's schema, a
// read's selector); the Historian's answer reader (`assurance/historian.ts`, `asText`: a cited record or a recommended action that is not a string); and
// the records reader's refusal of a line whose kind is not a string (`scripts/reviewer-qual/recorded-indications.ts`, `kindedLine`).
import { describedThrow } from './described-throw.js';

/**
 * ⭐ The lead's ruling 1 of §33 (the lead's L-2) — A VALUE READ FROM THE RECORD'S BYTES, OR FROM A CALL'S ARGUMENTS, WRITTEN AS JSON — or said to be
 * one that cannot be written, and why: `JSON.parse` reads values nested far past what `JSON.stringify` can write (§34.1), so a write of such a value
 * throws where it was to be named. ⛔ It does not throw.
 */
export function writtenValue(v: unknown): string {
	try {
		return JSON.stringify(v) ?? String(v);
	} catch (e) {
		return `a value that cannot be written (${describedThrow(e)})`;
	}
}
