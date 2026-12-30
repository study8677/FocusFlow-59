// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '../App';

vi.mock('../services/geminiService', () => ({
  fetchMotivation: async () => ({ message: 'Offline test' }),
}));

let host: HTMLDivElement;
let root: ReturnType<typeof createRoot>;

beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.appendChild(host);
  root = createRoot(host);
  await act(async () => root.render(<App />));
});

afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const click = async (button: Element) => {
  await act(async () => (button as HTMLButtonElement).click());
};

test('persistent phase announcement changes only when the phase changes', async () => {
  const region = host.querySelector('[role="status"]')!;
  expect(region.textContent?.trim()).toBe('FOCUS');
  expect(region.getAttribute('aria-live')).toBe('polite');
  expect(region.getAttribute('aria-atomic')).toBe('true');

  await click(host.querySelector('[title="Settings"]')!);
  expect(host.querySelector('[role="status"]')).toBe(region);
  const sound = host.querySelector('[role="switch"]')!;
  await click(sound);
  await click(host.querySelector('button[type="submit"]')!);

  const start = Array.from(host.querySelectorAll('button')).find(b => b.textContent?.includes('开始'))!;
  const skip = host.querySelector('[title="跳过当前阶段"]') as HTMLButtonElement;
  skip.focus();
  await click(start);
  await act(async () => vi.advanceTimersByTime(1000));
  expect(host.textContent).toContain('49:59');
  expect(region.textContent?.trim()).toBe('FOCUS');
  expect(region.textContent).not.toContain('49:59');

  await click(start);
  expect(region.textContent?.trim()).toBe('FOCUS');
  await click(skip);
  expect(host.querySelector('[role="status"]')).toBe(region);
  expect(region.textContent?.trim()).toBe('BREAK');
  expect(document.activeElement).toBe(skip);
  await click(skip);
  expect(region.textContent?.trim()).toBe('FOCUS');
  expect(document.activeElement).toBe(skip);
});
