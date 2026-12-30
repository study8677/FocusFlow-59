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

test('delayed callbacks reconcile the whole elapsed interval, pause excludes time', async () => {
  let now = 0;
  vi.spyOn(performance,'now').mockImplementation(() => now);
  await click(startPause());
  now = 1000; await advance(1);
  expect(host.textContent).toContain('49:59');
  now = 12000; await advance(1);
  expect(host.textContent).toContain('49:48');
  now = 12500; await click(startPause());
  expect(host.textContent).toContain('49:48');
  now = 30000; await advance(10);
  expect(host.textContent).toContain('49:48');
  await click(startPause());
  now = 30500; await advance(1);
  expect(host.textContent).toContain('49:47');
  now = 4000000; await advance(1);
  expect(count()).toBe(1);
  expect(host.textContent).toContain('10:00');
  await advance(10);
  expect(count()).toBe(1);
  expect(sound).toHaveBeenCalledTimes(1);
  vi.restoreAllMocks();
});
test('reset and skip invalidate the old deadline', async () => {
  let now=0;
  vi.spyOn(performance,'now').mockImplementation(()=>now);
  await click(startPause());
  now=5000; await advance(1);
  await click(button('重置'));
  expect(host.textContent).toContain('50:00');
  now=4000000; await advance(1);
  expect(count()).toBe(0);
  await click(startPause());
  now+=1000; await advance(1);
  expect(host.textContent).toContain('49:59');
  await click(button('跳过当前阶段'));
  expect(host.textContent).toContain('10:00');
  now+=4000000; await advance(1);
  expect(host.textContent).toContain('10:00');
  vi.restoreAllMocks();
});
test('automatic break starts with its own deadline after elapsed focus', async () => {
  let now=0;
  vi.spyOn(performance,'now').mockImplementation(()=>now);
  await click(button('Settings'));
  const switches = host.querySelectorAll<HTMLButtonElement>('[role=switch]');
  await click(switches[1]); // auto-start break
  await act(async () => host.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
  await click(startPause());
  now=3000000; await advance(1);
  expect(host.textContent).toContain('10:00');
  expect(count()).toBe(1);
  now+=12000; await advance(1);
  expect(host.textContent).toContain('09:48');
  expect(count()).toBe(1);
  vi.restoreAllMocks();
});
