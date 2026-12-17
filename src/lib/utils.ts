import type { Priority, Task } from '../types';
import { PRIORITY_META } from '../types';
import { diffDaysFromToday, isoToDateKey } from './dates';

export function uid(prefix = 'id'): string {
  const random =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${random}`;
}

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

export function isOverdue(task: Task): boolean {
  if (task.status === 'completed' || !task.dueDate) return false;
  return diffDaysFromToday(task.dueDate) < 0;
}

export function isToday(task: Task): boolean {
  return task.dueDate === new Date().toISOString().slice(0, 10) || diffDaysFromToday(task.dueDate ?? '') === 0;
}

export function isUpcoming(task: Task): boolean {
  if (task.status === 'completed' || !task.dueDate) return false;
  const diff = diffDaysFromToday(task.dueDate);
  return diff >= 0 && diff <= 7;
}

export function isImportant(task: Task): boolean {
  return task.priority === 'urgent' || task.priority === 'high';
}

export function sortByPriority(a: Task, b: Task): number {
  return PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
}

/** Sort tasks by due date then time. Tasks without dates go last. */
export function compareByDue(a: Task, b: Task): number {
  if (!a.dueDate && !b.dueDate) return a.order - b.order;
  if (!a.dueDate) return 1;
  if (!b.dueDate) return -1;
  if (a.dueDate !== b.dueDate) return a.dueDate < b.dueDate ? -1 : 1;
  const at = a.dueTime ?? '99:99';
  const bt = b.dueTime ?? '99:99';
  if (at !== bt) return at < bt ? -1 : 1;
  return sortByPriority(a, b);
}

export function formatMinutes(total: number): string {
  if (!total || total <= 0) return '0m';
  const h = Math.floor(total / 60);
  const m = Math.round(total % 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/** Completed tasks grouped by local completion date. */
export function completionsByDay(tasks: Task[]): Record<string, number> {
  const map: Record<string, number> = {};
  for (const t of tasks) {
    if (t.status === 'completed' && t.completedAt) {
      const key = isoToDateKey(t.completedAt);
      map[key] = (map[key] || 0) + 1;
    }
  }
  return map;
}

export function computeStreaks(tasks: Task[]): { current: number; longest: number } {
  const counts = completionsByDay(tasks);
  const days = Object.keys(counts).sort();
  if (days.length === 0) return { current: 0, longest: 0 };

  let longest = 0;
  let run = 0;
  let prev: string | null = null;
  for (const day of days) {
    if (prev) {
      const prevDate = new Date(prev + 'T00:00:00');
      prevDate.setDate(prevDate.getDate() + 1);
      const expected = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, '0')}-${String(prevDate.getDate()).padStart(2, '0')}`;
      run = expected === day ? run + 1 : 1;
    } else {
      run = 1;
    }
    longest = Math.max(longest, run);
    prev = day;
  }

  // Current streak counts back from today (or yesterday if today has no completions yet).
  let current = 0;
  const today = new Date();
  const todayKeyStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  const cursor = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  if (!counts[todayKeyStr]) {
    cursor.setDate(cursor.getDate() - 1);
  }
  for (;;) {
    const key = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (counts[key]) {
      current += 1;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }
  return { current, longest };
}

export function priorityColorVar(p: Priority): string {
  switch (p) {
    case 'urgent':
      return 'var(--error)';
    case 'high':
      return 'var(--warning)';
    case 'medium':
      return 'var(--primary)';
    default:
      return 'var(--text-2)';
  }
}

export function projectProgress(tasks: Task[], projectId: string): { total: number; done: number; percent: number } {
  const list = tasks.filter((t) => t.projectId === projectId);
  const done = list.filter((t) => t.status === 'completed').length;
  return { total: list.length, done, percent: list.length ? Math.round((done / list.length) * 100) : 0 };
}

export function downloadFile(filename: string, content: string, mime: string): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function escapeCsv(value: string | number | null | undefined): string {
  const s = value === null || value === undefined ? '' : String(value);
  if (/[",\n\r]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
  return s;
}

export function clamp(n: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, n));
}

export function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}
