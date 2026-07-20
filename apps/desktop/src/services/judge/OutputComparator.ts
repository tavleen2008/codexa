/**
 * OutputComparator.ts — Type-aware comparison of actual vs expected values.
 *
 * Different return types require different comparison strategies:
 *   double/float → epsilon comparison (1e-5 tolerance)
 *   arrays       → element-by-element deep comparison
 *   TreeNode     → serialized array comparison
 *   ListNode     → serialized array comparison
 *   String       → exact match
 *   primitives   → exact equality
 *
 * This module is main-process only. Do not import from the renderer.
 */

const DOUBLE_EPSILON = 1e-5;

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export interface CompareResult {
  passed: boolean;
  /** Human-readable description of why the comparison failed (empty if passed). */
  reason: string;
}

/**
 * Compare the actual output value (deserialized from stdout) against the
 * expected value from the structured test case.
 *
 * @param actual    - Value produced by deserializeOutput()
 * @param expected  - Value from StructuredTestCase.expected
 * @param javaType  - Return type from ProblemMetadata.returnType
 */
import { normalizeJavaTypeName } from './TypeSerializer.js';

export function compareValues(
  actual: unknown,
  expected: unknown,
  javaType: string,
): CompareResult {
  const type = normalizeJavaTypeName(javaType);

  // void — always pass (no meaningful return value)
  if (type === 'void') {
    return { passed: true, reason: '' };
  }

  // null/null
  if (actual === null && expected === null) {
    return { passed: true, reason: '' };
  }
  if (actual === null || expected === null) {
    return {
      passed: false,
      reason: `Expected ${formatValue(expected)} but got ${formatValue(actual)}`,
    };
  }

  // Floating point — epsilon comparison
  if (type === 'double' || type === 'Double' || type === 'float' || type === 'Float') {
    const a = Number(actual);
    const e = Number(expected);
    const passed = Math.abs(a - e) <= DOUBLE_EPSILON;
    return {
      passed,
      reason: passed ? '' : `Expected ${e} (±${DOUBLE_EPSILON}) but got ${a}`,
    };
  }

  // Arrays (int[], char[][], etc.) and Lists
  if (type.includes('[]') || type.startsWith('List<')) {
    return deepArrayCompare(actual, expected, type);
  }

  // TreeNode / ListNode — compare serialized arrays
  if (type === 'TreeNode' || type === 'ListNode') {
    return deepArrayCompare(actual, expected, type);
  }

  // Primitives and String — exact equality
  const passed = String(actual) === String(expected);
  return {
    passed,
    reason: passed ? '' : `Expected ${formatValue(expected)} but got ${formatValue(actual)}`,
  };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatValue(v: unknown): string {
  if (v === null || v === undefined) return 'null';
  if (Array.isArray(v)) return JSON.stringify(v);
  return String(v);
}

function deepArrayCompare(actual: unknown, expected: unknown, _type: string): CompareResult {
  // Both should be arrays at this point
  if (!Array.isArray(actual) && !Array.isArray(expected)) {
    // Scalar fallback
    const passed = String(actual) === String(expected);
    return {
      passed,
      reason: passed ? '' : `Expected ${formatValue(expected)} but got ${formatValue(actual)}`,
    };
  }

  const passed = deepEquals(actual, expected);
  return {
    passed,
    reason: passed
      ? ''
      : `Expected ${formatValue(expected)}\nbut got   ${formatValue(actual)}`,
  };
}

function deepEquals(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (a === null || b === null) return false;
  if (typeof a !== typeof b) {
    // Allow numeric string ↔ number comparison (JSON vs Java stdout quirks)
    const na = Number(a); const nb = Number(b);
    if (!Number.isNaN(na) && !Number.isNaN(nb)) return na === nb;
    return false;
  }
  if (Array.isArray(a) && Array.isArray(b)) {
    if (a.length !== b.length) return false;
    return a.every((item, i) => deepEquals(item, b[i]));
  }
  if (typeof a === 'number' && typeof b === 'number') {
    return Math.abs(a - b) <= DOUBLE_EPSILON;
  }
  return String(a) === String(b);
}
