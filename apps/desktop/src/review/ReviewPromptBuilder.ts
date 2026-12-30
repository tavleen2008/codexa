/**
 * ReviewPromptBuilder.ts — Prompt templates for the AI Review pipeline.
 *
 * Only review-specific logic lives here.
 * The repair helper is also review-specific because it embeds the review JSON schema.
 * No parser prompt logic is duplicated.
 */

import type { ReviewRequest } from './ReviewTypes.js';

// ---------------------------------------------------------------------------
// Statement truncation
// ---------------------------------------------------------------------------

/**
 * Keeps everything up to and including the Constraints section.
 * Strips Editorial / Solutions / Discussion / Submissions / Comments /
 * Companies / Topics and anything that follows them.
 *
 * This is a local utility — the parser has its own TextCleaner with different goals.
 */
function truncateStatement(statement: string): string {
  // Drop noise sections that appear after the core problem body
  const noiseSections = [
    'editorial', 'solutions', 'discussion', 'submissions',
    'comments', 'companies', 'topics',
  ];
  const noisePattern = new RegExp(
    `\\n(?:${noiseSections.join('|')})[\\s\\S]*$`,
    'i',
  );
  const withoutNoise = statement.replace(noisePattern, '');

  // Keep everything up to the end of the Constraints section
  // If no Constraints heading is found, return the cleaned text as-is
  const constraintsMatch = withoutNoise.search(/\nConstraints?\b/i);
  if (constraintsMatch === -1) return withoutNoise.trim();

  // Find the next major section after Constraints and cut there
  const afterConstraints = withoutNoise.slice(constraintsMatch);
  const nextSection = afterConstraints.slice(1).search(
    /\n(?:Examples?|Input|Output|Note|Follow-up|Hints?|Related)\b/i,
  );

  if (nextSection === -1) {
    return withoutNoise.trim();
  }

  return withoutNoise.slice(0, constraintsMatch + 1 + nextSection).trim();
}

// ---------------------------------------------------------------------------
// Execution context helpers
// ---------------------------------------------------------------------------

function executionStatusSection(req: ReviewRequest): string {
  const lines: string[] = [
    `Language: ${req.language}`,
    `Execution Status: ${req.executionStatus || 'Unknown'}`,
    `Execution Time: ${req.executionTime}ms`,
  ];

  if (req.compilerErrors) {
    lines.push(`\nCompiler Errors:\n${req.compilerErrors}`);
  }
  if (req.runtimeErrors) {
    lines.push(`\nRuntime Errors:\n${req.runtimeErrors}`);
  }
  if (req.executionOutput) {
    lines.push(`\nProgram Output:\n${req.executionOutput}`);
  }

  return lines.join('\n');
}

function testCaseSection(req: ReviewRequest): string {
  if (!req.selectedTestCase) return '';

  const tc = req.selectedTestCase;
  return [
    '\n--- Executed Test Case ---',
    `Input:\n${tc.input || '(empty)'}`,
    `Expected Output:\n${tc.expectedOutput || '(empty)'}`,
    `Actual Output:\n${tc.actualOutput || '(empty)'}`,
  ].join('\n');
}

// ---------------------------------------------------------------------------
// System prompt (kept tiny: local models on a CPU write only a few tokens a second)
// ---------------------------------------------------------------------------

const REVIEW_SYSTEM_PROMPT = `Review the Java solution. The execution status comes from the judge and is correct.
Reply only with JSON, under 80 words in total:
{"summary": "one sentence", "bug": "the main bug, or empty", "fix": "one sentence, or empty", "time": "O(...)", "space": "O(...)"}
Never invent a bug.`;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Builds the system and user prompts for the initial review inference.
 */
export function buildReviewPrompt(req: ReviewRequest): { system: string; user: string } {
  const truncated = truncateStatement(req.problemStatement);

  const user = [
    '--- Problem Statement ---',
    truncated,
    '',
    '--- User Code ---',
    req.userCode,
    '',
    '--- Execution Context ---',
    executionStatusSection(req),
    testCaseSection(req),
  ].join('\n');

  return { system: REVIEW_SYSTEM_PROMPT, user };
}
