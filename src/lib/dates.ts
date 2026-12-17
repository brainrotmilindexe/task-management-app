/**
 * Date helpers. All dates are handled in the user's local timezone and
 * persisted as local calendar keys (YYYY-MM-DD) so a task due "today" stays
 * due today regardless of UTC offset.
 */

export function pad2(n: number): string {
  return n < 10 ? `0${n}` : `${n}`;
}

export function toDateKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`;
}

/** Parse a YYYY-MM-DD key into local midnight. Never uses UTC parsing. */
export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0);
}

export function todayKey(): string {
  return toDateKey(new Date());
}

export function addDaysToKey(key: string, days: number): string {
  const d = parseDateKey(key);
  d.setDate(d.getDate() + days);
  return toDateKey(d);
}

export function addMonthsToKey(key: string, months: number): string {
  const d = parseDateKey(key);
  const day = d.getDate();
  d.setDate(1);
  d.setMonth(d.getMonth() + months);
  const lastDay = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  d.setDate(Math.min(day, lastDay));
  return toDateKey(d);
}

/** Advance a due date by one recurrence interval. */
export function nextRecurrenceKey(
  dueDate: string | null,
  recurrence: 'daily' | 'weekly' | 'monthly',
): string {
  const base = dueDate ?? todayKey();
  if (recurrence === 'daily') return addDaysToKey(base, 1);
  if (recurrence === 'weekly') return addDaysToKey(base, 7);
  return addMonthsToKey(base, 1);
}

export function isSameDayKey(a: Date, key: string): boolean {
  return toDateKey(a) === key;
}

/** ISO timestamp -> local date key */
export function isoToDateKey(iso: string): string {
  return toDateKey(new Date(iso));
}

export function diffDaysFromToday(key: string): number {
  const today = parseDateKey(todayKey()).getTime();
  const target = parseDateKey(key).getTime();
  return Math.round((target - today) / 86400000);
}

/** Monday-based start of week. */
export function startOfWeek(date: Date): Date {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - day);
  return d;
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function getMonthGrid(year: number, month: number): Date[] {
  // Returns 42 local dates (6 weeks) covering the month, starting on Monday.
  const first = new Date(year, month, 1);
  const start = startOfWeek(first);
  const cells: Date[] = [];
  for (let i = 0; i < 42; i++) {
    cells.push(new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  }
  return cells;
}

export function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

export function formatLongDate(date: Date): string {
  return date.toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatShortDate(key: string): string {
  const d = parseDateKey(key);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

export function formatMonthYear(date: Date): string {
  return date.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
}

/** "Today", "Tomorrow", "Yesterday", else "Mon, Dec 15" */
export function formatRelativeDate(key: string): string {
  const diff = diffDaysFromToday(key);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  const d = parseDateKey(key);
  const sameYear = d.getFullYear() === new Date().getFullYear();
  return d.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    ...(sameYear ? {} : { year: 'numeric' }),
  });
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) +
    ' at ' +
    d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

export function formatTime(time: string | null): string {
  if (!time) return '';
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h)) return '';
  const hour12 = ((h + 11) % 12) + 1;
  const suffix = h >= 12 ? 'PM' : 'AM';
  return `${hour12}:${pad2(m || 0)} ${suffix}`;
}

export function timeToMinutes(time: string | null): number | null {
  if (!time) return null;
  const [h, m] = time.split(':').map(Number);
  if (Number.isNaN(h)) return null;
  return h * 60 + (m || 0);
}

export function isValidDateKey(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = parseDateKey(value);
  return toDateKey(d) === value;
}

export function isValidTime(value: unknown): value is string {
  return typeof value === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
}

/** Last N date keys ending today (oldest first). */
export function lastNDays(n: number): string[] {
  const keys: string[] = [];
  const now = new Date();
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
    keys.push(toDateKey(d));
  }
  return keys;
}
