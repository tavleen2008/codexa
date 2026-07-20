import { TypeFormatter } from './TypeFormatter.js';

export class TreeFormatter implements TypeFormatter {
  canFormat(type: string, _value: any): boolean {
    const t = type.toLowerCase();
    return t === 'treenode' || t === 'tree';
  }

  format(value: any, _type: string): string {
    if (!Array.isArray(value)) {
      throw new Error('TreeFormatter expected an array value for TreeNode');
    }
    
    if (value.length === 0) {
      return '';
    }
    
    // Replace nulls with -1, keep level order
    const elements = value.map(v => (v === null || v === 'null' ? '-1' : String(v))).join(' ');
    return elements;
  }
}
