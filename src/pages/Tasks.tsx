import { useEffect, useMemo, useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  CalendarClock,
  CalendarDays,
  CheckCheck,
  CheckCircle2,
  ClipboardList,
  Clock,
  Copy,
  LayoutGrid,
  List,
  ListChecks,
  ListTodo,
  Pencil,
  Plus,
  Search,
  SearchX,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { Priority, Project, Task, TaskView } from '../types';
import { PRIORITY_META, TASK_VIEWS } from '../types';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  PriorityBadge,
  ProgressBar,
  Segmented,
  TaskCheckbox,
} from '../components/ui';
import { TaskItem } from '../components/TaskItem';
import { formatRelativeDate, formatTime, todayKey } from '../lib/dates';
import {
  compareByDue,
  cx,
  isOverdue,
  sortByPriority,
} from '../lib/utils';

type SortKey = 'manual' | 'due' | 'priority' | 'created' | 'title';
type Layout = 'list' | 'cards';
type PriorityFilter = 'all' | Priority;
type ProjectFilter = 'all' | 'none' | string;

const VIEW_META: Record<TaskView, { title: string; description: string }> = {
  all: { title: 'My Tasks', description: 'Organize, prioritise and track everything on your list.' },
  today: { title: 'My Tasks', description: 'Everything due today, in one focused view.' },
  upcoming: { title: 'My Tasks', description: 'Tasks with a due date after today, in date order.' },
  overdue: { title: 'My Tasks', description: 'Tasks past their due date that still need attention.' },
  completed: { title: 'My Tasks', description: 'A record of the work you have finished.' },
  important: { title: 'My Tasks', description: 'Open tasks marked as urgent or high priority.' },
};

const VIEW_LABELS: Record<TaskView, string> = {
  all: 'All Tasks',
  today: 'Today',
  upcoming: 'Upcoming',
  overdue: 'Overdue',
  completed: 'Completed',
  important: 'Important',
};

function isTaskView(value: string | undefined): value is TaskView {
  return Boolean(value && (TASK_VIEWS as readonly string[]).includes(value));
}

function matchesView(task: Task, view: TaskView, today: string): boolean {
  switch (view) {
    case 'today':
      return task.dueDate === today;
    case 'upcoming':
      return task.status !== 'completed' && Boolean(task.dueDate) && (task.dueDate as string) > today;
    case 'overdue':
      return isOverdue(task);
    case 'completed':
      return task.status === 'completed';
    case 'important':
      return (task.priority === 'urgent' || task.priority === 'high') && task.status !== 'completed';
    default:
      return true;
  }
}

function sortTasks(list: Task[], sort: SortKey): Task[] {
  const sorted = [...list];
  // Completed tasks sit below open tasks for date and priority sorting.
  const completedLast = (a: Task, b: Task) => Number(a.status === 'completed') - Number(b.status === 'completed');
  switch (sort) {
    case 'manual':
      return sorted.sort((a, b) => a.order - b.order);
    case 'priority':
      return sorted.sort((a, b) => completedLast(a, b) || sortByPriority(a, b) || compareByDue(a, b));
    case 'created':
      return sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    case 'title':
      return sorted.sort((a, b) => a.title.localeCompare(b.title));
    default:
      return sorted.sort((a, b) => completedLast(a, b) || compareByDue(a, b));
  }
}

function SelectAllCheckbox({
  checked,
  indeterminate,
  onChange,
  label,
}: {
  checked: boolean;
  indeterminate: boolean;
  onChange: (next: boolean) => void;
  label: string;
}) {
  const ref = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.indeterminate = indeterminate;
  }, [indeterminate]);
  return (
    <input
      ref={ref}
      type="checkbox"
      checked={checked}
      onChange={(e) => onChange(e.target.checked)}
      aria-label={label}
      className="h-4 w-4 cursor-pointer rounded accent-[var(--primary)]"
    />
  );
}

