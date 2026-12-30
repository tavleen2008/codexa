import { isNodeRef } from './TypeNormalizer.js';
/**
 * TypeSerializer.ts — Converts structured JSON test case values to Java
 * literal code strings for embedding in Runner.java.
 *
 * Examples:
 *   serializeValue([1,2,3], 'int[]')      → 'new int[]{1,2,3}'
 *   serializeValue(2.5, 'double')          → '2.5'
 *   serializeValue('hello', 'String')      → '"hello"'
 *   serializeValue([1,2], 'List<Integer>') → 'Arrays.asList(1,2)'
 *   serializeValue([1,null,2], 'TreeNode') → 'TreeBuilder.build(new Integer[]{1,null,2})'
 *
 * This module is main-process only. Do not import from the renderer.
 */

import type { ProblemParameter } from '../../parser/types.js';

// ---------------------------------------------------------------------------
// Public API
// ---------------------------------------------------------------------------

export function normalizeJavaTypeName(type: string): string {
  const t = type.trim();
  // lowercase 'string' → 'String'
  if (t === 'string') return 'String';
  if (t === 'string[]') return 'String[]';
  if (t === 'string[][]') return 'String[][]';
  // Fix <string> inside generic types like List<string>
  return t.replace(/<string>/gi, '<String>').replace(/<string,/gi, '<String,').replace(/,string>/gi, ',String>');
}

/**
 * Serialize a single JSON value to a Java literal for the given Java type.
 * Returns a valid Java expression string.
 * Throws if the value cannot be mapped to the given type.
 */
export function serializeValue(value: unknown, javaType: string): string {
  const type = normalizeJavaTypeName(javaType).replace(/ArrayList</g, 'List<');

  // Null
  if (value === null || value === undefined) return 'null';

  // Primitive and boxed types
  if (type === 'int' || type === 'Integer') return String(Math.trunc(Number(value)));
  if (type === 'long' || type === 'Long') return typeof value === 'string' && /^-?\d+$/.test(value) ? `${value}L` : `${Math.trunc(Number(value))}L`;
  if (type === 'double' || type === 'Double') return formatDouble(value);
  if (type === 'float' || type === 'Float') return `${Number(value)}f`;
  if (type === 'boolean' || type === 'Boolean') return value ? 'true' : 'false';
  if (type === 'char' || type === 'Character') {
    const s = String(value);
    return `'${escapeJavaChar(s[0] ?? ' ')}'`;
  }
  if (type === 'String') {
    return `"${escapeJavaString(String(value))}"`;
  }

  // 1D primitive arrays
  if (type === 'int[]') return `new int[]{${arrayItems(value, 'int')}}`;
  if (type === 'long[]') return `new long[]{${arrayItems(value, 'long')}}`;
  if (type === 'double[]') return `new double[]{${arrayItems(value, 'double')}}`;
  if (type === 'boolean[]') return `new boolean[]{${arrayItems(value, 'boolean')}}`;
  if (type === 'char[]') return `new char[]{${arrayItems(value, 'char')}}`;
  if (type === 'String[]') return `new String[]{${arrayItems(value, 'String')}}`;

  // 2D arrays
  if (type === 'int[][]') return serialize2DArray(value, 'int');
  if (type === 'char[][]') return serialize2DArray(value, 'char');
  if (type === 'String[][]') return serialize2DArray(value, 'String');

  // List<T> — supports flat and nested (List<List<X>>)
  if (type.startsWith('List<')) {
    const inner = type.slice(5, -1).trim(); // e.g. 'Integer', 'String', 'List<String>'
    return serializeList(value, inner);
  }

  // TreeNode
  if (type === 'TreeNode') {
    return `TreeBuilder.build(${serializeIntegerArray(value)})`;
  }

  // ListNode
  if (type === 'ListNode') {
    return `ListBuilder.build(new int[]{${arrayItems(value, 'int')}})`;
  }

  // ListNode[] (merge k sorted lists)
  if (type === 'ListNode[]' && Array.isArray(value)) {
    return `new ListNode[]{${value.map((list) => serializeValue(list, 'ListNode')).join(', ')}}`;
  }

  // Fallback — stringify as Java string literal (will likely cause a compile error
  // but at least makes the issue visible to the user)
  return `"${escapeJavaString(JSON.stringify(value))}"`;
}

/**
 * Serialize a JS array into a Java List expression, supporting nested generics.
 * e.g. serializeList([["a","b"],["c"]], 'List<String>') →
 *   new java.util.ArrayList<>(java.util.Arrays.asList(new java.util.ArrayList<>(java.util.Arrays.asList("a","b")), ...))
 */
