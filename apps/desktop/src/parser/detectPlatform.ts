/**
 * detectPlatform.ts — Identifies the source platform from raw text and URL.
 *
 * Extracted from index.ts so that RegexParser can import it without pulling
 * in the entire parser barrel (which includes AIParserService and other
 * heavy-weight modules with IPC / Electron dependencies).
 */

import type { Platform } from './types.js';

/**
 * Determines the source platform by searching for known branding in the text or URL.
 */
export function detectPlatform(rawText: string, url = ''): Platform {
  const lowerUrl = url.toLowerCase();
  if (lowerUrl.includes('leetcode.com')) return 'LeetCode';
  if (lowerUrl.includes('geeksforgeeks.org')) return 'GeeksForGeeks';
  if (lowerUrl.includes('codeforces.com')) return 'Codeforces';
  if (lowerUrl.includes('atcoder.jp')) return 'AtCoder';

  const lowerText = rawText.toLowerCase().slice(0, 1000);
  if (lowerText.includes('leetcode')) return 'LeetCode';
  if (lowerText.includes('geeksforgeeks')) return 'GeeksForGeeks';
  if (lowerText.includes('codeforces')) return 'Codeforces';
  if (lowerText.includes('atcoder')) return 'AtCoder';

  return 'Custom';
}
