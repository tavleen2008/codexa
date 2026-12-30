import test from 'node:test';
import assert from 'node:assert/strict';
import { toReview } from './ReviewService.js';

test('verdict comes from the judge and empty bugs are dropped', () => {
  const review = toReview({ summary: 'ok', bug: 'None', verdict: 'Wrong', time: 'O(n)' }, 'Accepted');
  assert.equal(review.verdict, 'Accepted');
  assert.deepEqual(review.bugs, []);
  assert.throws(() => toReview({}, 'Accepted'));
});
