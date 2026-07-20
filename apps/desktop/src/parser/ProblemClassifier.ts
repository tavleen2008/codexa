/**
 * ProblemClassifier.ts
 *
 * Scans the cleaned problem text to detect the primary data structure
 * or algorithm domain. This allows PromptBuilder to include only the
 * relevant formatting instructions, saving tokens and improving reliability.
 */

export type ProblemType =
  | 'GRAPH'
  | 'TREE'
  | 'ARRAY'
  | 'STRING'
  | 'DP'
  | 'GREEDY'
  | 'LINKED_LIST'
  | 'MATRIX'
  | 'GRID'
  | 'UNKNOWN';

const KEYWORD_MAP: Record<ProblemType, RegExp[]> = {
  GRAPH: [/\b(graph|vertex|vertices|edge|edges|adjacency list|adjacency matrix|directed|undirected|acyclic|dag)\b/i],
  TREE: [/\b(tree|binary tree|n-ary tree|bst|root|leaf|leaves|subtree)\b/i],
  LINKED_LIST: [/\b(linked list|list node|head node|singly-linked|doubly-linked)\b/i],
  MATRIX: [/\b(matrix|matrices|rows and columns)\b/i],
  GRID: [/\b(grid|cells?|board)\b/i],
  DP: [/\b(dynamic programming|memoization|tabulation)\b/i],
  GREEDY: [/\b(greedy)\b/i],
  ARRAY: [/\b(array|arrays|subarray|subarrays)\b/i],
  STRING: [/\b(string|strings|substring|substrings)\b/i],
  UNKNOWN: [],
};

// Priority of detection (first match wins)
const PRIORITY: ProblemType[] = [
  'GRAPH',
  'TREE',
  'LINKED_LIST',
  'MATRIX',
  'GRID',
  'DP',
  'GREEDY',
  'ARRAY',
  'STRING',
];

export function classifyProblemType(text: string): ProblemType {
  for (const type of PRIORITY) {
    const regexes = KEYWORD_MAP[type];
    if (regexes.some((re) => re.test(text))) {
      return type;
    }
  }
  return 'UNKNOWN';
}
