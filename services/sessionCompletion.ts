type Phase = 'WORK' | 'BREAK';
type CompletionReason = 'elapsed' | 'skipped';

export function completedFocusIncrement(mode: Phase, reason: CompletionReason): number {
  return mode === 'WORK' && reason === 'elapsed' ? 1 : 0;
}
