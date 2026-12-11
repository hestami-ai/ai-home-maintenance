// ⭐⭐ `JAN-EXEC` Phase 7, package L17c-1 — `REG-F-662` (the lead's junction ruling of 2026-11-19, part 1; roadmap L17c-1, row 5; the lead's answer 6
// to round 1b) — A LINK'S TARGET IN THE FORMS THIS HOST CANNOT MAKE, READ AS THE HELPER'S COPY READS ONE (`linkLeftOut`, through `helperCopyOf`, the
// copy's one definition): three PINS, GREEN AT ONCE, written in round 3, step 1, amendment a, by the lead's ruling on the twelve branches
// (`l17c/l17c-facts.md` §7.15, #7, #8 and #9), the code already doing what each asks; each one's mutant is its red.
//
// ⭑ THE TARGETS: a share in the long-path UNC form (`\\?\UNC\server\share\folder`) is outside the workspace, and never named; a folder inside the
// workspace, given in the long-path form (`\\?\`, the workspace's own folder, resolved, then `\src`), is named relative, `src`, and inside; and a
// folder on a drive that is not the workspace's is outside it, and never named — that limb keeps an absolute path, which can hold the account's name,
// out of the helper's limitations, which a model is shown (`runStageHelper` names the links left out there as they are, which
// `stage-helper-run.test.ts` holds).
// ⭑ WHY A STAND-IN FOR `readlinkSync`: this host cannot make these targets. It has no privilege to make a symbolic link (EPERM, measured in L17b4's
// round 3, `l17b4-facts.md` §16, as `d84-probes.test.ts` records); a junction cannot point to a share; a junction made here reads back with no
// long-path prefix (each junction below reads back as made, through the stand-in, before it is given a target); and a junction to another drive needs
// a second drive, and a folder made on it, which a test cannot count on. So each test makes a real junction — `lstat` calls it a link, and the copy's
// filter meets it — and the stand-in answers for that link's path alone, with the target the test gives; every other call passes through to node's
// own, as `d84-probes.test.ts` stands in for `node:fs`. After each test it is given no target and its calls are cleared: it passes every call through.
// ⭑ EACH JUNCTION IS MADE TO THE FOLDER THAT READS THE OTHER WAY — to the workspace's `src` where the given target is outside, outside the workspace
// where the given target is inside — so a sentence made from the junction's own target fails its case; and the copy is shown to ask the stand-in.
// ⚠ No message quotes a path, a reason or a sentence: each can hold the temp folder's path. Each sentence is found whole, and counted.
import { lstatSync, mkdirSync, mkdtempSync, readlinkSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { createFilesystemWorkspace } from '../execution/filesystem-workspace.js';
import { helperCopyOf } from './stage-helper-run.js';

// The stand-in's targets, by the link's path, resolved. Hoisted: the mock's factory runs before this file's body.
const standIn = vi.hoisted(() => ({ given: new Map<string, string>() }));
vi.mock('node:fs', async (importOriginal) => {
	const actual = await importOriginal<typeof import('node:fs')>();
	// Node's own `resolve`, imported here: the factory can run before this file's own imports are bound.
	const { resolve: resolved } = await import('node:path');
	return {
		...actual,
		// Node's own `readlinkSync`, passed through, but for a link the test names, which reads back as the target the test gives it.
		readlinkSync: vi.fn(
			((path: string, options?: unknown) =>
				standIn.given.get(resolved(String(path))) ??
				(actual.readlinkSync as (p: string, o?: unknown) => string | Buffer)(path, options)) as typeof actual.readlinkSync
		)
	};
});

const ROOT = mkdtempSync(join(tmpdir(), 'jpwb-link-targets-'));
afterAll(() => rmSync(ROOT, { recursive: true, force: true }));
afterEach(() => {
	standIn.given.clear();
	vi.mocked(readlinkSync).mockClear();
});
let n = 0;

/**
 * One case: a workspace holding `src/reader.ts`, a folder `outside` beside it, and a junction `name` at the workspace's top, made to `src` or to
 * `outside`; then the stand-in given `target(<the workspace's folder>)` for that junction alone, and the helper's copy made. What the arrangement
 * shows, in order: the junction is a link to `lstat`; it reads back as made, through the stand-in, before the stand-in is given its target; and the
 * copy asked the stand-in for it.
 */
async function copiedWith(name: string, madeTo: 'src' | 'outside', target: (dir: string) => string) {
	const at = join(ROOT, `case-${++n}`);
	const dir = join(at, 'und_1-0123456789abcdef');
	mkdirSync(join(dir, 'src'), { recursive: true });
	writeFileSync(join(dir, 'src', 'reader.ts'), 'export const read = () => "";\n');
	mkdirSync(join(at, 'outside'));
	writeFileSync(join(at, 'outside', 'secret.txt'), 'outside the workspace\n');
	const link = join(dir, name);
	const made = madeTo === 'src' ? join(dir, 'src') : join(at, 'outside');
	symlinkSync(made, link, 'junction');
	const isLink = lstatSync(link).isSymbolicLink();
	const readsAsMade = readlinkSync(link) === made;
	vi.mocked(readlinkSync).mockClear();
	const given = target(dir);
	standIn.given.set(resolve(link), given);
	const shared = createFilesystemWorkspace({ ownerKind: 'UNDERTAKING', ownerId: 'und_1', purgeability: 'RETAINED_BY_PARTICIPATION', directoryPath: dir });
	const { linksLeftOut } = await helperCopyOf({ undertakingId: 'und_1', recordFiles: [], shared }, dir, `${dir}.hypothesizer-asm_round`);
	const asked = vi.mocked(readlinkSync).mock.calls.some(([path]) => resolve(String(path)) === resolve(link));
	return { dir, given, arranged: [isLink, readsAsMade, asked], linksLeftOut };
}

describe('⭐⭐ L17c-1 (REG-F-662) — a link’s target in the forms this host cannot make, given by a stand-in for readlinkSync, read as the helper’s copy reads one', () => {
	const LEFT_OUT_SHARE = 'the link unc-link was left out of the copy, never followed: its target is outside the workspace (REG-F-662; design D74)';
	const LEFT_OUT_LONG = 'the link long-link was left out of the copy, never followed: its target is src, inside the workspace (REG-F-662; design D74)';
	const LEFT_OUT_DRIVE = 'the link drive-link was left out of the copy, never followed: its target is outside the workspace (REG-F-662; design D74)';
	const ARRANGED = 'arrangement: the junction is a link to lstat, reads back as made through the stand-in, and the copy asked the stand-in for its target';

	// ⭐ #7, A PIN, GREEN AT ONCE (round 3, step 1, amendment a; the lead's ruling, `l17c/l17c-facts.md` §7.15); its mutant is its red. `withoutLongPrefix`'s
	// UNC branch: `\\?\UNC\<server>\…` read as `\\<server>\…`, a share, outside the workspace. Under #7's mutant (the branch dead) only the prefix's four
	// characters are read off, and `UNC\server\share\folder` is a folder inside the workspace: `UNC/server/share/folder`.
	it('⭐ L17c-1 (REG-F-662): a link whose target is a share in the long-path UNC form — the copy leaves it out, and its sentence says its target is outside the workspace, naming neither the server nor the share', async () => {
		const SHARE = '\\\\?\\UNC\\server\\share\\folder';
		expect(SHARE.split('\\'), 'arrangement: the target is a share in the long-path UNC form').toEqual(['', '', '?', 'UNC', 'server', 'share', 'folder']);

		const c = await copiedWith('unc-link', 'src', () => SHARE);

		expect(c.arranged, ARRANGED).toEqual([true, true, true]);
		expect.soft(c.linksLeftOut.length, 'the copy did not name the one link it left out').toBe(1);
		expect
			.soft(
				c.linksLeftOut.filter((l) => l === LEFT_OUT_SHARE).length,
				'the link to a share in the long-path UNC form is not named once in the lead’s sentence, its target outside the workspace'
			)
			.toBe(1);
		expect.soft(c.linksLeftOut.some((l) => l.includes('server') || l.includes('share')), 'a sentence names the share or its server').toBe(false);
	});

	// ⭐ #8, A PIN, GREEN AT ONCE (round 3, step 1, amendment a; the lead's ruling, `l17c/l17c-facts.md` §7.15); its mutant is its red. The long-path
	// prefix read off a drive's path: `\\?\<drive>:\…` read as `<drive>:\…`. Under #8's mutant (the target taken as given) the prefixed path is resolved
	// as it is, its root is not the workspace's, and its target is `outside the workspace`.
	it('⭐ L17c-1 (REG-F-662): a link whose target is a folder inside the workspace, given in the long-path form — the copy leaves it out, and its sentence names its target relative, as src, inside the workspace', async () => {
		const c = await copiedWith('long-link', 'outside', (dir) => `\\\\?\\${resolve(dir)}\\src`);

		expect(c.arranged, ARRANGED).toEqual([true, true, true]);
		expect(
			c.given.slice(0, 4) === '\\\\?\\' && c.given.slice(4) === join(resolve(c.dir), 'src'),
			'arrangement: the target is the long-path prefix, then the workspace’s own folder, resolved, then its src folder'
		).toBe(true);
		expect.soft(c.linksLeftOut.length, 'the copy did not name the one link it left out').toBe(1);
		expect
			.soft(
				c.linksLeftOut.filter((l) => l === LEFT_OUT_LONG).length,
				'the link to a folder inside the workspace, given in the long-path form, is not named once in the lead’s sentence, its target src, inside the workspace'
			)
			.toBe(1);
	});

	// ⭐ #9, A PIN, GREEN AT ONCE (round 3, step 1, amendment a; the lead's ruling, `l17c/l17c-facts.md` §7.15); its mutant is its red. The `isAbsolute`
	// limb: a target on another drive stays absolute when made relative to the workspace, and is outside it. Under #9's mutant (the limb dropped) only a
	// step out (`..`) is outside, and the other drive's folder is named as inside it: `<drive>:/far-away/folder`.
	it('⭐ L17c-1 (REG-F-662): a link whose target is a folder on another drive — the copy leaves it out, and its sentence says its target is outside the workspace, never naming the folder', async () => {
		let other = '';
		const c = await copiedWith('drive-link', 'src', (dir) => {
			other = resolve(dir).slice(0, 1).toUpperCase() === 'Z' ? 'Y' : 'Z';
			return `${other}:\\far-away\\folder`;
		});

		expect(c.arranged, ARRANGED).toEqual([true, true, true]);
		expect(
			/^[A-Za-z]:\\/.test(resolve(c.dir)) && resolve(c.dir).slice(0, 1).toUpperCase() !== other,
			'arrangement: the workspace is on a drive, and the target’s drive is not the workspace’s'
		).toBe(true);
		expect(c.given.split('\\'), 'arrangement: the target is a folder on that drive, by its absolute path').toEqual([`${other}:`, 'far-away', 'folder']);
		expect.soft(c.linksLeftOut.length, 'the copy did not name the one link it left out').toBe(1);
		expect
			.soft(
				c.linksLeftOut.filter((l) => l === LEFT_OUT_DRIVE).length,
				'the link to a folder on another drive is not named once in the lead’s sentence, its target outside the workspace'
			)
			.toBe(1);
		expect.soft(c.linksLeftOut.some((l) => l.includes(`${other}:`) || l.includes('far-away')), 'a sentence names the folder on the other drive').toBe(false);
	});
});
