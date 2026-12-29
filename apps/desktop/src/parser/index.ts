/**
 * index.ts — Entry point for problem parsing.
 *
 * This module is renderer-safe: no Node.js APIs, no SQLite imports.
 */

import type { ParsedProblem, Platform, ParsedExample, Difficulty, ExecutionMode, ProblemMetadata } from './types.js';
import { parseWithAI } from './AIParserService.js';
import { parseLeetCode } from './platforms/leetcode.parser.js';

// Re-export types so callers only need one import.
export type {
  ParsedProblem,
  Platform,
  ParsedExample,
  Difficulty,
  ExecutionMode,
  ProblemMetadata,
};

/**
 * Parses raw copied text from a coding problem page into a standardized ParsedProblem.
 * 
 * V2 Parser Architecture:
 * The parser uses an AI-first pipeline to extract and normalize the problem.
 * The old regex parser is preserved in the codebase for reference during migration,
 * but no longer actively participates in problem extraction.
 * 
 * @param rawText    The raw pasted text from the user.
 * @param sourceHint Optional URL or identifier to hint at the platform.
 * @returns          A Promise that resolves to the standardized ParsedProblem.
 */
export async function parseProblem(rawText: string, sourceHint?: string, onProgress?: (msg: string) => void): Promise<ParsedProblem> {
  if (!rawText || !rawText.trim()) {
    return makeFallback(rawText ?? '');
  }

  try {
    const aiParsed = await parseWithAI(rawText, sourceHint, onProgress);
    return aiParsed;
  } catch (error: any) {
    // Unlike V1, V2 throws parsing errors up to the UI if the AI fails completely.
    // The UI must handle this gracefully and show an error to the user.
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Fallbacks and Utilities
// ---------------------------------------------------------------------------

function makeFallback(rawText: string): ParsedProblem {
  return {
    title: 'Untitled Problem',
    difficulty: 'unknown',
    source: 'Custom',
    statement: rawText,
    constraints: [],
    examples: [],
    mode: 'competitive',
    confidence: 0.0,
    parserVersion: 'v2',
    warnings: [],
  };
}

// Re-export detectPlatform from its own module so existing callers of
// index.ts are unaffected.
export { detectPlatform } from './detectPlatform.js';

