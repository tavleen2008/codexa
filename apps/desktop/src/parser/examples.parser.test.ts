/**
 * examples.parser.test.ts
 *
 * Regression tests for the two-phase Input/Output extraction algorithm
 * implemented in extractExamples (RegexParser.ts).
 *
 * Run with:
 *   node --test src/parser/examples.parser.test.ts
 * or via tsx (for TS-native execution):
 *   npx tsx --test src/parser/examples.parser.test.ts
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { extractExamples } from './RegexParser.js';

// ── Helpers ──────────────────────────────────────────────────────────────────

/** Assert the number of extracted examples. */
function assertCount(text: string, n: number, label = '') {
  const ex = extractExamples(text);
  assert.equal(ex.length, n, `${label}: expected ${n} example(s), got ${ex.length}`);
  return ex;
}

// ─────────────────────────────────────────────────────────────────────────────
// 1. Single example
// ─────────────────────────────────────────────────────────────────────────────
test('Single example – block format', () => {
  const text = `
Input:
[1, 2, 3]

Output:
6
`.trim();

  const ex = assertCount(text, 1, 'single block');
  assert.equal(ex[0].input, '[1, 2, 3]');
  assert.equal(ex[0].output, '6');
  assert.equal(ex[0].explanation, '');
});

// ─────────────────────────────────────────────────────────────────────────────
// 2. Multiple examples with labels (Example 1 / 2 / 3)
// ─────────────────────────────────────────────────────────────────────────────
test('Multiple examples with Example N: labels', () => {
  const text = `
Example 1:
Input:
nums = [2, 7, 11, 15], target = 9

Output:
[0, 1]

Explanation:
nums[0] + nums[1] = 9

Example 2:
Input:
nums = [3, 2, 4], target = 6

Output:
[1, 2]

Example 3:
Input:
nums = [3, 3], target = 6

Output:
[0, 1]
`.trim();

  const ex = assertCount(text, 3, 'labeled examples');
  assert.equal(ex[0].input, 'nums = [2, 7, 11, 15], target = 9');
  assert.equal(ex[0].output, '[0, 1]');
  assert.ok(ex[0].explanation.includes('nums[0]'), 'explanation captured');

  assert.equal(ex[1].input, 'nums = [3, 2, 4], target = 6');
  assert.equal(ex[1].output, '[1, 2]');

  assert.equal(ex[2].input, 'nums = [3, 3], target = 6');
  assert.equal(ex[2].output, '[0, 1]');
});

// ─────────────────────────────────────────────────────────────────────────────
// 3. Multiple examples without labels (bare Input / Output blocks)
// ─────────────────────────────────────────────────────────────────────────────
test('Multiple examples without labels', () => {
  const text = `
Input:
5 3

Output:
8

Input:
10 20

Output:
30

Input:
0 0

Output:
0
`.trim();

  const ex = assertCount(text, 3, 'unlabeled examples');
  assert.equal(ex[0].input, '5 3');
  assert.equal(ex[0].output, '8');
  assert.equal(ex[1].input, '10 20');
  assert.equal(ex[1].output, '30');
  assert.equal(ex[2].input, '0 0');
  assert.equal(ex[2].output, '0');
});

// ─────────────────────────────────────────────────────────────────────────────
// 4. Sample Input / Sample Output format
// ─────────────────────────────────────────────────────────────────────────────
test('Sample Input / Sample Output format', () => {
  const text = `
Sample Input:
3
1 2 3

Sample Output:
6

Sample Input:
4
4 3 2 1

Sample Output:
10
`.trim();

  const ex = assertCount(text, 2, 'sample format');
  assert.equal(ex[0].input, '3\n1 2 3');
  assert.equal(ex[0].output, '6');
  assert.equal(ex[1].input, '4\n4 3 2 1');
  assert.equal(ex[1].output, '10');
});

// ─────────────────────────────────────────────────────────────────────────────
// 5. Input without a colon (bare "Input" on its own line)
// ─────────────────────────────────────────────────────────────────────────────
test('Input / Output without trailing colon', () => {
  const text = `
Input
7

Output
49
`.trim();

  const ex = assertCount(text, 1, 'no colon');
  assert.equal(ex[0].input, '7');
  assert.equal(ex[0].output, '49');
});

// ─────────────────────────────────────────────────────────────────────────────
// 6. Inline values ("Input: 42\nOutput: 24")
// ─────────────────────────────────────────────────────────────────────────────
test('Inline values on heading line', () => {
  const text = `
Input: 42
Output: 24
`.trim();

  const ex = assertCount(text, 1, 'inline');
  assert.equal(ex[0].input, '42');
  assert.equal(ex[0].output, '24');
});

// ─────────────────────────────────────────────────────────────────────────────
// 7. Explanation block ignored in output, captured separately
// ─────────────────────────────────────────────────────────────────────────────
test('Explanation is excluded from output value and stored separately', () => {
  const text = `
Input:
[1, 2, 3]

Output:
6

Explanation:
Sum of all elements is 6.
`.trim();

  const ex = assertCount(text, 1, 'explanation');
  assert.equal(ex[0].output, '6', 'output must not include explanation');
  assert.ok(ex[0].explanation.includes('Sum of all elements'), 'explanation captured');
});

