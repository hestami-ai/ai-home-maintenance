// ⭐⭐ `JAN-EXEC` Phase 7, package L17b1 — design D74 with D87's guidance (§12.28, §12.41; `REG-D-166` (3), (5); `REG-D-167` (2)) — THE HYPOTHESIZER'S PROMPT AND
// THE READER OF ITS ANSWER.
//
// ⭑ ITS DUTIES (the PWA specification's role model, §36): to generate plausible failure hypotheses, challenge evidence, identify untested conditions
// and propose discriminating checks — and to RUN them, in a copy of the shared workspace (`stage-helper-run.ts`), naming ~~the candidate whose work most
// likely holds the fault~~ ⭐ (L17b7, D97) the earliest unit whose work must change for the fault to go, or saying it cannot tell. ⭑ AND ITS GUIDANCE
// (D87): how the next worker might proceed — advice, never a change to a unit's definition, its outputs or its criteria.
// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7 — design D97 (`REG-D-206` (1); `REG-F-694`; the lead's §64 rulings 5 and 6, §66 ruling 4) — FOUR TEXTS, each
// whole on one line, the rest of the task byte for byte as it was: the opening asks for the earliest unit whose work must change for the fault to go;
// the ask says what naming each unit does, with its condition; the duties' last line says that a command's output and its error output are each cut at
// the process runner's cap (`CAPTURE_CAP_BYTES`, in `byteCountWords`); and the answer's form asks the same in its named field.
// ⛔ IT GIVES NO VERDICT: its answer is recorded as advice. A named unit outside the candidates refuses the diagnosis; a check it claims that the host
// did not capture it running is a finding on the diagnosis, which stands as advice (D74).
// ⭐⭐ `JAN-EXEC` Phase 7, package L17b7b — design D99 (`REG-D-209` (1); `REG-F-704`; the lead's §86 ruling 1) — ITS ANSWER READ FROM INSIDE THE
// EXECUTOR'S ENVELOPE, by the one reading of a helper's answer (`helperAnswerObject`); and its fields by one definition (`diagnosisOf`), which the
// stage's reader and a successor's turn both take them from.
// ⭐ L17b7b (D99) — ~~`import { oneJsonObject } from './assurance-stage-records.js';`~~
import { helperAnswerObject } from './assurance-stage-records.js';
// ⭐ L17b7 (D97; the lead's §64 ruling 6, §66 ruling 4) — the cap the cut's sentence states, read-only, and a byte count's words.
import { byteCountWords, CAPTURE_CAP_BYTES } from '../execution/child-process-runner.js';
import type { ChapterStatement } from './narrative-chapter.js';

/** One candidate (D72): a unit whose work the rejected unit's work used, or the rejected unit itself. */
export interface HypothesizerCandidate {
	readonly id: string;
	readonly title: string;
	readonly purpose: string;
	readonly completionRule: string;
	/** Its accepted-work file in the shared workspace (D69), where it was accepted. */
	readonly acceptedWorkFile?: string;
	/** The files its recorded work changed (its last completion's view, D10). */
	readonly changedFiles: readonly string[];
}

/**
 * ⭐ D74 + D87 — the answer's JSON form, as the Hypothesizer is asked for it. ⭐ L17b7 (D97; the lead's §64, found besides 3, ruling 6) — its named
 * field ~~"<the candidate id whose work most likely holds the fault, or null if you cannot tell>"~~ asks for the earliest unit whose work must change for
 * the fault to go; its fields and structure as they were.
 */
export const DIAGNOSIS_FORM =
	'{ "hypotheses": [{ "candidate": "<a candidate id, or null>", "statement": "<the hypothesis>", "evidence": ["<a record id or a file path>"], ' +
	'"checks": [{ "command": ["<argv>", "..."], "why": "<what it tests>", "ifHeld": "<what it would show if the hypothesis held>", "showed": "<what it showed>" }] }], ' +
	'"named": "<the candidate id of the earliest unit whose work must change for the fault to go, or null if you cannot tell>", "confidence": "<how sure you are, in words>", ' +
	'"guidance": "<how the next worker might proceed — advice only>" }';

