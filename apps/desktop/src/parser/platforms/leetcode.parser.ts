/**
 * leetcode.parser.ts — LeetCode-specific problem parser.
 *
 * Extracts title, difficulty, statement, constraints, examples, and — for
 * Interview Mode — the method signature metadata (class, method, return type,
 * parameters) from a raw text paste of a LeetCode problem page.
 *
 * Uses regex and plain string processing only — no AI, no network requests.
 * This module is renderer-safe (no Node.js APIs).
 */

import type {
  Difficulty,
  ParsedExample,
  ParsedProblem,
  ProblemMetadata,
  ProblemParameter,
  StructuredTestCase,
} from '../types.js';

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/** Split text into lines, trim each, drop empty lines. */
function toLines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

/** Search the first `limit` lines for a regex match. */
function findInHead(
  allLines: string[],
  pattern: RegExp,
  limit = 30,
): RegExpExecArray | null {
  for (const line of allLines.slice(0, limit)) {
    const m = pattern.exec(line);
    if (m) return m;
  }
  return null;
}

// ---------------------------------------------------------------------------
// Title
// ---------------------------------------------------------------------------

/**
 * LeetCode title formats:
 *   "1. Two Sum"         ← numbered (most reliable)
 *   "Two Sum"            ← sometimes without number
 */
export function parseLeetCodeTitle(allLines: string[]): string {
  const noiseRe = /(?:Easy|Medium|Hard)(?:Topics)?(?:Companies)?(?:premium)?(?:lock)?(?:icon)?.*$/i;
  // Numbered title: most reliable — grab capture group 2
  const numbered = findInHead(allLines, /^(\d{1,4})\.\s+(.+)$/, 15);
  if (numbered) return numbered[2].replace(noiseRe, '').trim();

  // Fallback: first reasonably-sized line that doesn't start with a digit
  for (const line of allLines.slice(0, 20)) {
    if (line.length > 0 && line.length <= 120 && !/^\d/.test(line)) {
      return line.replace(noiseRe, '').trim();
    }
  }
  return 'Untitled Problem';
}

// ---------------------------------------------------------------------------
// Difficulty
// ---------------------------------------------------------------------------

/**
 * LeetCode shows "Easy", "Medium", or "Hard" near the top of the page.
 * We scan all lines for the first standalone match of any of these words.
 */
export function parseLeetCodeDifficulty(allLines: string[]): Difficulty {
  const pattern = /\b(easy|medium|hard)\b/i;
  for (const line of allLines) {
    const m = pattern.exec(line);
    if (m) {
      const lower = m[1].toLowerCase();
      if (lower === 'easy') return 'easy';
      if (lower === 'hard') return 'hard';
      return 'medium';
    }
  }
  return 'unknown';
}

// ---------------------------------------------------------------------------
// Statement
// ---------------------------------------------------------------------------

/** Lines that are pure UI chrome and should be stripped from the statement. */
const UI_NOISE = new Set([
  'sign in', 'sign up', 'log in', 'login', 'register',
  'accept', 'reject', 'dark mode', 'light mode',
  'cookie policy', 'privacy policy', 'terms of service',
  'back', 'next', 'previous', 'home', 'explore',
  'problems', 'contest', 'discuss', 'store', 'premium', 'subscribe',
  'solved', 'unsolved', 'topics', 'companies', 'hint', 'editorial',
  'solutions', 'submissions', 'my submissions', 'related topics',
]);

const STATEMENT_FOOTER_RE = /^\s*(related topics|companies|hints?|editorial|solutions|submissions|my submissions)\s*:?[\s]*$/i;

function isStatementHeaderNoise(line: string, title: string | undefined): boolean {
  const trimmed = line.trim();
  const lower = trimmed.toLowerCase();
  return UI_NOISE.has(lower)
    || /^(easy|medium|hard)$/i.test(trimmed)
    || /^\d{1,4}\.\s+/.test(trimmed)
    || (title !== undefined && trimmed === title)
    || /^\d+\s*(likes?|dislikes?)$/i.test(trimmed)
    || /^(locked|premium)$/i.test(trimmed);
}

export function parseLeetCodeStatement(rawText: string): string {
  const lines = rawText.split(/\r?\n/);
  const title = parseLeetCodeTitle(toLines(rawText));
  const statement: string[] = [];

  for (const line of lines) {
    if (STATEMENT_FOOTER_RE.test(line)) break;
    if (isStatementHeaderNoise(line, title)) continue;
    statement.push(line);
  }

  return statement.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}

