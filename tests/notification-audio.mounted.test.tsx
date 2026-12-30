// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { App } from '../App';

vi.mock('../services/geminiService', () => ({
  fetchMotivation: vi.fn(async () => ({ message: 'Offline test motivation' })),
}));

let host: HTMLDivElement;
let root: Root;
const start = vi.fn();
const close = vi.fn(async () => {});
const create = vi.fn();
let onended: (() => void) | null = null;

function installAudio(failure?: 'constructor' | 'oscillator') {
  vi.stubGlobal('AudioContext', class {
    currentTime = 0;
    destination = {};
    constructor() {
      create();
      if (failure === 'constructor') throw Error('Audio unavailable');
    }
    createOscillator() {
      if (failure === 'oscillator') throw Error('Cannot create oscillator');
      return {
        connect() {},
        frequency: { setValueAtTime() {}, exponentialRampToValueAtTime() {} },
        start,
        stop() {},
        set onended(value: () => void) { onended = value; },
      };
    }
    createGain() { return { connect() {}, gain: { setValueAtTime() {}, exponentialRampToValueAtTime() {} } }; }
    close = close;
  });
}
function button(title: string) {
  const element = host.querySelector<HTMLButtonElement>('button[title="' + title + '"]');
  expect(element).toBeTruthy();
  return element!;
}
async function click(el: HTMLButtonElement) {
  await act(async () => el.click());
}
function count() {
  const label = Array.from(host.querySelectorAll('header div')).find(el => el.textContent === '今日专注')!;
  return Number(label.nextElementSibling!.textContent!.match(/\d+/)![0]);
}
async function advance(seconds: number) {
  for (let i = 0; i < seconds; i++) {
    await act(async () => { vi.advanceTimersByTime(1000); });
  }
}
async function setOneMinute(disableSound = false) {
  await click(button('Settings'));
  const input = host.querySelector<HTMLInputElement>('#work')!;
  await act(async () => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, '1');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  if (disableSound) await click(host.querySelector<HTMLButtonElement>('[role=switch]')!);
  await act(async () => host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
}
async function complete() {
  const begin = Array.from(host.querySelectorAll('button')).find(b => b.textContent?.includes('开始'))!;
  await click(begin);
  await advance(60);
  expect(host.textContent).toContain('BREAK');
  expect(count()).toBe(1);
  await advance(3);
  expect(count()).toBe(1);
}
beforeEach(async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  vi.stubGlobal('webkitAudioContext', undefined);
  create.mockClear(); start.mockClear(); close.mockClear(); onended = null;
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  await act(async () => root.render(<App />));
});
afterEach(async () => {
  await act(async () => root.unmount());
  host.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});
test('play successful completion once and release the context on end', async () => {
  installAudio();
  await setOneMinute();
  await complete();
  expect(start).toHaveBeenCalledTimes(1);
  expect(onended).not.toBeNull();
  onended!();
  expect(close).toHaveBeenCalledTimes(1);
});
test('unsupported audio does not interrupt expiry or skip', async () => {
  vi.stubGlobal('AudioContext', undefined);
  await setOneMinute();
  await complete();
  await click(button('跳过当前阶段'));
  expect(host.textContent).toContain('FOCUS');
});
test('throwing audio constructor does not interrupt expiry or skip', async () => {
  installAudio('constructor');
  await setOneMinute();
  await complete();
  expect(create).toHaveBeenCalledTimes(1);
  await click(button('跳过当前阶段'));
  expect(host.textContent).toContain('FOCUS');
  expect(create).toHaveBeenCalledTimes(2);
});
test('a partial initialization failure releases audio and permits transition', async () => {
  installAudio('oscillator');
  await setOneMinute();
  await complete();
  expect(close).toHaveBeenCalledTimes(1);
});
test('disabled sound never creates an AudioContext', async () => {
  installAudio('constructor');
  await setOneMinute(true);
  await complete();
  await click(button('跳过当前阶段'));
  expect(host.textContent).toContain('FOCUS');
  expect(create).not.toHaveBeenCalled();
});
