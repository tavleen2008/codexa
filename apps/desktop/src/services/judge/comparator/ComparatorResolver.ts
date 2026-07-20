import { ComparatorRegistry } from './ComparatorRegistry.js';
import { UnknownComparator } from './UnknownComparator.js';
import { ComparisonResult, TypeComparator } from './Comparator.js';

export class ComparatorResolver {
  public static resolveAndCompare(metadataReturnType: string | undefined, expectedOutput: string, actualOutput: string): ComparisonResult {
    let type = metadataReturnType;
    
    if (!type || type.toLowerCase() === 'void') {
      type = this.inferType(expectedOutput);
    }
    
    let comparator: TypeComparator | null = null;
    if (type) {
      comparator = ComparatorRegistry.getComparator(type);
    }
    
    if (!comparator) {
      comparator = new UnknownComparator();
    }
    
    return comparator.compare(expectedOutput, actualOutput);
  }

  private static inferType(output: string): string {
    const trimmed = output.trim();
    if (!trimmed) return 'string';

    // Boolean
    const lower = trimmed.toLowerCase();
    if (lower === 'true' || lower === 'false') return 'boolean';

    // Matrix (heuristic: multiple lines of multiple numbers)
    const lines = trimmed.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length > 1) {
      const allNumbers = lines.every(line => line.split(/\s+/).every(token => !isNaN(Number(token))));
      if (allNumbers) return 'int[][]'; // matrix
    }

    // Array (heuristic: space separated numbers on one or multiple lines, but just numbers)
    const tokens = trimmed.split(/\s+/);
    if (tokens.length > 1) {
      const allNumbers = tokens.every(token => !isNaN(Number(token)));
      if (allNumbers) return 'int[]';
    }

    // Single Integer
    if (/^-?\d+$/.test(trimmed)) return 'int';

    // Single Float
    if (/^-?\d*\.\d+$/.test(trimmed) || /^-?\d+e[-+]?\d+$/i.test(trimmed)) return 'double';

    // String default
    return 'string';
  }
}
