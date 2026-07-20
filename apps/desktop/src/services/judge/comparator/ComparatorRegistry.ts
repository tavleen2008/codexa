import { TypeComparator } from './Comparator.js';
import { FloatingPointComparator } from './FloatingPointComparator.js';
import { IntegerComparator } from './IntegerComparator.js';
import { BooleanComparator } from './BooleanComparator.js';
import { StringComparator } from './StringComparator.js';
import { ArrayComparator } from './ArrayComparator.js';
import { MatrixComparator } from './MatrixComparator.js';
import { TreeComparator } from './TreeComparator.js';
import { ListComparator } from './ListComparator.js';
import { GraphComparator } from './GraphComparator.js';
import { UnknownComparator } from './UnknownComparator.js';

class Registry {
  private comparators: TypeComparator[] = [];

  constructor() {
    // Register defaults
    this.register(new GraphComparator());
    this.register(new TreeComparator());
    this.register(new ListComparator());
    this.register(new MatrixComparator());
    this.register(new ArrayComparator());
    this.register(new FloatingPointComparator());
    this.register(new IntegerComparator());
    this.register(new BooleanComparator());
    this.register(new StringComparator());
  }

  public register(comparator: TypeComparator) {
    this.comparators.unshift(comparator);
  }

  public getComparator(type: string): TypeComparator | null {
    for (const comparator of this.comparators) {
      if (comparator.canCompare(type)) {
        return comparator;
      }
    }
    return null;
  }
}

export const ComparatorRegistry = new Registry();
