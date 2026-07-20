import { ComparisonResult, TypeComparator } from './Comparator.js';

export class TreeComparator implements TypeComparator {
  canCompare(type: string): boolean {
    const t = type.toLowerCase();
    return t === 'treenode' || t === 'tree';
  }

  compare(expected: string, actual: string): ComparisonResult {
    const eTokens = this.normalize(expected);
    const aTokens = this.normalize(actual);

    if (eTokens.length !== aTokens.length) {
      return {
        passed: false,
        reason: `Tree node count mismatch.\nExpected ${eTokens.length} nodes, received ${aTokens.length}.`,
      };
    }

    for (let i = 0; i < eTokens.length; i++) {
      if (eTokens[i] !== aTokens[i]) {
        return {
          passed: false,
          reason: `Tree differs at level-order index ${i}.\nExpected: ${eTokens[i]}\nReceived: ${aTokens[i]}`,
        };
      }
    }

    return { passed: true };
  }

  /** Splits into tokens and normalizes null representations to '-1' */
  private normalize(str: string): string[] {
    return (str || '')
      .replace(/\r\n/g, '\n')
      .trim()
      .split(/\s+/)
      .filter(t => t.length > 0)
      .map(t => (t === 'null' || t === 'None' ? '-1' : t));
  }
}
