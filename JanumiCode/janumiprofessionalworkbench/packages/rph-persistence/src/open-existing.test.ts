// `openExisting` — A STORE THAT MUST ALREADY BE THERE IS NEVER MADE BY OPENING IT (`JAN-EXEC` Phase 7, package L17c-4b; closed by L17c-7).
//
// The one caller is the continued run's preparation, which has verified a file and then opens it to write. Were the file gone by then,
// a driver that makes one would hand it an empty store under the verified name.
import { existsSync, mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createSqliteDriver } from './sql-driver.js';

let dir = '';
beforeEach(() => {
	dir = mkdtempSync(join(tmpdir(), 'rph-open-existing-'));
});
afterEach(() => {
	rmSync(dir, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 });
});

/** Open, act, and always close: Windows keeps the folder while a store in it is open. */
function withDriver<T>(file: string, opts: { readonly openExisting?: boolean } | undefined, act: (d: ReturnType<typeof createSqliteDriver>) => T): T {
	const driver = createSqliteDriver(file, opts);
	try {
		return act(driver);
	} finally {
		driver.close();
	}
}
const journalModeOf = (driver: ReturnType<typeof createSqliteDriver>): unknown => driver.prepare('PRAGMA journal_mode').get();

describe('L17c-7: where a store can be opened at all', () => {
	it('L17c-7: under the Bun runtime no store is opened, and none is made', () => {
		const file = join(dir, 'bun.sqlite');
		vi.stubGlobal('Bun', {});
		try {
			expect(() => withDriver(file, undefined, () => undefined)).toThrow(
				/^The RPH engine cannot open its SQLite store under the Bun runtime /
			);
		} finally {
			vi.unstubAllGlobals();
		}
		expect(existsSync(file)).toBe(false);
	});
});

describe('L17c-7: opening a store that must already exist', () => {
	it('L17c-7: a store that is not there is refused, and no file is made', () => {
		const file = join(dir, 'absent.sqlite');
		expect(() => withDriver(file, { openExisting: true }, () => undefined)).toThrow(
			expect.objectContaining({ code: 'SQLITE_CANTOPEN', message: 'unable to open database file' })
		);
		expect(readdirSync(dir)).toEqual([]);
	});

	it.each([
		['L17c-7: without the option, a store that is not there is made', undefined],
		['L17c-7: with the option off, a store that is not there is made', { openExisting: false }]
	])('%s', (_title, opts) => {
		const file = join(dir, 'new.sqlite');
		expect(withDriver(file, opts, journalModeOf)).toEqual({ journal_mode: 'wal' });
		expect(existsSync(file)).toBe(true);
	});

	it('L17c-7: a store that is there is opened with its rows, and keeps its journal mode', () => {
		const file = join(dir, 'kept.sqlite');
		withDriver(file, undefined, (driver) => {
			driver.exec('CREATE TABLE kept (n INTEGER); INSERT INTO kept VALUES (7)');
			driver.exec('PRAGMA journal_mode = DELETE');
		});
		const before = readFileSync(file);
		withDriver(file, { openExisting: true }, (driver) => {
			expect(journalModeOf(driver)).toEqual({ journal_mode: 'delete' });
			expect(driver.prepare('SELECT n FROM kept').all()).toEqual([{ n: 7 }]);
		});
		expect(readFileSync(file).equals(before)).toBe(true);
	});
});
