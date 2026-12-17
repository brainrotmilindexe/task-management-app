import type {
  AppData,
  FocusSession,
  FocusMode,
  Note,
  Priority,
  Project,
  Recurrence,
  Subtask,
  Task,
  TaskStatus,
} from '../types';
import { isValidDateKey, isValidTime } from './dates';
import { escapeCsv, uid } from './utils';

export const EXPORT_VERSION = 1;

export interface ExportedBundle {
  app: string;
  version: number;
  exportedAt: string;
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  sessions: FocusSession[];
}

export function buildExport(data: AppData): ExportedBundle {
  return {
    app: 'Task Management App',
    version: EXPORT_VERSION,
    exportedAt: new Date().toISOString(),
    tasks: data.tasks,
    projects: data.projects,
    notes: data.notes,
    sessions: data.sessions,
  };
}

export function tasksToCsv(tasks: Task[], projects: Project[]): string {
  const projectName = (id: string | null) => projects.find((p) => p.id === id)?.name ?? '';
  const header = [
    'Title',
    'Description',
    'Priority',
    'Status',
    'Due Date',
    'Due Time',
    'Project',
    'Tags',
    'Subtasks',
    'Subtasks Done',
    'Recurrence',
    'Estimated Minutes',
    'Created At',
    'Completed At',
    'Notes',
  ];
  const rows = tasks.map((t) => [
    t.title,
    t.description,
    t.priority,
    t.status,
    t.dueDate ?? '',
    t.dueTime ?? '',
    projectName(t.projectId),
    t.tags.join('; '),
    t.subtasks.length,
    t.subtasks.filter((s) => s.done).length,
    t.recurrence,
    t.estimate ?? '',
    t.createdAt,
    t.completedAt ?? '',
    t.notes,
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsv).join(',')).join('\r\n');
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

function asIso(value: unknown, fallback: string): string {
  if (typeof value === 'string') {
    const time = Date.parse(value);
    if (!Number.isNaN(time)) return new Date(time).toISOString();
  }
  return fallback;
}

const PRIORITIES: Priority[] = ['urgent', 'high', 'medium', 'low'];
const STATUSES: TaskStatus[] = ['todo', 'in-progress', 'completed'];
const RECURRENCES: Recurrence[] = ['none', 'daily', 'weekly', 'monthly'];
const FOCUS_MODES: FocusMode[] = ['focus', 'short', 'long', 'custom'];

function parseSubtasks(value: unknown): Subtask[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter(isRecord)
    .map((s) => ({
      id: asString(s.id) || uid('sub'),
      title: asString(s.title).trim(),
      done: Boolean(s.done),
    }))
    .filter((s) => s.title.length > 0);
}

function parseTask(raw: unknown, now: string): Task {
  if (!isRecord(raw)) throw new Error('A task entry is not a valid object.');
  const title = asString(raw.title).trim();
  if (!title) throw new Error('A task entry is missing its title.');
  const priority = PRIORITIES.includes(raw.priority as Priority) ? (raw.priority as Priority) : 'medium';
  const status = STATUSES.includes(raw.status as TaskStatus) ? (raw.status as TaskStatus) : 'todo';
  const dueDate = isValidDateKey(raw.dueDate) ? raw.dueDate : null;
  const dueTime = isValidTime(raw.dueTime) ? raw.dueTime : null;
  const recurrence = RECURRENCES.includes(raw.recurrence as Recurrence) ? (raw.recurrence as Recurrence) : 'none';
  const estimateRaw = raw.estimate;
  const estimate =
    typeof estimateRaw === 'number' && Number.isFinite(estimateRaw) && estimateRaw >= 0
      ? Math.round(estimateRaw)
      : null;
  const createdAt = asIso(raw.createdAt, now);
  const completedAt =
    status === 'completed' ? asIso(raw.completedAt, createdAt) : null;
  return {
    id: asString(raw.id) || uid('task'),
    title: title.slice(0, 300),
    description: asString(raw.description),
    priority,
    status,
    dueDate,
    dueTime: dueDate ? dueTime : dueTime,
    createdAt,
    completedAt,
    projectId: typeof raw.projectId === 'string' && raw.projectId ? raw.projectId : null,
    tags: Array.isArray(raw.tags) ? raw.tags.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map((t) => t.trim()) : [],
    subtasks: parseSubtasks(raw.subtasks),
    recurrence,
    estimate,
    notes: asString(raw.notes),
    order: typeof raw.order === 'number' && Number.isFinite(raw.order) ? raw.order : 0,
    sample: false,
  };
}

function parseProject(raw: unknown, now: string): Project {
  if (!isRecord(raw)) throw new Error('A project entry is not a valid object.');
  const name = asString(raw.name).trim();
  if (!name) throw new Error('A project entry is missing its name.');
  const color = typeof raw.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(raw.color) ? raw.color : '#635BEB';
  return {
    id: asString(raw.id) || uid('proj'),
    name: name.slice(0, 160),
    description: asString(raw.description),
    color,
    createdAt: asIso(raw.createdAt, now),
    targetDate: isValidDateKey(raw.targetDate) ? raw.targetDate : null,
    status: raw.status === 'archived' ? 'archived' : 'active',
    sample: false,
  };
}

function parseNote(raw: unknown, now: string): Note {
  if (!isRecord(raw)) throw new Error('A note entry is not a valid object.');
  const createdAt = asIso(raw.createdAt, now);
  return {
    id: asString(raw.id) || uid('note'),
    title: asString(raw.title).trim().slice(0, 200) || 'Untitled note',
    body: asString(raw.body),
    projectId: typeof raw.projectId === 'string' && raw.projectId ? raw.projectId : null,
    pinned: Boolean(raw.pinned),
    createdAt,
    updatedAt: asIso(raw.updatedAt, createdAt),
    sample: false,
  };
}

function parseSession(raw: unknown, now: string): FocusSession {
  if (!isRecord(raw)) throw new Error('A focus session entry is not a valid object.');
  const duration = typeof raw.duration === 'number' && Number.isFinite(raw.duration) && raw.duration > 0 ? Math.round(raw.duration) : 25;
  const startedAt = asIso(raw.startedAt, now);
  return {
    id: asString(raw.id) || uid('session'),
    mode: FOCUS_MODES.includes(raw.mode as FocusMode) ? (raw.mode as FocusMode) : 'focus',
    duration,
    taskId: typeof raw.taskId === 'string' && raw.taskId ? raw.taskId : null,
    startedAt,
    endedAt: asIso(raw.endedAt, startedAt),
    completed: raw.completed !== false,
    sample: false,
  };
}

export interface ValidatedImport {
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  sessions: FocusSession[];
}

/** Validate an imported JSON backup. Throws a readable Error when invalid. */
export function validateImport(raw: unknown): ValidatedImport {
  if (!isRecord(raw)) throw new Error('The file does not contain a JSON object.');
  const hasAny =
    Array.isArray(raw.tasks) || Array.isArray(raw.projects) || Array.isArray(raw.notes) || Array.isArray(raw.sessions);
  if (!hasAny) throw new Error('The file does not contain tasks, projects, notes or focus sessions.');
  const now = new Date().toISOString();
  const tasks = (Array.isArray(raw.tasks) ? raw.tasks : []).map((t) => parseTask(t, now));
  const projects = (Array.isArray(raw.projects) ? raw.projects : []).map((p) => parseProject(p, now));
  const notes = (Array.isArray(raw.notes) ? raw.notes : []).map((n) => parseNote(n, now));
  const sessions = (Array.isArray(raw.sessions) ? raw.sessions : []).map((s) => parseSession(s, now));
  return { tasks, projects, notes, sessions };
}

export function parseImportFile(text: string): ValidatedImport {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new Error('The file is not valid JSON.');
  }
  return validateImport(raw);
}

