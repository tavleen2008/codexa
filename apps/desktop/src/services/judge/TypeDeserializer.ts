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

  if (type === 'void') return null;
  if (raw === '' || raw === 'null') return null;

  // Booleans
  if (type === 'boolean' || type === 'Boolean') {
    return raw === 'true';
  }

  // Integer types
  if (type === 'int' || type === 'Integer') {
    const n = parseInt(raw, 10);
    return Number.isNaN(n) ? raw : n;
  }
  if (type === 'long' || type === 'Long') {
    // Java prints longs without 'L' suffix
    const n = parseInt(raw, 10);
    return Number.isNaN(n) ? raw : n;
  }

  // Floating point
  if (type === 'double' || type === 'Double' || type === 'float' || type === 'Float') {
    const n = parseFloat(raw);
    return Number.isNaN(n) ? raw : n;
  }

  // char
  if (type === 'char' || type === 'Character') {
    return raw.length === 1 ? raw : raw;
  }

  // String — Java prints strings without quotes
  if (type === 'String') {
    return raw;
  }

  // Arrays — Java Arrays.toString() prints: [1, 2, 3]
  // Java Arrays.deepToString() prints: [[1, 2], [3, 4]]
  if (type.includes('[]')) {
    return parseJavaArrayString(raw);
  }

  // List — now outputs JSON from toJson() helper: [1,2,3] or [["a","b"],["c"]]
  if (type.startsWith('List<')) {
    try {
      return JSON.parse(raw);
    } catch {
      return parseJavaArrayString(raw);
    }
  }

  // TreeNode or ListNode — printed by TreeBuilder.serialize() or ListBuilder.serialize()
  // Output format: [1,2,3] or [1,null,2]
  if (type === 'TreeNode' || type === 'ListNode') {
    return parseJavaArrayString(raw);
  }

  // Fallback — return the raw string for string comparison
  return raw;
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

/**
 * Parse a Java array-string representation into a JavaScript array.
 *
 * Handles:
 *   [1, 2, 3]          → [1, 2, 3]
 *   [a, b, c]          → ['a', 'b', 'c']
 *   [[1, 2], [3, 4]]   → [[1, 2], [3, 4]]
 *   []                  → []
 */
function parseJavaArrayString(s: string): unknown {
  const trimmed = s.trim();
  if (!trimmed.startsWith('[')) return trimmed;

  try {
    // Java Arrays.toString(): [1, 2, 3] — items separated by ", "
    // Attempt JSON parse after normalizing Java null → JSON null
    const jsonified = trimmed
      .replace(/\bnull\b/g, 'null')  // Java 'null' is already valid JSON null
      // Wrap unquoted string tokens with quotes (heuristic for char/String arrays)
      .replace(/\[([^\[\]]*)\]/g, (match) => {
        // Only convert innermost arrays without nested brackets
        return '[' + match.slice(1, -1).split(',').map((item) => {
          const t = item.trim();
          if (t === 'null' || t === '') return 'null';
          if (/^-?\d+(\.\d+)?$/.test(t)) return t;
          if (t === 'true' || t === 'false') return t;
          // String/char item — wrap in quotes
          return `"${t.replace(/"/g, '\\"')}"`;
        }).join(',') + ']';
      });
    return JSON.parse(jsonified);
  } catch {
    // Parse failed — return raw string
    return trimmed;
  }
}
