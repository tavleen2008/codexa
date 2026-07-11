import { eq } from 'drizzle-orm';
import { db } from '../database/db.js';
import { sessions, problems, solutions, notes } from '../database/schema.js';
import type { Session, Problem, Solution, Note } from '../database/schema.js';

export interface WorkspaceData {
  session: Session;
  problem: Problem;
  solution: Solution | null;
  notes: Note | null;
}

export function getWorkspace(sessionId: number): WorkspaceData | undefined {
  const session = db
    .select()
    .from(sessions)
    .where(eq(sessions.id, sessionId))
    .get();

  if (!session) return undefined;

  const problem = db
    .select()
    .from(problems)
    .where(eq(problems.id, session.problemId))
    .get();

  if (!problem) return undefined; // Should never happen with FK cascade

  const solution = db
    .select()
    .from(solutions)
    .where(eq(solutions.sessionId, sessionId))
    .get() ?? null;

  const note = db
    .select()
    .from(notes)
    .where(eq(notes.sessionId, sessionId))
    .get() ?? null;

  return {
    session,
    problem,
    solution,
    notes: note,
  };
}
