import { ComparisonResult, TypeComparator } from './Comparator.js';

export class UnknownComparator implements TypeComparator {
  canCompare(_type: string): boolean {
    return true; // Catch all
  }

  compare(expected: string, actual: string): ComparisonResult {
    const normExpected = this.normalize(expected);
    const normActual = this.normalize(actual);
    
    if (normExpected === normActual) {
      return { passed: true };
    }
    
    return { 
      passed: false, 
      reason: `Exact match failed.\nExpected:\n${expected}\nReceived:\n${actual}` 
    };
  }

  private normalize(str: string): string {
    return (str || '').replace(/\r\n/g, '\n').trim();
  }
}
