import { ComparisonResult, TypeComparator } from './Comparator.js';

export class BooleanComparator implements TypeComparator {
  canCompare(type: string): boolean {
    const t = type.toLowerCase();
    return t === 'boolean' || t === 'bool';
  }

  compare(expected: string, actual: string): ComparisonResult {
    const e = expected.trim().toLowerCase();
    const a = actual.trim().toLowerCase();

    if (e !== 'true' && e !== 'false') {
      return { passed: false, reason: `Invalid boolean expected value: "${expected.trim()}"` };
    }
    if (a !== 'true' && a !== 'false') {
      return { passed: false, reason: `Invalid boolean actual value: "${actual.trim()}"` };
    }

    if (e === a) return { passed: true };
    return {
      passed: false,
      reason: `Boolean mismatch.\nExpected: ${e}\nReceived: ${a}`,
    };
  }
}
