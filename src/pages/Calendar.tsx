import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Plus,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { CalendarView, Task } from '../types';
import { PRIORITY_META } from '../types';
import {
  Button,
  EmptyState,
  PageHeader,
  Segmented,
} from '../components/ui';
import { TaskItem } from '../components/TaskItem';
import {
  formatLongDate,
  formatMonthYear,
  getMonthGrid,
  parseDateKey,
  startOfWeek,
  toDateKey,
  todayKey,
} from '../lib/dates';
import { compareByDue, cx, isOverdue, priorityColorVar } from '../lib/utils';

const WEEKDAYS = Array.from({ length: 7 }, (_, i) => {
  const d = new Date(2024, 0, 1 + i); // 1 Jan 2024 is a Monday
  return d.toLocaleDateString(undefined, { weekday: 'short' });
});

function longLabel(key: string): string {
  return parseDateKey(key).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
}

function weekRangeLabel(start: Date): string {
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
  const startText = start.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const endText = end.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    ...(start.getFullYear() !== end.getFullYear() ? { year: 'numeric' } : {}),
  });
  return `${startText} – ${endText}`;
}

function TaskChip({
  task,
  onOpen,
  className,
}: {
  task: Task;
  onOpen: (task: Task) => void;
  className?: string;
}) {
  const completed = task.status === 'completed';
  const overdue = isOverdue(task);
  const priorityLabel = PRIORITY_META[task.priority].label;
  return (
    <button
      type="button"
      onClick={(event) => {
        event.stopPropagation();
        onOpen(task);
      }}
      title={`${task.title} — ${priorityLabel} priority${overdue ? ' (overdue)' : ''}`}
      aria-label={`Open task "${task.title}", ${priorityLabel} priority${overdue ? ', overdue' : ''}${completed ? ', completed' : ''}`}
      className={cx(
        'flex w-full items-center gap-1.5 rounded-md px-1.5 py-1 text-left text-[11px] font-medium leading-tight transition-colors',
        completed
          ? 'bg-elevated text-muted line-through'
          : overdue
            ? 'bg-error-soft text-ink hover:brightness-95'
            : 'bg-elevated text-ink hover:bg-primary-soft',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ background: completed ? 'var(--text-2)' : priorityColorVar(task.priority) }}
      />
      <span className="truncate">{task.title}</span>
    </button>
  );
}

