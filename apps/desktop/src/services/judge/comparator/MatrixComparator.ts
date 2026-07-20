import { ComparisonResult, TypeComparator } from './Comparator.js';

export class MatrixComparator implements TypeComparator {
  canCompare(type: string): boolean {
    return type.endsWith('[][]');
  }

  compare(expected: string, actual: string): ComparisonResult {
    const eRows = this.parseRows(expected);
    const aRows = this.parseRows(actual);

    if (eRows.length !== aRows.length) {
      return {
        passed: false,
        reason: `Matrix row count mismatch.\nExpected ${eRows.length} rows, received ${aRows.length}.`,
      };
    }

    for (let r = 0; r < eRows.length; r++) {
      const eRow = eRows[r];
      const aRow = aRows[r];

      if (eRow.length !== aRow.length) {
        return {
          passed: false,
          reason: `Matrix column count mismatch at row ${r}.\nExpected ${eRow.length} columns, received ${aRow.length}.`,
        };
      }

      for (let c = 0; c < eRow.length; c++) {
        const eVal = parseFloat(eRow[c]);
        const aVal = parseFloat(aRow[c]);

        if (!isNaN(eVal) && !isNaN(aVal)) {
          if (Math.abs(eVal - aVal) > 1e-6) {
            return {
              passed: false,
              reason: `Matrix value mismatch at [${r}][${c}].\nExpected: ${eVal}\nReceived: ${aVal}`,
            };
          }
        } else if (eRow[c] !== aRow[c]) {
          return {
            passed: false,
            reason: `Matrix value mismatch at [${r}][${c}].\nExpected: ${eRow[c]}\nReceived: ${aRow[c]}`,
          };
        }
      }
    }

    return { passed: true };
  }

  private parseRows(str: string): string[][] {
    return (str || '')
      .replace(/\r\n/g, '\n')
      .split('\n')
      .map(l => l.trim())
      .filter(l => l.length > 0)
      .map(l => l.split(/\s+/).filter(t => t.length > 0));
  }
}
