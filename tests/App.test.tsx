import React from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { App } from '../App';

vi.mock('../services/geminiService', () => ({
  fetchMotivation: vi.fn().mockResolvedValue({ message: 'Test motivation' }),
}));

// The app creates an AudioContext on timer completion. Keep it offline and mocked.
class MockAudioContext {
  currentTime = 0;
  destination = {};
  createOscillator() {
    return {
      connect: vi.fn(),
      start: vi.fn(),
      stop: vi.fn(),
      type: 'sine',
      frequency: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    };
  }
  createGain() {
    return {
      connect: vi.fn(),
      gain: { setValueAtTime: vi.fn(), exponentialRampToValueAtTime: vi.fn() },
    };
  }
}

beforeEach(() => {
  vi.stubGlobal('AudioContext', MockAudioContext);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

const getToggle = () => screen.getByRole('button', { name: /settings/i });

describe('timer settings keyboard and focus behavior', () => {
  it('opens with Enter, exposes expanded state, saves with keyboard and returns focus to the toggle', async () => {
    const user = userEvent.setup();
    render(<App />);

    const toggle = getToggle();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(toggle.getAttribute('aria-controls')).toBe('settings-panel');

    toggle.focus();
    await user.keyboard('{Enter}');

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('heading', { name: '偏好设置' })).toBeTruthy();

    fireEvent.change(document.getElementById('work')!, { target: { value: '25' } });
    const saveButton = screen.getByRole('button', { name: '保存设置' });
    saveButton.focus();
    await user.keyboard('{Enter}');

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('heading', { name: '偏好设置' })).toBeNull();
    expect(screen.getByText('25:00')).toBeTruthy();
    expect(document.activeElement).toBe(toggle);
  });

  it('returns focus to the toggle after keyboard activation of Cancel', async () => {
    const user = userEvent.setup();
    render(<App />);

    const toggle = getToggle();
    await user.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    const cancelButton = screen.getByRole('button', { name: '取消' });
    cancelButton.focus();
    await user.keyboard('{Enter}');

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(toggle);
  });

  it.each([
    ['work', ''],
    ['work', '0'],
    ['work', '2.5'],
    ['break', ''],
    ['break', '0'],
    ['break', '2.5'],
  ])('does not save or close when %s is %j', async (field, value) => {
    const user = userEvent.setup();
    render(<App />);

    const toggle = getToggle();
    await user.click(toggle);
    const input = document.getElementById(field) as HTMLInputElement;
    fireEvent.change(input, { target: { value } });
    await user.click(screen.getByRole('button', { name: '保存设置' }));

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('heading', { name: '偏好设置' })).toBeTruthy();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(input.value).toBe(value);
    expect(document.activeElement).toBe(input);

    await user.keyboard('{Escape}');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByText('50:00')).toBeTruthy();
  });

  it('cancels the draft on Escape without saving and returns focus to the toggle', async () => {
    const user = userEvent.setup();
    render(<App />);

    const toggle = getToggle();
    await user.click(toggle);
    const workInput = document.getElementById('work') as HTMLInputElement;
    fireEvent.change(workInput, { target: { value: '25' } });
    workInput.focus();

    await user.keyboard('{Escape}');

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('heading', { name: '偏好设置' })).toBeNull();
    expect(screen.getByText('50:00')).toBeTruthy();
    expect(document.activeElement).toBe(toggle);

    // The draft must not leak into the next open.
    await user.click(toggle);
    expect((document.getElementById('work') as HTMLInputElement).value).toBe('50');
  });

  it('keeps an invalid submission open, marks the field, and focuses it', async () => {
    const user = userEvent.setup();
    render(<App />);

    const toggle = getToggle();
    await user.click(toggle);
    const workInput = document.getElementById('work') as HTMLInputElement;
    fireEvent.change(workInput, { target: { value: '500' } });
    await user.click(screen.getByRole('button', { name: '保存设置' }));

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('heading', { name: '偏好设置' })).toBeTruthy();
    expect(workInput.getAttribute('aria-invalid')).toBe('true');
    expect(workInput.getAttribute('aria-describedby')).toBe('work-error');
    expect(document.getElementById('work-error')?.textContent).toContain('1 到 120');
    expect(document.activeElement).toBe(workInput);

    // Fixing the work field clears its error; an out-of-range break field keeps the form open.
    fireEvent.change(workInput, { target: { value: '25' } });
    expect(workInput.getAttribute('aria-invalid')).toBeNull();
    const breakInput = document.getElementById('break') as HTMLInputElement;
    fireEvent.change(breakInput, { target: { value: '90' } });
    await user.click(screen.getByRole('button', { name: '保存设置' }));

    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(breakInput.getAttribute('aria-invalid')).toBe('true');
    expect(document.activeElement).toBe(breakInput);

    // Escape from the invalid form cancels the draft and shows the unchanged timer.
    await user.keyboard('{Escape}');
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.getByText('50:00')).toBeTruthy();
    expect(document.activeElement).toBe(toggle);
  });

  it('closes when the toggle is activated with Space', async () => {
    const user = userEvent.setup();
    render(<App />);

    const toggle = getToggle();
    await user.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');

    toggle.focus();
    await user.keyboard(' ');

    expect(toggle.getAttribute('aria-expanded')).toBe('false');
    expect(screen.queryByRole('heading', { name: '偏好设置' })).toBeNull();
  });
});
