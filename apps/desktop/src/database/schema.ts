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

  /**
   * Execution mode: 'interview' (LeetCode-style, method-only) or
   * 'competitive' (traditional Scanner / stdin-stdout).
   * Defaults to 'interview' for LeetCode problems.
   */
  mode: text('mode', { enum: ['interview', 'competitive'] })
    .notNull()
    .default('interview'),

  /**
   * JSON-encoded ProblemMetadata (method name, return type, parameters).
   * Only populated for Interview Mode problems. NULL for competitive mode.
   */
  metadata: text('metadata'),

  /** Unix timestamp (seconds) when the problem was first imported. */
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  /** Unix timestamp (seconds) of the last edit to this problem record. */
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),

  /**
   * Unix timestamp of the last time any workspace for this problem was opened.
   * Updated every time getWorkspace() is called. Used to drive the Recent page.
   */
  lastOpenedAt: integer('last_opened_at', { mode: 'timestamp' })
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
export const oldNotes = sqliteTable('notes_old', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  sessionId: integer('session_id')
    .notNull()
    .references(() => sessions.id, { onDelete: 'cascade' }),
  content: text('content').notNull().default(''),
});

export const notes = sqliteTable('notes', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  problemId: integer('problem_id')
    .notNull()
    .references(() => problems.id, { onDelete: 'cascade' }),
  title: text('title').notNull().default(''),
  content: text('content').notNull().default(''),
  updatedAt: integer('updated_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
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
// structured_test_cases
// ---------------------------------------------------------------------------
// Interview Mode stores test case inputs as typed JSON rather than plain-text
// stdin strings. Each row holds the JSON-encoded input object (keyed by
// parameter name) and the JSON-encoded expected return value.
// ---------------------------------------------------------------------------
export const structuredTestCases = sqliteTable('structured_test_cases', {
  /** Auto-incrementing primary key. */
  id: integer('id').primaryKey({ autoIncrement: true }),

  /** Foreign key → problems.id. */
  problemId: integer('problem_id')
    .notNull()
    .references(() => problems.id, { onDelete: 'cascade' }),

  /**
   * JSON-encoded input object, e.g. {"nums1":[1,2],"nums2":[3,4]}.
   * Keys match ProblemMetadata.parameters[].name.
   */
  inputJson: text('input_json').notNull().default('{}'),

  /**
   * JSON-encoded expected return value, e.g. 2.5 or [0,1].
   */
  expectedJson: text('expected_json').notNull().default('null'),

  /** Whether this row was auto-imported from a parsed problem example. */
  isExample: integer('is_example', { mode: 'boolean' }).notNull().default(false),

  /** Unix timestamp when the structured test case was created. */
  createdAt: integer('created_at', { mode: 'timestamp' })
    .notNull()
    .$defaultFn(() => new Date()),
});

// ---------------------------------------------------------------------------
// parser_cache
// ---------------------------------------------------------------------------
// Caches AI Parser results to avoid expensive redundant LLM calls.
// ---------------------------------------------------------------------------
export const parserCache = sqliteTable('parser_cache', {
  /** djb2 hash of (cleanedProblemText + parserVersion). Used as L2 cache key. */
  hash: text('hash').primaryKey(),

  /** Version of the parser that produced this result (e.g. 'v3'). */
  parserVersion: text('parser_version').notNull(),

  /** JSON-encoded string of the ParsedProblem. */
  parsedJson: text('parsed_json').notNull(),

  /** Unix timestamp when the cache entry was created. */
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

export type StructuredTestCaseRow = typeof structuredTestCases.$inferSelect;
export type NewStructuredTestCase = typeof structuredTestCases.$inferInsert;

export type ParserCacheRow = typeof parserCache.$inferSelect;
export type NewParserCache = typeof parserCache.$inferInsert;
