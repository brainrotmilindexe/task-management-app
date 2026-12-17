import { useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  BarChart3,
  CheckCircle2,
  Flame,
  FolderKanban,
  Target,
  Timer as TimerIcon,
  Trophy,
  type LucideIcon,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useApp } from '../store/AppContext';
import type { Priority } from '../types';
import { PRIORITY_META } from '../types';
import { Button, EmptyState, PageHeader, ProgressBar, Segmented } from '../components/ui';
import {
  addDaysToKey,
  isoToDateKey,
  lastNDays,
  parseDateKey,
  startOfWeek,
  toDateKey,
} from '../lib/dates';
import {
  completionsByDay,
  computeStreaks,
  cx,
  formatMinutes,
  isOverdue,
  priorityColorVar,
  projectProgress,
} from '../lib/utils';

type RangeKey = '7' | '30' | '90';

const PRIORITY_ORDER: Priority[] = ['urgent', 'high', 'medium', 'low'];

const PRIORITY_CHART_COLORS: Record<Priority, string> = {
  urgent: 'var(--error)',
  high: 'var(--warning)',
  medium: 'var(--primary)',
  low: 'var(--text-2)',
};

interface TooltipEntry {
  value?: number | string;
  dataKey?: string | number;
  name?: string | number;
  payload?: {
    fullLabel?: string;
    count?: number;
    daily?: number;
    average?: number;
    name?: string;
    key?: string;
    value?: number;
  };
}

interface ChartTooltipProps {
  active?: boolean;
  payload?: ReadonlyArray<TooltipEntry>;
}

function DailyTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const count = d?.count ?? 0;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="font-semibold text-ink">{d?.fullLabel}</p>
      <p className="mt-0.5 text-muted">
        {count} {count === 1 ? 'task' : 'tasks'} completed
      </p>
    </div>
  );
}

function WeeklyTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  const count = d?.count ?? 0;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="font-semibold text-ink">{d?.fullLabel}</p>
      <p className="mt-0.5 text-muted">
        {count} {count === 1 ? 'task' : 'tasks'} completed
      </p>
    </div>
  );
}

function TrendTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const d = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="font-semibold text-ink">{d?.fullLabel}</p>
      <p className="mt-1 flex items-center gap-1.5 text-muted">
        <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: 'var(--primary)' }} />
        {d?.daily ?? 0} completed that day
      </p>
      <p className="mt-0.5 flex items-center gap-1.5 text-muted">
        <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: 'var(--accent)' }} />
        {d?.average ?? 0} seven-day average
      </p>
    </div>
  );
}

function PriorityTooltip({ active, payload }: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  const name = entry.payload?.name ?? String(entry.name ?? '');
  const value = Number(entry.value ?? entry.payload?.value ?? 0);
  const key = (entry.payload?.key ?? 'medium') as Priority;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="flex items-center gap-1.5 font-semibold text-ink">
        <span aria-hidden="true" className="h-2 w-2 rounded-full" style={{ background: priorityColorVar(key) }} />
        {name}
      </p>
      <p className="mt-0.5 text-muted">
        {value} open {value === 1 ? 'task' : 'tasks'}
      </p>
    </div>
  );
}

function ChartEmpty({ title, description }: { title: string; description: string }) {
  return (
    <div className="flex flex-col items-center justify-center px-4 py-10 text-center">
      <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-xl bg-elevated text-muted">
        <BarChart3 size={18} aria-hidden="true" />
      </div>
      <p className="text-sm font-medium text-ink">{title}</p>
      <p className="mt-1 max-w-sm text-xs leading-relaxed text-muted">{description}</p>
    </div>
  );
}

function ChartCard({
  title,
  subtitle,
  children,
  className,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cx('card overflow-hidden', className)}>
      <div className="border-b border-line px-4 py-3 sm:px-5">
        <h2 className="section-title">{title}</h2>
        {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
      </div>
      <div className="p-3 sm:p-4">{children}</div>
    </section>
  );
}

function KpiCard({
  label,
  value,
  hint,
  icon: Icon,
  iconClass,
}: {
  label: string;
  value: string | number;
  hint: string;
  icon: LucideIcon;
  iconClass: string;
}) {
  return (
    <article className="card p-4 transition-shadow duration-200 hover:shadow-pop">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[13px] font-medium text-muted">{label}</p>
          <p className="mt-1 font-display text-[26px] font-extrabold leading-none tabular-nums text-ink sm:text-3xl">
            {value}
          </p>
        </div>
        <span className={cx('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl', iconClass)}>
          <Icon size={18} aria-hidden="true" />
        </span>
      </div>
      <p className="mt-2.5 text-xs text-muted">{hint}</p>
    </article>
  );
}

