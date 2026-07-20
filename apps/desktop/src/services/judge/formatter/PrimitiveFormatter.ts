import { TypeFormatter } from './TypeFormatter.js';

export class PrimitiveFormatter implements TypeFormatter {
  canFormat(type: string, _value: any): boolean {
    const t = type.toLowerCase();
    return (
      t === 'int' || t === 'integer' ||
      t === 'double' || t === 'float' ||
      t === 'long' || t === 'short' || t === 'byte' ||
      t === 'boolean' || t === 'bool' ||
      t === 'char' || t === 'character' ||
      t === 'string'
    );
  }

  format(value: any, _type: string): string {
    if (value === null || value === undefined) {
      throw new Error('PrimitiveFormatter cannot format null or undefined');
    }
    return String(value);
  }
}
