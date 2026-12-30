import test from 'node:test';
import assert from 'node:assert/strict';
import { parseDuration } from '../services/durationSettings.ts';

test('rejects incomplete, fractional, exponent and non-positive drafts', () => {
  for (const draft of ['', ' ', '2.5', '1e2', '-1', '0', 'NaN', 'Infinity', '5 minutes', '1\n', ' 5', '5 ', '9'.repeat(400)]) {
    assert.equal(parseDuration(draft, 120), null, draft);
    assert.equal(parseDuration(draft, 60), null, draft);
  }
});

test('accepts whole-minute bounds and rejects values above each field limit', () => {
  assert.equal(parseDuration('1', 120), 1);
  assert.equal(parseDuration('120', 120), 120);
  assert.equal(parseDuration('121', 120), null);
  assert.equal(parseDuration('1', 60), 1);
  assert.equal(parseDuration('60', 60), 60);
  assert.equal(parseDuration('61', 60), null);
});

test('accepts a whole-number draft with leading zeros', () => {
  assert.equal(parseDuration('05', 120), 5);
  assert.equal(parseDuration('001', 60), 1);
  assert.equal(parseDuration('000', 60), null);
});
