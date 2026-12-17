import type { AppData, Prefs } from '../types';

export const APP_NAME = 'Task Management App';
export const APP_TAGLINE = 'Plan clearly. Focus deeply. Finish consistently.';
export const APP_VERSION = '1.0.0';

export const DEFAULT_PREFS: Prefs = {
  theme: 'light',
  accent: null,
  defaultPriority: 'medium',
  defaultCalendarView: 'month',
  notifications: {
    dueReminders: true,
    overdue: true,
    focusComplete: true,
    browserEnabled: false,
  },
  focus: {
    focusMinutes: 25,
    shortMinutes: 5,
    longMinutes: 15,
    ambient: true,
  },
  sidebarCollapsed: false,
  notificationsSeenAt: new Date(0).toISOString(),
};

export const EMPTY_DATA: AppData = {
  tasks: [],
  projects: [],
  notes: [],
  sessions: [],
  prefs: DEFAULT_PREFS,
};