// ---------------------------------------------------------------------------
// Constraints
// ---------------------------------------------------------------------------

/**
 * Extracts bullet-point lines that appear between "Constraints:" and the next
 * section heading (or end of text).
 *
 * LeetCode constraints look like:
 *   Constraints:
 *   • 1 <= nums.length <= 10^4
 *   • -10^9 <= nums[i] <= 10^9
 *   • Only one valid answer exists.
 */
export function parseLeetCodeConstraints(rawText: string): string[] {
  // Find the "Constraints:" header
  const constraintsMatch = /\bConstraints\s*:/i.exec(rawText);
  if (!constraintsMatch) return [];

  const afterConstraints = rawText.slice(constraintsMatch.index + constraintsMatch[0].length);

  // Stop at a known next section heading
  const nextSection = /\n\s*(Follow[- ]up|Note|Hints?|Related Topics|Topics|Companies)\s*:/i.exec(afterConstraints);
  const constraintsBlock = nextSection
    ? afterConstraints.slice(0, nextSection.index)
    : afterConstraints;

  return constraintsBlock
    .split(/\r?\n/)
    .map((l) => l.replace(/^[•\-*]\s*/, '').trim())
    .filter((l) => l.length > 0 && l.length < 300);
}

// ---------------------------------------------------------------------------
// Examples
// ---------------------------------------------------------------------------

/**
 * Parses all "Example N:" blocks from a LeetCode problem.
 *
 * Strategy:
 * 1. Find every "Example N:" header.
 * 2. Slice the text between consecutive headers (or end of text).
 * 3. Within each slice, extract Input, Output, Explanation.
 *
 * Handles both formats:
 *   Input: nums = [2,7,11,15], target = 9
 *   Output: [0,1]
 *
 *   Input:
 *   nums = [2,7,11,15]
 *   target = 9
 *   Output:
 *   [0,1]
 */
export function parseLeetCodeExamples(rawText: string): ParsedExample[] {
  const examples: ParsedExample[] = [];

  // Split on "Example N:" boundaries
  const exampleHeaderRe = /\bExample\s+\d+\s*:?/gi;
  const headers: RegExpExecArray[] = [];
  let m: RegExpExecArray | null;
  while ((m = exampleHeaderRe.exec(rawText)) !== null) {
    headers.push(m);
  }

  if (headers.length === 0) return [];

  for (let i = 0; i < headers.length; i++) {
    const start = headers[i].index + headers[i][0].length;
    let end = i + 1 < headers.length ? headers[i + 1].index : rawText.length;

    if (i === headers.length - 1) {
      const nextSection = /\b(?:Constraints|Follow[- ]up|Note|Hints?|Related Topics|Topics|Companies)\s*:/i.exec(rawText.slice(start));
      if (nextSection) {
        end = start + nextSection.index;
      }
    }

    const block = rawText.slice(start, end);

    const example = extractExampleBlock(block);
    if (example) examples.push(example);
  }

  return examples;
}

/**
 * Given the text of a single example block (after "Example N:"),
 * extracts input, output, and optional explanation.
 */
function extractExampleBlock(block: string): ParsedExample | null {
  // Find Input section
  const inputMatch = /\bInput\s*:?\s*/i.exec(block);
  if (!inputMatch) return null;

  // Find Output section
  const outputMatch = /\bOutput\s*:?\s*/i.exec(block);
  
  // Extract input text: between "Input:" and "Output:" (or end of block if no output)
  const inputRaw = block
    .slice(inputMatch.index + inputMatch[0].length, outputMatch ? outputMatch.index : block.length)
    .trim();

  let outputRaw = '';
  const explanationMatch = /\bExplanation\s*:?\s*/i.exec(block);

  if (outputMatch) {
    const outputEnd = explanationMatch ? explanationMatch.index : block.length;
    outputRaw = block
      .slice(outputMatch.index + outputMatch[0].length, outputEnd)
      .trim();
  }

  if (!inputRaw && !outputRaw) return null;

  const example: ParsedExample = {
    input: normalizeLeetCodeInput(collapseLines(inputRaw)),
    expectedOutput: collapseLines(outputRaw),
  };

  // Extract explanation if present
  if (explanationMatch) {
    const explanationRaw = block
      .slice(explanationMatch.index + explanationMatch[0].length)
      .trim();
    if (explanationRaw) {
      example.explanation = collapseLines(explanationRaw);
    }
  }

  return example;
}

