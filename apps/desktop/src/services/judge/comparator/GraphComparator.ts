import { ComparisonResult, TypeComparator } from './Comparator.js';

export class GraphComparator implements TypeComparator {
  canCompare(type: string): boolean {
    return type.toLowerCase() === 'graph';
  }

  compare(expected: string, actual: string): ComparisonResult {
    const e = this.parse(expected);
    const a = this.parse(actual);

    if (e === null) return { passed: false, reason: 'Expected graph output is malformed.' };
    if (a === null) return { passed: false, reason: 'Actual graph output is malformed.' };

    if (e.nodes !== a.nodes) {
      return {
        passed: false,
        reason: `Graph node count mismatch.\nExpected: ${e.nodes}\nReceived: ${a.nodes}`,
      };
    }

    if (e.edges.length !== a.edges.length) {
      return {
        passed: false,
        reason: `Graph edge count mismatch.\nExpected: ${e.edges.length}\nReceived: ${a.edges.length}`,
      };
    }

    // Compare each edge (order-sensitive, as the formatter outputs them in order)
    for (let i = 0; i < e.edges.length; i++) {
      const eEdge = e.edges[i].join(' ');
      const aEdge = a.edges[i].join(' ');
      if (eEdge !== aEdge) {
        return {
          passed: false,
          reason: `Graph edge mismatch at index ${i}.\nExpected: ${eEdge}\nReceived: ${aEdge}`,
        };
      }
    }

    return { passed: true };
  }

  /** Parse CP graph format: "V E\nu v [w]\n..." */
  private parse(str: string): { nodes: number; edges: number[][] } | null {
    try {
      const lines = (str || '')
        .replace(/\r\n/g, '\n')
        .split('\n')
        .map(l => l.trim())
        .filter(l => l.length > 0);

      if (lines.length === 0) return null;

      const [V, E] = lines[0].split(/\s+/).map(Number);
      if (isNaN(V) || isNaN(E)) return null;

      const edges: number[][] = [];
      for (let i = 1; i <= E && i < lines.length; i++) {
        edges.push(lines[i].split(/\s+/).map(Number));
      }

      return { nodes: V, edges };
    } catch {
      return null;
    }
  }
}
