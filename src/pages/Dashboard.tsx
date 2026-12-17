import { useMemo, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  CalendarClock,
  CalendarDays,
  CheckCircle2,
  Clock,
  FolderPlus,
  ListTodo,
  Plus,
  Timer,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../store/AppContext';
import { Button, EmptyState, PriorityBadge, ProgressBar } from '../components/ui';
import { TaskItem } from '../components/TaskItem';
import {
  formatLongDate,
  formatRelativeDate,
  formatTime,
  lastNDays,
  parseDateKey,
  todayKey,
} from '../lib/dates';
import {
  compareByDue,
  completionsByDay,
  cx,
  formatMinutes,
  isOverdue,
  projectProgress,
} from '../lib/utils';

function SectionCard({
  title,
  action,
  children,
  className,
  bodyClassName,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
  bodyClassName?: string;
}) {
  return (
    <section className={cx('card flex flex-col overflow-hidden', className)}>
      <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
        <h2 className="section-title">{title}</h2>
        {action}
      </div>
      <div className={cx('flex-1', bodyClassName ?? 'p-3 sm:p-4')}>{children}</div>
    </section>
  );
}

interface ProductivityTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<{ value?: number | string; payload?: { fullLabel?: string; count?: number } }>;
}

function ProductivityTooltip({ active, payload }: ProductivityTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const datum = payload[0].payload;
  const count = typeof datum?.count === 'number' ? datum.count : 0;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="font-semibold text-ink">{datum?.fullLabel ?? ''}</p>
      <p className="mt-0.5 text-muted">
        {count} {count === 1 ? 'task' : 'tasks'} completed
      </p>
    </div>
  );
}

function Greeting() {
  const { tasks } = useApp();
  const now = new Date();
  const today = todayKey();

  const stats = useMemo(() => {
    const overdue = tasks.filter(isOverdue).length;
    const todays = tasks.filter((t) => t.dueDate === today);
    const doneToday = todays.filter((t) => t.status === 'completed').length;
    return { overdue, totalToday: todays.length, doneToday };
  }, [tasks, today]);

  let message: string;
  if (tasks.length === 0) {
    message = 'Your workspace is ready. Add your first task, or load the sample workspace to explore.';
  } else if (stats.overdue > 0) {
    message = `You have ${stats.overdue} overdue ${stats.overdue === 1 ? 'task' : 'tasks'}. Start with the most urgent one.`;
  } else if (stats.totalToday > 0 && stats.doneToday === stats.totalToday) {
    message = 'Everything on today\u2019s list is done. Well planned.';
  } else if (stats.totalToday > 0) {
    message = `${stats.doneToday} of ${stats.totalToday} tasks done today. Keep the momentum going.`;
  } else if (now.getHours() < 12) {
    message = 'A clear morning plan sets up a focused day.';
  } else if (now.getHours() < 17) {
    message = 'No tasks are scheduled for today. Pick one priority and block time for it.';
  } else {
    message = 'No tasks are scheduled for today. Review tomorrow and plan ahead.';
  }

  return (
    <header className="mb-6">
      <p className="mb-1.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted">
        <CalendarDays size={14} aria-hidden="true" />
        {formatLongDate(now)}
      </p>
      <h1 className="page-title text-balance">Good day! Let&apos;s make today productive.</h1>
      <p className="mt-1.5 max-w-2xl text-sm text-muted">{message}</p>
    </header>
  );
}

