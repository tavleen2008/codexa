/**
 * db.ts — Database connection module (Electron main process only)
 *
 * Responsibilities:
 *   1. Open (or create) a single better-sqlite3 connection to `codexa.db`.
 *   2. Store the file in Electron's user-data directory so it persists
 *      between app launches and survives application updates.
 *   3. Wrap the raw SQLite connection with Drizzle ORM for type-safe queries.
 *   4. Export the Drizzle instance (`db`) for use by other main-process modules.
 *
 * IMPORTANT: This file must only be imported from the Electron main process
 * (or preload with Node integration).  It relies on native Node.js modules
 * (`better-sqlite3`, `node:path`) that are unavailable in the Vite renderer.
 */

import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import { app } from 'electron';
import path from 'node:path';
import * as schema from './schema.js';

// ---------------------------------------------------------------------------
// 1. Resolve the database file path
// ---------------------------------------------------------------------------
// `app.getPath('userData')` returns the OS-specific user-data directory:
//   • Windows : C:\Users\<user>\AppData\Roaming\<appName>
//   • macOS   : ~/Library/Application Support/<appName>
//   • Linux   : ~/.config/<appName>
//
// This keeps `codexa.db` in a stable, writable location that survives
// application reinstalls and is separate from the application bundle.
const DB_PATH = path.join(app.getPath('userData'), 'codexa.db');

// ---------------------------------------------------------------------------
// 2. Create a singleton better-sqlite3 connection
// ---------------------------------------------------------------------------
// `better-sqlite3` is synchronous by design, which is ideal for Electron's
// main process — no async/await overhead, no connection pooling complexity.
//
// Options used:
//   • `verbose`: logs every executed SQL statement in development so SQL
//     problems are visible immediately in the terminal.
const sqlite = new Database(DB_PATH, {
  verbose: process.env.NODE_ENV !== 'production' ? console.log : undefined,
});

// Enable WAL (Write-Ahead Logging) mode for better concurrent read performance.
// WAL allows readers not to block writers and vice-versa, which will matter
// once the main process handles multiple IPC calls in quick succession.
sqlite.pragma('journal_mode = WAL');

// ---------------------------------------------------------------------------
// 3. Connect Drizzle ORM to the SQLite connection
// ---------------------------------------------------------------------------
// `drizzle()` wraps the raw `better-sqlite3` instance and returns a Drizzle
// client.  Passing the schema enables Drizzle's fully-typed relational query
// builder (`db.query.problems.findMany(…)`, etc.).
export const db = drizzle(sqlite, { schema });

// ---------------------------------------------------------------------------
// 4. Export the raw connection for low-level operations (e.g. migrations)
// ---------------------------------------------------------------------------
export { sqlite };
