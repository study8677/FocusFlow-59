import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TimerMode, TimerStatus } from '../types.ts';
import { idleTimerSeconds } from './timerSettings.ts';

test('idle break follows shorter and longer settings with zero elapsed progress', () => {
  for (const minutes of [5, 15]) {
    const seconds = idleTimerSeconds(TimerStatus.IDLE, TimerMode.BREAK, 25, minutes);
    assert.equal(seconds, minutes * 60);
    assert.equal((minutes * 60 - seconds!) / (minutes * 60), 0);
  }
});
test('idle work is updated and live or paused phases are left untouched', () => {
  assert.equal(idleTimerSeconds(TimerStatus.IDLE, TimerMode.WORK, 30, 5), 1800);
  for (const mode of [TimerMode.WORK, TimerMode.BREAK]) {
    for (const status of [TimerStatus.RUNNING, TimerStatus.PAUSED]) {
      assert.equal(idleTimerSeconds(status, mode, 30, 5), undefined);
    }
  }
});
