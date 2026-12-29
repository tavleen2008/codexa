import type { ProblemMetadata, ProblemParameter } from './types.js';

/**
 * Known Java primitive and common types that LeetCode uses.
 * This list is used to validate that a detected token looks like a real type.
 */
const KNOWN_JAVA_TYPES = new Set([
  'int', 'long', 'double', 'float', 'boolean', 'char', 'byte', 'short',
  'String', 'void', 'Integer', 'Long', 'Boolean', 'Double',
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
export function parseSignature(rawText: string): ProblemMetadata | undefined {
  try {
    // Match: public [static] ReturnType methodName(params...)
    // ReturnType can be: int, int[], List<Integer>, etc.
    // "public" is optional (GFG stubs often omit it).
    const sigRe =
      /(?:(?:public|protected)\s+)?(static\s+)?\b([A-Za-z_]\w*(?:\s*<[\w<>\[\],\s]*>)?(?:\s*\[\s*\])*)\s+([a-z]\w*)\s*\(([^)]*)\)\s*\{/g;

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
