import { TypeFormatter } from './TypeFormatter.js';

export class ListFormatter implements TypeFormatter {
  canFormat(type: string, _value: any): boolean {
    const t = type.toLowerCase();
    return t === 'listnode' || t === 'list' || t === 'linkedlist';
  }

  format(value: any, _type: string): string {
    if (!Array.isArray(value)) {
      throw new Error('ListFormatter expected an array value for ListNode');
    }
    
    const length = value.length;
    if (length === 0) {
      return '0';
    }
    
    const elements = value.map(v => String(v)).join(' ');
    return `${length}\n${elements}`;
  }
}
