import { TypeFormatter } from './TypeFormatter.js';

export class GraphFormatter implements TypeFormatter {
  canFormat(type: string, _value: any): boolean {
    return type.toLowerCase() === 'graph';
  }

  format(value: any, _type: string): string {
    if (!value || typeof value !== 'object') {
      throw new Error('GraphFormatter expected an object value for Graph');
    }
    
    const nodes = value.nodes ?? 0;
    const edges = value.edges ?? [];
    
    if (!Array.isArray(edges)) {
      throw new Error('GraphFormatter expected edges to be an array');
    }
    
    let result = `${nodes} ${edges.length}`;
    
    for (const edge of edges) {
      if (!Array.isArray(edge)) {
         throw new Error('GraphFormatter expected each edge to be an array');
      }
      result += '\n' + edge.map(v => String(v)).join(' ');
    }
    
    return result;
  }
}