export default function Analytics() {
  const { tasks, projects, sessions } = useApp();
  const navigate = useNavigate();
  const [range, setRange] = useState<RangeKey>('7');
  const days = Number(range);

  const data = useMemo(() => {
    const keys = lastNDays(days);
    const keySet = new Set(keys);
    const completedByDay = completionsByDay(tasks);

    const daily = keys.map((key) => {
      const d = parseDateKey(key);
      return {
        key,
        label:
          days === 7
            ? d.toLocaleDateString(undefined, { weekday: 'short' })
            : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        fullLabel: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
        count: completedByDay[key] ?? 0,
      };
    });
    const completedInRange = daily.reduce((sum, d) => sum + d.count, 0);

    // Weekly totals (Monday-based weeks).
    const weeklyMap = new Map<string, { weekKey: string; count: number; label: string; fullLabel: string }>();
    for (const key of keys) {
      const weekStartKey = toDateKey(startOfWeek(parseDateKey(key)));
      let entry = weeklyMap.get(weekStartKey);
      if (!entry) {
        const ws = parseDateKey(weekStartKey);
        entry = {
          weekKey: weekStartKey,
          count: 0,
          label: ws.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
          fullLabel: `Week of ${ws.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}`,
        };
        weeklyMap.set(weekStartKey, entry);
      }
      entry.count += completedByDay[key] ?? 0;
    }
    const weekly = Array.from(weeklyMap.values());

    // Seven-day rolling average trend.
    const trend = keys.map((key) => {
      let sum = 0;
      for (let i = 0; i < 7; i++) sum += completedByDay[addDaysToKey(key, -i)] ?? 0;
      const d = parseDateKey(key);
      return {
        key,
        label:
          days === 7
            ? d.toLocaleDateString(undefined, { weekday: 'short' })
            : d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
        fullLabel: d.toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }),
        daily: completedByDay[key] ?? 0,
        average: Math.round((sum / 7) * 10) / 10,
      };
    });

    const dueInRange = tasks.filter((t) => t.dueDate && keySet.has(t.dueDate));
    const dueDone = dueInRange.filter((t) => t.status === 'completed').length;
    const completionRate = dueInRange.length > 0 ? Math.round((dueDone / dueInRange.length) * 100) : null;

    const open = tasks.filter((t) => t.status !== 'completed');
    const overdue = tasks.filter(isOverdue);
    const overdueByPriority = PRIORITY_ORDER.map((p) => ({
      priority: p,
      count: overdue.filter((t) => t.priority === p).length,
    }));
    const overdueRate = open.length > 0 ? Math.round((overdue.length / open.length) * 100) : 0;

    const priorityData = PRIORITY_ORDER.map((p) => ({
      key: p,
      name: PRIORITY_META[p].label,
      value: open.filter((t) => t.priority === p).length,
    })).filter((d) => d.value > 0);

    const focusSessions = sessions.filter(
      (s) => s.completed && (s.mode === 'focus' || s.mode === 'custom') && keySet.has(isoToDateKey(s.endedAt)),
    );
    const focusMinutes = focusSessions.reduce((sum, s) => sum + s.duration, 0);

    return {
      daily,
      weekly,
      trend,
      completedInRange,
      completionRate,
      dueDone,
      dueTotal: dueInRange.length,
      openCount: open.length,
      overdue,
      overdueByPriority,
      overdueRate,
      priorityData,
      focusCount: focusSessions.length,
      focusMinutes,
    };
  }, [tasks, sessions, days]);

  const streaks = useMemo(() => computeStreaks(tasks), [tasks]);

  const projectRows = useMemo(
    () =>
      [...projects]
        .sort((a, b) => {
          if (a.status !== b.status) return a.status === 'active' ? -1 : 1;
          return a.createdAt.localeCompare(b.createdAt);
        })
        .slice(0, 6)
        .map((project) => ({ project, progress: projectProgress(tasks, project.id) })),
    [projects, tasks],
  );

  const hasAnyData = tasks.length > 0 || sessions.length > 0;
  const maxOverdue = Math.max(1, ...data.overdueByPriority.map((d) => d.count));

  return (
    <>
      <PageHeader
        title="Your Productivity"
        description="Real numbers from your own tasks and focus sessions. Nothing here is simulated."
        actions={
          <Segmented<RangeKey>
            ariaLabel="Analytics date range"
            value={range}
            onChange={setRange}
            options={[
              { value: '7', label: '7 days' },
              { value: '30', label: '30 days' },
              { value: '90', label: '90 days' },
            ]}
          />
        }
      />

      {!hasAnyData ? (
        <div className="card">
          <EmptyState
            icon={BarChart3}
            title="No productivity data yet"
            description="Analytics are built only from your real activity. Complete a task or finish a focus session and your charts will appear here."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => navigate('/tasks/all')}>Open My Tasks</Button>
                <Button variant="secondary" onClick={() => navigate('/focus')}>
                  Open Focus Mode
                </Button>
              </div>
            }
          />
        </div>
      ) : (
        <div className="space-y-4">
          {/* KPI cards */}
          <section aria-label="Key metrics" className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
            <KpiCard
              label="Completed in period"
              value={data.completedInRange}
              hint={`Average ${(data.completedInRange / days).toFixed(1)} per day`}
              icon={CheckCircle2}
              iconClass="bg-success-soft text-success"
            />
            <KpiCard
              label="Completion rate"
              value={data.completionRate == null ? '—' : `${data.completionRate}%`}
              hint={
                data.completionRate == null
                  ? 'No tasks were due in this period'
                  : `${data.dueDone} of ${data.dueTotal} tasks due in period`
              }
              icon={Target}
              iconClass="bg-primary-soft text-primary"
            />
            <KpiCard
              label="Overdue now"
              value={data.overdue.length}
              hint={
                data.openCount === 0
                  ? 'No open tasks'
                  : `${data.overdueRate}% of ${data.openCount} open ${data.openCount === 1 ? 'task' : 'tasks'}`
              }
              icon={AlertTriangle}
              iconClass="bg-error-soft text-error"
            />
            <KpiCard
              label="Focus time in period"
              value={formatMinutes(data.focusMinutes)}
              hint={`${data.focusCount} completed focus ${data.focusCount === 1 ? 'session' : 'sessions'}`}
              icon={TimerIcon}
              iconClass="bg-accent-soft text-accent"
            />
          </section>

          {/* Streaks */}
          <section className="card flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5" aria-label="Productivity streaks">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-warning-soft text-warning">
                <Flame size={21} aria-hidden="true" />
              </span>
              <div>
                <h2 className="section-title">Productivity streak</h2>
                <p className="mt-0.5 text-xs text-muted">
                  A streak counts consecutive days with at least one completed task. Only your real history counts.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-elevated px-4 py-2.5 text-center">
                <p className="font-display text-2xl font-extrabold leading-none tabular-nums text-ink">{streaks.current}</p>
                <p className="mt-1 text-[11px] text-muted">Current streak (days)</p>
              </div>
              <div className="rounded-xl bg-elevated px-4 py-2.5 text-center">
                <p className="flex items-center justify-center gap-1 font-display text-2xl font-extrabold leading-none tabular-nums text-ink">
                  {streaks.longest}
                  <Trophy size={14} className="text-warning" aria-hidden="true" />
                </p>
                <p className="mt-1 text-[11px] text-muted">Longest streak (days)</p>
              </div>
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-3">
            <div className="space-y-4 lg:col-span-2">
              {/* Daily completed */}
              <ChartCard
                title="Daily completed tasks"
                subtitle={`Tasks completed per day · last ${days} days`}
              >
                {data.completedInRange === 0 ? (
                  <ChartEmpty
                    title="No completed tasks in this period"
                    description="Complete a task, or choose a longer date range. Only tasks with a completion record are counted."
                  />
                ) : (
                  <div className="h-[250px] w-full" role="img" aria-label={`Bar chart of tasks completed per day over the last ${days} days`}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.daily} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} accessibilityLayer>
                        <CartesianGrid stroke="var(--chart-grid)" vertical={false} strokeDasharray="3 3" />
                        <XAxis
                          dataKey="label"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: 'var(--text-2)', fontSize: 11 }}
                          interval="preserveStartEnd"
                          minTickGap={18}
                          dy={6}
                        />
                        <YAxis
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: 'var(--text-2)', fontSize: 11 }}
                          width={38}
                        />
                        <Tooltip content={<DailyTooltip />} cursor={{ fill: 'var(--hover)' }} wrapperStyle={{ outline: 'none' }} />
                        <Bar dataKey="count" fill="var(--primary)" radius={[5, 5, 0, 0]} maxBarSize={days === 7 ? 36 : 16} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </ChartCard>

              {/* Weekly productivity */}
              <ChartCard title="Weekly productivity" subtitle="Completed tasks per week (Monday to Sunday)">
                {data.completedInRange === 0 ? (
                  <ChartEmpty
                    title="No weekly activity yet"
                    description="Weekly totals appear after you complete tasks. Try a longer date range to see more history."
                  />
                ) : (
                  <div className="h-[220px] w-full" role="img" aria-label="Bar chart of completed tasks per week">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.weekly} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} accessibilityLayer>
                        <CartesianGrid stroke="var(--chart-grid)" vertical={false} strokeDasharray="3 3" />
                        <XAxis
                          dataKey="label"
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: 'var(--text-2)', fontSize: 11 }}
                          interval="preserveStartEnd"
                          minTickGap={12}
                          dy={6}
                        />
                        <YAxis
                          allowDecimals={false}
                          tickLine={false}
                          axisLine={false}
                          tick={{ fill: 'var(--text-2)', fontSize: 11 }}
                          width={38}
                        />
                        <Tooltip content={<WeeklyTooltip />} cursor={{ fill: 'var(--hover)' }} wrapperStyle={{ outline: 'none' }} />
                        <Bar dataKey="count" fill="var(--primary-2)" radius={[6, 6, 0, 0]} maxBarSize={44} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </ChartCard>

              {/* Trend */}
              <ChartCard title="Productivity trend" subtitle="Daily completions compared with the seven-day rolling average">
                {data.completedInRange === 0 ? (
                  <ChartEmpty
                    title="No trend to show yet"
                    description="The trend line uses completed tasks per day and a seven-day average. Complete tasks to build a trend."
                  />
                ) : (
                  <>
                    <div className="mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-muted">
                      <span className="inline-flex items-center gap-1.5">
                        <span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ background: 'var(--primary)' }} />
                        Daily completions
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span aria-hidden="true" className="h-0.5 w-4 rounded-full" style={{ background: 'var(--accent)' }} />
                        Seven-day average
                      </span>
                    </div>
                    <div className="h-[240px] w-full" role="img" aria-label="Line chart of daily task completions and the seven-day rolling average">
                      <ResponsiveContainer width="100%" height="100%">
                        <LineChart data={data.trend} margin={{ top: 8, right: 8, left: -18, bottom: 0 }} accessibilityLayer>
                          <CartesianGrid stroke="var(--chart-grid)" vertical={false} strokeDasharray="3 3" />
                          <XAxis
                            dataKey="label"
                            tickLine={false}
                            axisLine={false}
                            tick={{ fill: 'var(--text-2)', fontSize: 11 }}
                            interval="preserveStartEnd"
                            minTickGap={18}
                            dy={6}
                          />
                          <YAxis
                            allowDecimals={false}
                            tickLine={false}
                            axisLine={false}
                            tick={{ fill: 'var(--text-2)', fontSize: 11 }}
                            width={38}
                          />
                          <Tooltip content={<TrendTooltip />} wrapperStyle={{ outline: 'none' }} />
                          <Line
                            type="monotone"
                            dataKey="average"
                            stroke="var(--accent)"
                            strokeWidth={2.5}
                            dot={false}
                            activeDot={{ r: 4 }}
                          />
                          <Line
                            type="monotone"
                            dataKey="daily"
                            stroke="var(--primary)"
                            strokeWidth={2}
                            dot={days === 7 ? { r: 2.5, strokeWidth: 0, fill: 'var(--primary)' } : false}
                            activeDot={{ r: 4 }}
                          />
                        </LineChart>
                      </ResponsiveContainer>
                    </div>
                  </>
                )}
              </ChartCard>
            </div>

            <div className="space-y-4">
              {/* Priority distribution */}
              <ChartCard title="Priority distribution" subtitle="Current open tasks by priority">
                {data.priorityData.length === 0 ? (
                  <ChartEmpty
                    title="No open tasks"
                    description="Every task is completed, or there are no tasks yet. Priority distribution uses open tasks."
                  />
                ) : (
                  <>
                    <div className="relative h-[200px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart accessibilityLayer>
                          <Pie
                            data={data.priorityData}
                            dataKey="value"
                            nameKey="name"
                            innerRadius={54}
                            outerRadius={80}
                            paddingAngle={2}
                            stroke="var(--surface)"
                            strokeWidth={2}
                          >
                            {data.priorityData.map((entry) => (
                              <Cell key={entry.key} fill={PRIORITY_CHART_COLORS[entry.key]} />
                            ))}
                          </Pie>
                          <Tooltip content={<PriorityTooltip />} wrapperStyle={{ outline: 'none' }} />
                        </PieChart>
                      </ResponsiveContainer>
                      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
                        <span className="font-display text-2xl font-extrabold leading-none tabular-nums text-ink">
                          {data.openCount}
                        </span>
                        <span className="mt-1 text-[11px] text-muted">open tasks</span>
                      </div>
                    </div>
                    <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1.5">
                      {data.priorityData.map((entry) => (
                        <li key={entry.key} className="flex items-center justify-between gap-2 text-[12px]">
                          <span className="inline-flex items-center gap-1.5 text-muted">
                            <span
                              aria-hidden="true"
                              className="h-2 w-2 rounded-full"
                              style={{ background: PRIORITY_CHART_COLORS[entry.key] }}
                            />
                            {entry.name}
                          </span>
                          <span className="font-semibold tabular-nums text-ink">
                            {entry.value}
                            <span className="ml-1 font-normal text-muted">
                              ({Math.round((entry.value / data.openCount) * 100)}%)
                            </span>
                          </span>
                        </li>
                      ))}
                    </ul>
                  </>
                )}
              </ChartCard>

              {/* Project progress */}
              <ChartCard title="Project progress" subtitle="Completion from linked tasks">
                {projectRows.length === 0 ? (
                  <ChartEmpty
                    title="No projects yet"
                    description="Create a project and link tasks to see completion progress here."
                  />
                ) : (
                  <div className="space-y-3">
                    {projectRows.map(({ project, progress }) => (
                      <div key={project.id}>
                        <div className="mb-1 flex items-center justify-between gap-2 text-[13px]">
                          <span className="flex min-w-0 items-center gap-2 font-medium text-ink">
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
                          className="h-1.5"
                          value={progress.percent}
                          color={project.color}
                          label={`${project.name} progress`}
                        />
                        <p className="mt-1 text-[11px] text-muted">
                          {progress.total === 0
                            ? 'No tasks linked yet'
                            : `${progress.done} of ${progress.total} tasks completed`}
                          {project.status === 'archived' ? ' · Archived' : ''}
                        </p>
                      </div>
                    ))}
                    {projects.length > 6 && (
                      <p className="flex items-center gap-1.5 text-[11px] text-muted">
                        <FolderKanban size={12} aria-hidden="true" /> Showing 6 of {projects.length} projects.
                      </p>
                    )}
                  </div>
                )}
              </ChartCard>

              {/* Overdue statistics */}
              <ChartCard title="Overdue statistics" subtitle="As of today">
                {data.overdue.length === 0 ? (
                  <div className="flex flex-col items-center px-4 py-6 text-center">
                    <CheckCircle2 size={22} className="mb-2 text-success" aria-hidden="true" />
                    <p className="text-sm font-medium text-ink">No overdue tasks</p>
                    <p className="mt-1 text-xs text-muted">Every open task is still within its due date.</p>
                  </div>
                ) : (
                  <>
                    <div className="mb-3 flex items-end justify-between gap-2">
                      <div>
                        <p className="font-display text-3xl font-extrabold leading-none tabular-nums text-ink">
                          {data.overdue.length}
                        </p>
                        <p className="mt-1 text-xs text-muted">
                          overdue {data.overdue.length === 1 ? 'task' : 'tasks'} · {data.overdueRate}% of open tasks
                        </p>
                      </div>
                    </div>
                    <div className="space-y-2">
                      {data.overdueByPriority.map((row) => (
                        <div key={row.priority} className="flex items-center gap-2.5 text-[12px]">
                          <span className="w-14 shrink-0 text-muted">{PRIORITY_META[row.priority].label}</span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-elevated">
                            <div
                              className="h-full rounded-full transition-[width] duration-500"
                              style={{
                                width: `${(row.count / maxOverdue) * 100}%`,
                                background: priorityColorVar(row.priority),
                              }}
                            />
                          </div>
                          <span className="w-5 shrink-0 text-right font-semibold tabular-nums text-ink">{row.count}</span>
                        </div>
                      ))}
                    </div>
                    <p className="mt-3 text-[11px] text-muted">
                      Open My Tasks and choose the Overdue view to work through them.
                    </p>
                  </>
                )}
              </ChartCard>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