/** ⭐ D74 — THE HYPOTHESIZER'S PROMPT. */
export function hypothesizerPrompt(h: {
	readonly rejectedUnit: { readonly id: string; readonly title: string };
	readonly failedCriteria: readonly { readonly code: string; readonly statement: string }[];
	readonly candidates: readonly HypothesizerCandidate[];
	readonly narrative: readonly { readonly id: string; readonly failing: boolean; readonly statements: readonly ChapterStatement[] }[];
	/** ⭐⭐ Package L17b3 — design D89 (`REG-D-173` (5)) — the recorded conversations written into the helper's copy, each named here. */
	readonly recordFiles: readonly { readonly unitId: string; readonly title: string; readonly file: string }[];
}): string {
	const narrative = h.narrative.flatMap((c) =>
		c.failing
			? [`Chapter ${c.id} failed its check and is left out: judge from the records instead.`]
			: [`Chapter ${c.id}:`, ...c.statements.map((s) => `- ${s.text} [${s.cites.join(', ')}]`)]
	);
	return [
		`You are the Hypothesizer of the assurance stage of a professional work Undertaking. The declared reviews of "${h.rejectedUnit.title}" (${h.rejectedUnit.id})`,
		// ⭐ L17b7 (D97; the lead's §64 ruling 6) — ~~'rejected its work. Find which unit’s work most likely holds the fault: the rejected unit itself, or a
		// unit whose work its work used.'~~: the line keeps its first sentence, and the opening goes on its own line.
		'rejected its work.',
		'Find the earliest unit whose work must change for the fault to go: the rejected unit itself, or a unit whose accepted work its work used.',
		'',
		'Your duties: generate plausible failure hypotheses; challenge the evidence; identify untested conditions; propose discriminating checks — and RUN',
		'them. You work in a COPY of the Undertaking’s shared workspace: write_file writes there and run_command runs there, and the copy is discarded',
		'after your answer. Change nothing outside it.',
		// ⭐ L17b7 (D97; the lead's §64, found besides 4, rulings 5 and 6; §66 ruling 4) — the duties' last line: the cut is kept per stream, at the process
		// runner's cap, in a byte count's words. ⚠ The one mutant left, the cap's value written here in the cap's place, is equivalent while the cap is 65,536.
		`A command’s output and its error output are each cut at ${byteCountWords(CAPTURE_CAP_BYTES)} bytes: read a long file in parts, and say so where a cut may hide what you need.`,
		'',
		'The criteria the rejecting reviews found not met, each with its review’s rationale:',
		...h.failedCriteria.map((f) => `- ${f.code}: ${f.statement}`),
		'',
		'The candidates:',
		...h.candidates.map(
			(c) =>
				`- ${c.id} "${c.title}": purpose: ${c.purpose}; completion rule: ${c.completionRule}; ` +
				`accepted work: ${c.acceptedWorkFile ?? 'not accepted'}; files its recorded work changed: ${c.changedFiles.join(', ') || 'none recorded'}`
		),
		'',
		'The recorded conversations of these units’ work, as the Governed Stream recorded them, each a file in your copy of the workspace:',
		...(h.recordFiles.length > 0 ? h.recordFiles.map((r) => `- ${r.unitId} "${r.title}": ${r.file}`) : ['- (none recorded)']),
		'',
		'The narrative memory of the Undertaking so far, this round’s chapter included:',
		...(narrative.length > 0 ? narrative : ['- (none written)']),
		'',
		// ⭐ L17b7 (D97; the lead's §64, found besides 5, ruling 6) — ~~'Name ONE candidate whose work most likely holds the fault, or say you cannot tell
		// (named: null). Give no verdict on the work.'~~: the ask, what naming each unit does with its condition, then today's last sentence.
		// ⭐ Round 4 (the lead's §75 ruling 2; the review's L7R-02) — ~~'… Unless the sponsor is then asked to decide, naming an earlier unit sends the work back to it: …'~~: the second sentence opens with its
		// condition, since the rule follows a name only where the diagnosis is recorded; the rest of the ask is unchanged.
		'Name ONE candidate: the earliest unit whose work must change for the fault to go. Where your diagnosis is recorded, and unless the sponsor is then asked to decide, naming an earlier unit sends the work back to it: it and every started unit its work reached are redone by replacement, its successor given the failed criteria, your diagnosis and the Historian’s judgment, and each other successor the narrative; naming the rejected unit re-runs its own work in place where that is offered, and else leaves the way back to a person. Or say you cannot tell (named: null), and the way back is left to a person. Give no verdict on the work.',
		'Then give your guidance: how the next worker might proceed — for example, to build the work in parts and check each. It is advice only: it',
		'must not change any unit’s definition, its outputs or its criteria.',
		'',
		'Reply with ONE JSON object and nothing else, in this form:',
		DIAGNOSIS_FORM
	].join('\n');
}

/** A claimed check's command, as compared with the runs the host captured. */
const commandKey = (command: unknown): string | undefined => {
	if (Array.isArray(command) && command.every((a) => typeof a === 'string')) return JSON.stringify(command);
	if (typeof command === 'string' && command.trim() !== '') return JSON.stringify(command.trim().split(/\s+/));
	return undefined;
};

