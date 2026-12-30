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

function progress() {
  const circle = host.querySelector<SVGCircleElement>('circle[stroke-dasharray]')!;
  const length = Number(circle.getAttribute('stroke-dasharray')!.split(' ')[0]);
  return 100 * (1 - Number(circle.style.strokeDashoffset) / length);
}
async function settings(work: number, rest: number) {
  await click(button('Settings'));
  await act(async () => {
    for (const [id, value] of [['work',work],['break',rest]] as const) {
      const input = host.querySelector<HTMLInputElement>('#'+id)!;
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, String(value));
      input.dispatchEvent(new Event('input',{bubbles:true}));
    }
  });
  await act(async () => host.querySelector('form')!.dispatchEvent(new Event('submit',{bubbles:true,cancelable:true})));
}
test('running and paused focus retains its progress basis through shorter and longer settings', async () => {
  await click(startPause()); await advance(600);
  expect(progress()).toBeCloseTo(20);
  await settings(20, 5);
  expect(host.textContent).toContain('40:00');
  expect(progress()).toBeCloseTo(20);
  await click(startPause());
  await settings(80, 15);
  expect(progress()).toBeCloseTo(20);
  await click(button('重置'));
  expect(host.textContent).toContain('80:00');
  expect(progress()).toBeCloseTo(0);
  await click(button('跳过当前阶段'));
  expect(host.textContent).toContain('15:00');
  expect(progress()).toBeCloseTo(0);
});
test('active break preserves its original progress and next phase takes new settings', async () => {
  await click(button('跳过当前阶段'));
  await click(startPause()); await advance(120);
  expect(progress()).toBeCloseTo(20);
  await settings(30,2);
  expect(host.textContent).toContain('08:00');
  expect(progress()).toBeCloseTo(20);
  await click(startPause());
  await settings(45,20);
  expect(progress()).toBeCloseTo(20);
  await click(button('跳过当前阶段'));
  expect(host.textContent).toContain('45:00');
  expect(progress()).toBeCloseTo(0);
});
