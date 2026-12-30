/**
 * ReviewTypes.ts — Public types for the Codexa AI Review feature.
 *
 * Renderer-safe: no Node.js APIs, no SQLite imports.
 * All values returned by ReviewService are fully typed here.
 * confidence and score use the same 0–100 scale for easy UI rendering.
 */

// ---------------------------------------------------------------------------
// Request
// ---------------------------------------------------------------------------

/**
 * A snapshot of the test case that was last executed.
 * Gives the AI concrete before/after context for explaining wrong answers.
 */
export interface ReviewTestCase {
  input: string;
  expectedOutput: string;
  /** The actual output produced by the judge (stdout or error text). */
  actualOutput: string;
}

/**
 * Everything the ReviewService needs to build a prompt and generate a review.
 */
export interface ReviewRequest {
  sessionId: number;
  problemId: number;
  language: string;
  problemStatement: string;
  userCode: string;

  /** Overall execution status label, e.g. "Accepted", "Wrong Answer", "Compilation Error". */
  executionStatus: string;
  /** Stdout from the last run, or empty string. */
  executionOutput: string;
  /** Compiler diagnostics, or empty string. */
  compilerErrors: string;
  /** Runtime error text (stderr / exception), or empty string. */
  runtimeErrors: string;
  /** Execution time in milliseconds from the judge result. */
  executionTime: number;

  /**
   * The specific test case that was executed, including actual output.
   * Undefined when no test case has been run yet.
   */
  selectedTestCase?: ReviewTestCase;
}

// ---------------------------------------------------------------------------
// Review sub-items
// ---------------------------------------------------------------------------

export type BugSeverity = 'critical' | 'warning' | 'info';

export interface ReviewBug {
  issue: string;
  severity: BugSeverity;
  fix: string;
}

// ---------------------------------------------------------------------------
// Timing
// ---------------------------------------------------------------------------

/**
 * Breakdown of time spent in each phase of the review pipeline.
 * All values are milliseconds. repairMs is 0 when no repair was needed.
 */
export interface ReviewTiming {
  promptMs: number;
  inferenceMs: number;
  repairMs: number;
  mappingMs: number;
  totalMs: number;
}

// ---------------------------------------------------------------------------
// Output
// ---------------------------------------------------------------------------

/**
 * The canonical output of a successful AI review.
 * All array fields default to []. All string fields default to "".
 * confidence and score are both in [0, 100].
 */
export interface AIReview {
  verdict: string;
  summary: string;
  timeComplexity: string;
  spaceComplexity: string;
  bugs: ReviewBug[];
}

// ---------------------------------------------------------------------------
// Error
// ---------------------------------------------------------------------------

/**
 * errorKind lets the UI show a distinct message per failure mode
 * without inspecting exception message strings.
 */
export type ReviewErrorKind =
  | 'unavailable'    // AI service is unreachable
  | 'timeout'        // Request exceeded the timeout
  | 'parse_failure'; // JSON could not be repaired

export class ReviewError extends Error {
  public readonly errorKind: ReviewErrorKind;

  constructor(errorKind: ReviewErrorKind, message: string) {
    super(message);
    this.name = 'ReviewError';
    this.errorKind = errorKind;
  }
}
