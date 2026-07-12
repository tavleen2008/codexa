/**
 * solution.service.ts — Persistence for the `solutions` table.
 *
 * Provides two public functions:
 *   getSolution(sessionId)          — read the current code for a session
 *   saveSolution(sessionId, code)   — upsert: create or update transparently
 *
 * The upsert decision (create vs. update) lives here, not in the renderer.
 * React should only ever call window.codexa.solution.save() — it never needs
 * to know whether a row existed beforehand.
 *
 * All functions are synchronous (better-sqlite3 is sync by design).
 * Call these only from the Electron main process or IPC handlers —
 * never from React renderer code.
 */

import { eq } from 'drizzle-orm';
import { db } from '../database/db.js';
import { solutions } from '../database/schema.js';
import type { Solution } from '../database/schema.js';

// ---------------------------------------------------------------------------
// getSolution
// ---------------------------------------------------------------------------
// Returns the solution row for the given session, or undefined if none exists.
// Used to populate the editor on workspace open.
export function getSolution(sessionId: number): Solution | undefined {
  return db
    .select()
    .from(solutions)
    .where(eq(solutions.sessionId, sessionId))
    .get();
}

// ---------------------------------------------------------------------------
// saveSolution  (upsert)
// ---------------------------------------------------------------------------
// If a solution row already exists for this session, update its code.
// If not, insert a new row.
//
// The renderer never decides which path to take — it just calls save().
// This keeps DB state out of React state and makes the service the single
// source of truth for whether a row exists.
export function saveSolution(sessionId: number, code: string): Solution {
  const existing = getSolution(sessionId);

  if (existing) {
    // Update the existing row and return it.
    const [updated] = db
      .update(solutions)
      .set({ code })
      .where(eq(solutions.sessionId, sessionId))
      .returning()
      .all();

    return updated;
  }

  // Insert a new row and return it.
  const [created] = db
    .insert(solutions)
    .values({ sessionId, code })
    .returning()
    .all();

  return created;
}
