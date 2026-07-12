/**
 * problemParser.ts — Lightweight offline problem parser
 *
 * Accepts raw text pasted from a coding-platform problem page and returns a
 * structured ParsedProblem object.  No AI, no network requests, no external
 * dependencies — regular expressions and plain string processing only.
 *
 * Supported platforms:
 *   • LeetCode
 *   • GeeksForGeeks (GFG)
 *   • Codeforces
 *   • AtCoder
 *
 * If the platform cannot be detected, or if any field cannot be extracted,
 * safe fallback values are returned and the full raw text is preserved as the
 * statement so the user never loses data.
 *
 * This module is renderer-safe: it uses no Node.js APIs.
 * Do NOT place calling logic inside this file — keep it pure / side-effect free.
 */

// ---------------------------------------------------------------------------
// Public types
// ---------------------------------------------------------------------------

export type Difficulty = 'easy' | 'medium' | 'hard';

export type Platform =
  | 'LeetCode'
  | 'GeeksForGeeks'
  | 'Codeforces'
  | 'AtCoder'
  | 'Custom';

export interface ParsedProblem {
  /** Display name of the problem, e.g. "Two Sum". */
  title: string;
  /** Difficulty level, normalised to the schema enum. */
  difficulty: Difficulty;
  /** Platform the problem originates from. */
  source: Platform;
  /** Cleaned problem body. Falls back to the full raw text. */
  statement: string;
}

// ---------------------------------------------------------------------------
// Fallback constants
// ---------------------------------------------------------------------------

const FALLBACK: ParsedProblem = {
  title: 'Untitled Problem',
  difficulty: 'medium',
  source: 'Custom',
  statement: '',
};

// ---------------------------------------------------------------------------
// UI noise — lines whose *sole* purpose is navigation / chrome.
// Matching is case-insensitive.  If a line (trimmed) exactly equals one of
// these tokens, it is stripped from the statement.
// ---------------------------------------------------------------------------
const UI_NOISE_EXACT = new Set([
  'sign in',
  'sign up',
  'log in',
  'login',
  'register',
  'accept',
  'reject',
  'dark mode',
  'light mode',
  'cookie policy',
  'privacy policy',
  'terms of service',
  'back',
  'next',
  'previous',
  'home',
  'explore',
  'problems',
  'contest',
  'discuss',
  'store',
  'premium',
  'subscribe',
]);

// ---------------------------------------------------------------------------
// Helper utilities
// ---------------------------------------------------------------------------

/** Split text into trimmed, non-empty lines. */
function lines(text: string): string[] {
  return text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);
}

/**
 * Search the first `limit` lines for a regex match.
 * Returns the RegExpExecArray on first match, or null.
 */
function findInHead(
  allLines: string[],
  pattern: RegExp,
  limit = 40,
): RegExpExecArray | null {
  const slice = allLines.slice(0, limit);
  for (const line of slice) {
    const m = pattern.exec(line);
    if (m) return m;
  }
  return null;
}

/** Normalise a difficulty string to the schema enum value. */
function normaliseDifficulty(raw: string): Difficulty {
  const lower = raw.toLowerCase();
  if (lower === 'easy') return 'easy';
  if (lower === 'hard') return 'hard';
  return 'medium';
}

/**
 * Scan all lines for the first occurrence of any difficulty keyword.
 * Returns the matched keyword (lower-case) or null.
 */
function scanDifficultyKeyword(allLines: string[]): Difficulty | null {
  // Pattern matches a standalone difficulty word, not embedded in a URL etc.
  const pattern = /\b(easy|medium|hard)\b/i;
  for (const line of allLines) {
    const m = pattern.exec(line);
    if (m) return normaliseDifficulty(m[1]);
  }
  return null;
}

/** Strip obvious UI chrome lines from the statement. */
function cleanStatement(rawText: string): string {
  return rawText
    .split(/\r?\n/)
    .filter((line) => {
      const trimmed = line.trim().toLowerCase();
      return !UI_NOISE_EXACT.has(trimmed);
    })
    .join('\n')
    .trim();
}

