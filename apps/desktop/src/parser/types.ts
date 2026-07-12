/**
 * types.ts — Public output types for the Codexa problem parser.
 *
 * This module is renderer-safe: no Node.js APIs, no SQLite imports.
 * The parser must ONLY return ParsedProblem — never database models.
 */

// ---------------------------------------------------------------------------
// Difficulty
// ---------------------------------------------------------------------------
// Normalised to lowercase to match the SQLite schema enum.
export type Difficulty = 'easy' | 'medium' | 'hard' | 'unknown';

// ---------------------------------------------------------------------------
// Platform
// ---------------------------------------------------------------------------
export type Platform =
  | 'LeetCode'
  | 'GeeksForGeeks'
  | 'Codeforces'
  | 'AtCoder'
  | 'Custom';

// ---------------------------------------------------------------------------
// ParsedExample
// ---------------------------------------------------------------------------
// A single parsed input/output block from the problem statement.
export interface ParsedExample {
  /** The raw input string exactly as it appears after "Input:" */
  input: string;
  /** The raw output string exactly as it appears after "Output:" */
  expectedOutput: string;
  /** Optional explanation text that follows "Explanation:" */
  explanation?: string;
}

// ---------------------------------------------------------------------------
// ParsedProblem — the only output type from the parser
// ---------------------------------------------------------------------------
export interface ParsedProblem {
  /** Display name, e.g. "Two Sum". Never empty — falls back to "Untitled Problem". */
  title: string;
  /** Normalised difficulty. Falls back to "Unknown" if not detected. */
  difficulty: Difficulty;
  /** Source platform, e.g. "LeetCode". Falls back to "Custom". */
  source: Platform;
  /** Cleaned problem body. Falls back to the full raw text so no data is lost. */
  statement: string;
  /** Lines from the Constraints section, if present. Empty array otherwise. */
  constraints: string[];
  /**
   * All parsed example blocks.  Each element maps 1-to-1 to a TestCase row
   * that will be created by the caller (StartSessionPage).
   * Empty array if no examples could be extracted.
   */
  examples: ParsedExample[];
}
