import { TypeFormatter } from './TypeFormatter.js';

export class ArrayFormatter implements TypeFormatter {
  canFormat(type: string, _value: any): boolean {
    return type.endsWith('[]') && !type.endsWith('[][]');
  }

  format(value: any, _type: string): string {
    if (!Array.isArray(value)) {
      throw new Error('ArrayFormatter expected an array value');
    }
    
    const length = value.length;
    if (length === 0) {
      return '0';
    }
    
    const elements = value.map(v => String(v)).join(' ');
    return `${length}\n${elements}`;
  }
}
