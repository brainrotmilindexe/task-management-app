import { useMemo, useState, type DragEvent } from 'react';
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock,
  GripVertical,
  Plus,
  Star,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { Task } from '../types';
import { PRIORITY_META } from '../types';
import {
  Badge,
  Button,
  PageHeader,
  PriorityBadge,
  TaskCheckbox,
} from '../components/ui';
import {
  addDaysToKey,
  formatRelativeDate,
  formatShortDate,
  formatTime,
  pad2,
  parseDateKey,
  startOfWeek,
  toDateKey,
  todayKey,
} from '../lib/dates';
import { compareByDue, cx, sortByPriority } from '../lib/utils';

const HOURS = Array.from({ length: 15 }, (_, i) => i + 7); // 07:00 to 21:00

function timeToHour(time: string | null): number | null {
  if (!time) return null;
  const [h] = time.split(':').map(Number);
  return Number.isFinite(h) ? h : null;
}

function AgendaTaskRow({
  task,
  projectName,
  projectColor,
  onToggle,
  onEdit,
  onTimeChange,
  onUnassignTime,
  onDragStart,
  onDragEnd,
}: {
  task: Task;
  projectName?: string;
  projectColor?: string;
  onToggle: () => void;
  onEdit: () => void;
  onTimeChange: (value: string) => void;
  onUnassignTime?: () => void;
  onDragStart: (event: DragEvent<HTMLElement>) => void;
  onDragEnd: () => void;
}) {
  const completed = task.status === 'completed';
  return (
    <div
      draggable
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2 py-1.5 transition-colors hover:border-primary"
    >
      <span className="hidden shrink-0 cursor-grab text-muted sm:block" aria-hidden="true">
        <GripVertical size={14} />
      </span>
      <TaskCheckbox
        checked={completed}
        onChange={onToggle}
        label={completed ? `Reopen task "${task.title}"` : `Complete task "${task.title}"`}
      />
      <button type="button" onClick={onEdit} className="min-w-0 flex-1 text-left">
        <span
          className={cx(
            'block truncate text-[13px] font-medium',
            completed ? 'text-muted line-through' : 'text-ink',
          )}
        >
          {task.title}
        </span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted">
          {task.status === 'in-progress' && !completed && <span className="font-medium text-accent">In progress</span>}
          {completed && <span className="font-medium text-success">Completed</span>}
          {!completed && task.priority !== 'low' && (
            <span>{PRIORITY_META[task.priority].label} priority</span>
          )}
          {projectName && (
            <span className="inline-flex min-w-0 items-center gap-1">
              <span
                aria-hidden="true"
                className="h-1.5 w-1.5 shrink-0 rounded-full"
                style={{ background: projectColor ?? 'var(--primary)' }}
              />
              <span className="truncate">{projectName}</span>
            </span>
          )}
        </span>
      </button>
      {task.estimate != null && task.estimate > 0 && (
        <span className="hidden shrink-0 text-[11px] tabular-nums text-muted sm:inline">{task.estimate}m</span>
      )}
      <input
        type="time"
        value={task.dueTime ?? ''}
        onChange={(e) => onTimeChange(e.target.value)}
        aria-label={`Time for task "${task.title}"`}
        title="Set or change the time"
        className="h-7 w-[92px] shrink-0 rounded-lg border border-line bg-surface px-1.5 text-[11px] text-ink outline-none focus:border-primary"
      />
      {onUnassignTime && (
        <button
          type="button"
          onClick={onUnassignTime}
          aria-label={`Remove time from task "${task.title}"`}
          title="Move to Anytime"
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-ink"
        >
          <X size={13} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}

export default function Planner() {
  const {
    tasks,
    projects,
    openTaskModal,
    updateTask,
    toggleTask,
    toast,
  } = useApp();

  const today = todayKey();
  const [selectedDate, setSelectedDate] = useState(today);
  const [draggingId, setDraggingId] = useState<string | null>(null);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const weekStart = startOfWeek(parseDateKey(selectedDate));
  const weekDays = useMemo(
    () =>
      Array.from({ length: 7 }, (_, i) => {
        const d = new Date(weekStart.getFullYear(), weekStart.getMonth(), weekStart.getDate() + i);
        const key = toDateKey(d);
        const count = tasks.filter((t) => t.dueDate === key && t.status !== 'completed').length;
        return { key, date: d, count };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [selectedDate, tasks],
  );

  const dayTasks = useMemo(() => tasks.filter((t) => t.dueDate === selectedDate), [tasks, selectedDate]);
  const planned = useMemo(
    () =>
      dayTasks
        .filter((t) => t.dueTime)
        .sort((a, b) => {
          const at = (timeToHour(a.dueTime) ?? 0) * 60 + Number(a.dueTime?.slice(3) ?? 0);
          const bt = (timeToHour(b.dueTime) ?? 0) * 60 + Number(b.dueTime?.slice(3) ?? 0);
          if (at !== bt) return at - bt;
          return compareByDue(a, b);
        }),
    [dayTasks],
  );
  const anytime = useMemo(() => dayTasks.filter((t) => !t.dueTime).sort(compareByDue), [dayTasks]);
  const unscheduled = useMemo(
    () =>
      tasks
        .filter((t) => !t.dueDate && t.status !== 'completed')
        .sort((a, b) => sortByPriority(a, b) || a.order - b.order),
    [tasks],
  );

  const priorities = useMemo(
    () =>
      [...planned, ...anytime]
        .filter((t) => t.status !== 'completed')
        .sort((a, b) => sortByPriority(a, b) || compareByDue(a, b))
        .slice(0, 3),
    [planned, anytime],
  );

  const doneCount = dayTasks.filter((t) => t.status === 'completed').length;
  const estimateMinutes = dayTasks
    .filter((t) => t.status !== 'completed')
    .reduce((sum, t) => sum + (t.estimate ?? 0), 0);

  const slotTasks: Record<number, Task[]> = {};
  for (const t of planned) {
    const hour = timeToHour(t.dueTime);
    if (hour != null && hour >= HOURS[0] && hour <= HOURS[HOURS.length - 1]) {
      (slotTasks[hour] ??= []).push(t);
    }
  }
  const earlyTasks = planned.filter((t) => {
    const h = timeToHour(t.dueTime);
    return h != null && h < HOURS[0];
  });
  const lateTasks = planned.filter((t) => {
    const h = timeToHour(t.dueTime);
    return h != null && h > HOURS[HOURS.length - 1];
  });

  const handleDragStart = (event: DragEvent<HTMLElement>, taskId: string) => {
    setDraggingId(taskId);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', taskId);
  };

  const handleDragEnd = () => setDraggingId(null);

  const scheduleToHour = (taskId: string, hour: number) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    updateTask(taskId, { dueDate: selectedDate, dueTime: `${pad2(hour)}:00` });
  };

  const handleSlotDrop = (event: DragEvent<HTMLDivElement>, hour: number) => {
    event.preventDefault();
    const id = draggingId ?? event.dataTransfer.getData('text/plain');
    setDraggingId(null);
    if (id) scheduleToHour(id, hour);
  };

  const setTime = (task: Task, value: string) => {
    updateTask(task.id, { dueDate: selectedDate, dueTime: value || null });
  };

  const addToDay = (task: Task) => {
    updateTask(task.id, { dueDate: selectedDate });
    toast(`Added to ${formatShortDate(selectedDate)}.`, { tone: 'success', duration: 2200 });
  };

  const weekLabel = `${weekDays[0].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })} – ${weekDays[6].date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}`;

  const rowProps = (task: Task) => ({
    task,
    projectName: task.projectId ? projectMap.get(task.projectId)?.name : undefined,
    projectColor: task.projectId ? projectMap.get(task.projectId)?.color : undefined,
    onToggle: () => toggleTask(task.id),
    onEdit: () => openTaskModal({ taskId: task.id }),
    onTimeChange: (value: string) => setTime(task, value),
    onDragStart: (event: DragEvent<HTMLElement>) => handleDragStart(event, task.id),
    onDragEnd: handleDragEnd,
  });

  return (
    <>
      <PageHeader
        title="Planner"
        description="Plan your week, choose daily priorities and block time for focused work."
        actions={
          <Button onClick={() => openTaskModal({ defaults: { dueDate: selectedDate } })}>
            <Plus size={16} aria-hidden="true" /> New task
          </Button>
        }
      />

      {/* Week selector */}
      <section className="card mb-4 p-3 sm:p-4" aria-label="Choose a day">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setSelectedDate(addDaysToKey(selectedDate, -7))}
              aria-label="Previous week"
            >
              <ChevronLeft size={18} aria-hidden="true" />
            </Button>
            <Button variant="secondary" size="sm" onClick={() => setSelectedDate(today)}>
              Today
            </Button>
            <Button
              variant="secondary"
              size="icon"
              onClick={() => setSelectedDate(addDaysToKey(selectedDate, 7))}
              aria-label="Next week"
            >
              <ChevronRight size={18} aria-hidden="true" />
            </Button>
            <h2 className="ml-1 font-display text-sm font-bold tracking-tight text-ink sm:text-base" aria-live="polite">
              {weekLabel}
            </h2>
          </div>
          <p className="hidden items-center gap-1.5 text-xs text-muted sm:flex">
            <CalendarDays size={13} aria-hidden="true" />
            Open tasks shown per day
          </p>
        </div>
        <div className="grid grid-cols-7 gap-1 sm:gap-2">
          {weekDays.map(({ key, date, count }) => {
            const isSelected = key === selectedDate;
            const isToday = key === today;
            return (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedDate(key)}
                aria-pressed={isSelected}
                aria-label={`${date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}, ${count} open ${count === 1 ? 'task' : 'tasks'}`}
                className={cx(
                  'flex flex-col items-center gap-0.5 rounded-xl border px-0.5 py-2 transition-colors',
                  isSelected
                    ? 'border-primary bg-primary text-on-primary'
                    : isToday
                      ? 'border-primary bg-primary-soft text-primary hover:brightness-95'
                      : 'border-line bg-surface text-ink hover:bg-hover',
                )}
              >
                <span className={cx('text-[10px] font-semibold uppercase tracking-wide', !isSelected && 'text-muted')}>
                  {date.toLocaleDateString(undefined, { weekday: 'short' })}
                </span>
                <span className="font-display text-base font-bold leading-tight tabular-nums">{date.getDate()}</span>
                <span className={cx('text-[10px] leading-tight tabular-nums', !isSelected && 'text-muted')}>
                  {count > 0 ? `${count} ${count === 1 ? 'task' : 'tasks'}` : '—'}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        {/* Daily agenda */}
        <section className="card min-w-0 overflow-hidden lg:col-span-2" aria-label={`Daily agenda for ${formatRelativeDate(selectedDate)}`}>
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line px-4 py-3 sm:px-5">
            <div>
              <h2 className="section-title">
                Daily agenda · {selectedDate === today ? 'Today' : formatShortDate(selectedDate)}
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                {planned.length} planned with a time · {anytime.length} anytime · {doneCount} completed
                {estimateMinutes > 0 ? ` · about ${Math.round(estimateMinutes / 6) / 10}h of work` : ''}
              </p>
            </div>
            <Button size="sm" onClick={() => openTaskModal({ defaults: { dueDate: selectedDate } })}>
              <Plus size={15} aria-hidden="true" /> Add task
            </Button>
          </div>

          <div className="p-3 sm:p-4">
            {/* Anytime tasks */}
            <div className="mb-4">
              <div className="mb-2 flex items-center gap-2 px-1">
                <h3 className="text-[13px] font-semibold text-ink">Anytime</h3>
                <span className="text-[11px] text-muted">No specific time yet</span>
              </div>
              {anytime.length === 0 ? (
                <p className="rounded-xl border border-dashed border-line px-3 py-3 text-xs text-muted">
                  Tasks added to this day without a time appear here. Set a time to move a task into the timeline.
                </p>
              ) : (
                <div className="space-y-1.5">
                  {anytime.map((task) => (
                    <AgendaTaskRow key={task.id} {...rowProps(task)} />
                  ))}
                </div>
              )}
            </div>

            {earlyTasks.length > 0 && (
              <div className="mb-3 space-y-1.5">
                <p className="px-1 text-[11px] font-medium text-muted">Earlier than 7:00 AM</p>
                {earlyTasks.map((task) => (
                  <AgendaTaskRow key={task.id} {...rowProps(task)} onUnassignTime={() => setTime(task, '')} />
                ))}
              </div>
            )}

            {/* Timeline */}
            <div className="space-y-1">
              {HOURS.map((hour) => {
                const items = slotTasks[hour] ?? [];
                const timeLabel = formatTime(`${pad2(hour)}:00`);
                return (
                  <div key={hour} className="flex items-start gap-2 sm:gap-3">
                    <div className="w-14 shrink-0 pt-2.5 text-right text-[11px] font-medium tabular-nums text-muted sm:w-16">
                      {timeLabel}
                    </div>
                    <div
                      onDragOver={(event) => {
                        event.preventDefault();
                        event.dataTransfer.dropEffect = 'move';
                      }}
                      onDrop={(event) => handleSlotDrop(event, hour)}
                      className={cx(
                        'min-h-[50px] flex-1 rounded-xl border p-1.5 transition-colors',
                        items.length > 0 ? 'border-line bg-bg' : 'border-dashed border-line',
                        draggingId && 'border-primary bg-primary-soft',
                      )}
                    >
                      {items.length === 0 ? (
                        <div className="flex h-full min-h-[36px] items-center justify-center px-1 text-[11px] text-muted">
                          {draggingId ? `Drop to plan at ${timeLabel}` : ''}
                        </div>
                      ) : (
                        <div className="space-y-1.5">
                          {items.map((task) => (
                            <AgendaTaskRow
                              key={task.id}
                              {...rowProps(task)}
                              onUnassignTime={() => setTime(task, '')}
                            />
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {lateTasks.length > 0 && (
              <div className="mt-3 space-y-1.5">
                <p className="px-1 text-[11px] font-medium text-muted">After 9:00 PM</p>
                {lateTasks.map((task) => (
                  <AgendaTaskRow key={task.id} {...rowProps(task)} onUnassignTime={() => setTime(task, '')} />
                ))}
              </div>
            )}

            <p className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 px-1 text-[11px] text-muted">
              <span className="inline-flex items-center gap-1.5">
                <Clock size={12} aria-hidden="true" /> Planned: a task with a time
              </span>
              <span>Anytime: a task on this day without a time</span>
              <span>In progress and Completed labels mark task status</span>
            </p>
          </div>
        </section>

        <div className="min-w-0 space-y-4">
          {/* Daily priorities */}
          <section className="card" aria-label="Daily priorities">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <h2 className="section-title">Daily priorities</h2>
              <Star size={16} className="text-warning" aria-hidden="true" />
            </div>
            <div className="p-3.5">
              {priorities.length === 0 ? (
                <div className="text-center">
                  <p className="text-[13px] text-muted">No open tasks for this day yet.</p>
                  <Button
                    size="sm"
                    variant="soft"
                    className="mt-2.5"
                    onClick={() => openTaskModal({ defaults: { dueDate: selectedDate } })}
                  >
                    <Plus size={14} aria-hidden="true" /> Add a task
                  </Button>
                </div>
              ) : (
                <ol className="space-y-2.5">
                  {priorities.map((task, index) => (
                    <li key={task.id} className="flex items-start gap-2.5">
                      <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-soft text-[11px] font-bold text-primary">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <button
                          type="button"
                          onClick={() => openTaskModal({ taskId: task.id })}
                          className="block w-full text-left text-[13px] font-medium leading-snug text-ink transition-colors hover:text-primary"
                        >
                          {task.title}
                        </button>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5">
                          <PriorityBadge priority={task.priority} />
                          {task.dueTime && (
                            <span className="inline-flex items-center gap-1 text-[11px] text-muted">
                              <Clock size={11} aria-hidden="true" /> {formatTime(task.dueTime)}
                            </span>
                          )}
                        </div>
                      </div>
                    </li>
                  ))}
                </ol>
              )}
              {priorities.length > 0 && priorities.length < 3 && (
                <p className="mt-3 text-[11px] text-muted">
                  Add {3 - priorities.length} more {priorities.length === 2 ? 'task' : 'tasks'} to fill your top three.
                </p>
              )}
            </div>
          </section>

          {/* Unscheduled tasks */}
          <section className="card" aria-label="Unscheduled tasks">
            <div className="flex items-center justify-between gap-2 border-b border-line px-4 py-3">
              <div>
                <h2 className="section-title">Unscheduled tasks</h2>
                <p className="mt-0.5 text-[11px] text-muted">No due date yet. Add one to this day.</p>
              </div>
              <Badge tone="neutral">{unscheduled.length}</Badge>
            </div>
            <div className="p-3.5">
              {unscheduled.length === 0 ? (
                <p className="text-[13px] text-muted">Everything has a date. Nothing is waiting here.</p>
              ) : (
                <ul className="space-y-1.5">
                  {unscheduled.slice(0, 8).map((task) => (
                    <li
                      key={task.id}
                      draggable
                      onDragStart={(e) => handleDragStart(e, task.id)}
                      onDragEnd={handleDragEnd}
                      className="flex items-center gap-2 rounded-xl border border-line bg-surface px-2 py-1.5 transition-colors hover:border-primary"
                    >
                      <span className="hidden shrink-0 cursor-grab text-muted sm:block" aria-hidden="true">
                        <GripVertical size={14} />
                      </span>
                      <TaskCheckbox
                        checked={false}
                        onChange={() => toggleTask(task.id)}
                        label={`Complete task "${task.title}"`}
                      />
                      <button
                        type="button"
                        onClick={() => openTaskModal({ taskId: task.id })}
                        className="min-w-0 flex-1 truncate text-left text-[13px] font-medium text-ink transition-colors hover:text-primary"
                      >
                        {task.title}
                      </button>
                      <Button size="sm" variant="soft" onClick={() => addToDay(task)} aria-label={`Add "${task.title}" to ${formatShortDate(selectedDate)}`}>
                        Add to day
                      </Button>
                    </li>
                  ))}
                </ul>
              )}
              {unscheduled.length > 8 && (
                <p className="mt-2.5 text-[11px] text-muted">+{unscheduled.length - 8} more in My Tasks.</p>
              )}
            </div>
          </section>
        </div>
      </div>
    </>
  );
}
