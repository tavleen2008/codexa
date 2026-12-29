/**
 * index.ts — Entry point for problem parsing.
 *
 * This module is renderer-safe: no Node.js APIs, no SQLite imports.
 */

import type { ParsedProblem, Platform, ParsedExample, Difficulty, ExecutionMode, ProblemMetadata } from './types.js';
import { parseWithAI } from './AIParserService.js';

// Re-export types so callers only need one import.
export type {
  ParsedProblem,
  Platform,
  ParsedExample,
  Difficulty,
  ExecutionMode,
  ProblemMetadata,
};

/** Parses pasted problem text. starter is the Java stub (or saved metadata) for Function mode. */
export async function parseProblem(
  rawText: string,
  sourceHint?: string,
  onProgress?: (msg: string) => void,
  starter?: string | ProblemMetadata,
  mode?: ExecutionMode,
): Promise<ParsedProblem> {
  if (!rawText?.trim()) throw new Error('Problem statement is empty.');
  return parseWithAI(rawText, sourceHint, onProgress, starter, mode);
}

// Re-export detectPlatform from its own module so existing callers of
// index.ts are unaffected.
export { detectPlatform } from './detectPlatform.js';

