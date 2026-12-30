/**
 * TypeDeserializer.ts — Parses raw Java stdout into structured JavaScript
 * values for type-aware comparison.
 *
 * The Runner.java always calls System.out.print() with the raw return value.
 * This module interprets that output according to the declared return type.
 *
 * This module is main-process only. Do not import from the renderer.
 */

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

/**
 * Parse Java stdout into a JavaScript value based on the declared return type.
 *
 * @param stdout    - Raw text printed by Runner.java (trimmed)
 * @param javaType  - The return type from ProblemMetadata.returnType
 * @returns A JavaScript value suitable for comparison in OutputComparator
 */
import { normalizeJavaTypeName } from './TypeSerializer.js';

export function deserializeOutput(stdout: string, javaType: string): unknown {
  const raw = stdout.trim();
  const type = normalizeJavaTypeName(javaType);
  if (type === 'void' || raw === '') return null;

  // Beyond 2^53 a number would be rounded, so keep the digits.
  if ((type === 'long' || type === 'Long') && /^-?\d+$/.test(raw) && !Number.isSafeInteger(Number(raw))) {
    return raw;
  }
  try {
    return JSON.parse(raw);
  } catch {
    return raw; // NaN, Infinity, custom objects
  }
}