export default function CalendarPage() {
  const {
    tasks,
    projects,
    prefs,
    updatePrefs,
    openTaskModal,
    toggleTask,
    deleteTask,
    duplicateTask,
  } = useApp();

  const [view, setView] = useState<CalendarView>(prefs.defaultCalendarView);
  const [cursor, setCursor] = useState<Date>(() => {
    const now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), now.getDate());
  });
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' ? window.matchMedia('(max-width: 639px)').matches : false,
  );

  useEffect(() => {
    const media = window.matchMedia('(max-width: 639px)');
    const onChange = () => setIsMobile(media.matches);
    media.addEventListener('change', onChange);
    return () => media.removeEventListener('change', onChange);
  }, []);

  // Keep the view in sync if the default changes in Settings.
  useEffect(() => {
    setView(prefs.defaultCalendarView);
  }, [prefs.defaultCalendarView]);

  const today = todayKey();
  const cursorKey = toDateKey(cursor);
  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const tasksByDate = useMemo(() => {
    const map: Record<string, Task[]> = {};
    for (const t of tasks) {
      if (!t.dueDate) continue;
      (map[t.dueDate] ??= []).push(t);
    }
    for (const key of Object.keys(map)) {
      map[key].sort(compareByDue);
    }
    return map;
  }, [tasks]);

  const changeView = (next: CalendarView) => {
    setView(next);
    updatePrefs({ defaultCalendarView: next });
  };

  const step = (direction: -1 | 1) => {
    setCursor((prev) => {
      if (view === 'month') return new Date(prev.getFullYear(), prev.getMonth() + direction, 1);
      if (view === 'week') return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + direction * 7);
      return new Date(prev.getFullYear(), prev.getMonth(), prev.getDate() + direction);
    });
  };

  const goToday = () => {
    const now = new Date();
    setCursor(new Date(now.getFullYear(), now.getMonth(), now.getDate()));
  };

  const title =
    view === 'month'
      ? formatMonthYear(cursor)
      : view === 'week'
        ? weekRangeLabel(startOfWeek(cursor))
        : formatLongDate(cursor);

  const addForDate = (key: string) => openTaskModal({ defaults: { dueDate: key } });

  const openDay = (key: string) => {
    setCursor(parseDateKey(key));
    setView('day');
  };

  const shiftKey = view === 'month' ? 'month' : view === 'week' ? 'week' : 'day';

  return (
    <>
      <PageHeader
        title="Calendar"
        description="See deadlines and plan ahead across months, weeks and days."
        actions={
          <Button onClick={() => openTaskModal({ defaults: { dueDate: cursorKey } })}>
            <Plus size={16} aria-hidden="true" /> New task
          </Button>
        }
      />

      <div className="card mb-4 flex flex-col gap-3 p-3 sm:p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="icon" onClick={() => step(-1)} aria-label={`Previous ${shiftKey}`}>
            <ChevronLeft size={18} aria-hidden="true" />
          </Button>
          <Button variant="secondary" size="sm" onClick={goToday}>
            Today
          </Button>
          <Button variant="secondary" size="icon" onClick={() => step(1)} aria-label={`Next ${shiftKey}`}>
            <ChevronRight size={18} aria-hidden="true" />
          </Button>
          <h2 className="ml-1 font-display text-base font-bold tracking-tight text-ink sm:text-lg" aria-live="polite">
            {title}
          </h2>
        </div>
        <Segmented<CalendarView>
          ariaLabel="Calendar view"
          value={view}
          onChange={changeView}
          options={[
            { value: 'month', label: 'Month' },
            { value: 'week', label: 'Week' },
            { value: 'day', label: 'Day' },
          ]}
        />
      </div>

      {view === 'month' && (
        <section className="card p-2 sm:p-4" aria-label={`Calendar for ${formatMonthYear(cursor)}`}>
          <div className="mb-1.5 grid grid-cols-7 gap-1.5">
            {WEEKDAYS.map((day) => (
              <div key={day} className="px-1 py-1 text-center text-[11px] font-semibold uppercase tracking-wide text-muted">
                {day}
              </div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1.5">
            {getMonthGrid(cursor.getFullYear(), cursor.getMonth()).map((date) => {
              const key = toDateKey(date);
              const inMonth = date.getMonth() === cursor.getMonth();
              const isToday = key === today;
              const dayTasks = tasksByDate[key] ?? [];
              const shown = dayTasks.slice(0, 3);
              const more = dayTasks.length - shown.length;
              return (
                <div
                  key={key}
                  onClick={(event) => {
                    if (event.target === event.currentTarget) {
                      if (isMobile) openDay(key);
                      else addForDate(key);
                    }
                  }}
                  className={cx(
                    'group min-h-[76px] cursor-pointer rounded-xl border p-1.5 transition-colors sm:min-h-[108px] sm:p-2',
                    inMonth ? 'border-line bg-surface hover:border-primary' : 'border-line bg-bg opacity-70 hover:opacity-100',
                    isToday && 'border-primary bg-primary-soft',
                  )}
                >
                  <div className="mb-1 flex items-center justify-between gap-1">
                    <button
                      type="button"
                      onClick={(event) => {
                        event.stopPropagation();
                        if (isMobile) openDay(key);
                        else addForDate(key);
                      }}
                      aria-label={
                        isMobile ? `View tasks on ${longLabel(key)}` : `Add a task on ${longLabel(key)}`
                      }
                      title={isMobile ? `View tasks on ${longLabel(key)}` : `Add a task on ${longLabel(key)}`}
                      className={cx(
                        'flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[12px] font-semibold transition-colors',
                        isToday
                          ? 'bg-primary text-on-primary'
                          : inMonth
                            ? 'text-ink hover:bg-primary-soft hover:text-primary'
                            : 'text-muted hover:bg-elevated',
                      )}
                    >
                      {date.getDate()}
                    </button>
                    <Plus
                      size={13}
                      aria-hidden="true"
                      className="hidden text-primary opacity-0 transition-opacity group-hover:opacity-100 sm:block"
                    />
                  </div>

                  {/* Mobile: compact priority dots and a task count. Tap the cell to open the day. */}
                  <div className="pointer-events-none flex flex-col items-start gap-1 sm:hidden">
                    {dayTasks.length > 0 && (
                      <>
                        <span className="flex max-w-full flex-wrap gap-1" aria-hidden="true">
                          {dayTasks.slice(0, 6).map((task) => (
                            <span
                              key={task.id}
                              className="h-1.5 w-1.5 rounded-full"
                              style={{
                                background:
                                  task.status === 'completed' ? 'var(--text-2)' : priorityColorVar(task.priority),
                                opacity: task.status === 'completed' ? 0.5 : 1,
                              }}
                            />
                          ))}
                        </span>
                        <span className="rounded-full bg-elevated px-1.5 text-[10px] font-semibold leading-4 text-muted">
                          {dayTasks.length}
                          <span className="sr-only"> {dayTasks.length === 1 ? 'task' : 'tasks'}</span>
                        </span>
                      </>
                    )}
                  </div>

                  {/* Desktop: titled task chips. */}
                  <div className="hidden space-y-1 sm:block">
                    {shown.map((task) => (
                      <TaskChip key={task.id} task={task} onOpen={(t) => openTaskModal({ taskId: t.id })} />
                    ))}
                    {more > 0 && (
                      <button
                        type="button"
                        onClick={(event) => {
                          event.stopPropagation();
                          openDay(key);
                        }}
                        aria-label={`Show all ${dayTasks.length} tasks on ${longLabel(key)}`}
                        className="w-full rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium text-primary transition-colors hover:bg-primary-soft"
                      >
                        +{more} more
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-line px-1 pt-3 text-[11px] text-muted">
            <span className="font-medium text-ink">Priority</span>
            {(['urgent', 'high', 'medium', 'low'] as const).map((p) => (
              <span key={p} className="inline-flex items-center gap-1.5">
                <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: priorityColorVar(p) }} />
                {PRIORITY_META[p].label}
              </span>
            ))}
            <span className="ml-auto hidden sm:inline">Select a date number to add a task for that day.</span>
            <span className="sm:hidden">Tap a date to open the day view.</span>
          </div>
        </section>
      )}

      {view === 'week' && <WeekView cursor={cursor} tasksByDate={tasksByDate} onOpenTask={(t) => openTaskModal({ taskId: t.id })} onAdd={addForDate} />}

      {view === 'day' && (
        <section className="card overflow-hidden" aria-label={`Tasks on ${formatLongDate(cursor)}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
            <div>
              <h2 className="section-title">
                {cursorKey === today ? 'Today' : longLabel(cursorKey)}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                {(tasksByDate[cursorKey] ?? []).length === 0
                  ? 'No tasks scheduled'
                  : `${(tasksByDate[cursorKey] ?? []).length} ${(tasksByDate[cursorKey] ?? []).length === 1 ? 'task' : 'tasks'} scheduled`}
              </p>
            </div>
            <Button size="sm" onClick={() => addForDate(cursorKey)}>
              <Plus size={15} aria-hidden="true" /> Add task
            </Button>
          </div>
          <div className="p-3 sm:p-4">
            {(tasksByDate[cursorKey] ?? []).length === 0 ? (
              <EmptyState
                compact
                icon={Plus}
                title="Nothing planned for this day"
                description="Create a task with this due date to see it on your calendar."
                action={
                  <Button size="sm" variant="secondary" onClick={() => addForDate(cursorKey)}>
                    <Plus size={15} aria-hidden="true" /> Add task for this day
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2">
                {(tasksByDate[cursorKey] ?? []).map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    project={task.projectId ? projectMap.get(task.projectId) : undefined}
                    onEdit={(t) => openTaskModal({ taskId: t.id })}
                    onToggle={(t) => toggleTask(t.id)}
                    onDelete={(t) => deleteTask(t.id)}
                    onDuplicate={(t) => duplicateTask(t.id)}
                  />
                ))}
              </div>
            )}
          </div>
        </section>
      )}
    </>
  );
}

function WeekView({
  cursor,
  tasksByDate,
  onOpenTask,
  onAdd,
}: {
  cursor: Date;
  tasksByDate: Record<string, Task[]>;
  onOpenTask: (task: Task) => void;
  onAdd: (key: string) => void;
}) {
  const start = startOfWeek(cursor);
  const days = Array.from({ length: 7 }, (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i));
  const today = todayKey();

  return (
    <section className="grid gap-2 md:grid-cols-7" aria-label={`Week of ${weekRangeLabel(start)}`}>
      {days.map((date) => {
        const key = toDateKey(date);
        const isToday = key === today;
        const dayTasks = tasksByDate[key] ?? [];
        return (
          <div
            key={key}
            className={cx(
              'flex min-h-[150px] flex-col rounded-2xl border p-2.5',
              isToday ? 'border-primary bg-primary-soft' : 'border-line bg-surface',
            )}
          >
            <div className="mb-2 flex items-baseline justify-between gap-2 px-0.5">
              <span className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                {date.toLocaleDateString(undefined, { weekday: 'short' })}
              </span>
              <span
                className={cx(
                  'flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-[13px] font-bold',
                  isToday ? 'bg-primary text-on-primary' : 'text-ink',
                )}
              >
                {date.getDate()}
              </span>
            </div>
            <div className="flex-1 space-y-1">
              {dayTasks.length === 0 ? (
                <p className="px-1 py-2 text-center text-[11px] text-muted">No tasks</p>
              ) : (
                dayTasks.map((task) => <TaskChip key={task.id} task={task} onOpen={onOpenTask} />)
              )}
            </div>
            <button
              type="button"
              onClick={() => onAdd(key)}
              aria-label={`Add a task on ${longLabel(key)}`}
              className="mt-2 flex w-full items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-[11px] font-medium text-muted transition-colors hover:bg-surface hover:text-primary"
            >
              <Plus size={12} aria-hidden="true" /> Add task
            </button>
          </div>
        );
      })}
    </section>
  );
}


