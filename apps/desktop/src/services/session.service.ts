import { db } from '../database/db.js';
import { sessions } from '../database/schema.js';
import type { Session } from '../database/schema.js';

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