function serializeList(value: unknown, innerType: string): string {
  if (!Array.isArray(value)) return 'new java.util.ArrayList<>()';
  const primitiveMap: Record<string, string> = {
    Integer: 'int', Long: 'long', Double: 'double',
    Boolean: 'boolean', Character: 'char', String: 'String',
  };
  const primType = primitiveMap[innerType];
  if (primType) {
    // Flat list: List<Integer>, List<String>, etc.
    const items = value.map((item) => serializeValue(item, primType));
    return `new java.util.ArrayList<>(java.util.Arrays.asList(${items.join(', ')}))` ;
  }
  if (innerType.startsWith('List<')) {
    // Nested list: List<List<X>>
    const items = value.map((row) => serializeList(row, innerType.slice(5, -1).trim()));
    return `new java.util.ArrayList<>(java.util.Arrays.asList(${items.join(', ')}))` ;
  }
  // Unknown inner type — serialize each element generically
  const items = value.map((item) => serializeValue(item, innerType));
  return `new java.util.ArrayList<>(java.util.Arrays.asList(${items.join(', ')}))`;
}

/**
 * Serialize a full parameter list to Java variable declarations.
 * Returns an array of declaration lines, e.g.:
 *   ['int[] nums1 = new int[]{1,2};', 'int[] nums2 = new int[]{3,4};']
 */
export function serializeParameters(
  params: ProblemParameter[],
  inputMap: Record<string, unknown>,
): string[] {
  return params.map((p) => {
    const value = inputMap[p.name];
    const type = normalizeJavaTypeName(p.type);
    const literal = isNodeRef({ parameters: params }, p.name)
      ? `codexaFind(root, ${Number(value)})`
      : serializeValue(value, type);
    return `        ${type} ${p.name} = ${literal};`;
  });
}

// ---------------------------------------------------------------------------
// Internal helpers
// ---------------------------------------------------------------------------

function formatDouble(value: unknown): string {
  const n = Number(value);
  // Ensure Java parses it as a double literal (needs decimal point)
  return Number.isInteger(n) ? `${n}.0` : String(n);
}

function escapeJavaString(s: string): string {
  return s
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, '\\n')
    .replace(/\r/g, '\\r')
    .replace(/\t/g, '\\t');
}

function escapeJavaChar(c: string): string {
  if (c === "'") return "\\'";
  if (c === '\\') return '\\\\';
  return c;
}

function arrayItems(value: unknown, elementType: string): string {
  if (!Array.isArray(value)) return '';
  return value.map((item) => serializeValue(item, elementType)).join(', ');
}

function serialize2DArray(value: unknown, elementType: string): string {
  if (!Array.isArray(value)) return `new ${elementType}[][]{}`;
  const rows = value.map((row) => {
    if (!Array.isArray(row)) return `{}`;
    return `{${row.map((item) => serializeValue(item, elementType)).join(', ')}}`;
  });
  return `new ${elementType}[][]{${rows.join(', ')}}`;
}

/** Serialize an array that may contain nulls as Integer[] for TreeBuilder. */
function serializeIntegerArray(value: unknown): string {
  if (!Array.isArray(value)) return 'new Integer[]{}';
  const items = value.map((v) => (v === null ? 'null' : String(Math.trunc(Number(v)))));
  return `new Integer[]{${items.join(', ')}}`;
}

/**
 * Collect all Java type strings from parameters AND the return type that
 * require builder classes (TreeNode, ListNode, etc.).
 *
 * The return type must be included because Runner.java calls e.g.
 * TreeBuilder.serialize(result) when returnType === 'TreeNode', so
 * TreeBuilder.java must be compiled even if no parameter uses TreeNode.
 */
export function collectBuilderTypes(
  params: ProblemParameter[],
  returnType?: string,
): Set<string> {
  const builders = new Set(['TreeNode', 'ListNode']);
  const needed = new Set<string>();

  // Check parameters
  for (const p of params) {
    const base = p.type.replace(/\[\]/g, '').replace(/<.*>/, '').trim();
    if (builders.has(base)) needed.add(base);
  }

  // Check return type too — e.g. TreeNode sortedArrayToBST(int[] nums)
  if (returnType) {
    const base = returnType.replace(/\[\]/g, '').replace(/<.*>/, '').trim();
    if (builders.has(base)) needed.add(base);
  }

  return needed;
}
