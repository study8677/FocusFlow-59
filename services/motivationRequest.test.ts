import test from 'node:test';
import assert from 'node:assert/strict';
import { createMotivationRequester } from './motivationRequest.ts';

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason?: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

test('ignores stale focus response when break resolves first and focus resolves second', async () => {
  let message: { message: string } | null = null;
  let loading = false;
  const requester = createMotivationRequester({
    fallback: { message: 'fallback' },
    onLoadingChange: (value) => {
      loading = value;
    },
    onSuccess: (data) => {
      message = data;
    },
  });

  const focusDef = deferred<{ message: string }>();
  const breakDef = deferred<{ message: string }>();

  const focusPromise = requester.request(() => focusDef.promise);
  assert.equal(loading, true);

  const breakPromise = requester.request(() => breakDef.promise);
  assert.equal(loading, true);

  breakDef.resolve({ message: 'break message' });
  await breakPromise;
  assert.deepEqual(message, { message: 'break message' });
  assert.equal(loading, false);

  focusDef.resolve({ message: 'stale focus message' });
  await focusPromise;
  assert.deepEqual(message, { message: 'break message' });
  assert.equal(loading, false);
});

test('does not clear loading early when stale focus response resolves before break', async () => {
  let message: { message: string } | null = null;
  let loading = false;
  const loadingHistory: boolean[] = [];
  const requester = createMotivationRequester({
    fallback: { message: 'fallback' },
    onLoadingChange: (value) => {
      loading = value;
      loadingHistory.push(value);
    },
    onSuccess: (data) => {
      message = data;
    },
  });

  const focusDef = deferred<{ message: string }>();
  const breakDef = deferred<{ message: string }>();

  const focusPromise = requester.request(() => focusDef.promise);
  const breakPromise = requester.request(() => breakDef.promise);

  focusDef.resolve({ message: 'stale focus message' });
  await focusPromise;
  assert.equal(loading, true);
  assert.equal(message, null);

  breakDef.resolve({ message: 'break message' });
  await breakPromise;
  assert.deepEqual(message, { message: 'break message' });
  assert.equal(loading, false);
  assert.deepEqual(loadingHistory, [true, true, false]);
});

test('reset during a pending break request prevents stale break fallback or resolution from overwriting reset', async () => {
  let message: { message: string } | null = null;
  let loading = false;
  const errors: unknown[] = [];
  const requester = createMotivationRequester({
    fallback: { message: 'fallback' },
    onError: (err) => errors.push(err),
    onLoadingChange: (value) => {
      loading = value;
    },
    onSuccess: (data) => {
      message = data;
    },
  });

  const breakDef = deferred<{ message: string }>();
  const resetDef = deferred<{ message: string }>();

  const breakPromise = requester.request(() => breakDef.promise);
  const resetPromise = requester.request(() => resetDef.promise);

  // Stale break request rejects while reset is still pending
  breakDef.reject(new Error('network error'));
  await breakPromise;
  assert.equal(loading, true);
  assert.equal(message, null);
  assert.equal(errors.length, 0);

  resetDef.resolve({ message: 'fresh work message' });
  await resetPromise;
  assert.deepEqual(message, { message: 'fresh work message' });
  assert.equal(loading, false);
});
