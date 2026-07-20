import { and, desc, eq } from 'drizzle-orm';
import { db } from '../database/db.js';
import { problems, sessions } from '../database/schema.js';
import type { Session } from '../database/schema.js';
import type { ProblemMetadata } from '../parser/types.js';
import { generateJavaStarterCode } from './judge/DriverGenerator.js';

export interface RecentSession {
  sessionId: number;
  problemId: number;
  title: string;
  difficulty: 'easy' | 'medium' | 'hard';
  source: string;
  lastOpened: Date;
}

export function createSession(problemId: number, language: string): Session {
  const [session] = db
    .insert(sessions)
    .values({
      problemId,
      language,
      status: 'attempted', // Using 'attempted' to represent IN_PROGRESS
      lastOpened: new Date()
    })
    .returning()
    .all();
    
  return session;
}

/** Returns the most recently opened sessions without loading solution blobs. */
export function getRecentSessions(limit: number): RecentSession[] {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 5, 1), 50);

  return db
    .select({
      sessionId: sessions.id,
      problemId: problems.id,
      title: problems.title,
      difficulty: problems.difficulty,
      source: problems.source,
      lastOpened: sessions.lastOpened,
    })
    .from(sessions)
    .innerJoin(problems, eq(sessions.problemId, problems.id))
    .orderBy(desc(sessions.lastOpened))
    .limit(safeLimit)
    .all();
}

/**
 * Reopens the latest attempt for a problem in the requested language, or
 * creates the first attempt. Keeping language in the lookup preserves the
 * schema's ability to hold independent Java/Python/etc. solutions.
 */
export function getOrCreateSession(problemId: number, language: string): Session {
  const problem = db.select({ id: problems.id }).from(problems).where(eq(problems.id, problemId)).get();
  if (!problem) throw new Error(`Problem ${problemId} does not exist`);

  const existing = db
    .select()
    .from(sessions)
    .where(and(eq(sessions.problemId, problemId), eq(sessions.language, language)))
    .orderBy(desc(sessions.lastOpened))
    .get();

  if (!existing) return createSession(problemId, language);

  const [updated] = db
    .update(sessions)
    .set({ lastOpened: new Date() })
    .where(eq(sessions.id, existing.id))
    .returning()
    .all();

  return updated;
}

/**
 * Returns Java starter code for an interview mode session.
 * Returns null for competitive mode problems.
 *
 * The caller (StartSessionPage / WorkspacePage) should pre-populate the
 * editor with this code if no solution has been saved yet.
 */
export function getSessionStarterCode(sessionId: number): string | null {
  const session = db.select().from(sessions).where(eq(sessions.id, sessionId)).get();
  if (!session) return null;

  const problem = db.select().from(problems).where(eq(problems.id, session.problemId)).get();
  if (!problem || problem.mode !== 'interview' || !problem.metadata) return null;

  const metadata: ProblemMetadata = JSON.parse(problem.metadata);
  return generateJavaStarterCode(metadata);
}
