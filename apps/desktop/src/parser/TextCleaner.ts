/**
 * TextCleaner.ts — Lightweight regex cleaner to optimize the raw problem text
 * before sending it to the AI parser.
 */

const NOISE_SECTIONS = [
  /related\s+problems/i,
  /discussion/i,
  /editorial/i,
  /comments/i,
  /solutions?/i,
  /accepted/i,
  /submissions?/i,
];

const UI_NOISE_RE = [
  /<[^>]+>/g, // Strip HTML tags
  /\{(?:[^{}]|(?:\{[^{}]*\}))*\}/g, // Extremely naive CSS/JS stripping
  /\b(?:sign\s*in|sign\s*up|log\s*in|register|cookie\s*policy|privacy\s*policy)\b/gi,
  /dark\s*mode|light\s*mode/gi,
];

export function cleanProblemText(rawText: string): string {
  let cleaned = rawText;

  // 1. Truncate at terminal sections (Token Optimization)
  for (const sectionRe of NOISE_SECTIONS) {
    // Look for the section title as a standalone line or header
    // e.g., "Related Problems", "Submissions"
    const match = new RegExp(`^\\s*${sectionRe.source}\\s*$`, 'im').exec(cleaned);
    if (match) {
      cleaned = cleaned.slice(0, match.index);
    }
  }

  // 2. Strip UI Noise
  for (const re of UI_NOISE_RE) {
    cleaned = cleaned.replace(re, '');
  }

  // 3. Normalize whitespace (remove excessive blank lines and spaces)
  cleaned = cleaned.replace(/[ \t]+/g, ' ');
  cleaned = cleaned.replace(/\n{3,}/g, '\n\n');

  return cleaned.trim();
}
