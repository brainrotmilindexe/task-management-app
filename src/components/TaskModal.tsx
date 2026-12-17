import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { Priority, Recurrence, Subtask, Task, TaskStatus } from '../types';
import { PRIORITY_META, STATUS_META } from '../types';
import { uid } from '../lib/utils';
import { Button, Modal, TaskCheckbox } from './ui';

const PRIORITY_ORDER: Priority[] = ['urgent', 'high', 'medium', 'low'];
const STATUS_ORDER: TaskStatus[] = ['todo', 'in-progress', 'completed'];
const RECURRENCE_OPTIONS: Array<{ value: Recurrence; label: string }> = [
  { value: 'none', label: 'Does not repeat' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];

function parseTags(input: string): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of input.split(',')) {
    const tag = raw.trim().replace(/^#+/, '').slice(0, 24);
    if (tag && !seen.has(tag.toLowerCase())) {
      seen.add(tag.toLowerCase());
      result.push(tag);
    }
  }
  return result.slice(0, 10);
}

export function TaskModalHost() {
  const app = useApp();
  if (!app.taskModal.open) return null;
  return <TaskFormHost />;
}

function TaskFormHost() {
  const {
    taskModal,
    closeTaskModal,
    tasks,
    projects,
    prefs,
    addTask,
    updateTask,
    toast,
  } = useApp();
  const editing: Task | undefined = taskModal.taskId ? tasks.find((t) => t.id === taskModal.taskId) : undefined;
  const defaults = taskModal.defaults;

  const [title, setTitle] = useState(editing?.title ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [priority, setPriority] = useState<Priority>(editing?.priority ?? defaults?.priority ?? prefs.defaultPriority);
  const [status, setStatus] = useState<TaskStatus>(editing?.status ?? defaults?.status ?? 'todo');
  const [dueDate, setDueDate] = useState(editing?.dueDate ?? defaults?.dueDate ?? '');
  const [dueTime, setDueTime] = useState(editing?.dueTime ?? defaults?.dueTime ?? '');
  const [projectId, setProjectId] = useState(editing?.projectId ?? defaults?.projectId ?? '');
  const [tagsInput, setTagsInput] = useState(editing?.tags.join(', ') ?? '');
  const [recurrence, setRecurrence] = useState<Recurrence>(editing?.recurrence ?? defaults?.recurrence ?? 'none');
  const [estimate, setEstimate] = useState(editing?.estimate != null ? String(editing.estimate) : '');
  const [notes, setNotes] = useState(editing?.notes ?? '');
  const [subtasks, setSubtasks] = useState<Subtask[]>(editing?.subtasks ?? []);
  const [newSubtask, setNewSubtask] = useState('');
  const [errors, setErrors] = useState<{ title?: string; dueTime?: string; estimate?: string }>({});

  const addSubtask = () => {
    const text = newSubtask.trim();
    if (!text) return;
    setSubtasks((prev) => [...prev, { id: uid('sub'), title: text.slice(0, 140), done: false }]);
    setNewSubtask('');
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    const nextErrors: { title?: string; dueTime?: string; estimate?: string } = {};
    if (!title.trim()) nextErrors.title = 'Enter a task title.';
    if (dueTime && !dueDate) nextErrors.dueTime = 'Choose a due date before setting a time.';
    if (estimate.trim() !== '') {
      const n = Number(estimate);
      if (!Number.isFinite(n) || n < 0) nextErrors.estimate = 'Enter a number of minutes, 0 or more.';
      else if (n > 1440) nextErrors.estimate = 'Keep the estimate at 1440 minutes (24 hours) or less.';
    }
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const estimateValue = estimate.trim() === '' ? null : Math.round(Number(estimate));
    const parsedSubtasks = subtasks
      .map((s) => ({ ...s, title: s.title.trim() }))
      .filter((s) => s.title.length > 0)
      .map((s) => ({ ...s, id: s.id || uid('sub'), title: s.title.slice(0, 140) }));

    const payload = {
      title: title.trim().slice(0, 300),
      description: description.trim(),
      priority,
      status,
      dueDate: dueDate || null,
      dueTime: dueDate && dueTime ? dueTime : null,
      projectId: projectId || null,
      tags: parseTags(tagsInput),
      subtasks: parsedSubtasks,
      recurrence,
      estimate: estimateValue,
      notes: notes.trim(),
    };

    if (editing) {
      const completedAt =
        status === 'completed'
          ? editing.completedAt ?? new Date().toISOString()
          : null;
      updateTask(editing.id, { ...payload, completedAt });
      toast('Task updated', { tone: 'success' });
    } else {
      addTask({ ...payload, completedAt: status === 'completed' ? new Date().toISOString() : null });
      toast('Task created', { tone: 'success' });
    }
    closeTaskModal();
  };

  return (
    <Modal
      open
      onClose={closeTaskModal}
      title={editing ? 'Edit task' : 'New task'}
      description={editing ? 'Update the details. Changes are saved on this device.' : 'Add a task and plan when you will do it.'}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={closeTaskModal}>
            Cancel
          </Button>
          <Button type="submit" form="task-form">
            {editing ? 'Save changes' : 'Create task'}
          </Button>
        </>
      }
    >
      <form id="task-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="task-title" className="field-label">
            Title <span className="text-error" aria-hidden="true">*</span>
          </label>
          <input
            id="task-title"
            data-autofocus
            type="text"
            className="input"
            placeholder="What needs to be done?"
            value={title}
            maxLength={300}
            aria-required="true"
            aria-invalid={Boolean(errors.title)}
            aria-describedby={errors.title ? 'task-title-error' : undefined}
            onChange={(e) => {
              setTitle(e.target.value);
              if (errors.title) setErrors((prev) => ({ ...prev, title: undefined }));
            }}
          />
          {errors.title && (
            <p id="task-title-error" role="alert" className="mt-1 text-xs font-medium text-error">
              {errors.title}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="task-description" className="field-label">
            Description
          </label>
          <textarea
            id="task-description"
            className="input min-h-[72px] resize-y"
            placeholder="Add context, links or acceptance notes."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-priority" className="field-label">
              Priority
            </label>
            <select
              id="task-priority"
              className="input h-[38px]"
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
            >
              {PRIORITY_ORDER.map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_META[p].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="task-status" className="field-label">
              Status
            </label>
            <select
              id="task-status"
              className="input h-[38px]"
              value={status}
              onChange={(e) => setStatus(e.target.value as TaskStatus)}
            >
              {STATUS_ORDER.map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-due-date" className="field-label">
              Due date
            </label>
            <input
              id="task-due-date"
              type="date"
              className="input h-[38px]"
              value={dueDate}
              onChange={(e) => {
                setDueDate(e.target.value);
                if (!e.target.value) setDueTime('');
                if (errors.dueTime) setErrors((prev) => ({ ...prev, dueTime: undefined }));
              }}
            />
          </div>
          <div>
            <label htmlFor="task-due-time" className="field-label">
              Due time <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="task-due-time"
              type="time"
              className="input h-[38px]"
              value={dueTime}
              disabled={!dueDate}
              aria-invalid={Boolean(errors.dueTime)}
              aria-describedby={errors.dueTime ? 'task-time-error' : undefined}
              onChange={(e) => {
                setDueTime(e.target.value);
                if (errors.dueTime) setErrors((prev) => ({ ...prev, dueTime: undefined }));
              }}
            />
            {!dueDate && !errors.dueTime && (
              <p className="mt-1 text-xs text-muted">Pick a due date first to add a time.</p>
            )}
            {errors.dueTime && (
              <p id="task-time-error" role="alert" className="mt-1 text-xs font-medium text-error">
                {errors.dueTime}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-project" className="field-label">
              Project
            </label>
            <select
              id="task-project"
              className="input h-[38px]"
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
            >
              <option value="">No project</option>
              {projects.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                  {p.status === 'archived' ? ' (archived)' : ''}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="task-estimate" className="field-label">
              Estimate <span className="font-normal text-muted">(minutes)</span>
            </label>
            <input
              id="task-estimate"
              type="number"
              min={0}
              max={1440}
              step={5}
              inputMode="numeric"
              className="input h-[38px]"
              placeholder="e.g. 45"
              value={estimate}
              aria-invalid={Boolean(errors.estimate)}
              aria-describedby={errors.estimate ? 'task-estimate-error' : undefined}
              onChange={(e) => {
                setEstimate(e.target.value);
                if (errors.estimate) setErrors((prev) => ({ ...prev, estimate: undefined }));
              }}
            />
            {errors.estimate && (
              <p id="task-estimate-error" role="alert" className="mt-1 text-xs font-medium text-error">
                {errors.estimate}
              </p>
            )}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="task-recurrence" className="field-label">
              Recurrence
            </label>
            <select
              id="task-recurrence"
              className="input h-[38px]"
              value={recurrence}
              onChange={(e) => setRecurrence(e.target.value as Recurrence)}
            >
              {RECURRENCE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="task-tags" className="field-label">
              Tags <span className="font-normal text-muted">(comma separated)</span>
            </label>
            <input
              id="task-tags"
              type="text"
              className="input h-[38px]"
              placeholder="design, revision, urgent"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />
          </div>
        </div>

        <div>
          <div className="field-label flex items-center justify-between">
            <span>Subtasks</span>
            {subtasks.length > 0 && (
              <span className="text-xs font-normal text-muted">
                {subtasks.filter((s) => s.done).length} of {subtasks.length} done
              </span>
            )}
          </div>
          {subtasks.length > 0 && (
            <ul className="mb-2 space-y-1.5">
              {subtasks.map((sub, index) => (
                <li key={sub.id} className="flex items-center gap-2.5 rounded-xl border border-line bg-surface px-2.5 py-1.5">
                  <TaskCheckbox
                    checked={sub.done}
                    onChange={() =>
                      setSubtasks((prev) =>
                        prev.map((s, i) => (i === index ? { ...s, done: !s.done } : s)),
                      )
                    }
                    label={`Toggle subtask "${sub.title}"`}
                  />
                  <input
                    type="text"
                    aria-label={`Subtask ${index + 1}`}
                    value={sub.title}
                    maxLength={140}
                    onChange={(e) =>
                      setSubtasks((prev) =>
                        prev.map((s, i) => (i === index ? { ...s, title: e.target.value } : s)),
                      )
                    }
                    className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => setSubtasks((prev) => prev.filter((_, i) => i !== index))}
                    aria-label={`Remove subtask "${sub.title}"`}
                    className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-muted transition-colors hover:bg-error-soft hover:text-error"
                  >
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex gap-2">
            <input
              type="text"
              className="input"
              placeholder="Add a subtask and press Enter"
              value={newSubtask}
              maxLength={140}
              aria-label="New subtask title"
              onChange={(e) => setNewSubtask(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addSubtask();
                }
              }}
            />
            <Button variant="secondary" onClick={addSubtask} disabled={!newSubtask.trim()}>
              <Plus size={15} aria-hidden="true" />
              Add
            </Button>
          </div>
        </div>

        <div>
          <label htmlFor="task-notes" className="field-label">
            Notes
          </label>
          <textarea
            id="task-notes"
            className="input min-h-[72px] resize-y"
            placeholder="Extra details, references or reminders."
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
        </div>
      </form>
    </Modal>
  );
}
