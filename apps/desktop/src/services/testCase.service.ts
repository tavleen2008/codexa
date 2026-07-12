/**
 * testCase.service.ts — CRUD operations for the `test_cases` table.
 *
 * All functions are synchronous (better-sqlite3 is sync by design).
 * Call these only from the Electron main process or IPC handlers —
 * never from React renderer code.
 */

import { eq } from 'drizzle-orm';
import { db } from '../database/db.js';
import { testCases } from '../database/schema.js';
import type { NewTestCase, TestCase } from '../database/schema.js';

export type CreateTestCaseInput = Omit<NewTestCase, 'id' | 'createdAt'>;
export type UpdateTestCaseInput = Partial<CreateTestCaseInput>;

export function createTestCase(input: CreateTestCaseInput): TestCase {
  const now = new Date();

  const [created] = db
    .insert(testCases)
    .values({ ...input, createdAt: now })
    .returning()
    .all();

  return created;
}

export function getTestCases(problemId: number): TestCase[] {
  return db
    .select()
    .from(testCases)
    .where(eq(testCases.problemId, problemId))
    .all();
}

export function getTestCase(id: number): TestCase | undefined {
  return db
    .select()
    .from(testCases)
    .where(eq(testCases.id, id))
    .get();
}

export function updateTestCase(id: number, input: UpdateTestCaseInput): TestCase | undefined {
  const [updated] = db
    .update(testCases)
    .set(input)
    .where(eq(testCases.id, id))
    .returning()
    .all();

  return updated;
}

export function deleteTestCase(id: number): boolean {
  const [deleted] = db
    .delete(testCases)
    .where(eq(testCases.id, id))
    .returning()
    .all();

  return deleted !== undefined;
}
