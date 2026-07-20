/**
 * migrate.ts — Drizzle migration runner (Electron main process only)
 *
 * Called once at application startup (before the window is created).
 * Applies every pending SQL migration from the migrations folder to the
 * live `codexa.db` in order, then exits.  Already-applied migrations are
 * tracked in the `__drizzle_migrations` journal table that Drizzle manages
 * automatically inside the database file.
 *
 * Path resolution strategy
 * ─────────────────────────
 * Development (app.isPackaged === false)
 *   Electron starts from the project root, so `process.cwd()` points to
 *   apps/desktop/.  The SQL files live in the source tree and are accessed
 *   directly — no build copy needed.
 *
 * Production (app.isPackaged === true)
 *   tsc compiles this file to dist/src/database/migrate.js.
 *   The SQL migration files are copied to dist/src/database/migrations/
 *   by the `build:main` script (via cpx).
 *   `__dirname` therefore resolves to the correct folder automatically.
 *
 * IMPORTANT: This file must only be imported from the Electron main process.
 */

import { app } from 'electron';
import { migrate } from 'drizzle-orm/better-sqlite3/migrator';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { db } from './db.js';

// ESM-compatible __dirname (mirrors the pattern in electron/main.ts).
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ---------------------------------------------------------------------------
// Resolve the migrations folder path
// ---------------------------------------------------------------------------
const MIGRATIONS_PATH = app.isPackaged
  // Production: compiled file lives at dist/src/database/migrate.js
  // so migrations are at dist/src/database/migrations/ (copied by build script).
  ? path.join(__dirname, 'migrations')
  // Development: use the raw source folder so no copy step is needed.
  : path.join(process.cwd(), 'src', 'database', 'migrations');

// ---------------------------------------------------------------------------
// runMigrations — apply all pending SQL migrations synchronously
// ---------------------------------------------------------------------------
// `migrate` from drizzle-orm/better-sqlite3/migrator runs every unapplied
// migration inside a transaction.  It is synchronous (matches better-sqlite3's
// sync API) and safe to call on every startup — already-applied migrations are
// skipped via the journal.
export function runMigrations(): void {
  console.log(`[db] Running migrations from: ${MIGRATIONS_PATH}`);
  try {
    migrate(db, { migrationsFolder: MIGRATIONS_PATH });
    console.log('[db] Migrations complete.');
  } catch (err: any) {
    console.error('[db] Migration Failed!');
    console.error('[db] Error message:', err.message);
    if (err.cause) {
      console.error('[db] Underlying cause:', err.cause);
    }
    console.error('[db] Full error object:');
    console.dir(err, { depth: null });
    throw err;
  }
}