// ---------------------------------------------------------------------------
// Platform detection
// ---------------------------------------------------------------------------

function detectPlatform(allLines: string[]): Platform {
  const head = allLines.slice(0, 40).join('\n').toLowerCase();

  if (head.includes('leetcode')) return 'LeetCode';
  if (head.includes('geeksforgeeks') || head.includes(' gfg ') || head.includes('\ngfg\n'))
    return 'GeeksForGeeks';
  if (head.includes('codeforces')) return 'Codeforces';
  if (head.includes('atcoder')) return 'AtCoder';

  // LeetCode secondary fingerprint: numbered problem title at the top
  // e.g. "1. Two Sum" or "128. Longest Consecutive Sequence"
  if (findInHead(allLines, /^\d{1,4}\.\s+\S/, 10)) return 'LeetCode';

  // Codeforces secondary fingerprint: "time limit" + "memory limit" pattern
  const hasTimeLimit = /time limit/i.test(head);
  const hasMemoryLimit = /memory limit/i.test(head);
  if (hasTimeLimit && hasMemoryLimit) return 'Codeforces';

  return 'Custom';
}

// ---------------------------------------------------------------------------
// Per-platform parsers
// ---------------------------------------------------------------------------

// ---- LeetCode --------------------------------------------------------------

/**
 * LeetCode title format: "1. Two Sum" or sometimes just "Two Sum"
 * The number prefix appears on its own line near the top.
 */
function parseLeetCodeTitle(allLines: string[]): string {
  // Prefer numbered title (most reliable)
  const numbered = findInHead(allLines, /^(\d{1,4})\.\s+(.+)$/, 15);
  if (numbered) return numbered[2].trim();

  // Some copy-paste layouts omit the number; fall back to first short line
  for (const line of allLines.slice(0, 20)) {
    if (line.length > 0 && line.length <= 120 && !/^\d/.test(line)) {
      return line;
    }
  }
  return FALLBACK.title;
}

function parseLeetCodeDifficulty(allLines: string[]): Difficulty {
  return scanDifficultyKeyword(allLines) ?? 'medium';
}

// ---- GeeksForGeeks ---------------------------------------------------------

/**
 * GFG pages typically have the problem name in the first few lines,
 * sometimes preceded by breadcrumb text like "DSA > Arrays > ...".
 * We look for the first line that is not a short breadcrumb token.
 */
function parseGFGTitle(allLines: string[]): string {
  // Skip very short lines (breadcrumb separators, single-word nav items)
  for (const line of allLines.slice(0, 25)) {
    if (
      line.length >= 5 &&
      line.length <= 150 &&
      !/^(dsa|data structure|algorithm|practice|home|courses|articles)$/i.test(line) &&
      !line.toLowerCase().includes('geeksforgeeks') &&
      !/^[>|/\\]/.test(line)
    ) {
      return line;
    }
  }
  return FALLBACK.title;
}

function parseGFGDifficulty(allLines: string[]): Difficulty {
  // GFG often has "Difficulty: Easy" or "Difficulty Level: Medium"
  for (const line of allLines) {
    const m = /difficulty[^:]*:\s*(easy|medium|hard)/i.exec(line);
    if (m) return normaliseDifficulty(m[1]);
  }
  return scanDifficultyKeyword(allLines) ?? 'medium';
}

// ---- Codeforces ------------------------------------------------------------

/**
 * Codeforces problem pages show the problem name in a line like:
 *   "A. Watermelon"
 *   "B2. Books Exchange (hard version)"
 * That pattern appears early in the paste.
 */
