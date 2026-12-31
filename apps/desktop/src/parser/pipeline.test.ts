import test from 'node:test';
import assert from 'node:assert/strict';
import { parseProblem } from './index.js';

const store = new Map<string, any>();
let aiCalls = 0;
(globalThis as any).window = {
  codexa: { parserCache: {
    get: async (h: string) => store.get(h) ?? null,
    set: async (row: any) => { store.set(row.hash, row); },
  } },
};
globalThis.fetch = async () => { aiCalls++; throw new Error('AI offline'); };

const PASTE = `1. Two Sum
Easy
Return indices. The CPU register holds {1,2,3}; List<List<Integer>> stays.

Example 1:
Input: nums = [2,7,11,15], target = 9
Output: [0,1]
Explanation: nums[0] + nums[1] == 9

Constraints:
2 <= nums.length <= 10^4
-10^9 <= target -> 10^9`;
const STUB = 'class Solution { public int[] twoSum(int[] nums, int target) { } }';

test('full paste with starter code needs no AI and loses no text', async () => {
  const p = await parseProblem(PASTE, '', undefined, STUB);
  assert.equal(p.statement, PASTE);
  assert.equal(p.title, 'Two Sum');
  assert.equal(p.mode, 'interview');
  assert.deepEqual(p.constraints, ['2 <= nums.length <= 10^4', '-10^9 <= target -> 10^9']);
  assert.deepEqual(p.examples[0].structuredInput, { nums: [2, 7, 11, 15], target: 9 });
  assert.deepEqual(p.examples[0].structuredExpected, [0, 1]);
  assert.equal(aiCalls, 0);
});

test('failed parses are not cached', async () => {
  store.clear();
  const p = await parseProblem(PASTE + '\nextra', '', undefined,
    'public int[] twoSum(String nums, int target) {}');
  assert.ok(p.warnings.length > 0);
  assert.equal(store.size, 0);
});

test('multi-line inline input is kept whole', async () => {
  const p = await parseProblem('Grid\nInput: grid = [[1,0],\n[0,1]]\nOutput: 2', '', undefined,
    'public int f(int[][] grid) {}');
  assert.deepEqual(p.examples[0].structuredInput, { grid: [[1, 0], [0, 1]] });
});

test('in-place output "k, nums = [...]" keeps the returned k', async () => {
  const p = await parseProblem('Remove Duplicates\nExample 1:\n\nInput: nums = [1,1,2]\nOutput: 2, nums = [1,2,_]\nExplanation: k = 2.', '', undefined,
    'public int removeDuplicates(int[] nums) {}');
  assert.deepEqual(p.examples[0].structuredInput, { nums: [1, 1, 2] });
  assert.equal(p.examples[0].structuredExpected, 2);
});

test('function mode needs a signature; stdin mode never looks for one', async () => {
  await assert.rejects(parseProblem(PASTE, '', undefined, '', 'interview'), /starter code/);
  const p = await parseProblem(PASTE, '', undefined, STUB, 'competitive');
  assert.equal(p.metadata, undefined);
});

test('void method is judged on its first argument; public is optional', async () => {
  const p = await parseProblem('Rotate\nInput: nums = [1,2,3], k = 1\nOutput: [3,1,2]', '', undefined,
    'void rotate(int[] nums, int k) {}');
  assert.deepEqual(p.examples[0].structuredExpected, [3, 1, 2]);
});

test('two-column sample table is split into input and output', async () => {
  const p = await parseProblem('Tree\nSample 1:\nInput\nOutput\n1 2 -1 -1 -1\n2 1\nExplanation:\nok', '', undefined, '', 'competitive');
  assert.equal(p.examples[0].input, '1 2 -1 -1 -1');
  assert.equal(p.examples[0].expectedOutput, '2 1');
});
