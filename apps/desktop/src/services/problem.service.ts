/**
 * problem.service.ts — CRUD operations for the `problems` table
 *
 * All functions are synchronous (better-sqlite3 is sync by design).
 * Call these only from the Electron main process or IPC handlers —
 * never from React renderer code.
 */

import { desc, eq, isNotNull } from 'drizzle-orm';
import { db } from '../database/db.js';
import { problems } from '../database/schema.js';
import type { NewProblem, Problem } from '../database/schema.js';

// ---------------------------------------------------------------------------
// Input type for createProblem / updateProblem
// ---------------------------------------------------------------------------
// Omit auto-managed fields so callers only supply what they know about.
export type CreateProblemInput = Omit<NewProblem, 'id' | 'createdAt' | 'updatedAt'>;
export type UpdateProblemInput = Partial<CreateProblemInput>;

// ---------------------------------------------------------------------------
// createProblem
// ---------------------------------------------------------------------------
// Inserts a new problem row and returns the full record (including generated
// id and timestamps).  Throws if a required field is missing.
export function createProblem(input: CreateProblemInput): Problem {
  const now = new Date();

  const [created] = db
    .insert(problems)
    .values({ ...input, createdAt: now, updatedAt: now })
    .returning()
    .all();

  return created;
}

// ---------------------------------------------------------------------------
// getProblems
// ---------------------------------------------------------------------------
// Returns every problem ordered by most recently created first.
// No pagination yet — the library is expected to be small in v1.
export function getProblems(): Problem[] {
  return db.select().from(problems).all();
}

export function getFavoriteProblems(): Problem[] {
  return db
    .select()
    .from(problems)
    .where(eq(problems.isFavorite, true))
    .orderBy(desc(problems.updatedAt))
    .all();
}

/**
 * Returns up to `limit` problems ordered by their last_opened_at timestamp
 * descending (most recently opened first). Problems that have never been opened
 * (null last_opened_at) are excluded.
 */
export function getRecentProblems(limit = 50): Problem[] {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 50, 1), 200);
  return db
    .select()
    .from(problems)
    .where(isNotNull(problems.lastOpenedAt))
    .orderBy(desc(problems.lastOpenedAt))
    .limit(safeLimit)
    .all();
}

export function setProblemFavorite(id: number, isFavorite: boolean): Problem | undefined {
  return updateProblem(id, { isFavorite });
}

// ---------------------------------------------------------------------------
// getProblemById
// ---------------------------------------------------------------------------
// Returns the problem with the given id, or undefined if it does not exist.
export function getProblemById(id: number): Problem | undefined {
  return db
    .select()
    .from(problems)
    .where(eq(problems.id, id))
    .get();
}

// ---------------------------------------------------------------------------
// updateProblem
// ---------------------------------------------------------------------------
// Applies a partial update to an existing problem.  Always refreshes
// `updatedAt` to the current timestamp.  Returns the updated record, or
// undefined if no row matched the given id.
export function updateProblem(
  id: number,
  input: UpdateProblemInput,
): Problem | undefined {
  const [updated] = db
    .update(problems)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(problems.id, id))
    .returning()
    .all();

  return updated;
}

// ---------------------------------------------------------------------------
// deleteProblem
// ---------------------------------------------------------------------------
// Deletes the problem with the given id.  Because the `sessions` table has
// ON DELETE CASCADE, all related sessions, solutions, and notes are removed
// automatically by SQLite.
// Returns true if a row was deleted, false if the id did not exist.
export function deleteProblem(id: number): boolean {
  const [deleted] = db
    .delete(problems)
    .where(eq(problems.id, id))
    .returning()
    .all();

  return deleted !== undefined;
}
