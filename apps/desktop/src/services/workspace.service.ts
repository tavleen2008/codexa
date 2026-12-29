import { eq } from 'drizzle-orm';
import { db } from '../database/db.js';
import { sessions, problems, solutions, notes, testCases } from '../database/schema.js';
import type { Session, Problem, Solution, Note, TestCase, StructuredTestCaseRow } from '../database/schema.js';
import { getStructuredTestCases } from './structuredTestCase.service.js';

export interface WorkspaceData {
  session: Session;
  problem: Problem;
  solution: Solution | null;
  notes: Note | null;
  testCases: TestCase[];
  /** Populated for interview mode problems; empty array otherwise. */
  structuredTestCases: StructuredTestCaseRow[];
}

export function getWorkspace(sessionId: number): WorkspaceData | undefined {
  const session = db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .get();

  if (!session) return undefined;

  // Keep recency accurate even when a workspace is opened directly by URL.
  const [openedSession] = db
    .update(sessions)
    .set({ lastOpened: new Date() })
    .where(eq(sessions.id, sessionId))
    .returning()
    .all();

  const problem = db
    .select()
    .from(problems)
    .where(eq(problems.id, session.problemId))
    .get();

  if (!problem) return undefined; // Should never happen with FK cascade

  // Stamp the problem so the Recent page can be ordered by lastOpenedAt.
  db.update(problems)
    .set({ lastOpenedAt: new Date() })
    .where(eq(problems.id, problem.id))
    .run();

  const solution = db
    .select()
    .from(solutions)
    .where(eq(solutions.sessionId, sessionId))
    .get() ?? null;

  const note = db
    .select()
    .from(notes)
    .where(eq(notes.problemId, problem.id))
    .get() ?? null;

  const testCasesData = db
    .select()
    .from(testCases)
    .where(eq(testCases.problemId, session.problemId))
    .all();

  const structuredTestCasesData: StructuredTestCaseRow[] =
    problem.mode === 'interview'
      ? getStructuredTestCases(problem.id)
      : [];

  return {
    session: openedSession,
    problem,
    solution,
    notes: note,
    testCases: testCasesData,
    structuredTestCases: structuredTestCasesData,
  };
}
