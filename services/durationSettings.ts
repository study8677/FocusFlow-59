// Keep the draft as text until save, so empty and invalid edits are not coerced.
export function parseDuration(draft: string, max: number): number | null {
  if (!draft || /[^0-9]/.test(draft)) return null;
  const minutes = Number(draft);
  return Number.isInteger(minutes) && minutes >= 1 && minutes <= max ? minutes : null;
}
