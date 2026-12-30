import test from 'node:test';
import assert from 'node:assert/strict';
import { aiService } from './ai.service.js';

const on = { ...aiService.getSettings(), enabled: true };

test('AI is off by default and sends nothing', async () => {
  globalThis.fetch = async () => assert.fail('no request expected');
  await assert.rejects(aiService.generateJson('s', 'u'), /turned off/);
});

test('retries without response_format and strips code fences', async () => {
  const bodies: any[] = [];
  globalThis.fetch = async (_url, init) => {
    bodies.push(JSON.parse(String(init?.body)));
    if (bodies.length === 1) return new Response('', { status: 400 });
    const content = '```json\n{"ok":true}\n```';
    return new Response(JSON.stringify({ choices: [{ message: { content } }] }));
  };
  assert.equal(await aiService.generateJson('s', 'u', on), '{"ok":true}');
  assert.equal('response_format' in bodies[1], false);
});
