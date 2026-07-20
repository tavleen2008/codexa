import { ComparisonResult, TypeComparator } from './Comparator.js';

export class StringComparator implements TypeComparator {
  canCompare(type: string): boolean {
    const t = type.toLowerCase();
    return t === 'string' || t === 'char' || t === 'character';
  }

  compare(expected: string, actual: string): ComparisonResult {
    const normExpected = this.normalize(expected);
    const normActual = this.normalize(actual);

    if (normExpected === normActual) return { passed: true };
    return {
      passed: false,
      reason: `String mismatch.\nExpected: "${normExpected}"\nReceived: "${normActual}"`,
    };
  }

  private normalize(str: string): string {
    return (str || '')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0)
      .join('\n');
  }
}
