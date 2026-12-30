import test from 'node:test';
import assert from 'node:assert/strict';
import { mainClassName } from './mainClass.js';
import { deserializeOutput } from './TypeDeserializer.js';

test('stdin mode picks the class that holds main', () => {
  assert.equal(mainClassName('public class Main { public static void main(String[] a) {} }'), 'Main');
  assert.equal(mainClassName('class Node {} class App { public static void main(String[] a) {} }'), 'App');
  assert.equal(mainClassName('// public class X\nclass Solution {}'), 'Solution');
});

test('output keeps empty strings, commas and big longs', () => {
  assert.equal(deserializeOutput('""', 'String'), '');
  assert.deepEqual(deserializeOutput('["a,b"]', 'String[]'), ['a,b']);
  assert.equal(deserializeOutput('9007199254740993', 'long'), '9007199254740993');
});
