import assert from 'node:assert/strict';
import { test } from 'node:test';
import { indexReviews } from './pr-reviews.js';

const NOW = new Date('2026-12-30T10:00:00Z');
const pr = (number, state, over = {}) => ({ number, state, repoLabel: 'BE', base: 'main', jiraKeys: ['SE-1'], commentedAt: '2026-12-30T01:00:00Z', ...over });
const at = (syncedAt, ...items) => indexReviews({ syncedAt, items }, NOW);
const FRESH = '2026-12-30T09:40:00Z';

test('todo has only PRs to fix, newest comment first, with or without a card', () => {
  const r = at(FRESH, pr(1, 'needs_fix'), pr(2, 'waiting_review'), pr(3, 'needs_fix', { jiraKeys: [], commentedAt: '2026-12-30T05:00:00Z' }), pr(4, 'none'));
  assert.deepEqual(r.todo.map((p) => p.number), [3, 1]);
});

test('byKey lists every open PR of a card, the one to fix first', () => {
  const r = at(FRESH, pr(1, 'none'), pr(2, 'needs_fix', { jiraKeys: ['SE-1', 'SE-2'] }));
  assert.deepEqual(r.byKey.get('SE-1').map((p) => p.number), [2, 1]);
  assert.deepEqual(r.byKey.get('SE-2').map((p) => p.number), [2]);
});

test('notice tells missing and stale data apart from no reviews', () => {
  assert.equal(at(FRESH).notice, null);
  assert.equal(at('2026-12-30T07:00:00Z').notice, 'stale');
  assert.equal(indexReviews(null, NOW).notice, 'missing');
  assert.deepEqual(indexReviews(undefined, NOW).todo, []);
});
