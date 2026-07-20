export interface TypeFormatter {
  /** Returns true if this formatter can handle the given type string (e.g. "int[]", "TreeNode") or value */
  canFormat(type: string, value: any): boolean;
  
  /** Formats the value deterministically */
  format(value: any, type: string): string;
}
