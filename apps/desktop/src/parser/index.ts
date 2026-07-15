/**
 * index.ts — Problem parser entry point for the Codexa parser module.
 *
 * Detects the source platform from pasted text, delegates to the
 * appropriate platform parser, and guarantees a safe fallback if
 * detection or parsing fails.
 *
 * Add new platforms by:
 *   1. Creating src/parser/platforms/<platform>.parser.ts
 *   2. Adding an import and a case to the switch below.
 *   No other files need to change.
 *
 * This module is renderer-safe: no Node.js APIs, no SQLite imports.
 */

import type { ParsedProblem, Platform } from './types.js';
import { parseLeetCode } from './platforms/leetcode.parser.js';

// Re-export types so callers only need one import.
export type { ParsedProblem, ParsedExample, Difficulty, Platform } from './types.js';

// ---------------------------------------------------------------------------
// Safe fallback
// ---------------------------------------------------------------------------

function makeFallback(rawText: string): ParsedProblem {
  return {
    title: 'Untitled Problem',
    difficulty: 'unknown',
    source: 'Custom',
    statement: rawText,
    constraints: [],
    examples: [],
  };
}

// ---------------------------------------------------------------------------
// Platform detection
// ---------------------------------------------------------------------------

function detectPlatform(rawText: string, sourceHint?: string): Platform {
  const head = rawText.slice(0, 2000).toLowerCase();
  const hint = sourceHint?.toLowerCase() ?? '';

  if (head.includes('leetcode') || hint.includes('leetcode.com')) return 'LeetCode';
  if (head.includes('geeksforgeeks') || hint.includes('geeksforgeeks.org') || / gfg /i.test(head)) return 'GeeksForGeeks';
  if (head.includes('codeforces') || hint.includes('codeforces.com')) return 'Codeforces';
  if (head.includes('atcoder') || hint.includes('atcoder.jp')) return 'AtCoder';

  // LeetCode secondary fingerprint: numbered problem title near top
  if (/^\d{1,4}\.\s+\S/m.test(rawText.slice(0, 800))) return 'LeetCode';

  // LeetCode tertiary fingerprint: typical Example structure
  if (/Example 1:[\s\S]{0,100}Input:/i.test(head)) return 'LeetCode';

  // Codeforces secondary fingerprint: time + memory limits
  if (/time limit/i.test(head) && /memory limit/i.test(head)) return 'Codeforces';

  return 'Custom';
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Parse a raw string pasted from a coding-platform problem page.
 *
 * @param rawText - The complete text pasted by the user.
 * @returns A ParsedProblem with title, difficulty, source, statement,
 *          constraints, and examples. Never throws — on any failure the
 *          fallback values are returned and the full raw text is preserved.
 */
export function parseProblem(rawText: string, sourceHint?: string): ParsedProblem {
  if (!rawText || !rawText.trim()) {
    return makeFallback(rawText ?? '');
  }

  const platform = detectPlatform(rawText, sourceHint);

  try {
    switch (platform) {
      case 'LeetCode':
        return parseLeetCode(rawText);

      // Future platforms — add cases here without changing any other file.
      case 'GeeksForGeeks':
      case 'Codeforces':
      case 'AtCoder':
      case 'Custom':
      default:
        // For unsupported platforms, return a best-effort fallback that still
        // preserves the full statement so the user never loses data.
        return {
          ...makeFallback(rawText),
          source: platform,
        };
    }
  } catch {
    // Parsing threw unexpectedly — preserve all data with safe defaults.
    return makeFallback(rawText);
  }
}