/** A diagnosis as read, and the host's findings on it. */
export interface ReadDiagnosis {
	readonly named: string | null;
	readonly guidance: string;
	readonly confidence: string;
	readonly hypotheses: readonly { readonly candidate: string | null; readonly statement: string }[];
	/** Why the diagnosis is refused — a named unit outside the candidates — or undefined. */
	readonly refusedBecause?: string;
	/** The host's findings that leave it standing as advice: each claimed check the host did not capture it running. */
	readonly findings: readonly string[];
}

/** ⭐ L17b7b (D99) — a diagnosis's fields as the stage reads them: each hypothesis with the checks it claims. */
export interface DiagnosisFields {
	readonly named: string | null;
	readonly guidance: string;
	readonly confidence: string;
	readonly hypotheses: readonly { readonly candidate: string | null; readonly statement: string; readonly checks: readonly unknown[] }[];
}

/**
 * ⭐⭐ `JAN-EXEC` Phase 7, package L17b7b — design D99 (`REG-F-704`; the lead's §86 ruling 1) — A DIAGNOSIS'S FIELDS, ONE DEFINITION, from its answer
 * as read (`helperAnswerObject`): the named unit trimmed, none where it is no string or holds only spaces; each hypothesis's candidate, statement and
 * claimed checks; the guidance; and how sure it is. The stage's reader takes them from here (`readDiagnosis`), and so does a successor's turn
 * (`execution/successor-feedback.ts`, `stagePartsForTurn`), so what the loop rule follows and what the successor is told are one reading. ⭑ The lines
 * are `readDiagnosis`'s own of `a61eaffb`, moved here whole, their text kept.
 */
export function diagnosisOf(v: Record<string, unknown>): DiagnosisFields {
	const named = typeof v.named === 'string' && v.named.trim() !== '' ? v.named.trim() : null;
	const hypotheses = (Array.isArray(v.hypotheses) ? v.hypotheses : []).map((h) => {
		const o = (typeof h === 'object' && h !== null ? h : {}) as Record<string, unknown>;
		return {
			candidate: typeof o.candidate === 'string' ? o.candidate : null,
			statement: typeof o.statement === 'string' ? o.statement : '',
			checks: Array.isArray(o.checks) ? o.checks : []
		};
	});
	return {
		named,
		guidance: typeof v.guidance === 'string' ? v.guidance : '',
		confidence: typeof v.confidence === 'string' ? v.confidence : '',
		hypotheses
	};
}

/**
 * ⭐⭐ D74 + D87 — READ THE ANSWER: its JSON form, a named unit held to the candidates (outside them, the diagnosis is refused), and each claimed
 * check held to the commands the host captured (absent, a finding). ⛔ `undefined` with why when it does not parse. ⭐ L17b7b (D99) — its JSON form
 * read from inside the executor's envelope (`helperAnswerObject`), and its fields by their one definition (`diagnosisOf`).
 */
export function readDiagnosis(
	answer: string,
	candidateIds: ReadonlySet<string>,
	capturedArgv: readonly (readonly string[])[]
): { readonly ok: true; readonly diagnosis: ReadDiagnosis } | { readonly ok: false; readonly why: string } {
	// ⭐ L17b7b (D99) — ~~`const parsed = oneJsonObject(answer);`~~: the answer read from inside the envelope, where it has one.
	const parsed = helperAnswerObject(answer);
	if (!parsed.ok) return { ok: false, why: parsed.why };
	const v = parsed.value;
	// ⭐ L17b7b (D99) — the fields' lines moved whole into `diagnosisOf`, their text kept: the named unit, the hypotheses, the guidance, the confidence.
	const { named, guidance, confidence, hypotheses } = diagnosisOf(v);
	const ran = new Set(capturedArgv.map((a) => JSON.stringify(a)));
	const findings: string[] = [];
	for (const h of hypotheses)
		for (const check of h.checks) {
			const key = commandKey((check as { command?: unknown } | null)?.command);
			if (key !== undefined && !ran.has(key))
				findings.push(`its check ${key} is not among the commands the host captured it running (design D74)`);
		}
	return {
		ok: true,
		diagnosis: {
			named,
			guidance,
			confidence,
			hypotheses: hypotheses.map(({ candidate, statement }) => ({ candidate, statement })),
			...(named !== null && !candidateIds.has(named)
				? { refusedBecause: `it names ${named}, which is not among the candidates (design D74)` }
				: {}),
			findings
		}
	};
}
