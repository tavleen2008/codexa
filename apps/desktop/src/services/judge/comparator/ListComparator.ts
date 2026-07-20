import { ComparisonResult, TypeComparator } from './Comparator.js';

export class ListComparator implements TypeComparator {
  canCompare(type: string): boolean {
    const t = type.toLowerCase();
    return t === 'listnode' || t === 'list' || t === 'linkedlist';
  }

  compare(expected: string, actual: string): ComparisonResult {
    const eLines = this.parseLines(expected);
    const aLines = this.parseLines(actual);

    // Expected format from formatter: "N\nv1 v2 v3"
    // Both lines normalized to token arrays
    const eTokens = eLines.join(' ').split(/\s+/).filter(t => t.length > 0);
    const aTokens = aLines.join(' ').split(/\s+/).filter(t => t.length > 0);

    if (eTokens.length !== aTokens.length) {
      return {
        passed: false,
        reason: `Linked list length mismatch.\nExpected ${eTokens.length} tokens, received ${aTokens.length}.`,
      };
    }

    for (let i = 0; i < eTokens.length; i++) {
      if (eTokens[i] !== aTokens[i]) {
        return {
          passed: false,
          reason: `Linked list differs at token ${i}.\nExpected: ${eTokens[i]}\nReceived: ${aTokens[i]}`,
        };
      }
    }

    return { passed: true };
  }

  private parseLines(str: string): string[] {
    return (str || '')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0);
  }
}
