import { ComparisonResult, TypeComparator } from './Comparator.js';

const EPSILON = 1e-6;

export class FloatingPointComparator implements TypeComparator {
  canCompare(type: string): boolean {
    const t = type.toLowerCase();
    return t === 'double' || t === 'float' || t === 'number';
  }

  compare(expected: string, actual: string): ComparisonResult {
    const e = parseFloat(expected.trim());
    const a = parseFloat(actual.trim());

    if (isNaN(e) || isNaN(a)) {
      return {
        passed: false,
        reason: `Failed to parse floating-point numbers.\nExpected: "${expected.trim()}"\nReceived: "${actual.trim()}"`,
      };
    }

    const diff = Math.abs(e - a);
    if (diff <= EPSILON) return { passed: true };
    
    return {
      passed: false,
      reason: `Floating-point mismatch (tolerance: ${EPSILON}).\nExpected: ${e}\nReceived: ${a}\nDifference: ${diff.toExponential()} exceeds tolerance.`,
    };
  }
}
