import { TimerMode, TimerStatus } from '../types.ts';

export function idleTimerSeconds(status: TimerStatus, mode: TimerMode, work: number, breakTime: number): number | undefined {
  if (status !== TimerStatus.IDLE) return undefined;
  return (mode === TimerMode.WORK ? work : breakTime) * 60;
}
