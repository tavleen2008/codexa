import { ComparisonResult, TypeComparator } from './Comparator.js';

export class IntegerComparator implements TypeComparator {
  canCompare(type: string): boolean {
    const t = type.toLowerCase();
    return t === 'int' || t === 'integer' || t === 'long' || t === 'short' || t === 'byte';
  }

  compare(expected: string, actual: string): ComparisonResult {
    const e = parseInt(expected.trim(), 10);
    const a = parseInt(actual.trim(), 10);

    if (isNaN(e) || isNaN(a)) {
      return {
        passed: false,
        reason: `Failed to parse integers.\nExpected: "${expected.trim()}"\nReceived: "${actual.trim()}"`,
      };
    }

    if (e === a) return { passed: true };
    return {
      passed: false,
      reason: `Integer mismatch.\nExpected: ${e}\nReceived: ${a}`,
    };
  }
}