function parseCodeforcesTitle(allLines: string[]): string {
  const problemName = findInHead(allLines, /^[A-Z]\d*[\w']*\.\s+(.+)$/, 20);
  if (problemName) return problemName[1].trim();

  // Fallback: first line that looks like a title (not all-lowercase, not too long)
  for (const line of allLines.slice(0, 15)) {
    if (line.length >= 3 && line.length <= 100 && /[A-Z]/.test(line[0])) {
      return line;
    }
  }
  return FALLBACK.title;
}

/**
 * Codeforces does not use Easy/Medium/Hard.  It uses numeric ratings.
 * If we can find a rating, map it:
 *   ≤ 1200 → easy
 *   ≤ 2000 → medium
 *   > 2000 → hard
 * Otherwise fall back to keyword scan.
 */
function parseCodeforcesdifficulty(allLines: string[]): Difficulty {
  for (const line of allLines) {
    const m = /\brating[:\s]*(\d{3,4})\b/i.exec(line);
    if (m) {
      const rating = parseInt(m[1], 10);
      if (rating <= 1200) return 'easy';
      if (rating <= 2000) return 'medium';
      return 'hard';
    }
  }
  return scanDifficultyKeyword(allLines) ?? 'medium';
}

// ---- AtCoder ---------------------------------------------------------------

/**
 * AtCoder problem pages show the problem name after the contest ID:
 *   "A - Welcome to AtCoder"
 *   "B - Batters"
 */
function parseAtCoderTitle(allLines: string[]): string {
  const taskLine = findInHead(allLines, /^[A-Z]\d*\s+-\s+(.+)$/, 20);
  if (taskLine) return taskLine[1].trim();

  // Fallback
  for (const line of allLines.slice(0, 20)) {
    if (line.length >= 3 && line.length <= 100) return line;
  }
  return FALLBACK.title;
}

/**
 * AtCoder uses point values (100, 200, 300 …) rather than difficulty labels.
 * Map: ≤ 200 → easy, ≤ 400 → medium, > 400 → hard.
 * Also try keyword scan in case the pasted text includes a translated label.
 */
function parseAtCoderDifficulty(allLines: string[]): Difficulty {
  for (const line of allLines) {
    // "Score: 300 points" or "300 点"
    const m = /\b(\d{2,4})\s*(points?|点|pts?)\b/i.exec(line);
    if (m) {
      const pts = parseInt(m[1], 10);
      if (pts <= 200) return 'easy';
      if (pts <= 400) return 'medium';
      return 'hard';
    }
  }
  return scanDifficultyKeyword(allLines) ?? 'medium';
}

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Parse a raw string pasted from a coding-platform problem page.
 *
 * @param rawText - The complete text pasted by the user.
 * @returns A ParsedProblem with title, difficulty, source, and cleaned statement.
 *          Never throws — on any failure the fallback values are returned.
 */
export function parseProblem(rawText: string): ParsedProblem {
  // Guard: empty input
  if (!rawText || !rawText.trim()) {
    return { ...FALLBACK, statement: rawText };
  }

  const allLines = lines(rawText);
  const platform = detectPlatform(allLines);
  const statement = cleanStatement(rawText);

  try {
    switch (platform) {
      case 'LeetCode':
        return {
          title: parseLeetCodeTitle(allLines),
          difficulty: parseLeetCodeDifficulty(allLines),
          source: 'LeetCode',
          statement,
        };

      case 'GeeksForGeeks':
        return {
          title: parseGFGTitle(allLines),
          difficulty: parseGFGDifficulty(allLines),
          source: 'GeeksForGeeks',
          statement,
        };

      case 'Codeforces':
        return {
          title: parseCodeforcesTitle(allLines),
          difficulty: parseCodeforcesdifficulty(allLines),
          source: 'Codeforces',
          statement,
        };

      case 'AtCoder':
        return {
          title: parseAtCoderTitle(allLines),
          difficulty: parseAtCoderDifficulty(allLines),
          source: 'AtCoder',
          statement,
        };

      default:
        // Custom / unknown platform — best-effort title from first line
        return {
          title: allLines[0]?.substring(0, 100) || FALLBACK.title,
          difficulty: scanDifficultyKeyword(allLines) ?? 'medium',
          source: 'Custom',
          statement,
        };
    }
  } catch {
    // Parsing threw unexpectedly — preserve all data and return safe fallback
    return { ...FALLBACK, statement: rawText };
  }
}
