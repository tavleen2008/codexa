import { ComparisonResult, TypeComparator } from './Comparator.js';

export class ArrayComparator implements TypeComparator {
  canCompare(type: string): boolean {
    return type.endsWith('[]') && !type.endsWith('[][]');
  }

  compare(expected: string, actual: string): ComparisonResult {
    const eTokens = this.tokenize(expected);
    const aTokens = this.tokenize(actual);

    if (eTokens.length !== aTokens.length) {
      return {
        passed: false,
        reason: `Array length mismatch.\nExpected ${eTokens.length} elements, received ${aTokens.length}.`,
      };
    }

    for (let i = 0; i < eTokens.length; i++) {
      if (eTokens[i] !== aTokens[i]) {
        // Attempt numeric float comparison as well
        const eNum = parseFloat(eTokens[i]);
        const aNum = parseFloat(aTokens[i]);
        if (!isNaN(eNum) && !isNaN(aNum) && Math.abs(eNum - aNum) <= 1e-6) continue;

        return {
          passed: false,
          reason: `Array differs at index ${i}.\nExpected: ${eTokens[i]}\nReceived: ${aTokens[i]}`,
        };
      }
    }

    return { passed: true };
  }

  private tokenize(str: string): string[] {
    return (str || '').replace(/\r\n/g, '\n').trim().split(/\s+/).filter(t => t.length > 0);
  }
}
