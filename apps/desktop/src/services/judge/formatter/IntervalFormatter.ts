import { TypeFormatter } from './TypeFormatter.js';

export class IntervalFormatter implements TypeFormatter {
  canFormat(type: string, _value: any): boolean {
    const t = type.toLowerCase();
    // Only trigger when explicitly dispatched by kind='interval'.
    // Do NOT auto-detect from int[][] values — that caused false positives on 2-column matrices.
    return t === 'interval' || t === 'intervals';
  }

  format(value: any, _type: string): string {
    if (!Array.isArray(value)) {
      throw new Error('IntervalFormatter expected an array value');
    }

    const count = value.length;
    if (count === 0) {
      return '0';
    }

    let result = `${count}`;
    for (const interval of value) {
      if (!Array.isArray(interval) || interval.length < 2) {
        throw new Error('IntervalFormatter expected each interval to be an array of at least length 2');
      }
      result += `\n${interval[0]} ${interval[1]}`;
    }
    return result;
  }
}

