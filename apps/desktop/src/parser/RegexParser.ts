import { detectPlatform } from './detectPlatform.js';
import type { Difficulty } from './types.js';

export interface RegexParsedData {
  title: string | null;
  difficulty: Difficulty | null;
  constraints: string[];
  examples: Array<{ input: string; output: string; explanation: string }>;
  source: string;
}

export function parseWithRegex(rawText: string, sourceHint = ''): RegexParsedData {
  return {
    title: extractTitle(rawText),
    difficulty: extractDifficulty(rawText),
    constraints: extractConstraints(rawText),
    examples: extractExamples(rawText),
    source: detectPlatform(rawText, sourceHint),
  };
}

function extractTitle(text: string): string | null {
  // Common LeetCode pattern: "1. Two Sum"
  const leetcodeMatch = text.match(/^\s*\d+\.\s+(.+)$/m);
  if (leetcodeMatch) return leetcodeMatch[1].trim();

  // Try to find the first non-empty line before "Easy", "Medium", "Hard"
  const lines = text.split('\n').map(l => l.trim()).filter(l => l.length > 0);
  if (lines.length > 0) {
    // If the first line is very short or looks like a typical title, grab it
    if (lines[0].length < 100 && !/^(easy|medium|hard)$/i.test(lines[0])) {
      return lines[0];
    }
  }

  return null;
}

function extractDifficulty(text: string): Difficulty | null {
  // Match difficulty usually near the top of the problem statement
  const topText = text.slice(0, 2000);
  const match = topText.match(/\b(easy|medium|hard)\b/i);
  if (match) {
    return match[1].toLowerCase() as Difficulty;
  }
  return null;
}

function extractConstraints(text: string): string[] {
  // Look for "Constraints:" and extract bullet points after it
  const match = text.match(/Constraints:\s*([\s\S]*?)(?:(?:\n\s*\n)|$)/i);
  if (!match) return [];

  const block = match[1];
  // Split by common list markers (- or *) or newlines
  const constraints = block
    .split(/\n+/)
    .map(line => line.replace(/^\s*(?:•\s*|[-*]\s+)/, '').trim())
    .filter(line => line.length > 0);

  return constraints;
}

/**
 * Extracts all Input / Output pairs from a raw problem statement.
 *
 * Algorithm – two phases:
 *
 * Phase 1 – Tokenise: walk the text line-by-line and tag every recognised
 *   section heading (Input, Output, Explanation, and hard-stop headings such
 *   as Constraints / Note / Follow up / Hint).  Each token records the byte
 *   offset where the heading starts and where the body content begins.
 *   Inline values ("Input: 42") are captured alongside block values.
 *
 * Phase 2 – State machine: walk the ordered token list and pair
 *   Input → Output → (optional) Explanation.  Value boundaries are derived
 *   from token positions, so no nested lookahead regex is required and the
 *   algorithm works regardless of whether examples are labelled ("Example 1:")
 *   or bare.
 *
 * Design decisions:
 *  - "Input" without a colon is accepted when it stands alone on a line.
 *  - "Sample Input" / "Sample Output" are treated identically to "Input" / "Output".
 *  - Explanation is stripped only when "Explanation" appears as a section
 *    heading on its own line — not when the word appears in prose.
 *  - Numeric or trivially short values are NOT discarded: "Input: 1 / Output: 1"
 *    is perfectly valid.  Context (the token structure) naturally prevents
 *    out-of-block text from being ingested.
 */
