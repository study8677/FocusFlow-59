// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '../App';

vi.mock('../services/geminiService', () => ({
  fetchMotivation: vi.fn(async () => ({ message: 'Offline motivation' })),
}));

let host: HTMLDivElement;
let root: Root;
function button(title: string) {
  return host.querySelector<HTMLButtonElement>('button[title="' + title + '"]')!;
}
function primary(label: string) {
  return Array.from(host.querySelectorAll('button')).find(b => b.textContent?.trim() === label)!;
}
async function click(el: HTMLButtonElement) {
  await act(async () => el.click());
}
function count() {
  const label = Array.from(host.querySelectorAll('header div')).find(el => el.textContent === '今日专注')!;
  return Number(label.nextElementSibling!.textContent!.match(/\d+/)![0]);
}
beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(<App />));
  await click(button('Settings'));
  const input = host.querySelector<HTMLInputElement>('#work')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '2');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await click(host.querySelector<HTMLButtonElement>('[role=switch]')!);
  await act(async () => host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

test.each([
  ['running focus', false, false],
  ['paused focus', false, true],
  ['running break', true, false],
  ['paused break', true, true],
] as const)('reset restores primary control focus from %s', async (_name, isBreak, paused) => {
  if (isBreak) await click(button('跳过当前阶段'));
  const before = count();
  const start = primary('开始');
  await click(start);
  await act(async () => { vi.advanceTimersByTime(1000); });
  if (paused) await click(primary('暂停'));
  let focusedLabel: string | undefined;
  start.addEventListener('focus', () => { focusedLabel = start.textContent?.trim(); });
  const reset = button('重置');
  reset.focus();
  expect(document.activeElement).toBe(reset);
  // The native button click is also the browser's default keyboard activation.
  // JSDOM does not synthesize this click from keydown.
  await click(reset);
  expect(button('重置')).toBeNull();
  expect(primary('开始')).toBe(start);
  expect(document.activeElement).toBe(start);
  expect(focusedLabel).toBe('开始');
  expect(host.textContent).toContain('FOCUS');
  expect(host.textContent).toContain('02:00');
  expect(count()).toBe(before);
  await act(async () => { vi.advanceTimersByTime(2000); });
  expect(host.textContent).toContain('02:00');
});

test('ordinary timer ticks and settings do not steal focus', async () => {
  await click(primary('开始'));
  const settings = button('Settings');
  settings.focus();
  await act(async () => { vi.advanceTimersByTime(1000); });
  expect(document.activeElement).toBe(settings);
  await click(settings);
  const input = host.querySelector<HTMLInputElement>('#work')!;
  input.focus();
  await act(async () => { vi.advanceTimersByTime(1000); });
  expect(document.activeElement).toBe(input);
});
