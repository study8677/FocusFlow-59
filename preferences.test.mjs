import { test } from 'node:test';
import assert from 'node:assert/strict';
import { defaults, loadPreferences, savePreferences } from './preferences.ts';

const choices = { ...defaults, work: 25, breakTime: 5, sound: false, autoStartBreak: true };

test('only saved preferences survive reload', t => {
  const data = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'localStorage', original);
    else delete globalThis.localStorage;
  });
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: { getItem: k => data.get(k), setItem: (k, v) => data.set(k, v) },
  });
  assert.deepEqual(loadPreferences(), defaults);
  savePreferences({ ...choices, timeLeft: 42, sessionCount: 2 });
  const [key] = data.keys();
  assert.deepEqual(JSON.parse(data.get(key)), choices);
  const draft = loadPreferences();
  draft.work = 80;
  assert.deepEqual(loadPreferences(), choices);
  for (const invalid of [{ work: 0 }, { work: 121 }, { work: 1.5 },
    { breakTime: 61 }, { breakTime: '5' }, { sound: 1 }, { autoStartWork: null }]) {
    savePreferences({ ...choices, ...invalid });
    assert.deepEqual(loadPreferences(), choices);
  }
  for (const raw of ['{', 'null', '{}', JSON.stringify({ ...choices, breakTime: -1 })]) {
    data.set(key, raw);
    assert.deepEqual(loadPreferences(), defaults);
  }
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true, get() { throw new Error('storage disabled'); },
  });
  assert.deepEqual(loadPreferences(), defaults);
  assert.doesNotThrow(() => savePreferences(choices));
});
