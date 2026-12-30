// @vitest-environment jsdom
import React, { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, expect, test, vi } from 'vitest';
import { SettingsForm } from '../components/SettingsForm';

let root: Root;
let host: HTMLDivElement;
const initial = { initialWork: 50, initialBreak: 10, initialSound: true,
  initialAutoStartBreak: false, initialAutoStartWork: false };
const onSave = vi.fn();
const onCancel = vi.fn();

function render() {
  act(() => root.render(<SettingsForm {...initial} onSave={onSave} onCancel={onCancel} />));
}
function edit(id: string, value: string) {
  const input = host.querySelector<HTMLInputElement>('#' + id)!;
  act(() => {
    Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')!.set!.call(input, value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });
  expect(input.value).toBe(value);
}
function submit() {
  act(() => host.querySelector('form')!.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true })));
}
beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  host = document.createElement('div');
  document.body.append(host);
  root = createRoot(host);
  onSave.mockClear();
  onCancel.mockClear();
  render();
});
afterEach(() => {
  act(() => root.unmount());
  host.remove();
  vi.unstubAllGlobals();
});

test('both drafts can be cleared; invalid submit announces each field error and never saves', () => {
  edit('work', '');
  edit('break', '');
  expect(host.querySelectorAll('[role="alert"]')).toHaveLength(0);
  submit();
  for (const id of ['work', 'break']) {
    const input = host.querySelector('#' + id)!;
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector('#' + input.getAttribute('aria-describedby'))?.getAttribute('role')).toBe('alert');
  }
  expect(onSave).not.toHaveBeenCalled();
  edit('work', '30');
  edit('break', '5');
  expect(host.querySelectorAll('[role="alert"]')).toHaveLength(0);
  submit();
  expect(onSave).toHaveBeenCalledExactlyOnceWith({ work: 30, breakTime: 5,
    sound: true, autoStartBreak: false, autoStartWork: false });
});

test('cancel discards edited values; reopening with previous settings restores them', () => {
  edit('work', '35');
  edit('break', '7');
  act(() => Array.from(host.querySelectorAll('button')).find(b => b.textContent === '取消')!.click());
  expect(onCancel).toHaveBeenCalledTimes(1);
  expect(onSave).not.toHaveBeenCalled();
  act(() => root.render(null));
  render();
  expect(host.querySelector<HTMLInputElement>('#work')!.value).toBe('50');
  expect(host.querySelector<HTMLInputElement>('#break')!.value).toBe('10');
});