interface CardHandlers {
  task: Task;
  project?: Project;
  onEdit: (task: Task) => void;
  onToggle: (task: Task) => void;
  onDuplicate: (task: Task) => void;
  onDelete: (task: Task) => void;
  selectable: boolean;
  selected: boolean;
  onSelect: (id: string, next: boolean) => void;
}

function TaskCard({ task, project, onEdit, onToggle, onDuplicate, onDelete, selectable, selected, onSelect }: CardHandlers) {
  const completed = task.status === 'completed';
  const overdue = isOverdue(task);
  const doneSubtasks = task.subtasks.filter((s) => s.done).length;
  const subPercent = task.subtasks.length > 0 ? Math.round((doneSubtasks / task.subtasks.length) * 100) : 0;

  return (
    <article
      onClick={() => onEdit(task)}
      className={cx(
        'card group flex cursor-pointer flex-col gap-3 p-4 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-pop',
        selected && 'border-primary bg-primary-soft',
      )}
    >
      <div className="flex items-center gap-2">
        {selectable && (
          <input
            type="checkbox"
            checked={selected}
            onChange={(e) => onSelect(task.id, e.target.checked)}
            onClick={(e) => e.stopPropagation()}
            aria-label={`Select task "${task.title}"`}
            className="h-4 w-4 cursor-pointer accent-[var(--primary)]"
          />
        )}
        <PriorityBadge priority={task.priority} />
        {task.status === 'in-progress' && !completed && <Badge tone="accent">In Progress</Badge>}
        <div
          className="ml-auto flex items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit task "${task.title}"`}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            <Pencil size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDuplicate(task)}
            aria-label={`Duplicate task "${task.title}"`}
            className="hidden h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink sm:flex"
          >
            <Copy size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Delete task "${task.title}"`}
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-error-soft hover:text-error"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex items-start gap-2.5">
        <span className="mt-0.5">
          <TaskCheckbox
            checked={completed}
            onChange={() => onToggle(task)}
            label={completed ? `Reopen task "${task.title}"` : `Complete task "${task.title}"`}
          />
        </span>
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onEdit(task);
          }}
          className={cx(
            'min-w-0 break-words text-left text-[15px] font-semibold leading-snug transition-colors hover:text-primary',
            completed ? 'text-muted line-through' : 'text-ink',
          )}
        >
          {task.title}
        </button>
      </div>

      {task.description && (
        <p className="line-clamp-2 text-[13px] leading-relaxed text-muted">{task.description}</p>
      )}

      {task.subtasks.length > 0 && (
        <div>
          <div className="mb-1 flex items-center justify-between text-[11px] text-muted">
            <span className="inline-flex items-center gap-1">
              <ListChecks size={12} aria-hidden="true" /> Subtasks
            </span>
            <span>
              {doneSubtasks}/{task.subtasks.length}
            </span>
          </div>
          <ProgressBar className="h-1.5" value={subPercent} color="var(--accent)" label={`Subtasks for ${task.title}`} />
        </div>
      )}

      {task.tags.length > 0 && (
        <div className="flex flex-wrap gap-1">
          {task.tags.slice(0, 4).map((tag) => (
            <span key={tag} className="rounded-md bg-elevated px-1.5 py-0.5 text-[11px] font-medium text-muted">
              #{tag}
            </span>
          ))}
          {task.tags.length > 4 && <span className="text-[11px] text-muted">+{task.tags.length - 4}</span>}
        </div>
      )}

      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1.5 border-t border-line pt-3 text-xs text-muted">
        {task.dueDate ? (
          <span
            className={cx(
              'inline-flex items-center gap-1',
              overdue ? 'font-medium text-error' : task.dueDate === todayKey() && !completed ? 'font-medium text-warning' : '',
            )}
          >
            <CalendarDays size={13} aria-hidden="true" />
            {formatRelativeDate(task.dueDate)}
            {overdue && <span>· Overdue</span>}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={13} aria-hidden="true" /> No due date
          </span>
        )}
        {task.dueTime && (
          <span className="inline-flex items-center gap-1">
            <Clock size={12} aria-hidden="true" /> {formatTime(task.dueTime)}
          </span>
        )}
        {project && (
          <span className="inline-flex min-w-0 items-center gap-1.5">
            <span aria-hidden="true" className="h-2 w-2 shrink-0 rounded-full" style={{ background: project.color }} />
            <span className="max-w-[130px] truncate">{project.name}</span>
          </span>
        )}
        {task.estimate != null && task.estimate > 0 && <span>{task.estimate} min</span>}
      </div>
    </article>
  );
}

export default function Tasks() {
  const params = useParams<{ view?: string }>();
  const view: TaskView = isTaskView(params.view) ? params.view : 'all';
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tagParam = searchParams.get('tag');

  const {
    tasks,
    projects,
    openTaskModal,
    toggleTask,
    deleteTask,
    duplicateTask,
    reorderTasks,
    bulkComplete,
    bulkDelete,
    loadSampleData,
    toast,
    askConfirm,
  } = useApp();

  const today = todayKey();

  const [query, setQuery] = useState('');
  const [sort, setSort] = useState<SortKey>('due');
  const [layout, setLayout] = useState<Layout>('list');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>('all');
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [draggingId, setDraggingId] = useState<string | null>(null);

  // Reset selection and search when switching views.
  useEffect(() => {
    setSelected(new Set());
    setQuery('');
    setDraggingId(null);
  }, [view]);

  // Ensure an invalid view falls back to All Tasks.
  useEffect(() => {
    if (params.view && !isTaskView(params.view)) navigate('/tasks/all', { replace: true });
  }, [params.view, navigate]);

  // Drop selected IDs that no longer exist.
  useEffect(() => {
    setSelected((prev) => {
      if (prev.size === 0) return prev;
      const existing = new Set(tasks.map((t) => t.id));
      const next = new Set([...prev].filter((id) => existing.has(id)));
      return next.size === prev.size ? prev : next;
    });
  }, [tasks]);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const filtersActive = query.trim() !== '' || priorityFilter !== 'all' || projectFilter !== 'all' || Boolean(tagParam);

  const visibleTasks = useMemo(() => {
    let list = tasks.filter((t) => matchesView(t, view, today));
    if (tagParam) {
      const lower = tagParam.toLowerCase();
      list = list.filter((t) => t.tags.some((tag) => tag.toLowerCase() === lower));
    }
    if (priorityFilter !== 'all') list = list.filter((t) => t.priority === priorityFilter);
    if (projectFilter !== 'all') {
      list = projectFilter === 'none' ? list.filter((t) => !t.projectId) : list.filter((t) => t.projectId === projectFilter);
    }
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((t) =>
        [t.title, t.description, t.notes, t.tags.join(' ')].some((field) => field.toLowerCase().includes(q)),
      );
    }
    const sorted = sortTasks(list, sort);
    // In the Completed view, show the most recently finished tasks first by default.
    if (view === 'completed' && sort === 'due') {
      sorted.sort((a, b) => new Date(b.completedAt ?? b.createdAt).getTime() - new Date(a.completedAt ?? a.createdAt).getTime());
    }
    return sorted;
  }, [tasks, view, today, tagParam, priorityFilter, projectFilter, query, sort]);

  const visibleIds = useMemo(() => visibleTasks.map((t) => t.id), [visibleTasks]);
  const selectedVisibleIds = useMemo(() => visibleIds.filter((id) => selected.has(id)), [visibleIds, selected]);
  const selectedCount = selectedVisibleIds.length;
  const allSelected = visibleIds.length > 0 && selectedCount === visibleIds.length;
  const someSelected = selectedCount > 0 && !allSelected;

  const setSelection = (id: string, next: boolean) => {
    setSelected((prev) => {
      const copy = new Set(prev);
      if (next) copy.add(id);
      else copy.delete(id);
      return copy;
    });
  };

  const selectAll = (next: boolean) => {
    setSelected((prev) => {
      const copy = new Set(prev);
      if (next) visibleIds.forEach((id) => copy.add(id));
      else visibleIds.forEach((id) => copy.delete(id));
      return copy;
    });
  };

  const clearFilters = () => {
    setQuery('');
    setPriorityFilter('all');
    setProjectFilter('all');
    if (tagParam) {
      const next = new URLSearchParams(searchParams);
      next.delete('tag');
      setSearchParams(next, { replace: true });
    }
  };

  const handleBulkDelete = () => {
    const ids = [...selectedVisibleIds];
    const count = ids.length;
    if (count === 0) return;
    askConfirm({
      title: `Delete ${count} ${count === 1 ? 'task' : 'tasks'}?`,
      message: 'The selected tasks will be removed from this device. You can undo this right after.',
      confirmLabel: count === 1 ? 'Delete task' : 'Delete tasks',
      tone: 'danger',
      onConfirm: () => {
        bulkDelete(ids);
        setSelected(new Set());
      },
    });
  };

  const handleBulkComplete = () => {
    const ids = [...selectedVisibleIds];
    if (ids.length === 0) return;
    bulkComplete(ids);
    setSelected(new Set());
  };

  const handleDragStart = (event: DragEvent<HTMLDivElement>, task: Task) => {
    setDraggingId(task.id);
    event.dataTransfer.effectAllowed = 'move';
    event.dataTransfer.setData('text/plain', task.id);
  };

  const handleDragOver = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>, targetId: string) => {
    event.preventDefault();
    const sourceId = draggingId ?? event.dataTransfer.getData('text/plain');
    setDraggingId(null);
    if (!sourceId || sourceId === targetId) return;
    const ids = [...visibleIds];
    const from = ids.indexOf(sourceId);
    const to = ids.indexOf(targetId);
    if (from === -1 || to === -1) return;
    ids.splice(from, 1);
    ids.splice(to, 0, sourceId);
    reorderTasks(ids);
    if (sort !== 'manual') setSort('manual');
    toast('Task order updated.', { tone: 'success', duration: 2500 });
  };

  const hasSample = tasks.some((t) => t.sample);

  const emptyState = (() => {
    if (tasks.length === 0) {
      return (
        <EmptyState
          icon={ClipboardList}
          title="Start with your first task"
          description="Create a task to plan your day. Everything you add is saved on this device and works offline."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button onClick={() => openTaskModal()}>
                <Plus size={16} aria-hidden="true" /> Add task
              </Button>
              {!hasSample && (
                <Button variant="secondary" onClick={loadSampleData}>
                  Load sample workspace
                </Button>
              )}
            </div>
          }
        />
      );
    }
    if (visibleTasks.length > 0) return null;
    if (filtersActive) {
      return (
        <EmptyState
          icon={SearchX}
          title="No tasks match these filters"
          description="Try a different search term or clear the active filters to see all tasks in this view."
          action={
            <Button variant="secondary" onClick={clearFilters}>
              <X size={15} aria-hidden="true" /> Clear filters
            </Button>
          }
        />
      );
    }
    switch (view) {
      case 'today':
        return (
          <EmptyState
            icon={CalendarClock}
            title="No tasks due today"
            description="Add a task with today's date, or use the planner to block time for your priorities."
            action={
              <Button onClick={() => openTaskModal({ defaults: { dueDate: today } })}>
                <Plus size={16} aria-hidden="true" /> Add task for today
              </Button>
            }
          />
        );
      case 'upcoming':
        return (
          <EmptyState
            icon={CalendarClock}
            title="Nothing coming up"
            description="Tasks with a future due date will appear here, ordered by date. Add a due date to plan ahead."
            action={
              <Button variant="secondary" onClick={() => openTaskModal({ defaults: { dueDate: today } })}>
                <Plus size={15} aria-hidden="true" /> Add task
              </Button>
            }
          />
        );
      case 'overdue':
        return (
          <EmptyState
            icon={CheckCircle2}
            title="No overdue tasks"
            description="You are on top of your deadlines. Keep it up."
          />
        );
      case 'completed':
        return (
          <EmptyState
            icon={CheckCircle2}
            title="No completed tasks yet"
            description="Tick a task as done and it will be recorded here with the completion date."
          />
        );
      case 'important':
        return (
          <EmptyState
            icon={Star}
            title="No important tasks"
            description="Open tasks marked as Urgent or High priority will appear here."
            action={
              <Button variant="secondary" onClick={() => openTaskModal({ defaults: { priority: 'high' } })}>
                <Plus size={15} aria-hidden="true" /> Add important task
              </Button>
            }
          />
        );
      default:
        return (
          <EmptyState
            icon={ListTodo}
            title="No tasks here"
            description="Nothing to show for this view yet."
            action={
              <Button onClick={() => openTaskModal()}>
                <Plus size={16} aria-hidden="true" /> Add task
              </Button>
            }
          />
        );
    }
  })();

  return (
    <>
      <PageHeader
        title={VIEW_META[view].title}
        description={VIEW_META[view].description}
        actions={
          <>
            <Button variant="secondary" onClick={() => navigate('/planner')} className="hidden sm:inline-flex">
              Open planner
            </Button>
            <Button onClick={() => openTaskModal(view === 'today' ? { defaults: { dueDate: today } } : undefined)}>
              <Plus size={16} aria-hidden="true" /> Add task
            </Button>
          </>
        }
      />

      {/* Mobile view tabs */}
      <div className="scrollbar-thin -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1 lg:hidden" role="navigation" aria-label="Task views">
        {TASK_VIEWS.map((v) => (
          <Link
            key={v}
            to={`/tasks/${v}`}
            aria-current={view === v ? 'page' : undefined}
            className={cx(
              'shrink-0 rounded-full border px-3 py-1.5 text-[13px] font-medium transition-colors',
              view === v
                ? 'border-primary bg-primary-soft text-primary'
                : 'border-line bg-surface text-muted hover:bg-hover hover:text-ink',
            )}
          >
            {VIEW_LABELS[v]}
          </Link>
        ))}
      </div>

      {emptyState && tasks.length === 0 ? (
        <div className="card">{emptyState}</div>
      ) : (
        <>
          <div className="card mb-4 p-3 sm:p-4">
            <div className="flex flex-col gap-2.5 md:flex-row md:items-center">
              <div className="relative min-w-0 flex-1">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden="true" />
                <input
                  type="text"
                  className="input h-9 pl-9 pr-9"
                  placeholder="Search tasks by title, tag or note…"
                  aria-label="Search tasks"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery('')}
                    aria-label="Clear search"
                    className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-ink"
                  >
                    <X size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
              <div className="flex items-center gap-2">
                <select
                  aria-label="Sort tasks"
                  className="input h-9 min-w-0 flex-1 md:w-auto md:flex-none"
                  value={sort}
                  onChange={(e) => setSort(e.target.value as SortKey)}
                >
                  <option value="due">Sort: Due date</option>
                  <option value="priority">Sort: Priority</option>
                  <option value="manual">Sort: Manual order</option>
                  <option value="created">Sort: Newest first</option>
                  <option value="title">Sort: Title A–Z</option>
                </select>
                <Segmented<Layout>
                  ariaLabel="Task layout"
                  size="sm"
                  value={layout}
                  onChange={setLayout}
                  options={[
                    { value: 'list', label: 'List', icon: List },
                    { value: 'cards', label: 'Cards', icon: LayoutGrid },
                  ]}
                />
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by priority"
                className="input h-8 w-auto py-0 text-[13px]"
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)}
              >
                <option value="all">All priorities</option>
                {(['urgent', 'high', 'medium', 'low'] as Priority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter by project"
                className="input h-8 w-auto max-w-[180px] py-0 text-[13px]"
                value={projectFilter}
                onChange={(e) => setProjectFilter(e.target.value)}
              >
                <option value="all">All projects</option>
                <option value="none">No project</option>
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
              {tagParam && (
                <span className="inline-flex items-center gap-1 rounded-full bg-primary-soft px-2.5 py-1 text-xs font-medium text-primary">
                  Tag: #{tagParam}
                  <button
                    type="button"
                    aria-label={`Remove tag filter ${tagParam}`}
                    onClick={clearFilters}
                    className="rounded-full p-0.5 hover:bg-surface"
                  >
                    <X size={12} aria-hidden="true" />
                  </button>
                </span>
              )}
              {filtersActive && (
                <Button variant="ghost" size="sm" onClick={clearFilters}>
                  <X size={14} aria-hidden="true" /> Clear filters
                </Button>
              )}
              <span className="ml-auto text-xs text-muted" role="status" aria-live="polite">
                Showing {visibleTasks.length} of {tasks.filter((t) => matchesView(t, view, today)).length}{' '}
                {tasks.filter((t) => matchesView(t, view, today)).length === 1 ? 'task' : 'tasks'}
              </span>
            </div>
          </div>

          {emptyState ? (
            <div className="card">{emptyState}</div>
          ) : (
            <>
              <div className="mb-3 flex items-center gap-2.5 px-1">
                <SelectAllCheckbox
                  checked={allSelected}
                  indeterminate={someSelected}
                  onChange={selectAll}
                  label="Select all visible tasks"
                />
                <span className="text-[13px] text-muted">
                  Select all
                  {sort !== 'manual' && layout === 'list' && visibleTasks.length > 1 && (
                    <span className="hidden sm:inline"> · Drag rows to change order</span>
                  )}
                </span>
              </div>

              {layout === 'list' ? (
                <div className="space-y-2" role="list" aria-label="Task list">
                  {visibleTasks.map((task) => (
                    <div role="listitem" key={task.id}>
                      <TaskItem
                        task={task}
                        project={task.projectId ? projectMap.get(task.projectId) : undefined}
                        onEdit={(t) => openTaskModal({ taskId: t.id })}
                        onToggle={(t) => toggleTask(t.id)}
                        onDelete={(t) => deleteTask(t.id)}
                        onDuplicate={(t) => duplicateTask(t.id)}
                        selectable
                        selected={selected.has(task.id)}
                        onSelect={setSelection}
                        draggable={visibleTasks.length > 1}
                        dragging={draggingId === task.id}
                        onDragStart={(e) => handleDragStart(e, task)}
                        onDragOver={handleDragOver}
                        onDrop={(e) => handleDrop(e, task.id)}
                        onDragEnd={() => setDraggingId(null)}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3" role="list" aria-label="Task cards">
                  {visibleTasks.map((task) => (
                    <div role="listitem" key={task.id} className="flex">
                      <div className="flex w-full">
                        <TaskCard
                          task={task}
                          project={task.projectId ? projectMap.get(task.projectId) : undefined}
                          onEdit={(t) => openTaskModal({ taskId: t.id })}
                          onToggle={(t) => toggleTask(t.id)}
                          onDuplicate={(t) => duplicateTask(t.id)}
                          onDelete={(t) => deleteTask(t.id)}
                          selectable
                          selected={selected.has(task.id)}
                          onSelect={setSelection}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </>
      )}

      {selectedCount > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-[72px] z-50 flex justify-center px-4 md:bottom-6">
          <div
            role="region"
            aria-label="Bulk actions"
            className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-1.5 rounded-2xl border border-line bg-surface px-3 py-2 shadow-pop animate-slide-up"
          >
            <span className="px-1.5 text-[13px] font-semibold text-ink" aria-live="polite">
              {selectedCount} selected
            </span>
            <Button size="sm" variant="secondary" onClick={handleBulkComplete}>
              <CheckCheck size={15} aria-hidden="true" /> Complete
            </Button>
            <Button size="sm" variant="danger-ghost" onClick={handleBulkDelete}>
              <Trash2 size={15} aria-hidden="true" /> Delete
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setSelected(new Set())}>
              Clear
            </Button>
          </div>
        </div>
      )}
    </>
  );
}
