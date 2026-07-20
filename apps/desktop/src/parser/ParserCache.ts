import type { ParsedProblem } from './types.js';

// Global constants
export const PARSER_VERSION = 'v3';

// L1 Cache: In-memory map for instant lookups
const memoryCache = new Map<string, ParsedProblem>();

/**
 * Standard djb2 hash function to generate cache keys.
 */
function djb2(str: string): string {
  let hash = 5381;
  for (let i = 0; i < str.length; i++) {
    hash = (hash * 33) ^ str.charCodeAt(i);
  }
  return (hash >>> 0).toString(16);
}

/**
 * Generates the cache key based on the problem text and current parser version.
 */
function getCacheKey(cleanedText: string): string {
  return djb2(cleanedText + PARSER_VERSION);
}

/**
 * Checks the L1 (Memory) and L2 (SQLite) cache for a previously parsed problem.
 */
export async function getCachedParse(cleanedText: string): Promise<ParsedProblem | null> {
  const hash = getCacheKey(cleanedText);

  // 1. Check L1 Cache
  if (memoryCache.has(hash)) {
    return memoryCache.get(hash)!;
  }

  // 2. Check L2 Cache (SQLite via IPC)
  try {
    const cachedRow = await window.codexa.parserCache.get(hash);
    if (cachedRow && cachedRow.parserVersion === PARSER_VERSION) {
      const parsedProblem = JSON.parse(cachedRow.parsedJson) as ParsedProblem;
      // Populate L1 cache for subsequent lookups
      memoryCache.set(hash, parsedProblem);
      return parsedProblem;
    }
  } catch (error) {
    console.warn('[ParserCache] Failed to read L2 cache:', error);
  }

  return null;
}

/**
 * Saves a successfully parsed problem to both L1 and L2 caches.
 */
export async function setCachedParse(cleanedText: string, parsed: ParsedProblem): Promise<void> {
  const hash = getCacheKey(cleanedText);

  // 1. Save to L1
  memoryCache.set(hash, parsed);

  // 2. Save to L2
  try {
    await window.codexa.parserCache.set({
      hash,
      parserVersion: PARSER_VERSION,
      parsedJson: JSON.stringify(parsed),
    });
  } catch (error) {
    console.warn('[ParserCache] Failed to write L2 cache:', error);
  }
}
