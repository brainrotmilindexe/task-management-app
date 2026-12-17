import type { DragEvent } from 'react';
import {
  CalendarDays,
  Clock,
  Copy,
  GripVertical,
  ListChecks,
  Pencil,
  Trash2,
} from 'lucide-react';
import type { Project, Task } from '../types';
import { formatRelativeDate, formatTime } from '../lib/dates';
import { cx, isOverdue } from '../lib/utils';
import { Badge, PriorityBadge, TaskCheckbox } from './ui';

export interface TaskItemProps {
  task: Task;
  project?: Project;
  onEdit?: (task: Task) => void;
  onToggle?: (task: Task) => void;
  onDelete?: (task: Task) => void;
  onDuplicate?: (task: Task) => void;
  selectable?: boolean;
  selected?: boolean;
  onSelect?: (id: string, next: boolean) => void;
  draggable?: boolean;
  dragging?: boolean;
  onDragStart?: (event: DragEvent<HTMLDivElement>) => void;
  onDragOver?: (event: DragEvent<HTMLDivElement>) => void;
  onDrop?: (event: DragEvent<HTMLDivElement>) => void;
  onDragEnd?: () => void;
  hideProject?: boolean;
}

export function TaskItem({
  task,
  project,
  onEdit,
  onToggle,
  onDelete,
  onDuplicate,
  selectable,
  selected,
  onSelect,
  draggable,
  dragging,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  hideProject,
}: TaskItemProps) {
  const completed = task.status === 'completed';
  const overdue = isOverdue(task);
  const doneSubtasks = task.subtasks.filter((s) => s.done).length;
  const today = new Date();
  const dueKey = task.dueDate ?? '';
  const isTodayDue = dueKey === `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onDragEnd={onDragEnd}
      onClick={onEdit ? () => onEdit(task) : undefined}
      className={cx(
        'group relative flex items-start gap-3 rounded-xl border bg-surface px-3 py-2.5 transition-all duration-150',
        selected ? 'border-primary bg-primary-soft' : 'border-line hover:bg-hover',
        onEdit && 'cursor-pointer',
        dragging && 'opacity-40',
      )}
    >
      {draggable && (
        <span
          className="mt-0.5 -ml-1 hidden cursor-grab text-muted opacity-0 transition-opacity group-hover:opacity-100 sm:block"
          aria-hidden="true"
        >
          <GripVertical size={16} />
        </span>
      )}

      {selectable && (
        <input
          type="checkbox"
          checked={Boolean(selected)}
          onChange={(e) => onSelect?.(task.id, e.target.checked)}
          onClick={(e) => e.stopPropagation()}
          aria-label={`Select task "${task.title}"`}
          className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer rounded accent-[var(--primary)]"
        />
      )}

      {onToggle && (
        <span className="mt-px">
          <TaskCheckbox
            checked={completed}
            onChange={() => onToggle(task)}
            label={completed ? `Reopen task "${task.title}"` : `Complete task "${task.title}"`}
          />
        </span>
      )}

      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onEdit?.(task);
            }}
            disabled={!onEdit}
            className={cx(
              'min-w-0 break-words text-left text-sm font-medium leading-snug transition-colors',
              completed ? 'text-muted line-through' : 'text-ink',
              onEdit && 'hover:text-primary',
            )}
          >
            {task.title}
          </button>
          {task.status === 'in-progress' && !completed && (
            <Badge tone="accent">In Progress</Badge>
          )}
        </div>

        {task.description && !completed && (
          <p className="mt-0.5 line-clamp-1 text-xs text-muted">{task.description}</p>
        )}

        <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-muted">
          <PriorityBadge priority={task.priority} />
          {task.dueDate && (
            <span
              className={cx(
                'inline-flex items-center gap-1',
                overdue ? 'font-medium text-error' : isTodayDue && !completed ? 'font-medium text-warning' : '',
              )}
            >
              <CalendarDays size={13} aria-hidden="true" />
              {formatRelativeDate(task.dueDate)}
              {task.dueTime && (
                <>
                  <Clock size={12} aria-hidden="true" className="ml-1" />
                  {formatTime(task.dueTime)}
                </>
              )}
              {overdue && <span className="sr-only"> (overdue)</span>}
              {overdue && <span aria-hidden="true" className="text-[11px] text-error">· Overdue</span>}
            </span>
          )}
          {!hideProject && project && (
            <span className="inline-flex min-w-0 items-center gap-1.5">
              <span
                aria-hidden="true"
                className="h-2 w-2 shrink-0 rounded-full"
                style={{ background: project.color }}
              />
              <span className="max-w-[140px] truncate">{project.name}</span>
            </span>
          )}
          {task.subtasks.length > 0 && (
            <span className="inline-flex items-center gap-1">
              <ListChecks size={13} aria-hidden="true" />
              {doneSubtasks}/{task.subtasks.length}
            </span>
          )}
          {task.recurrence !== 'none' && <Badge tone="neutral">Repeats</Badge>}
          {task.tags.slice(0, 2).map((tag) => (
            <span key={tag} className="hidden text-[11px] text-muted sm:inline">
              #{tag}
            </span>
          ))}
          {task.tags.length > 2 && <span className="hidden text-[11px] sm:inline">+{task.tags.length - 2}</span>}
        </div>
      </div>

      <div
        className="flex shrink-0 items-center gap-0.5 opacity-100 transition-opacity sm:opacity-0 sm:group-hover:opacity-100 sm:group-focus-within:opacity-100"
        onClick={(e) => e.stopPropagation()}
      >
        {onEdit && (
          <button
            type="button"
            onClick={() => onEdit(task)}
            aria-label={`Edit task "${task.title}"`}
            title="Edit task"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink"
          >
            <Pencil size={15} aria-hidden="true" />
          </button>
        )}
        {onDuplicate && (
          <button
            type="button"
            onClick={() => onDuplicate(task)}
            aria-label={`Duplicate task "${task.title}"`}
            title="Duplicate task"
            className="hidden h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink sm:flex"
          >
            <Copy size={15} aria-hidden="true" />
          </button>
        )}
        {onDelete && (
          <button
            type="button"
            onClick={() => onDelete(task)}
            aria-label={`Delete task "${task.title}"`}
            title="Delete task"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-muted transition-colors hover:bg-error-soft hover:text-error"
          >
            <Trash2 size={15} aria-hidden="true" />
          </button>
        )}
      </div>
    </div>
  );
}
