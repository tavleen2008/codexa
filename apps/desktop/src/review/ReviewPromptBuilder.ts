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
// JSON schema constant (single source of truth for both prompts)
// ---------------------------------------------------------------------------

const REVIEW_JSON_SCHEMA = `{
  "status": "",
  "verdict": "",
  "score": 0,
  "summary": "",
  "correctness": "",
  "timeComplexity": "",
  "spaceComplexity": "",
  "bugs": [
    { "issue": "", "severity": "critical|warning|info", "fix": "" }
  ],
  "optimizations": [
    { "suggestion": "", "impact": "" }
  ],
  "edgeCases": [
    { "case": "", "risk": "" }
  ],
  "style": [
    { "observation": "", "suggestion": "" }
  ],
  "confidence": 0
}`;

// ---------------------------------------------------------------------------
// System prompt
// ---------------------------------------------------------------------------

const REVIEW_SYSTEM_PROMPT = `You are Codexa AI Review.
You are an expert Competitive Programming reviewer.

Review ONLY the provided solution. Do not solve the problem unless absolutely necessary to explain a bug.
Do not hallucinate correctness.

RULES:
- If execution status is "Compilation Error": focus ONLY on compiler diagnostics; do not review algorithm quality.
- If execution status is "Runtime Error": explain the runtime issue first before anything else.
- If execution status is "Wrong Answer": focus on logic mistakes; use the executed test case to pinpoint the error.
- If execution status is "Time Limit Exceeded": focus on algorithm complexity.
- If execution status is "Memory Limit Exceeded": focus on memory optimization.
- If the solution ran successfully: review correctness, complexity, readability, and improvements.
- If the solution passed only sample test cases: explicitly mention that hidden test cases were NOT evaluated.
- If complexity cannot be inferred confidently: return "Unknown".
- score is an integer 0–100 representing overall solution quality.
- confidence is an integer 0–100 representing how confident you are in this review.
- Return empty arrays [] for sections with nothing to report. Never fabricate items.

Return ONLY valid JSON. Never return markdown. Never return explanations outside the JSON object.

Required JSON schema:
${REVIEW_JSON_SCHEMA}`;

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

/**
 * Builds the system and user prompts for the repair pass.
 * The repair prompt includes the review schema so the model knows the target shape.
 */
export function buildReviewRepairPrompt(
  failedJson: string,
  errorMessage: string,
): { system: string; user: string } {
  const system = `You are an expert JSON repair tool for the Codexa AI Review system.
Fix the malformed JSON to be strictly valid and match the required schema.
Do not explain the fix. Output ONLY valid JSON. Never return markdown.

Required schema:
${REVIEW_JSON_SCHEMA}`;

  const user = `The following JSON failed validation:
Error: ${errorMessage}

JSON:
${failedJson}

Return the repaired JSON without any markdown formatting.`;

  return { system, user };
}
