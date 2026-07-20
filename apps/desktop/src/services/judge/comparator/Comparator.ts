export interface ComparisonResult {
  passed: boolean;
  reason?: string;
}

export interface TypeComparator {
  /** Returns true if this comparator can handle the given type string */
  canCompare(expectedType: string): boolean;
  
  /** Deserializes and compares expected output against actual output semantically */
  compare(expected: string, actual: string): ComparisonResult;
}