/**
 * Collapses multi-line field values into a single clean string.
 * Trims trailing punctuation noise and keeps meaningful separators.
 */
function collapseLines(text: string): string {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .join('\n');
}

// ---------------------------------------------------------------------------
// Input normalization
// ---------------------------------------------------------------------------

/**
 * Converts a LeetCode variable-assignment style input block into a
 * plain stdin-friendly string that Java Scanner can read directly.
 *
 * Supported simple types:
 *   - strings:   "abc"       → abc
 *   - chars:     'a'         → a
 *   - numbers:   42 / 3.14   → 42 / 3.14
 *   - booleans:  true/false  → true / false
 *   - 1D arrays: [2,7,11]    → 2 7 11   (space-separated on one line)
 *
 * NOT normalized (left untouched):
 *   - 2D arrays, nested arrays
 *   - Binary trees, linked lists, graphs
 *   - Nested objects
 *
 * Each variable assignment produces one output line.
 * If the block cannot be parsed as simple assignments, it is returned as-is.
 */
export function normalizeLeetCodeInput(raw: string): string {
  // Split the raw block on commas that separate top-level assignments.
  // Strategy: parse line-by-line. Each line may be "varname = value" or
  // a continuation of a multi-line assignment.
  // We rejoin continuation lines first, then process each assignment.
  const combinedLines = raw
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .join(' ');

  // Split on top-level commas that follow complete values.
  // A "complete" assignment looks like: identifier = <value>
  // We split on ", " that immediately precede an identifier = pattern.
  const assignmentRe = /([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*/g;
  const assignments: Array<{ name: string; valueRaw: string }> = [];

  let match: RegExpExecArray | null;
  const positions: Array<{ start: number; nameEnd: number }> = [];

  while ((match = assignmentRe.exec(combinedLines)) !== null) {
    positions.push({ start: match.index, nameEnd: match.index + match[0].length });
  }

  if (positions.length === 0) return raw;

  for (let i = 0; i < positions.length; i++) {
    const { start, nameEnd } = positions[i];
    const valueEnd = i + 1 < positions.length
      ? trimAssignmentSeparator(combinedLines, positions[i + 1].start)
      : combinedLines.length;
    const name = combinedLines.slice(start, nameEnd).replace(/\s*=\s*$/, '').trim();
    const valueRaw = combinedLines.slice(nameEnd, valueEnd).trim();
    assignments.push({ name, valueRaw });
  }

  const lines: string[] = [];
  for (const { valueRaw } of assignments) {
    const normalized = normalizeValue(valueRaw);
    // If normalization returned null, the value is complex — bail out entirely.
    if (normalized === null) return raw;
    lines.push(normalized);
  }

  return lines.join('\n');
}

/**
 * Walk backwards from `pos` to skip trailing separator characters
 * (commas and spaces between assignments).
 */
function trimAssignmentSeparator(text: string, pos: number): number {
  let i = pos - 1;
  while (i >= 0 && (text[i] === ',' || text[i] === ' ')) i--;
  return i + 1;
}

/**
 * Convert a single raw value token to its stdin representation.
 * Returns null if the value is complex (nested structure, etc.).
 */
function normalizeValue(raw: string): string | null {
  const t = raw.trim();

  // 2D / nested arrays — bail out, return null
  if (/\[\s*\[/.test(t)) return null;

  // 1D array: [1, 2, 3] → "1 2 3"
  if (t.startsWith('[') && t.endsWith(']')) {
    const inner = t.slice(1, -1).trim();
    if (!inner) return ''; // empty array
    const items = inner.split(',').map((item) => normalizeValue(item.trim()));
    if (items.some((v) => v === null)) return null;
    return (items as string[]).join(' ');
  }

  // Double-quoted string: "abc" → abc
  if (t.startsWith('"') && t.endsWith('"')) {
    return t.slice(1, -1);
  }

  // Single-quoted char: 'a' → a
  if (t.startsWith("'") && t.endsWith("'") && t.length >= 2) {
    return t.slice(1, -1);
  }

  // Boolean / number — keep as-is if they look clean
  if (/^(true|false)$/i.test(t) || /^-?\d+(\.\d+)?$/.test(t)) {
    return t;
  }

  // Unrecognized — bail
  return null;
}

// ---------------------------------------------------------------------------
// Metadata extraction — method signature
// ---------------------------------------------------------------------------

/**
 * Known Java primitive and common types that LeetCode uses.
 * This list is used to validate that a detected token looks like a real type.
 */
const KNOWN_JAVA_TYPES = new Set([
  'int', 'long', 'double', 'float', 'boolean', 'char', 'byte', 'short',
  'String', 'void',
  'int[]', 'long[]', 'double[]', 'char[]', 'String[]', 'boolean[]',
  'int[][]', 'char[][]', 'String[][]',
  'List', 'ArrayList', 'TreeNode', 'ListNode', 'Interval',
]);

function looksLikeJavaType(t: string): boolean {
  const base = t.replace(/\[\]/g, '').replace(/<.*>/, '').trim();
  return KNOWN_JAVA_TYPES.has(base) || KNOWN_JAVA_TYPES.has(t);
}

/**
 * Parse a Java parameter list string such as:
 *   "int[] nums1, int[] nums2"
 *   "int n, int k, List<Integer> arr"
 * Returns an ordered array of {type, name} objects.
 */
function parseJavaParams(paramsStr: string): ProblemParameter[] {
  if (!paramsStr.trim()) return [];

  const params: ProblemParameter[] = [];
  // Split on top-level commas (not inside angle brackets)
  const tokens: string[] = [];
  let depth = 0;
  let current = '';
  for (const ch of paramsStr) {
    if (ch === '<') depth++;
    else if (ch === '>') depth--;
    if (ch === ',' && depth === 0) {
      tokens.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) tokens.push(current.trim());

  for (const token of tokens) {
    // Each token should be "Type name" or "Type[] name" or "List<T> name"
    // Split on last whitespace
    const lastSpace = token.lastIndexOf(' ');
    if (lastSpace === -1) continue;
    const type = token.slice(0, lastSpace).trim();
    const name = token.slice(lastSpace + 1).trim();
    if (type && name && /^[a-zA-Z_][a-zA-Z0-9_]*$/.test(name)) {
      params.push({ type, name });
    }
  }
  return params;
}

/**
 * Extract the method signature from a LeetCode problem paste.
 *
 * LeetCode Java stubs appear in a code block like:
 *   class Solution {
 *       public double findMedianSortedArrays(int[] nums1, int[] nums2) {
 *       }
 *   }
 *
 * Strategy:
 *   1. Find a line matching `public [static] <ReturnType> <methodName>(`
 *   2. Parse out return type, method name, parameters.
 *
 * Returns undefined if the signature cannot be reliably extracted.
 *
 * Future Enhancement: A future AI Engine module may optionally enhance
 * extraction for complex or unstructured problem statements without changing
 * the judge architecture.
 */
export function parseLeetCodeMetadata(rawText: string): ProblemMetadata | undefined {
  try {
    // Match: public [static] ReturnType methodName(params...)
    // ReturnType can be: int, int[], List<Integer>, etc.
    const sigRe =
      /public\s+(static\s+)?((?:[A-Za-z_][\w<>\[\],\s]*?))\s+([a-z][a-zA-Z0-9_]*)\s*\(([^)]*)\)\s*\{/g;

    let best: ProblemMetadata | undefined;
    let m: RegExpExecArray | null;

    while ((m = sigRe.exec(rawText)) !== null) {
      const isStatic = Boolean(m[1]);
      const returnType = m[2].trim();
      const methodName = m[3].trim();
      const paramsStr = m[4].trim();

      // Skip constructors and non-method patterns
      if (!methodName || methodName[0] === methodName[0].toUpperCase()) continue;
      // Skip main()
      if (methodName === 'main') continue;
      // Validate return type
      if (!looksLikeJavaType(returnType.replace(/\s/g, ''))) continue;

      const parameters = parseJavaParams(paramsStr);

      best = {
        className: 'Solution',
        methodName,
        returnType,
        parameters,
        isStatic,
      };
      // Take the first valid match — it's usually the one in the stub block
      break;
    }

    return best;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------
// Structured example conversion
// ---------------------------------------------------------------------------

/**
 * Attempt to convert a raw LeetCode input string (variable assignments) into
 * a typed JSON object keyed by parameter name.
 *
 * Only supports simple types: numbers, booleans, strings, 1D/2D arrays.
 * Returns undefined for complex types (TreeNode, nested objects, etc.).
 */
function tryParseJsonValue(raw: string): unknown | undefined {
  const t = raw.trim();

  // Number
  if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
  // Boolean
  if (t === 'true') return true;
  if (t === 'false') return false;
  // Quoted string
  if (t.startsWith('"') && t.endsWith('"')) return t.slice(1, -1);
  if (t.startsWith("'") && t.endsWith("'") && t.length >= 3) return t.slice(1, -1);
  // null
  if (t === 'null') return null;

  // 1D array: [1,2,3] or ["a","b"]
  if (t.startsWith('[') && t.endsWith(']')) {
    // 2D array: [[1,2],[3,4]]
    if (/^\[\s*\[/.test(t)) {
      try {
        const parsed = JSON.parse(t.replace(/'/g, '"'));
        if (Array.isArray(parsed)) return parsed;
      } catch { /* fall through */ }
      return undefined;
    }
    try {
      const parsed = JSON.parse(t.replace(/'/g, '"'));
      if (Array.isArray(parsed)) return parsed;
    } catch { /* fall through */ }
    return undefined;
  }

  return undefined;
}

/**
 * Try to convert a parsed example's raw input/output into a StructuredTestCase.
 * Returns undefined if any value cannot be reliably parsed.
 */
function tryStructureExample(
  rawInput: string,
  rawOutput: string,
  params: ProblemParameter[],
): StructuredTestCase | undefined {
  // Build a combined single line from the raw input block
  const oneLine = rawInput
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0)
    .join(' ');

  // Extract all identifier = value assignments
  const assignRe = /([a-zA-Z_][a-zA-Z0-9_]*)\s*=\s*/g;
  const positions: Array<{ start: number; nameEnd: number; name: string }> = [];
  let am: RegExpExecArray | null;
  while ((am = assignRe.exec(oneLine)) !== null) {
    positions.push({ start: am.index, nameEnd: am.index + am[0].length, name: am[1] });
  }
  if (positions.length === 0) return undefined;

  // Extract raw value strings
  const valueMap: Record<string, string> = {};
  for (let i = 0; i < positions.length; i++) {
    const { nameEnd, name } = positions[i];
    let end = i + 1 < positions.length ? positions[i + 1].start : oneLine.length;
    // Trim trailing separator (comma + spaces)
    let j = end - 1;
    while (j >= nameEnd && (oneLine[j] === ',' || oneLine[j] === ' ')) j--;
    valueMap[name] = oneLine.slice(nameEnd, j + 1).trim();
  }

  // Validate that all declared params are present and parse their values
  const inputObj: Record<string, unknown> = {};
  for (const param of params) {
    if (!(param.name in valueMap)) return undefined;
    const parsed = tryParseJsonValue(valueMap[param.name]);
    if (parsed === undefined) return undefined;
    inputObj[param.name] = parsed;
  }

  // Parse the expected output
  const expected = tryParseJsonValue(rawOutput.trim());
  if (expected === undefined) return undefined;

  return { input: inputObj, expected };
}

// ---------------------------------------------------------------------------
// Main LeetCode parser
// ---------------------------------------------------------------------------

/**
 * Parse a raw LeetCode problem paste into a structured ParsedProblem.
 * Never throws — returns partial data on any failure.
 */
export function parseLeetCode(rawText: string): ParsedProblem {
  const allLines = toLines(rawText);
  const rawExamples = parseLeetCodeExamples(rawText);
  const metadata = parseLeetCodeMetadata(rawText);

  // V1 structured examples are no longer supported in V2 schema
  const examples: ParsedExample[] = rawExamples;

  return {
    title: parseLeetCodeTitle(allLines),
    difficulty: parseLeetCodeDifficulty(allLines),
    source: 'LeetCode',
    statement: parseLeetCodeStatement(rawText),
    constraints: parseLeetCodeConstraints(rawText),
    examples,
    mode: 'interview',
    metadata,
    confidence: 0,
    parserVersion: 'v1',
    warnings: [],
  };
}
