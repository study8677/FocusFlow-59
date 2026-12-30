// @vitest-environment jsdom
import React, { act, StrictMode } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '../App';
vi.mock('../services/geminiService', () => ({
  fetchMotivation: vi.fn(async () => ({ message: 'Offline test motivation' })),
}));

let host: HTMLDivElement;
let root: Root;
const sound = vi.fn();
function button(title: string) {
  return host.querySelector<HTMLButtonElement>('button[title="' + title + '"]')!;
}
async function click(el: HTMLButtonElement) {
  expect(el).toBeTruthy();
  await act(async () => el.click());
}
function count() {
  const label = Array.from(host.querySelectorAll('header div')).find(el => el.textContent === '今日专注')!;
  return Number(label.nextElementSibling!.textContent!.match(/\d+/)![0]);
}
function startPause() {
  return Array.from(host.querySelectorAll('button')).find(b => /开始|暂停|继续/.test(b.textContent || ''))!;
}
async function advance(seconds: number) {
  await act(async () => { vi.advanceTimersByTime(seconds * 1000); });
}
beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('AudioContext', class {
    currentTime = 0;
    destination = {};
    createOscillator() { return { connect() {}, frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} }, start: sound, stop() {} }; }
    createGain() { return { connect() {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } }; }
  });
  sound.mockClear();
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(<StrictMode><App /></StrictMode>));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test.each(['idle', 'running', 'paused'])('skipping %s focus does not increment the count', async status => {
  if (status !== 'idle') await click(startPause());
  if (status === 'paused') { await advance(1); await click(startPause()); }
  await click(button('跳过当前阶段'));
  expect(count()).toBe(0);
  expect(host.textContent).toContain('休息时间');
});
test('elapsed focus increments exactly once and elapsed break preserves the count', async () => {
  await click(startPause());
  await advance(2999);
  expect(count()).toBe(0);
  await advance(1);
  expect(count()).toBe(1);
  expect(host.textContent).toContain('休息时间');
  await advance(10);
  expect(count()).toBe(1);
  expect(sound).toHaveBeenCalledTimes(1);
  await click(startPause());
  await advance(600);
  expect(count()).toBe(1);
  expect(host.textContent).toContain('深度工作');
  expect(sound).toHaveBeenCalledTimes(2);
});