// ─────────────────────────────────────────────────────────────────────────────
// 8. Single-number examples must NOT be discarded
// ─────────────────────────────────────────────────────────────────────────────
test('Single-integer examples are kept (not treated as noise)', () => {
  const text = `
Input:
1

Output:
1
`.trim();

  const ex = assertCount(text, 1, 'single int');
  assert.equal(ex[0].input, '1');
  assert.equal(ex[0].output, '1');
});

test('Zero inputs are kept', () => {
  const ex = assertCount('Input:\n0\n\nOutput:\n0', 1, 'zero');
  assert.equal(ex[0].input, '0');
  assert.equal(ex[0].output, '0');
});

// ─────────────────────────────────────────────────────────────────────────────
// 9. Empty arrays
// ─────────────────────────────────────────────────────────────────────────────
test('Empty array input/output', () => {
  const text = `
Input:
[]

Output:
[]
`.trim();

  const ex = assertCount(text, 1, 'empty array');
  assert.equal(ex[0].input, '[]');
  assert.equal(ex[0].output, '[]');
});

// ─────────────────────────────────────────────────────────────────────────────
// 10. Matrix input
// ─────────────────────────────────────────────────────────────────────────────
test('Matrix input is preserved verbatim', () => {
  const text = `
Input:
[[1,2],[3,4]]

Output:
[[4,3],[2,1]]
`.trim();

  const ex = assertCount(text, 1, 'matrix');
  assert.equal(ex[0].input, '[[1,2],[3,4]]');
  assert.equal(ex[0].output, '[[4,3],[2,1]]');
});

// ─────────────────────────────────────────────────────────────────────────────
// 11. Tree / null nodes (LeetCode binary tree serialisation)
// ─────────────────────────────────────────────────────────────────────────────
test('Tree serialisation with nulls is preserved', () => {
  const text = `
Input:
[3,9,20,null,null,15,7]

Output:
[[15,7],[9,20],[3]]
`.trim();

  const ex = assertCount(text, 1, 'tree');
  assert.equal(ex[0].input, '[3,9,20,null,null,15,7]');
  assert.equal(ex[0].output, '[[15,7],[9,20],[3]]');
});

// ─────────────────────────────────────────────────────────────────────────────
// 12. Linked list input
// ─────────────────────────────────────────────────────────────────────────────
test('Linked list input is preserved', () => {
  const text = `
Input:
[2,4,3]

Output:
[7,0,8]
`.trim();

  const ex = assertCount(text, 1, 'linked list');
  assert.equal(ex[0].input, '[2,4,3]');
  assert.equal(ex[0].output, '[7,0,8]');
});

// ─────────────────────────────────────────────────────────────────────────────
// 13. Constraints section terminates the output value (not scanning entirely)
// ─────────────────────────────────────────────────────────────────────────────
test('Output value stops at Constraints heading', () => {
  const text = `
Input:
5

Output:
25

Constraints:
1 <= n <= 1000
`.trim();

  const ex = assertCount(text, 1, 'constraints boundary');
  assert.equal(ex[0].output, '25', 'output must not include constraints text');
});

test('Multiple examples before Constraints are all captured', () => {
  const text = `
Input:
2

Output:
4

Input:
3

Output:
9

Constraints:
1 <= n <= 100
`.trim();

  const ex = assertCount(text, 2, 'multi before constraints');
  assert.equal(ex[0].output, '4');
  assert.equal(ex[1].output, '9');
});

// ─────────────────────────────────────────────────────────────────────────────
// 14. Follow up / Note / Hint headings terminate output value
// ─────────────────────────────────────────────────────────────────────────────
test('Follow up heading terminates output value', () => {
  const text = `
Input:
[1,2,3]

Output:
6

Follow up:
Can you solve this in O(1) space?
`.trim();

  const ex = assertCount(text, 1, 'follow up');
  assert.equal(ex[0].output, '6');
});

test('Note heading terminates output value', () => {
  const text = `
Input:
abc

Output:
3

Note:
The string is guaranteed to be lowercase.
`.trim();

  const ex = assertCount(text, 1, 'note');
  assert.equal(ex[0].output, '3');
});

// ─────────────────────────────────────────────────────────────────────────────
// 15. "Input" in prose is NOT matched
// ─────────────────────────────────────────────────────────────────────────────
test('Input mentioned in prose is not treated as a heading', () => {
  const text = `
Given an array as input, return the sum.

The input is guaranteed to be non-empty.

Input:
[1, 2, 3]

Output:
6
`.trim();

  // Should still find exactly one example (the actual Input: / Output: block)
  const ex = assertCount(text, 1, 'prose input');
  assert.equal(ex[0].input, '[1, 2, 3]');
});

// ─────────────────────────────────────────────────────────────────────────────
// 16. Multi-line input spanning multiple lines
// ─────────────────────────────────────────────────────────────────────────────
test('Multi-line block input is captured in full', () => {
  const text = `
Input:
5
1 2 3 4 5

Output:
15
`.trim();

  const ex = assertCount(text, 1, 'multi-line input');
  assert.equal(ex[0].input, '5\n1 2 3 4 5');
  assert.equal(ex[0].output, '15');
});
