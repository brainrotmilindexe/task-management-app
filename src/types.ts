export type Priority = 'urgent' | 'high' | 'medium' | 'low';
export type TaskStatus = 'todo' | 'in-progress' | 'completed';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';
export type ProjectStatus = 'active' | 'archived';
export type CalendarView = 'month' | 'week' | 'day';
export type ThemeId =
  | 'system'
  | 'light'
  | 'dark'
  | 'midnight'
  | 'ocean'
  | 'forest'
  | 'sunset'
  | 'rose'
  | 'contrast';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  status: TaskStatus;
  dueDate: string | null; // local date key: YYYY-MM-DD
  dueTime: string | null; // local time: HH:mm
  createdAt: string; // ISO timestamp
  completedAt: string | null; // ISO timestamp
  projectId: string | null;
  tags: string[];
  subtasks: Subtask[];
  recurrence: Recurrence;
  estimate: number | null; // minutes
  notes: string;
  order: number;
  sample?: boolean;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  color: string;
  createdAt: string;
  targetDate: string | null;
  status: ProjectStatus;
  sample?: boolean;
}

export interface Note {
  id: string;
  title: string;
  body: string;
  projectId: string | null;
  pinned: boolean;
  createdAt: string;
  updatedAt: string;
  sample?: boolean;
}

export type FocusMode = 'focus' | 'short' | 'long' | 'custom';

export interface FocusSession {
  id: string;
  mode: FocusMode;
  duration: number; // minutes
  taskId: string | null;
  startedAt: string;
  endedAt: string;
  completed: boolean;
  sample?: boolean;
}

export interface NotificationPrefs {
  dueReminders: boolean;
  overdue: boolean;
  focusComplete: boolean;
  browserEnabled: boolean;
}

export interface FocusPrefs {
  focusMinutes: number;
  shortMinutes: number;
  longMinutes: number;
  ambient: boolean;
}

export interface Prefs {
  theme: ThemeId;
  accent: string | null;
  defaultPriority: Priority;
  defaultCalendarView: CalendarView;
  notifications: NotificationPrefs;
  focus: FocusPrefs;
  sidebarCollapsed: boolean;
  notificationsSeenAt: string;
}

export interface AppData {
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  sessions: FocusSession[];
  prefs: Prefs;
}

export interface ToastItem {
  id: string;
  message: string;
  tone: 'success' | 'error' | 'info';
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

export const PRIORITY_META: Record<Priority, { label: string; rank: number }> = {
  urgent: { label: 'Urgent', rank: 0 },
  high: { label: 'High', rank: 1 },
  medium: { label: 'Medium', rank: 2 },
  low: { label: 'Low', rank: 3 },
};

export const STATUS_META: Record<TaskStatus, { label: string }> = {
  todo: { label: 'Not Started' },
  'in-progress': { label: 'In Progress' },
  completed: { label: 'Completed' },
};

export const TASK_VIEWS = ['all', 'today', 'upcoming', 'overdue', 'completed', 'important'] as const;
export type TaskView = (typeof TASK_VIEWS)[number];

export const PROJECT_COLORS = [
  '#635BEB',
  '#2E86DE',
  '#19B89A',
  '#E6A23C',
  '#E0623A',
  '#C2558F',
  '#8A4FD8',
  '#46536B',
];
