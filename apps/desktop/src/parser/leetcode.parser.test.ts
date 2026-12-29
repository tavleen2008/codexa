import test from 'node:test';
import assert from 'node:assert/strict';
import { parseLeetCodeMetadata } from './platforms/leetcode.parser.js';

test('parseLeetCodeMetadata - Regression Tests for Array Types', () => {
  // LeetCode 73
  const test1 = `
class Solution {
    public void setZeroes(int[][] matrix) {
        
    }
}
  `;
  const res1 = parseLeetCodeMetadata(test1);
  assert.ok(res1);
  assert.equal(res1.returnType, 'void');
  assert.equal(res1.parameters.length, 1);
  assert.equal(res1.parameters[0].type, 'int[][]');
  assert.equal(res1.parameters[0].name, 'matrix');

  // LeetCode 1222
  const test2 = `
class Solution {
    public List<List<Integer>> queensAttacktheKing(int[][] queens, int[] king) {
        
    }
}
  `;
  const res2 = parseLeetCodeMetadata(test2);
  assert.ok(res2);
  assert.equal(res2.returnType, 'List<List<Integer>>');
  assert.equal(res2.parameters.length, 2);
  assert.equal(res2.parameters[0].type, 'int[][]');
  assert.equal(res2.parameters[0].name, 'queens');
  assert.equal(res2.parameters[1].type, 'int[]');
  assert.equal(res2.parameters[1].name, 'king');

  // LeetCode 200
  const test3 = `
class Solution {
    public int numIslands(char[][] grid) {
        
    }
}
  `;
  const res3 = parseLeetCodeMetadata(test3);
  assert.ok(res3);
  assert.equal(res3.returnType, 'int');
  assert.equal(res3.parameters.length, 1);
  assert.equal(res3.parameters[0].type, 'char[][]');
  assert.equal(res3.parameters[0].name, 'grid');

  // LeetCode 994
  const test4 = `
class Solution {
    public int orangesRotting(int[][] grid) {
        
    }
}
  `;
  const res4 = parseLeetCodeMetadata(test4);
  assert.ok(res4);
  assert.equal(res4.returnType, 'int');
  assert.equal(res4.parameters.length, 1);
  assert.equal(res4.parameters[0].type, 'int[][]');
  assert.equal(res4.parameters[0].name, 'grid');

  // LeetCode 48
  const test5 = `
class Solution {
    public void rotate(int[][] matrix) {
        
    }
}
  `;
  const res5 = parseLeetCodeMetadata(test5);
  assert.ok(res5);
  assert.equal(res5.returnType, 'void');
  assert.equal(res5.parameters.length, 1);
  assert.equal(res5.parameters[0].type, 'int[][]');
  assert.equal(res5.parameters[0].name, 'matrix');

  // LeetCode 542
  const test6 = `
class Solution {
    public int[][] updateMatrix(int[][] mat) {
        
    }
}
  `;
  const res6 = parseLeetCodeMetadata(test6);
  assert.ok(res6, "542 failed to parse");
  assert.equal(res6.returnType, 'int[][]');
  assert.equal(res6.parameters.length, 1);
});
