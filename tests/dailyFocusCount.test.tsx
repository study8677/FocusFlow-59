// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { StrictMode } from 'react';
import { App } from '../App';
import { TimerMode } from '../types';

const fetchMotivation = vi.hoisted(() => vi.fn());
vi.mock('../services/geminiService', () => ({ fetchMotivation }));

const oscillatorStart = vi.fn();

class MockAudioContext {
  currentTime = 0;
  destination = {};
  createOscillator() {
    return {
      connect: vi.fn(),
      type: '',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
      start: oscillatorStart,
      stop: vi.fn(),
    };
  }
  createGain() {
    return {
      connect: vi.fn(),
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    };
  }
}

const at = (month: number, day: number, hour: number, minute: number, second = 0) =>
  new Date(2026, month, day, hour, minute, second).getTime();

const todayCount = () =>
  screen.getByText('今日专注').nextElementSibling?.textContent?.trim();

const timerText = () => screen.getByText(/^\d{2}:\d{2}$/).textContent;

const advance = (ms: number) =>
  act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });

const renderApp = async () => {
  render(<StrictMode><App /></StrictMode>);
  await act(async () => {});
};

const saveDurations = (work: number, breakTime: number) => {
  fireEvent.click(screen.getByTitle('Settings'));
  fireEvent.change(screen.getByLabelText('专注时长'), { target: { value: String(work) } });
  fireEvent.change(screen.getByLabelText('休息时长'), { target: { value: String(breakTime) } });
  fireEvent.click(screen.getByRole('button', { name: '保存设置' }));
};

const start = () => fireEvent.click(screen.getByRole('button', { name: '开始' }));

beforeEach(() => {
  fetchMotivation.mockReset();
  fetchMotivation.mockResolvedValue({ message: '测试寄语' });
  oscillatorStart.mockReset();
  vi.stubGlobal('AudioContext', MockAudioContext);
  vi.useFakeTimers({ now: at(11, 29, 10, 0) });
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('Today focus count', () => {
  it('counts a same-day focus completion once', async () => {
    await renderApp();
    expect(todayCount()).toBe('0 次');
    saveDurations(1, 2);
    start();
    await advance(59_000);
    expect(timerText()).toBe('00:01');
    expect(todayCount()).toBe('0 次');
    await advance(1000);
    expect(timerText()).toBe('02:00');
    expect(todayCount()).toBe('1 次');
    expect(oscillatorStart).toHaveBeenCalledTimes(1);
    expect(fetchMotivation).toHaveBeenLastCalledWith(TimerMode.BREAK);
    await advance(60_000);
    expect(todayCount()).toBe('1 次');
  });

  it('resets the count at local midnight while keeping timer progress and settings', async () => {
    vi.setSystemTime(at(11, 29, 23, 58, 30));
    await renderApp();
    saveDurations(1, 2);
    start();
    await advance(60_000);
    expect(todayCount()).toBe('1 次');
    expect(timerText()).toBe('02:00');
    start();
    await advance(10_000);
    expect(timerText()).toBe('01:50');
    expect(todayCount()).toBe('1 次');
    await advance(20_000);
    expect(todayCount()).toBe('0 次');
    expect(timerText()).toBe('01:30');
    expect(screen.getByRole('button', { name: '暂停' })).toBeTruthy();
    await advance(1000);
    expect(timerText()).toBe('01:29');
    fireEvent.click(screen.getByTitle('Settings'));
    expect((screen.getByLabelText('专注时长') as HTMLInputElement).value).toBe('1');
    expect((screen.getByLabelText('休息时长') as HTMLInputElement).value).toBe('2');
  });

  it('credits a focus phase crossing midnight to its completion date', async () => {
    vi.setSystemTime(at(11, 29, 23, 57, 30));
    await renderApp();
    saveDurations(1, 1);
    start();
    await advance(60_000);
    expect(todayCount()).toBe('1 次');
    start();
    await advance(60_000);
    expect(timerText()).toBe('01:00');
    start();
    await advance(30_000);
    expect(todayCount()).toBe('0 次');
    expect(timerText()).toBe('00:30');
    await advance(30_000);
    expect(todayCount()).toBe('1 次');
    expect(timerText()).toBe('01:00');
    await advance(5000);
    expect(todayCount()).toBe('1 次');
  });

  it('counts automatically started phases only once', async () => {
    await renderApp();
    saveDurations(1, 1);
    fireEvent.click(screen.getByTitle('Settings'));
    fireEvent.click(screen.getByText('自动开始休息').parentElement!.querySelector('button')!);
    fireEvent.click(screen.getByText('自动开始专注').parentElement!.querySelector('button')!);
    fireEvent.click(screen.getByRole('button', { name: '保存设置' }));
    start();
    await advance(60_000);
    expect(todayCount()).toBe('1 次');
    await advance(60_000);
    expect(todayCount()).toBe('1 次');
    await advance(60_000);
    expect(todayCount()).toBe('2 次');
    expect(oscillatorStart).toHaveBeenCalledTimes(3);
  });

  it.each([
    ['visibilitychange', () => document.dispatchEvent(new Event('visibilitychange'))],
    ['focus', () => window.dispatchEvent(new Event('focus'))],
    ['pageshow', () => window.dispatchEvent(new Event('pageshow'))],
  ])('resets the count on %s after midnight', async (_event, resume) => {
    vi.setSystemTime(at(11, 29, 23, 58, 30));
    await renderApp();
    saveDurations(1, 2);
    start();
    await advance(60_000);
    expect(todayCount()).toBe('1 次');
    start();
    await advance(10_000);
    expect(timerText()).toBe('01:50');
    vi.setSystemTime(at(11, 30, 0, 0, 5));
    expect(todayCount()).toBe('1 次');
    act(() => {
      resume();
    });
    expect(todayCount()).toBe('0 次');
    expect(timerText()).toBe('01:50');
    expect(screen.getByRole('button', { name: '暂停' })).toBeTruthy();
    await advance(1000);
    expect(timerText()).toBe('01:49');
    fireEvent.click(screen.getByTitle('Settings'));
    expect((screen.getByLabelText('专注时长') as HTMLInputElement).value).toBe('1');
    expect((screen.getByLabelText('休息时长') as HTMLInputElement).value).toBe('2');
  });
});
