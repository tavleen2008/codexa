/**
 * structuredTestCase.service.ts — CRUD operations for structured_test_cases table.
 * Includes helpers to migrate existing plain text test cases where possible.
 */

import { eq } from 'drizzle-orm';
import { db } from '../database/db.js';
import { structuredTestCases } from '../database/schema.js';
import type { NewStructuredTestCase, StructuredTestCaseRow } from '../database/schema.js';

export type CreateStructuredTestCaseInput = Omit<NewStructuredTestCase, 'id' | 'createdAt'>;
export type UpdateStructuredTestCaseInput = Partial<CreateStructuredTestCaseInput>;

export function createStructuredTestCase(input: CreateStructuredTestCaseInput): StructuredTestCaseRow {
  const now = new Date();
  const [created] = db
    .insert(structuredTestCases)
    .values({ ...input, createdAt: now })
    .returning()
    .all();
  return created;
}

export function getStructuredTestCases(problemId: number): StructuredTestCaseRow[] {
  return db
    .select()
    .from(structuredTestCases)
    .where(eq(structuredTestCases.problemId, problemId))
    .all();
}

export function getStructuredTestCase(id: number): StructuredTestCaseRow | undefined {
  return db
    .select()
    .from(structuredTestCases)
    .where(eq(structuredTestCases.id, id))
    .get();
}

export function updateStructuredTestCase(id: number, input: UpdateStructuredTestCaseInput): StructuredTestCaseRow | undefined {
  const [updated] = db
    .update(structuredTestCases)
    .set(input)
    .where(eq(structuredTestCases.id, id))
    .returning()
    .all();
  return updated;
}

export function deleteStructuredTestCase(id: number): boolean {
  const [deleted] = db
    .delete(structuredTestCases)
    .where(eq(structuredTestCases.id, id))
    .returning()
    .all();
  return deleted !== undefined;
}
