import { eq } from 'drizzle-orm';
import { db } from '../database/db.js';
import { notes } from '../database/schema.js';
import type { Note } from '../database/schema.js';

export function getNote(sessionId: number): Note | undefined {
  return db
    .select()
    .from(notes)
    .where(eq(notes.sessionId, sessionId))
    .get();
}

export function saveNote(sessionId: number, content: string): Note {
  const existing = getNote(sessionId);

  if (existing) {
    const [updated] = db
      .update(notes)
      .set({ content })
      .where(eq(notes.sessionId, sessionId))
      .returning()
      .all();
    return updated;
  }

  const [created] = db
    .insert(notes)
    .values({ sessionId, content })
    .returning()
    .all();
  return created;
}
