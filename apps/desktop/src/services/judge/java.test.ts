import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync, spawnSync } from 'node:child_process';
import { generateJavaDriver, splitOutput } from './DriverGenerator.js';

const skip = spawnSync('javac', ['-version']).status !== 0 && 'JDK not installed';

function run(signature: any, input: Record<string, unknown>, body: string): string {
  const metadata = { className: 'Solution', isStatic: false, ...signature };
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'codexa-test-'));
  const files: Record<string, string> = {
    ...generateJavaDriver(metadata, { input, expected: null }).files,
    'Solution.java': `class Solution { ${body} }`,
  };
  for (const [name, code] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), code);
  execFileSync('javac', Object.keys(files), { cwd: dir });
  return splitOutput(execFileSync('java', ['Runner'], { cwd: dir }).toString()).answer;
}

test('LCA: p and q are nodes of root', { skip }, () => {
  const node = (name: string) => ({ name, type: 'TreeNode' });
  const out = run(
    { methodName: 'f', returnType: 'TreeNode', parameters: [node('root'), node('p'), node('q')] },
    { root: [3, 5, 1], p: 5, q: 1 },
    'public TreeNode f(TreeNode root, TreeNode p, TreeNode q) { return p == root.left && q == root.right ? root : null; }',
  );
  assert.equal(out, '3');
});

test('ListNode[] parameters compile and run', { skip }, () => {
  const out = run(
    { methodName: 'f', returnType: 'ListNode', parameters: [{ name: 'lists', type: 'ListNode[]' }] },
    { lists: [[1, 4], [2]] },
    'public ListNode f(ListNode[] lists) { return lists[1]; }',
  );
  assert.equal(out, '[2]');
});
