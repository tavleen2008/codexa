import { normalizeByJavaType, outputType, isNodeRef } from '../services/judge/TypeNormalizer.js';
import type { ProblemMetadata } from './types.js';

/** True only if the value really has the shape of the Java type. */
export function matchesType(value: unknown, type: string): boolean {
  if (value === undefined) return false;
  if (type.endsWith('[]')) {
    return Array.isArray(value) && value.every((v) => matchesType(v, type.slice(0, -2)));
  }
  const list = /^(?:Array)?List<(.+)>$/.exec(type);
  if (list) return Array.isArray(value) && value.every((v) => matchesType(v, list[1].trim()));
  if (type === 'TreeNode' || type === 'ListNode') return Array.isArray(value);
  if (/^(long|Long)$/.test(type) && typeof value === 'string') return /^-?\d+$/.test(value);
  if (/^(int|long|short|byte|Integer|Long)$/.test(type)) return Number.isInteger(value);
  if (/^(double|float|Double|Float)$/.test(type)) return typeof value === 'number';
  if (/^(boolean|Boolean)$/.test(type)) return typeof value === 'boolean';
  if (/^(char|String|Character)$/.test(type)) return typeof value === 'string';
  return false;
}

/** Deterministic "a = 1, b = [2]" parsing. Returns undefined when unsure. */
export function structureExample(input: string, output: string, metadata: ProblemMetadata) {
  const text = input.split('\n').map((l) => l.trim()).join(' ');
  const names = metadata.parameters.map((p) => p.name).join('|');
  if (!names) return undefined;
  const hits = [...text.matchAll(new RegExp(`(?:^|[,\\s])(${names})\\s*=\\s*`, 'g'))];

  const convert = (raw: string, type: string) => {
    const value = raw.trim();
    // A bare word is not a valid Java string literal here; let the AI decide.
    if (type === 'String' && !/^".*"$/.test(value)) return undefined;
    const result = normalizeByJavaType(value, type);
    return matchesType(result, type) ? result : undefined;
  };

  const inputs: Record<string, unknown> = {};
  for (const param of metadata.parameters) {
    const i = hits.findIndex((h) => h[1] === param.name);
    if (i === -1) return undefined;
    const raw = text.slice(hits[i].index! + hits[i][0].length, hits[i + 1]?.index ?? text.length);
    inputs[param.name] = convert(raw.replace(/[,\s]+$/, ''), isNodeRef(metadata, param.name) ? 'int' : param.type);
    if (inputs[param.name] === undefined) return undefined;
  }
  // In-place problems print "2, nums = [1,2,_]". The judge only checks the
  // returned value, so keep the number before the comma.
  const type = outputType(metadata);
  // void methods often print "nums = [...]"
  const shown = output.replace(new RegExp(`^\\s*${metadata.parameters[0]?.name}\\s*=\\s*`), '');
  const inPlace = metadata.returnType === 'int' ? /^\s*(-?\d+)\s*,\s*[A-Za-z_]\w*\s*=\s*\[/.exec(output) : null;
  const expected = convert(inPlace ? inPlace[1] : shown, type);
  return expected === undefined ? undefined : { input: inputs, expected };
}
