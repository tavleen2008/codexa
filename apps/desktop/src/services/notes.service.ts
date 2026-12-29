import { eq, desc, ne } from 'drizzle-orm';
import { db } from '../database/db.js';
import { notes, problems } from '../database/schema.js';
import type { Note, Problem } from '../database/schema.js';

export function getNote(problemId: number): Note | undefined {
  return db
    .select()
    .from(notes)
    .where(eq(notes.problemId, problemId))
    .get();
}

export function saveNote(problemId: number, title: string, content: string): Note {
  const existing = getNote(problemId);

  if (existing) {
    const [updated] = db
      .update(notes)
      .set({ title, content, updatedAt: new Date() })
      .where(eq(notes.problemId, problemId))
      .returning()
      .all();
    return updated;
  }

  const [created] = db
    .insert(notes)
    .values({ problemId, title, content })
    .returning()
    .all();
  return created;
}

export function getAllNotes(): { note: Note; problem: Problem }[] {
  return db
    .select({
      note: notes,
      problem: problems
    })
    .from(notes)
    .innerJoin(problems, eq(notes.problemId, problems.id))
    .where(ne(notes.content, ''))
    .orderBy(desc(notes.updatedAt))
    .all();
}
