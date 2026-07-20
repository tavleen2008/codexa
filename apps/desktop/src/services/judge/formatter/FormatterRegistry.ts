import { TypeFormatter } from './TypeFormatter.js';
import { PrimitiveFormatter } from './PrimitiveFormatter.js';
import { ArrayFormatter } from './ArrayFormatter.js';
import { MatrixFormatter } from './MatrixFormatter.js';
import { IntervalFormatter } from './IntervalFormatter.js';
import { TreeFormatter } from './TreeFormatter.js';
import { ListFormatter } from './ListFormatter.js';
import { GraphFormatter } from './GraphFormatter.js';

export interface FormatterInput {
  name: string;
  type: string;
  value: any;
  /**
   * Optional semantic kind for 2D structures.
   * When present, overrides type-based dispatch.
   * Values: 'interval' | 'matrix' | 'grid' | 'image' | 'adjacencyMatrix' | 'adjacencyList' | 'graph' | 'custom'
   */
  kind?: string;
  // For graph kind: extra fields from AI
  graph?: any;
  directed?: boolean;
  weighted?: boolean;
  nodes?: number;
  edges?: any[][];
}

/** Map kind → effective type string for formatter dispatch */
function kindToType(input: FormatterInput): string {
  if (!input.kind) return input.type;
  const k = input.kind.toLowerCase();
  switch (k) {
    case 'interval':
    case 'intervals':
      return 'interval';
    case 'matrix':
    case 'grid':
    case 'image':
    case 'adjacencymatrix':
      return input.type.endsWith('[][]') ? input.type : 'int[][]';
    case 'adjacencylist':
      // Adjacency list is typically int[][] – same as matrix format
      return input.type.endsWith('[][]') ? input.type : 'int[][]';
    case 'graph':
      return 'Graph';
    case 'custom':
      return input.type; // fall back to raw type
    default:
      return input.type;
  }
}

class Registry {
  private formatters: TypeFormatter[] = [];

  constructor() {
    // Register defaults in order of specificity (more specific first)
    this.register(new GraphFormatter());
    this.register(new TreeFormatter());
    this.register(new ListFormatter());
    this.register(new IntervalFormatter());
    this.register(new MatrixFormatter());
    this.register(new ArrayFormatter());
    this.register(new PrimitiveFormatter()); // Catches string, char, boolean, and other primitives
  }

  public register(formatter: TypeFormatter) {
    // New formatters take precedence (inserted at the front)
    this.formatters.unshift(formatter);
  }

  public getFormatter(type: string, value: any): TypeFormatter {
    for (const formatter of this.formatters) {
      if (formatter.canFormat(type, value)) {
        return formatter;
      }
    }
    throw new Error(`Unsupported formatter for type '${type}'`);
  }

  public formatOutput(returnType: string, expected: any): string {
    const formatter = this.getFormatter(returnType, expected);
    return formatter.format(expected, returnType);
  }

  public formatInputs(inputs: FormatterInput[]): string {
    if (!inputs || !Array.isArray(inputs)) {
      throw new Error('Invalid inputs array provided to FormatterRegistry');
    }

    const formattedParts: string[] = [];
    for (const input of inputs) {
      // For graph kind, build the expected graph object the GraphFormatter needs
      if (input.kind?.toLowerCase() === 'graph') {
        const graphData = input.graph || {};
        const graphValue = {
          directed: graphData.directed ?? input.directed ?? false,
          weighted: graphData.weighted ?? input.weighted ?? false,
          nodes: graphData.nodes ?? input.nodes ?? 0,
          edges: graphData.edges ?? input.edges ?? (Array.isArray(input.value) ? input.value : []),
        };
        const formatter = this.getFormatter('Graph', graphValue);
        formattedParts.push(formatter.format(graphValue, 'Graph'));
        continue;
      }

      const effectiveType = kindToType(input);
      const formatter = this.getFormatter(effectiveType, input.value);
      formattedParts.push(formatter.format(input.value, effectiveType));
    }

    return formattedParts.join('\n');
  }
}

export const FormatterRegistry = new Registry();