export interface MergeResult {
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  sessions: FocusSession[];
  counts: { tasks: number; projects: number; notes: number; sessions: number };
}

/**
 * Merge imported records without overwriting existing user data.
 * Colliding IDs receive fresh IDs and references are remapped.
 */
export function mergeImported(current: AppData, incoming: ValidatedImport): MergeResult {
  const existingProjectIds = new Set(current.projects.map((p) => p.id));
  const existingNoteProjectIds = new Set(
    [...current.notes.map((n) => n.projectId), ...current.tasks.map((t) => t.projectId)].filter(
      (id): id is string => Boolean(id),
    ),
  );
  const existingTaskIds = new Set(current.tasks.map((t) => t.id));
  const existingNoteIds = new Set(current.notes.map((n) => n.id));
  const existingSessionIds = new Set(current.sessions.map((s) => s.id));
  const existingProjectIdSet = new Set(current.projects.map((p) => p.id));

  const projectIdMap = new Map<string, string>();
  const incomingProjectIds = new Set(incoming.projects.map((p) => p.id));

  const projects: Project[] = incoming.projects.map((p) => {
    let id = p.id;
    if (!id || existingProjectIds.has(id)) {
      id = uid('proj');
      existingProjectIds.add(id);
    } else {
      existingProjectIds.add(id);
    }
    projectIdMap.set(p.id, id);
    return { ...p, id };
  });

  const mapProjectRef = (oldId: string | null): string | null => {
    if (!oldId) return null;
    if (incomingProjectIds.has(oldId)) {
      return projectIdMap.get(oldId) ?? null;
    }
    return existingNoteProjectIds.has(oldId) || existingProjectIdSet.has(oldId) ? oldId : null;
  };

  let maxOrder = current.tasks.reduce((m, t) => Math.max(m, t.order), 0);
  const tasks: Task[] = incoming.tasks.map((t) => {
    let id = t.id;
    if (!id || existingTaskIds.has(id)) {
      id = uid('task');
      existingTaskIds.add(id);
    } else {
      existingTaskIds.add(id);
    }
    return { ...t, id, projectId: mapProjectRef(t.projectId), order: ++maxOrder };
  });

  const notes: Note[] = incoming.notes.map((n) => {
    let id = n.id;
    if (!id || existingNoteIds.has(id)) {
      id = uid('note');
      existingNoteIds.add(id);
    } else {
      existingNoteIds.add(id);
    }
    return { ...n, id, projectId: mapProjectRef(n.projectId) };
  });

  const sessions: FocusSession[] = incoming.sessions.map((s) => {
    let id = s.id;
    if (!id || existingSessionIds.has(id)) {
      id = uid('session');
      existingSessionIds.add(id);
    } else {
      existingSessionIds.add(id);
    }
    return { ...s, id };
  });

  return {
    tasks: [...current.tasks, ...tasks],
    projects: [...current.projects, ...projects],
    notes: [...current.notes, ...notes],
    sessions: [...current.sessions, ...sessions],
    counts: { tasks: tasks.length, projects: projects.length, notes: notes.length, sessions: sessions.length },
  };
}
