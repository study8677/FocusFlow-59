const key = 'focusflow.preferences.v1';
export const defaults = {
  work: 50, breakTime: 10, sound: true, autoStartBreak: false, autoStartWork: false,
};

type Preferences = typeof defaults;

function validated(value: unknown): Preferences | undefined {
  if (!value || typeof value !== 'object') return;
  const { work, breakTime, sound, autoStartBreak, autoStartWork } = value as Preferences;
  if (!Number.isInteger(work) || work < 1 || work > 120 ||
      !Number.isInteger(breakTime) || breakTime < 1 || breakTime > 60 ||
      typeof sound !== 'boolean' || typeof autoStartBreak !== 'boolean' ||
      typeof autoStartWork !== 'boolean') return;
  return { work, breakTime, sound, autoStartBreak, autoStartWork };
}

export function loadPreferences(): Preferences {
  try {
    return validated(JSON.parse(localStorage.getItem(key) ?? 'null')) ?? defaults;
  } catch {
    return defaults;
  }
}

export function savePreferences(value: Preferences) {
  const preferences = validated(value);
  if (!preferences) return;
  try {
    localStorage.setItem(key, JSON.stringify(preferences));
  } catch {
    // Storage can be disabled or full. Settings still apply in this tab.
  }
}
