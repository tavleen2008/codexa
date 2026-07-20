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
export type Platform = string;

// ---------------------------------------------------------------------------
// Execution Mode
// ---------------------------------------------------------------------------
// 'interview' — LeetCode-style: user only implements the method; judge
//               generates a Runner.java driver automatically.
// 'competitive' — Traditional stdin/stdout mode (Scanner / BufferedReader).
export type ExecutionMode = 'interview' | 'competitive';

// ---------------------------------------------------------------------------
// ProblemParameter — a single parameter in the method signature
// ---------------------------------------------------------------------------
export interface ProblemParameter {
  /** Java type string, e.g. "int[]", "List<Integer>", "TreeNode" */
  type: string;
  /** Parameter name as it appears in the signature, e.g. "nums1" */
  name: string;
}

// ---------------------------------------------------------------------------
// ProblemMetadata — structured description of the solution method
// ---------------------------------------------------------------------------
// Populated by the parser for Interview Mode problems. The judge uses this
// to generate Runner.java and the editor uses it to generate starter code.
export interface ProblemMetadata {
  /** Always "Solution" for LeetCode-style problems */
  className: string;
  /** Method name, e.g. "findMedianSortedArrays" */
  methodName: string;
  /** Java return type, e.g. "double", "int[]", "List<Integer>" */
  returnType: string;
  /** Ordered list of parameters */
  parameters: ProblemParameter[];
  /** Whether the method is static (LeetCode Java signatures are always static) */
  isStatic: boolean;
}

// ---------------------------------------------------------------------------
// StructuredTestCase — typed JSON test case for Interview Mode
// ---------------------------------------------------------------------------
// Instead of plain-text stdin, Interview Mode stores inputs as a JSON object
// keyed by parameter name, and expected output as a JSON-serialized value.
//
// Example for findMedianSortedArrays(int[] nums1, int[] nums2):
//   input:  { "nums1": [1, 2], "nums2": [3, 4] }
//   expected: 2.5
export interface StructuredTestCase {
  /** Map of parameter name → JSON-serializable value */
  input: Record<string, unknown>;
  /** Expected return value as a JSON-serializable value */
  expected: unknown;
}

// ---------------------------------------------------------------------------
// ParsedExample
// ---------------------------------------------------------------------------
export interface ParsedExample {
  /** The CP-style stdin input string */
  input: string;
  /** The expected return value or output string */
  expectedOutput: string;
  /** Optional explanation text */
  explanation?: string;
  /** Optional stdout representation of the expected output */
  stdout?: string;
  /** Semantic JSON parsed input for Interview mode */
  structuredInput?: Record<string, unknown>;
  /** Semantic JSON expected output for Interview mode */
  structuredExpected?: unknown;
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
  /**
   * Execution mode for this problem.
   * 'interview' for LeetCode-style problems (method-only, no Scanner).
   * 'competitive' for Codeforces/AtCoder (stdin/stdout).
   * Defaults to 'interview' for LeetCode, 'competitive' for others.
   */
  mode: ExecutionMode;
  /**
   * Structured method signature metadata, populated for Interview Mode.
   * Undefined if extraction fails or mode is 'competitive'.
   */
  metadata?: ProblemMetadata;
  /**
   * Confidence score from 0.0 to 1.0 indicating how confident the parser was.
   * If confidence is low (< 0.7), the UI should prompt the user for review.
   */
  confidence: number;
  /**
   * Identifies the parser engine and schema version used.
   */
  parserVersion: 'v1' | 'v2' | 'v3';
  /**
   * Non-fatal warnings generated during parsing (e.g. malformed examples skipped during partial recovery).
   */
  warnings: string[];
}

