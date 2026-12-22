import type { UserSettings } from '../types';

const SETTINGS_KEY = 'think_platform_settings_v1';

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'light',
  lastRoute: '/curriculum',
  lastActivityLabel: 'رحلة مذاكرة المنهج',
  dismissedLocalNotice: false,
  studentName: '',
  defaultExamTimerEnabled: true,
  focusModeEnabled: false,
};

export function loadSettings(): UserSettings {
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<UserSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      theme: parsed.theme === 'dark' ? 'dark' : 'light',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(partial: Partial<UserSettings>): UserSettings {
  const next: UserSettings = {
    ...loadSettings(),
    ...partial,
  };
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors on small settings; surfaced by dataLayer when critical
  }
  return next;
}

export function resetSettings(): UserSettings {
  try {
    window.localStorage.removeItem(SETTINGS_KEY);
  } catch {
    // ignore
  }
  return { ...DEFAULT_SETTINGS };
}
