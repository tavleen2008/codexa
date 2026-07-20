import { TypeFormatter } from './TypeFormatter.js';

export class MatrixFormatter implements TypeFormatter {
  canFormat(type: string, value: any): boolean {
    return type.endsWith('[][]') && Array.isArray(value);
  }

  format(value: any, _type: string): string {
    if (!Array.isArray(value)) {
      throw new Error('MatrixFormatter expected an array value');
    }
    
    const rows = value.length;
    if (rows === 0) {
      return '0 0';
    }
    
    // We assume it's a valid 2D array.
    const cols = Array.isArray(value[0]) ? value[0].length : 0;
    
    let result = `${rows} ${cols}`;
    for (const row of value) {
      if (!Array.isArray(row)) {
         throw new Error('MatrixFormatter expected all rows to be arrays');
      }
      if (row.length > 0) {
        result += '\n' + row.map(v => String(v)).join(' ');
      } else {
        result += '\n';
      }
    }
    return result;
  }
}
