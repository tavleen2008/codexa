/**
 * schema.ts — Drizzle ORM table definitions (SQLite)
 *
 * Defines every table Codexa needs for its v1 MVP:
 *
 *   problems   — the imported coding problem (title, statement, difficulty…)
 *   sessions   — one coding session per problem (language, status, last opened)
 *   solutions  — the user's code for a session
 *   notes      — the user's markdown notes for a session
 *
 * Relationships
 *   problems  1──* sessions
 *   sessions  1──1 solutions
 *   sessions  1──1 notes
 *
 * IMPORTANT: This file is compiled by tsc (not Vite) and imported only from
 * the Electron main process.  Never import it inside React components.
 */

import { integer, sqliteTable, text } from 'drizzle-orm/sqlite-core';

// ---------------------------------------------------------------------------
// problems
// ---------------------------------------------------------------------------
// The authoritative record of a coding problem that the user has imported.
// One problem can have many sessions (e.g. solved in Java, then again in Python).
// ---------------------------------------------------------------------------
export const problems = sqliteTable('problems', {
  /** Auto-incrementing primary key. */
  id: integer('id').primaryKey({ autoIncrement: true }),

  /** Display name of the problem, e.g. "Two Sum". */
  title: text('title').notNull(),

  /** Full problem statement as plain text or markdown. */
  statement: text('statement').notNull(),

  /** Difficulty level: 'easy' | 'medium' | 'hard'. */
  difficulty: text('difficulty', { enum: ['easy', 'medium', 'hard'] }).notNull(),

  /** Platform the problem comes from, e.g. 'leetcode' | 'gfg' | 'codeforces'. */
  source: text('source').notNull(),

  /** Original URL of the problem page (used for "Open Original" action). */
  sourceUrl: text('source_url'),

  /** User-managed bookmark shown in the Favorites library tab. */
  isFavorite: integer('is_favorite', { mode: 'boolean' }).notNull().default(false),

  /** Unix timestamp (seconds) when the problem was first imported. */
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  /** Unix timestamp (seconds) of the last edit to this problem record. */
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

// ---------------------------------------------------------------------------
// sessions
// ---------------------------------------------------------------------------
// A session represents one attempt to solve a problem in a specific language.
// A user may have multiple sessions for the same problem (different languages,
// different attempts).
// ---------------------------------------------------------------------------
export const sessions = sqliteTable('sessions', {
  /** Auto-incrementing primary key. */
  id: integer('id').primaryKey({ autoIncrement: true }),

  /** Foreign key → problems.id.  Deleting a problem cascades to its sessions. */
  problemId: integer('problem_id')
    .notNull()
    .references(() => problems.id, { onDelete: 'cascade' }),

  /** Programming language for this session, e.g. 'java' | 'python' | 'cpp'. */
  language: text('language').notNull(),

  /** Current solve status: 'unsolved' | 'attempted' | 'solved'. */
  status: text('status', { enum: ['unsolved', 'attempted', 'solved'] })
    .notNull()
    .default('unsolved'),

  /** Unix timestamp of the last time this session was opened. */
  lastOpened: integer('last_opened', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

// ---------------------------------------------------------------------------
// solutions
// ---------------------------------------------------------------------------
// Stores the user's code for a single session.  Kept as a separate table so
// the session list can be loaded cheaply without fetching large code blobs.
// ---------------------------------------------------------------------------
export const solutions = sqliteTable('solutions', {
  /** Auto-incrementing primary key. */
  id: integer('id').primaryKey({ autoIncrement: true }),

  /** Foreign key → sessions.id.  One solution per session. */
  sessionId: integer('session_id')
    .notNull()
    .references(() => sessions.id, { onDelete: 'cascade' }),

  /** The user's source code.  Stored as plain text; can be large. */
  code: text('code').notNull().default(''),
});

// ---------------------------------------------------------------------------
// notes
// ---------------------------------------------------------------------------
// Stores the user's markdown notes for a session.  Separate from solutions
// so notes can be updated independently (e.g. during AI review).
// ---------------------------------------------------------------------------
export const notes = sqliteTable('notes', {
  /** Auto-incrementing primary key. */
  id: integer('id').primaryKey({ autoIncrement: true }),

  /** Foreign key → sessions.id.  One notes record per session. */
  sessionId: integer('session_id')
    .notNull()
    .references(() => sessions.id, { onDelete: 'cascade' }),

  /** Markdown content of the notes.  Empty string when no notes exist. */
  content: text('content').notNull().default(''),
});

// ---------------------------------------------------------------------------
// test_cases
// ---------------------------------------------------------------------------
// Stores sample and custom test cases for a problem.
// Each problem may have many test cases, and the judge can use them later.
// ---------------------------------------------------------------------------
export const testCases = sqliteTable('test_cases', {
  /** Auto-incrementing primary key. */
  id: integer('id').primaryKey({ autoIncrement: true }),

  /** Foreign key → problems.id. */
  problemId: integer('problem_id')
    .notNull()
    .references(() => problems.id, { onDelete: 'cascade' }),

  /** Input payload for the test case. */
  input: text('input').notNull().default(''),

  /** Expected output for the test case. */
  expectedOutput: text('expected_output').notNull().default(''),

  /** Whether this test case is an example provided by the problem author. */
  isExample: integer('is_example', { mode: 'boolean' }).notNull().default(false),

  /** Unix timestamp when the test case was created. */
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

// ---------------------------------------------------------------------------
// Inferred TypeScript types
// ---------------------------------------------------------------------------
// These types are derived directly from the schema so they stay in sync
// automatically.  Use them for function signatures, IPC payloads, etc.
// ---------------------------------------------------------------------------
export type Problem = typeof problems.$inferSelect;
export type NewProblem = typeof problems.$inferInsert;

export type Session = typeof sessions.$inferSelect;
export type NewSession = typeof sessions.$inferInsert;

export type Solution = typeof solutions.$inferSelect;
export type NewSolution = typeof solutions.$inferInsert;

export type Note = typeof notes.$inferSelect;
export type NewNote = typeof notes.$inferInsert;

export type TestCase = typeof testCases.$inferSelect;
export type NewTestCase = typeof testCases.$inferInsert;