export function extractExamples(text: string): Array<{ input: string; output: string; explanation: string }> {
  // ── Heading regexes (each tested against one complete line) ──────────────
  //
  // A heading line must consist of ONLY the keyword (plus optional "Sample "
  // prefix, optional trailing digit(s), and an optional colon).  This avoids
  // false matches for prose such as "The input is an array…" or
  // "Input format:".
  //
  // Capture group 1 (when present and non-empty): an inline value that
  // appears on the same line as the heading, e.g. "Input: 42".

  /** Matches: Input / Input: / Input 1: / Sample Input / Sample Input: / … */
  const INPUT_LINE_RE  = /^[ \t]*(?:sample\s+)?input(?:\s*\d+)?\s*(?::\s*(.*?))?[ \t]*$/i;
  /** Matches: Output / Output: / Output 1: / Sample Output / Sample Output: / … */
  const OUTPUT_LINE_RE = /^[ \t]*(?:sample\s+)?output(?:\s*\d+)?\s*(?::\s*(.*?))?[ \t]*$/i;
  /** Matches: Explanation / Explanation: (standalone heading only) */
  const EXPL_LINE_RE   = /^[ \t]*explanations?\s*(?::.*)?$/i;
  /** Matches: Example 1: / Example 2: / Test Case 1: etc. — label-only lines */
  const EXAMPLE_LABEL_RE = /^[ \t]*(?:example|test\s*case|sample)\s*#?\d+\s*:?[ \t]*$/i;
  /**
   * Hard-stop headings — output/input values must not bleed past these.
   * Listed as a union so it is easy to extend.
   */
  const STOP_LINE_RE   = /^[ \t]*(?:constraints?|notes?|follow[\s\-]?up|hints?|complexity|approach|algorithm|related(?:\s+problems?)?|see\s+also|references?)\s*:?[ \t]*$/i;

  // ── Phase 1: tokenise ─────────────────────────────────────────────────────

  interface Token {
    kind: 'input' | 'output' | 'explanation' | 'stop';
    /** Byte offset of the first character of the heading line. */
    headingStart: number;
    /** Byte offset of the first character of the body (line after heading). */
    valueStart: number;
    /**
     * Set when the value is on the same line as the heading, e.g. "Input: 42".
     * An empty string means a colon was present but no value followed.
     */
    inlineValue?: string;
  }

  const tokens: Token[] = [];
  const lines = text.split('\n');
  let offset = 0;

  for (const line of lines) {
    const lineEnd = offset + line.length + 1; // +1 accounts for the '\n'
    let m: RegExpMatchArray | null;

    if ((m = line.match(INPUT_LINE_RE)) !== null) {
      // m[1] is undefined when no colon was present (bare "Input"),
      // empty string when "Input:" had no trailing value.
      const inline = m[1] !== undefined ? m[1].trim() : undefined;
      tokens.push({ kind: 'input', headingStart: offset, valueStart: lineEnd, ...(inline !== undefined ? { inlineValue: inline } : {}) });
    } else if ((m = line.match(OUTPUT_LINE_RE)) !== null) {
      const inline = m[1] !== undefined ? m[1].trim() : undefined;
      tokens.push({ kind: 'output', headingStart: offset, valueStart: lineEnd, ...(inline !== undefined ? { inlineValue: inline } : {}) });
    } else if (EXPL_LINE_RE.test(line)) {
      const colon = line.indexOf(':');
      tokens.push({ kind: 'explanation', headingStart: offset, valueStart: colon === -1 ? lineEnd : offset + colon + 1 });
    } else if (EXAMPLE_LABEL_RE.test(line)) {
      // Example labels ("Example 1:", "Test Case 2:") act as value boundaries
      // but carry no data themselves — treat them as stops.
      tokens.push({ kind: 'stop', headingStart: offset, valueStart: lineEnd });
    } else if (STOP_LINE_RE.test(line)) {
      tokens.push({ kind: 'stop', headingStart: offset, valueStart: lineEnd });
    }

    offset = lineEnd;
  }

  // Sentinel — guarantees Phase 2 never reads past the end of text.
  tokens.push({ kind: 'stop', headingStart: text.length, valueStart: text.length });

  // ── Phase 2: state machine ────────────────────────────────────────────────

  /** Extract trimmed body text between two byte offsets. */
  const body = (from: number, to: number): string => text.slice(from, to).trim();

  /**
   * Value of a token. An inline value ("Input: grid = [[1,0],") continues onto
   * following lines only while its brackets are still open.
   */
  const getValue = (tok: Token, nextHeadingStart: number): string => {
    if (!tok.inlineValue) return body(tok.valueStart, nextHeadingStart);
    let value = tok.inlineValue;
    for (const line of body(tok.valueStart, nextHeadingStart).split('\n')) {
      if (openBrackets(value) <= 0) break;
      value += '\n' + line.trim();
    }
    return value;
  };

  const examples: Array<{ input: string; output: string; explanation: string }> = [];
  let i = 0;

  while (i < tokens.length - 1) { // stop before the sentinel
    const tok = tokens[i];

    if (tok.kind !== 'input') {
      i++;
      continue;
    }

    // Require the very next token to be Output.
    // An orphaned Input (followed by a stop, another Input, or the sentinel)
    // is silently skipped — it is likely a section header in the problem body.
    const outputIdx = i + 1;
    if (tokens[outputIdx].kind !== 'output') {
      i++;
      continue;
    }

    const outputTok      = tokens[outputIdx];
    const afterOutputIdx = outputIdx + 1;
    const afterOutputTok = tokens[afterOutputIdx]; // always valid (sentinel exists)

    let inputValue  = getValue(tok,       outputTok.headingStart);
    let outputValue = getValue(outputTok, afterOutputTok.headingStart);

    // Two-column sample tables paste as "Input / Output / <in> / <out>". Split only
    // when it is unambiguous: exactly two lines. Longer blocks are left alone.
    if (!inputValue) {
      const lines = outputValue.split('\n').filter((l) => l.trim());
      if (lines.length === 2) [inputValue, outputValue] = lines.map((l) => l.trim());
    }

    let explanation = '';
    let advance = afterOutputIdx; // index of the next token to start from

    if (afterOutputTok.kind === 'explanation') {
      const afterExplIdx = afterOutputIdx + 1;
      const afterExplTok = tokens[afterExplIdx]; // always valid (sentinel exists)
      explanation = body(afterOutputTok.valueStart, afterExplTok.headingStart);
      advance = afterExplIdx;
    }

    // Only emit the pair when at least one field is non-empty.
    if (inputValue || outputValue) {
      examples.push({ input: inputValue, output: outputValue, explanation });
    }

    i = advance;
  }

  return examples;
}

function openBrackets(value: string): number {
  const bare = value.replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])'/g, '');
  return (bare.match(/[\[{]/g)?.length ?? 0) - (bare.match(/[\]}]/g)?.length ?? 0);
}
