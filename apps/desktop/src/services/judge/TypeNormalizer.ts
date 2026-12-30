/**
 * TypeNormalizer.ts — Canonical normalization layer for Interview Mode.
 *
 * Ensures that values produced by AI parsing or loaded from legacy corrupted
 * database rows match the structural expectations of the target Java type.
 *
 * Example:
 *   normalizeByJavaType("[0]", "ListNode") -> [0]
 *   normalizeByJavaType("\"hello\"", "String") -> "hello"
 *
 * This module is renderer-safe (no Node.js APIs) so it can be used in the parser.
 */

export function normalizeByJavaType(value: unknown, javaType: string): unknown {
  // Big longs stay as digit strings; Number() would round them.
  if (/^(long|Long)$/.test(javaType.trim()) && typeof value === 'string' && /^\s*-?\d+\s*$/.test(value) && !Number.isSafeInteger(Number(value))) {
    return value.trim();
  }
  if (value === null || value === undefined) return value;

  const type = javaType.trim();

  // If the value is a string, it might be a corrupted JSON string (e.g. "[0]")
  // or an AI hallucination where it wrapped a structured value in quotes.
  if (typeof value === 'string') {
    const t = value.trim();

    // If the target is actually a String or char, just strip surrounding quotes
    // if the AI added them unnecessarily.
    if (type === 'String' || type === 'string' || type === 'char') {
      if ((t.startsWith('"') && t.endsWith('"')) || (t.startsWith("'") && t.endsWith("'") && t.length >= 2)) {
        return t.slice(1, -1);
      }
      return t;
    }

    // For complex types (arrays, TreeNode, ListNode, graphs, nested lists)
    // and objects, attempt to parse the string as JSON.
    if (t.startsWith('[') || t.startsWith('{')) {
      try {
        return JSON.parse(t);
      } catch {
        // may use single quotes
      }
      try {
        return JSON.parse(t.replace(/'/g, '"'));
      } catch {
        // If parsing fails, fall through and return the raw string
      }
    }

    // For primitive types
    if (/^-?\d+(\.\d+)?$/.test(t)) return Number(t);
    if (t === 'true') return true;
    if (t === 'false') return false;
    if (t === 'null') return null;
  }

  return value;
}

export function healTestCase(
  inputJson: string, 
  expectedJson: string, 
  metadata: { parameters: { name: string; type: string }[]; returnType: string }
): { input: Record<string, unknown>; expected: unknown } {
  const rawInput = JSON.parse(inputJson);
  const rawExpected = JSON.parse(expectedJson);
  
  const input: Record<string, unknown> = {};
  for (const p of metadata.parameters) {
    if (p.name in rawInput) {
      input[p.name] = normalizeByJavaType(rawInput[p.name], isNodeRef(metadata, p.name) ? 'int' : p.type);
    }
  }
  
  const expected = normalizeByJavaType(rawExpected, outputType(metadata));
  return { input, expected };
}

/** Type of the value the judge checks: void methods are judged on their first argument. */
export function outputType(metadata: { parameters: { type: string }[]; returnType: string }): string {
  // A returned node of an LCA-style question is judged by its value.
  if (metadata.returnType === 'TreeNode' && metadata.parameters.some((p: any) => isNodeRef(metadata as any, p.name))) return 'int';
  const type = metadata.returnType === 'void' ? metadata.parameters[0]?.type ?? 'void' : metadata.returnType;
  return type.replace(/ArrayList</g, 'List<');
}

/** LCA style: with a TreeNode "root", p and q name a node of that tree by value. */
export function isNodeRef(metadata: { parameters: { name: string; type: string }[] }, name: string): boolean {
  const isTree = (n: string) => metadata.parameters.some((p) => p.name === n && p.type === 'TreeNode');
  return (name === 'p' || name === 'q') && isTree(name) && isTree('root');
}