export default function Dashboard() {
  const {
    tasks,
    projects,
    prefs,
    openTaskModal,
    openProjectModal,
    toggleTask,
    deleteTask,
    loadSampleData,
  } = useApp();
  const navigate = useNavigate();
  const today = todayKey();

  const stats = useMemo(() => {
    const total = tasks.length;
    const completed = tasks.filter((t) => t.status === 'completed').length;
    const pending = total - completed;
    const overdue = tasks.filter(isOverdue).length;
    return {
      total,
      completed,
      pending,
      overdue,
      percent: total > 0 ? Math.round((completed / total) * 100) : 0,
    };
  }, [tasks]);

  const todayTasks = useMemo(
    () =>
      tasks
        .filter((t) => t.dueDate === today)
        .sort((a, b) => {
          if ((a.status === 'completed') !== (b.status === 'completed')) {
            return a.status === 'completed' ? 1 : -1;
          }
          return compareByDue(a, b);
        }),
    [tasks, today],
  );
  const todayDone = todayTasks.filter((t) => t.status === 'completed').length;
  const todayPercent = todayTasks.length > 0 ? Math.round((todayDone / todayTasks.length) * 100) : 0;
  const minutesToday = todayTasks
    .filter((t) => t.status !== 'completed')
    .reduce((sum, t) => sum + (t.estimate ?? 0), 0);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const upcoming = useMemo(
    () =>
      tasks
        .filter((t) => t.status !== 'completed' && t.dueDate)
        .sort(compareByDue)
        .slice(0, 6),
    [tasks],
  );

  const activeProjects = useMemo(
    () => projects.filter((p) => p.status === 'active').slice(0, 5),
    [projects],
  );

  const chartData = useMemo(() => {
    const byDay = completionsByDay(tasks);
    return lastNDays(7).map((key) => {
      const d = parseDateKey(key);
      return {
        key,
        label: d.toLocaleDateString(undefined, { weekday: 'short' }),
        fullLabel: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
        count: byDay[key] ?? 0,
      };
    });
  }, [tasks]);
  const weekCompleted = chartData.reduce((sum, d) => sum + d.count, 0);

  const isEmptyWorkspace = tasks.length === 0 && projects.length === 0;

  const statCards = [
    {
      label: 'Total Tasks',
      value: stats.total,
      hint: `${projects.length} ${projects.length === 1 ? 'project' : 'projects'}`,
      icon: ListTodo,
      iconClass: 'bg-primary-soft text-primary',
    },
    {
      label: 'Completed Tasks',
      value: stats.completed,
      hint: `${stats.percent}% of all tasks`,
      icon: CheckCircle2,
      iconClass: 'bg-success-soft text-success',
    },
    {
      label: 'Pending Tasks',
      value: stats.pending,
      hint: `${todayTasks.length - todayDone} due today`,
      icon: Clock,
      iconClass: 'bg-accent-soft text-accent',
    },
    {
      label: 'Overdue Tasks',
      value: stats.overdue,
      hint: stats.overdue === 0 ? 'Nothing overdue' : 'Needs attention',
      icon: AlertTriangle,
      iconClass: 'bg-error-soft text-error',
    },
  ];

  const quickActions = [
    {
      label: 'Add Task',
      hint: 'Capture something new',
      icon: Plus,
      run: () => openTaskModal({ defaults: { dueDate: today } }),
    },
    {
      label: 'Create Project',
      hint: 'Group related work',
      icon: FolderPlus,
      run: () => openProjectModal(),
    },
    {
      label: 'Open Calendar',
      hint: 'See your schedule',
      icon: CalendarDays,
      run: () => navigate('/calendar'),
    },
    {
      label: 'Start Focus Session',
      hint: `${prefs.focus.focusMinutes}-minute deep work`,
      icon: Timer,
      run: () => navigate('/focus'),
    },
  ];

  return (
    <>
      <Greeting />

      {isEmptyWorkspace && (
        <section className="card mb-5 flex flex-col gap-4 border-primary bg-primary-soft p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div>
            <h2 className="section-title">Welcome to your workspace</h2>
            <p className="mt-1 max-w-xl text-sm text-muted">
              Everything is stored on this device, so your tasks stay private and available offline.
              Add a task to begin, or load a realistic sample workspace to explore every feature.
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <Button onClick={() => openTaskModal()}>
              <Plus size={16} aria-hidden="true" /> Add first task
            </Button>
            <Button variant="secondary" onClick={loadSampleData}>
              Load sample workspace
            </Button>
          </div>
        </section>
      )}

      {/* Statistics */}
      <section aria-label="Task statistics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <article key={card.label} className="card p-4 transition-shadow duration-200 hover:shadow-pop">
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-muted">{card.label}</p>
                  <p className="mt-1 font-display text-[26px] font-extrabold leading-none tabular-nums text-ink sm:text-3xl">
                    {card.value}
                  </p>
                </div>
                <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', card.iconClass)}>
                  <Icon size={18} aria-hidden="true" />
                </span>
              </div>
              <p className="mt-2.5 text-xs text-muted">{card.hint}</p>
            </article>
          );
        })}
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          {/* Today's progress */}
          <section className="card p-4 sm:p-5" aria-label="Today's progress">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="section-title">Today&apos;s Progress</h2>
                <p className="mt-1 text-sm text-muted">
                  {todayTasks.length > 0
                    ? `${todayDone} of ${todayTasks.length} tasks completed today`
                    : 'No tasks are scheduled for today yet.'}
                </p>
              </div>
              <div className="flex items-baseline gap-1">
                <span className="font-display text-3xl font-extrabold tabular-nums text-ink">{todayPercent}%</span>
                <span className="text-xs text-muted">complete</span>
              </div>
            </div>
            <ProgressBar
              className="mt-4 h-2.5"
              value={todayPercent}
              color="var(--accent)"
              label="Today's completion progress"
            />
            <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
              <span>
                {todayTasks.length - todayDone} remaining
                {minutesToday > 0 ? ` · about ${formatMinutes(minutesToday)} of work planned` : ''}
              </span>
              {todayTasks.length === 0 ? (
                <Button size="sm" variant="soft" onClick={() => openTaskModal({ defaults: { dueDate: today } })}>
                  <Plus size={14} aria-hidden="true" /> Plan today
                </Button>
              ) : (
                <Link to="/planner" className="inline-flex items-center gap-1 font-medium text-primary hover:underline">
                  Open planner <ArrowRight size={13} aria-hidden="true" />
                </Link>
              )}
            </div>
          </section>

          {/* Today's tasks */}
          <SectionCard
            title="Today's Tasks"
            action={
              <Link
                to="/tasks/today"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
              >
                View all <ArrowRight size={13} aria-hidden="true" />
              </Link>
            }
          >
            {todayTasks.length === 0 ? (
              <EmptyState
                compact
                icon={CalendarClock}
                title="Nothing scheduled for today"
                description="Add a task with today's date, or open the planner to choose your priorities."
                action={
                  <Button size="sm" onClick={() => openTaskModal({ defaults: { dueDate: today } })}>
                    <Plus size={15} aria-hidden="true" /> Add task for today
                  </Button>
                }
              />
            ) : (
              <div className="space-y-2">
                {todayTasks.slice(0, 6).map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    project={task.projectId ? projectMap.get(task.projectId) : undefined}
                    onEdit={(t) => openTaskModal({ taskId: t.id })}
                    onToggle={(t) => toggleTask(t.id)}
                    onDelete={(t) => deleteTask(t.id)}
                  />
                ))}
                {todayTasks.length > 6 && (
                  <Link
                    to="/tasks/today"
                    className="flex items-center justify-center gap-1 rounded-xl px-3 py-2 text-[13px] font-medium text-primary transition-colors hover:bg-hover"
                  >
                    View all {todayTasks.length} tasks due today <ArrowRight size={13} aria-hidden="true" />
                  </Link>
                )}
              </div>
            )}
          </SectionCard>

          {/* Productivity chart */}
          <SectionCard
            title="Productivity"
            action={
              <span className="text-xs text-muted">
                Last 7 days · {weekCompleted} completed
              </span>
            }
            bodyClassName="p-4 sm:p-5"
          >
            {weekCompleted === 0 ? (
              <EmptyState
                compact
                icon={CheckCircle2}
                title="No completions in the last 7 days"
                description="Complete a task and this chart will start to show your daily progress."
                action={
                  <Button size="sm" variant="secondary" onClick={() => openTaskModal({ defaults: { dueDate: today } })}>
                    Add a task
                  </Button>
                }
              />
            ) : (
              <div className="h-[230px] w-full" role="img" aria-label="Bar chart of tasks completed per day over the last seven days">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 8, right: 4, left: -18, bottom: 0 }} accessibilityLayer>
                    <CartesianGrid stroke="var(--chart-grid)" vertical={false} strokeDasharray="3 3" />
                    <XAxis
                      dataKey="label"
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--text-2)', fontSize: 12 }}
                      dy={6}
                    />
                    <YAxis
                      allowDecimals={false}
                      tickLine={false}
                      axisLine={false}
                      tick={{ fill: 'var(--text-2)', fontSize: 11 }}
                      width={40}
                    />
                    <Tooltip
                      content={<ProductivityTooltip />}
                      cursor={{ fill: 'var(--hover)' }}
                      wrapperStyle={{ outline: 'none' }}
                    />
                    <Bar dataKey="count" fill="var(--primary)" radius={[6, 6, 0, 0]} maxBarSize={38} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </SectionCard>
        </div>

        <div className="space-y-4">
          {/* Quick actions */}
          <SectionCard title="Quick Actions">
            <div className="grid gap-2">
              {quickActions.map((action) => {
                const Icon = action.icon;
                return (
                  <button
                    key={action.label}
                    type="button"
                    onClick={action.run}
                    className="flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5 text-left transition-all duration-150 hover:border-primary hover:bg-hover active:scale-[0.99]"
                  >
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary-soft text-primary">
                      <Icon size={17} aria-hidden="true" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[13px] font-semibold text-ink">{action.label}</span>
                      <span className="block truncate text-[11px] text-muted">{action.hint}</span>
                    </span>
                    <ArrowRight size={15} className="shrink-0 text-muted" aria-hidden="true" />
                  </button>
                );
              })}
            </div>
          </SectionCard>

          {/* Upcoming deadlines */}
          <SectionCard
            title="Upcoming Deadlines"
            action={
              <Link
                to="/calendar"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
              >
                Calendar <ArrowRight size={13} aria-hidden="true" />
              </Link>
            }
          >
            {upcoming.length === 0 ? (
              <EmptyState
                compact
                icon={CalendarClock}
                title="No upcoming deadlines"
                description="Tasks with a due date appear here in calendar order."
                action={
                  <Button size="sm" variant="secondary" onClick={() => openTaskModal()}>
                    <Plus size={14} aria-hidden="true" /> Add task
                  </Button>
                }
              />
            ) : (
              <ul className="space-y-1">
                {upcoming.map((task) => {
                  const overdue = isOverdue(task);
                  const d = parseDateKey(task.dueDate as string);
                  const project = task.projectId ? projectMap.get(task.projectId) : undefined;
                  return (
                    <li key={task.id}>
                      <button
                        type="button"
                        onClick={() => openTaskModal({ taskId: task.id })}
                        className="flex w-full items-center gap-3 rounded-xl px-2 py-2 text-left transition-colors hover:bg-hover"
                      >
                        <span
                          className={cx(
                            'flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl leading-none',
                            overdue ? 'bg-error-soft text-error' : 'bg-elevated text-muted',
                          )}
                        >
                          <span className="text-[9px] font-semibold uppercase tracking-wide">
                            {d.toLocaleDateString(undefined, { month: 'short' })}
                          </span>
                          <span className={cx('mt-0.5 text-sm font-bold', overdue ? 'text-error' : 'text-ink')}>
                            {d.getDate()}
                          </span>
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-medium text-ink">{task.title}</span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] text-muted">
                            <span className={overdue ? 'font-medium text-error' : ''}>
                              {overdue ? 'Overdue' : formatRelativeDate(task.dueDate as string)}
                              {task.dueTime ? ` · ${formatTime(task.dueTime)}` : ''}
                            </span>
                            {project && (
                              <span className="inline-flex items-center gap-1">
                                <span
                                  aria-hidden="true"
                                  className="h-1.5 w-1.5 rounded-full"
                                  style={{ background: project.color }}
                                />
                                <span className="max-w-[110px] truncate">{project.name}</span>
                              </span>
                            )}
                          </span>
                        </span>
                        <PriorityBadge priority={task.priority} className="hidden sm:inline-flex" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </SectionCard>

          {/* Project overview */}
          <SectionCard
            title="Project Overview"
            action={
              <Link
                to="/projects"
                className="inline-flex items-center gap-1 text-[13px] font-medium text-primary hover:underline"
              >
                View all <ArrowRight size={13} aria-hidden="true" />
              </Link>
            }
          >
            {activeProjects.length === 0 ? (
              <EmptyState
                compact
                icon={FolderPlus}
                title="No active projects"
                description="Create a project to group tasks and track progress automatically."
                action={
                  <Button size="sm" variant="secondary" onClick={() => openProjectModal()}>
                    <Plus size={14} aria-hidden="true" /> Create project
                  </Button>
                }
              />
            ) : (
              <div className="space-y-1">
                {activeProjects.map((project) => {
                  const progress = projectProgress(tasks, project.id);
                  return (
                    <Link
                      key={project.id}
                      to={`/projects/${project.id}`}
                      className="block rounded-xl px-2 py-2 transition-colors hover:bg-hover"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="flex min-w-0 items-center gap-2 text-[13px] font-medium text-ink">
                          <span
                            aria-hidden="true"
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{ background: project.color }}
                          />
                          <span className="truncate">{project.name}</span>
                        </span>
                        <span className="shrink-0 text-xs font-semibold tabular-nums text-muted">
                          {progress.percent}%
                        </span>
                      </div>
                      <ProgressBar
                        className="mt-2 h-1.5"
                        value={progress.percent}
                        color={project.color}
                        label={`${project.name} progress`}
                      />
                      <p className="mt-1 text-[11px] text-muted">
                        {progress.done} of {progress.total} {progress.total === 1 ? 'task' : 'tasks'} completed
                      </p>
                    </Link>
                  );
                })}
              </div>
            )}
          </SectionCard>
        </div>
      </div>
    </>
  );
}
