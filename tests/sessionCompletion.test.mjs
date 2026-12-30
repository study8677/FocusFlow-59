import test from 'node:test';
import assert from 'node:assert/strict';
import { completedFocusIncrement } from '../services/sessionCompletion.ts';

test('a skipped focus phase never records a completed session', () => {
  assert.equal(completedFocusIncrement('WORK', 'skipped'), 0);
});

test('an elapsed focus phase records one session', () => {
  assert.equal(completedFocusIncrement('WORK', 'elapsed'), 1);
});

test('break phases never record completed focus sessions', () => {
  assert.equal(completedFocusIncrement('BREAK', 'skipped'), 0);
  assert.equal(completedFocusIncrement('BREAK', 'elapsed'), 0);
});
