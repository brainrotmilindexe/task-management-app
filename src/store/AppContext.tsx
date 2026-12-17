import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { loadAll, saveAll, wipeAll } from '../db/indexeddb';
import { addMonthsToKey, addDaysToKey, formatShortDate, nextRecurrenceKey, todayKey } from '../lib/dates';
import { mergeImported, type ValidatedImport } from '../lib/importExport';
import { buildSampleData } from '../lib/sample';
import { uid } from '../lib/utils';
import type {
  AppData,
  FocusSession,
  Note,
  Prefs,
  Project,
  Subtask,
  Task,
  ToastItem,
} from '../types';
import { DEFAULT_PREFS } from './defaults';

export interface TaskModalState {
  open: boolean;
  taskId: string | null;
  defaults?: Partial<Task>;
}

export interface ProjectModalState {
  open: boolean;
  projectId: string | null;
}

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'danger' | 'primary';
  onConfirm: () => void;
}

interface ConfirmState extends ConfirmOptions {
  open: boolean;
}

interface ToastOptions {
  tone?: ToastItem['tone'];
  actionLabel?: string;
  onAction?: () => void;
  duration?: number;
}

type NewTaskInput = Partial<Task> & { title: string };
type NewProjectInput = Partial<Project> & { name: string };
type NewNoteInput = Partial<Note>;

export interface AppContextValue {
  loaded: boolean;
  loadError: string | null;
  retryLoad: () => void;
  tasks: Task[];
  projects: Project[];
  notes: Note[];
  sessions: FocusSession[];
  prefs: Prefs;
  addTask: (input: NewTaskInput) => Task;
  updateTask: (id: string, patch: Partial<Task>) => void;
  deleteTask: (id: string) => void;
  toggleTask: (id: string) => void;
  duplicateTask: (id: string) => void;
  bulkDelete: (ids: string[]) => void;
  bulkComplete: (ids: string[]) => void;
  reorderTasks: (orderedIds: string[]) => void;
  addProject: (input: NewProjectInput) => Project;
  updateProject: (id: string, patch: Partial<Project>) => void;
  deleteProject: (id: string) => void;
  toggleProjectArchive: (id: string) => void;
  addNote: (input?: NewNoteInput) => Note;
  updateNote: (id: string, patch: Partial<Note>) => void;
  deleteNote: (id: string) => void;
  addSession: (session: Omit<FocusSession, 'id'>) => void;
  updatePrefs: (patch: Partial<Prefs>) => void;
  loadSampleData: () => void;
  removeSampleData: () => void;
  clearAllData: () => Promise<void>;
  importBundle: (bundle: ValidatedImport) => { tasks: number; projects: number; notes: number; sessions: number };
  exportState: () => AppData;
  toasts: ToastItem[];
  toast: (message: string, options?: ToastOptions) => void;
  dismissToast: (id: string) => void;
  taskModal: TaskModalState;
  openTaskModal: (options?: { taskId?: string; defaults?: Partial<Task> }) => void;
  closeTaskModal: () => void;
  projectModal: ProjectModalState;
  openProjectModal: (projectId?: string) => void;
  closeProjectModal: () => void;
  confirmDialog: ConfirmState | null;
  askConfirm: (options: ConfirmOptions) => void;
  closeConfirm: () => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const EMPTY_PREFS = DEFAULT_PREFS;

export function AppProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);
  const dataRef = useRef<AppData | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [taskModal, setTaskModal] = useState<TaskModalState>({ open: false, taskId: null });
  const [projectModal, setProjectModal] = useState<ProjectModalState>({ open: false, projectId: null });
  const [confirmDialog, setConfirmDialog] = useState<ConfirmState | null>(null);
  const saveErrorShown = useRef(false);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const toast = useCallback(
    (message: string, options?: ToastOptions) => {
      const id = uid('toast');
      const item: ToastItem = {
        id,
        message,
        tone: options?.tone ?? 'info',
        actionLabel: options?.actionLabel,
        onAction: options?.onAction,
        duration: options?.duration,
      };
      setToasts((prev) => [...prev.slice(-2), item]);
      window.setTimeout(() => dismissToast(id), options?.duration ?? (options?.onAction ? 6000 : 4200));
    },
    [dismissToast],
  );

  const load = useCallback(async () => {
    setLoadError(null);
    try {
      const loaded = await loadAll();
      dataRef.current = loaded;
      setData(loaded);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'The local database could not be opened.');
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Persist every change to IndexedDB (debounced).
  useEffect(() => {
    if (!data) return;
    const timer = window.setTimeout(() => {
      saveAll(data).catch(() => {
        if (!saveErrorShown.current) {
          saveErrorShown.current = true;
          toast('Changes could not be saved to local storage. Check browser storage settings.', { tone: 'error' });
        }
      });
    }, 150);
    return () => window.clearTimeout(timer);
  }, [data, toast]);

  // Best-effort flush when the page is hidden or closed.
  useEffect(() => {
    const flush = () => {
      if (dataRef.current) void saveAll(dataRef.current).catch(() => undefined);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flush();
    };
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, []);

  const update = useCallback((fn: (prev: AppData) => AppData) => {
    const prev = dataRef.current;
    if (!prev) return;
    const next = fn(prev);
    dataRef.current = next;
    setData(next);
  }, []);

  const addTask = useCallback(
    (input: NewTaskInput): Task => {
      const now = new Date().toISOString();
      const prev = dataRef.current;
      const maxOrder = prev ? prev.tasks.reduce((m, t) => Math.max(m, t.order), 0) : 0;
      const task: Task = {
        id: uid('task'),
        title: input.title.trim(),
        description: input.description?.trim() ?? '',
        priority: input.priority ?? prev?.prefs.defaultPriority ?? 'medium',
        status: input.status ?? 'todo',
        dueDate: input.dueDate ?? null,
        dueTime: input.dueTime ?? null,
        createdAt: now,
        completedAt: input.status === 'completed' ? now : null,
        projectId: input.projectId ?? null,
        tags: input.tags ?? [],
        subtasks: (input.subtasks ?? []).map((s) => ({ ...s, id: s.id || uid('sub') })),
        recurrence: input.recurrence ?? 'none',
        estimate: input.estimate ?? null,
        notes: input.notes?.trim() ?? '',
        order: maxOrder + 1,
        sample: false,
      };
      update((p) => ({ ...p, tasks: [...p.tasks, task] }));
      return task;
    },
    [update],
  );

  const updateTask = useCallback(
    (id: string, patch: Partial<Task>) => {
      update((p) => ({
        ...p,
        tasks: p.tasks.map((t) => (t.id === id ? { ...t, ...patch, id: t.id } : t)),
      }));
    },
    [update],
  );

  const deleteTask = useCallback(
    (id: string) => {
      const prev = dataRef.current;
      const removed = prev?.tasks.find((t) => t.id === id);
      if (!removed) return;
      update((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== id) }));
      toast('Task deleted', {
        tone: 'info',
        actionLabel: 'Undo',
        onAction: () => update((p) => (p.tasks.some((t) => t.id === removed.id) ? p : { ...p, tasks: [...p.tasks, removed] })),
      });
    },
    [update, toast],
  );

  const toggleTask = useCallback(
    (id: string) => {
      const prev = dataRef.current;
      const task = prev?.tasks.find((t) => t.id === id);
      if (!task) return;
      const now = new Date().toISOString();

      if (task.status === 'completed') {
        const previousStatus = task.status;
        const previousCompletedAt = task.completedAt;
        update((p) => ({
          ...p,
          tasks: p.tasks.map((t) => (t.id === id ? { ...t, status: 'todo', completedAt: null } : t)),
        }));
        toast('Task reopened', {
          tone: 'info',
          actionLabel: 'Undo',
          onAction: () =>
            update((p) => ({
              ...p,
              tasks: p.tasks.map((t) =>
                t.id === id ? { ...t, status: previousStatus, completedAt: previousCompletedAt } : t,
              ),
            })),
        });
        return;
      }

      const previousStatus = task.status;
      const previousCompletedAt = task.completedAt;
      let spawned: Task | null = null;
      if (task.recurrence !== 'none') {
        const nextDate = nextRecurrenceKey(task.dueDate, task.recurrence);
        spawned = {
          ...task,
          id: uid('task'),
          status: 'todo',
          completedAt: null,
          dueDate: nextDate,
          createdAt: now,
          subtasks: task.subtasks.map((s) => ({ ...s, id: uid('sub'), done: false })),
          order: (prev?.tasks.reduce((m, t) => Math.max(m, t.order), 0) ?? 0) + 1,
          sample: false,
        };
      }

      update((p) => ({
        ...p,
        tasks: [
          ...p.tasks.map((t) => (t.id === id ? { ...t, status: 'completed' as const, completedAt: now } : t)),
          ...(spawned ? [spawned] : []),
        ],
      }));

      const spawnedId = spawned?.id;
      const undo = () =>
        update((p) => ({
          ...p,
          tasks: p.tasks
            .filter((t) => (spawnedId ? t.id !== spawnedId : true))
            .map((t) => (t.id === id ? { ...t, status: previousStatus, completedAt: previousCompletedAt } : t)),
        }));

      if (spawned?.dueDate) {
        toast(`Task completed. Next one is due ${formatShortDate(spawned.dueDate)}.`, {
          tone: 'success',
          actionLabel: 'Undo',
          duration: 6500,
          onAction: undo,
        });
      } else {
        toast('Task completed', { tone: 'success', actionLabel: 'Undo', onAction: undo });
      }
    },
    [update, toast],
  );

  const duplicateTask = useCallback(
    (id: string) => {
      const prev = dataRef.current;
      const task = prev?.tasks.find((t) => t.id === id);
      if (!prev || !task) return;
      const copy: Task = {
        ...task,
        id: uid('task'),
        title: `${task.title} (copy)`,
        status: task.status === 'completed' ? 'todo' : task.status,
        completedAt: null,
        createdAt: new Date().toISOString(),
        subtasks: task.subtasks.map((s) => ({ ...s, id: uid('sub') })),
        order: prev.tasks.reduce((m, t) => Math.max(m, t.order), 0) + 1,
        sample: false,
      };
      update((p) => ({ ...p, tasks: [...p.tasks, copy] }));
      toast('Task duplicated', { tone: 'success' });
    },
    [update, toast],
  );

  const bulkDelete = useCallback(
    (ids: string[]) => {
      const prev = dataRef.current;
      if (!prev || ids.length === 0) return;
      const idSet = new Set(ids);
      const removed = prev.tasks.filter((t) => idSet.has(t.id));
      if (removed.length === 0) return;
      update((p) => ({ ...p, tasks: p.tasks.filter((t) => !idSet.has(t.id)) }));
      toast(`${removed.length} ${removed.length === 1 ? 'task' : 'tasks'} deleted`, {
        tone: 'info',
        actionLabel: 'Undo',
        onAction: () =>
          update((p) => {
            const existing = new Set(p.tasks.map((t) => t.id));
            return { ...p, tasks: [...p.tasks, ...removed.filter((t) => !existing.has(t.id))] };
          }),
      });
    },
    [update, toast],
  );

  const bulkComplete = useCallback(
    (ids: string[]) => {
      const prev = dataRef.current;
      if (!prev || ids.length === 0) return;
      const idSet = new Set(ids);
      const now = new Date().toISOString();
      const changed = prev.tasks.filter((t) => idSet.has(t.id) && t.status !== 'completed');
      if (changed.length === 0) {
        toast('Those tasks are already completed.', { tone: 'info' });
        return;
      }
      const changedIds = new Set(changed.map((t) => t.id));
      const spawned: Task[] = [];
      let maxOrder = prev.tasks.reduce((m, t) => Math.max(m, t.order), 0);
      for (const task of changed) {
        if (task.recurrence !== 'none') {
          const nextDate = nextRecurrenceKey(task.dueDate, task.recurrence);
          spawned.push({
            ...task,
            id: uid('task'),
            status: 'todo',
            completedAt: null,
            dueDate: nextDate,
            createdAt: now,
            subtasks: task.subtasks.map((s) => ({ ...s, id: uid('sub'), done: false })),
            order: ++maxOrder,
            sample: false,
          });
        }
      }
      const spawnedIds = new Set(spawned.map((s) => s.id));
      update((p) => ({
        ...p,
        tasks: [
          ...p.tasks.map((t) =>
            changedIds.has(t.id) ? { ...t, status: 'completed' as const, completedAt: now } : t,
          ),
          ...spawned,
        ],
      }));
      toast(`${changed.length} ${changed.length === 1 ? 'task' : 'tasks'} completed`, {
        tone: 'success',
        actionLabel: 'Undo',
        onAction: () =>
          update((p) => ({
            ...p,
            tasks: p.tasks
              .filter((t) => !spawnedIds.has(t.id))
              .map((t) => (changedIds.has(t.id) ? { ...t, status: 'todo' as const, completedAt: null } : t)),
          })),
      });
    },
    [update, toast],
  );

  const reorderTasks = useCallback(
    (orderedIds: string[]) => {
      if (orderedIds.length === 0) return;
      update((p) => {
        const orderMap = new Map(orderedIds.map((id, index) => [id, index - orderedIds.length]));
        return {
          ...p,
          tasks: p.tasks.map((t) => (orderMap.has(t.id) ? { ...t, order: orderMap.get(t.id)! } : t)),
        };
      });
    },
    [update],
  );

  const addProject = useCallback(
    (input: NewProjectInput): Project => {
      const project: Project = {
        id: uid('proj'),
        name: input.name.trim(),
        description: input.description?.trim() ?? '',
        color: input.color ?? '#635BEB',
        createdAt: new Date().toISOString(),
        targetDate: input.targetDate ?? null,
        status: input.status ?? 'active',
        sample: false,
      };
      update((p) => ({ ...p, projects: [...p.projects, project] }));
      return project;
    },
    [update],
  );

  const updateProject = useCallback(
    (id: string, patch: Partial<Project>) => {
      update((p) => ({
        ...p,
        projects: p.projects.map((proj) => (proj.id === id ? { ...proj, ...patch, id: proj.id } : proj)),
      }));
    },
    [update],
  );

  const deleteProject = useCallback(
    (id: string) => {
      const prev = dataRef.current;
      const project = prev?.projects.find((p) => p.id === id);
      if (!prev || !project) return;
      const linkedTaskIds = prev.tasks.filter((t) => t.projectId === id).map((t) => t.id);
      const linkedNoteIds = prev.notes.filter((n) => n.projectId === id).map((n) => n.id);
      const linkedTaskSet = new Set(linkedTaskIds);
      const linkedNoteSet = new Set(linkedNoteIds);
      update((p) => ({
        ...p,
        projects: p.projects.filter((proj) => proj.id !== id),
        tasks: p.tasks.map((t) => (t.projectId === id ? { ...t, projectId: null } : t)),
        notes: p.notes.map((n) => (n.projectId === id ? { ...n, projectId: null } : n)),
      }));
      toast(`Project "${project.name}" deleted. Its tasks were kept.`, {
        tone: 'info',
        actionLabel: 'Undo',
        duration: 6500,
        onAction: () =>
          update((p) => ({
            ...p,
            projects: p.projects.some((proj) => proj.id === project.id) ? p.projects : [...p.projects, project],
            tasks: p.tasks.map((t) => (linkedTaskSet.has(t.id) ? { ...t, projectId: id } : t)),
            notes: p.notes.map((n) => (linkedNoteSet.has(n.id) ? { ...n, projectId: id } : n)),
          })),
      });
    },
    [update, toast],
  );

  const toggleProjectArchive = useCallback(
    (id: string) => {
      const project = dataRef.current?.projects.find((p) => p.id === id);
      if (!project) return;
      const nextStatus = project.status === 'archived' ? 'active' : 'archived';
      updateProject(id, { status: nextStatus });
      toast(nextStatus === 'archived' ? 'Project archived' : 'Project restored', { tone: 'info' });
    },
    [updateProject, toast],
  );

  const addNote = useCallback(
    (input?: NewNoteInput): Note => {
      const now = new Date().toISOString();
      const note: Note = {
        id: uid('note'),
        title: input?.title ?? '',
        body: input?.body ?? '',
        projectId: input?.projectId ?? null,
        pinned: input?.pinned ?? false,
        createdAt: now,
        updatedAt: now,
        sample: false,
      };
      update((p) => ({ ...p, notes: [note, ...p.notes] }));
      return note;
    },
    [update],
  );

  const updateNote = useCallback(
    (id: string, patch: Partial<Note>) => {
      update((p) => ({
        ...p,
        notes: p.notes.map((n) =>
          n.id === id ? { ...n, ...patch, id: n.id, updatedAt: new Date().toISOString() } : n,
        ),
      }));
    },
    [update],
  );

  const deleteNote = useCallback(
    (id: string) => {
      const removed = dataRef.current?.notes.find((n) => n.id === id);
      if (!removed) return;
      update((p) => ({ ...p, notes: p.notes.filter((n) => n.id !== id) }));
      toast('Note deleted', {
        tone: 'info',
        actionLabel: 'Undo',
        onAction: () => update((p) => (p.notes.some((n) => n.id === removed.id) ? p : { ...p, notes: [removed, ...p.notes] })),
      });
    },
    [update, toast],
  );

  const addSession = useCallback(
    (session: Omit<FocusSession, 'id'>) => {
      update((p) => ({ ...p, sessions: [...p.sessions, { ...session, id: uid('session') }] }));
    },
    [update],
  );

  const updatePrefs = useCallback(
    (patch: Partial<Prefs>) => {
      update((p) => ({ ...p, prefs: { ...p.prefs, ...patch } }));
    },
    [update],
  );

  const loadSampleData = useCallback(() => {
    const prev = dataRef.current;
    if (!prev) return;
    const hasSample = prev.tasks.some((t) => t.sample) || prev.projects.some((p) => p.sample) || prev.notes.some((n) => n.sample);
    if (hasSample) {
      toast('Sample data is already in your workspace.', { tone: 'info' });
      return;
    }
    const sample = buildSampleData();
    update((p) => ({
      ...p,
      projects: [...p.projects, ...sample.projects],
      tasks: [...p.tasks, ...sample.tasks],
      notes: [...p.notes, ...sample.notes],
      sessions: [...p.sessions, ...sample.sessions],
    }));
    toast('Sample workspace added. Sample items are clearly marked and can be removed at any time.', {
      tone: 'success',
      duration: 5500,
    });
  }, [update, toast]);

  const removeSampleData = useCallback(() => {
    const prev = dataRef.current;
    if (!prev) return;
    const count =
      prev.tasks.filter((t) => t.sample).length +
      prev.projects.filter((p) => p.sample).length +
      prev.notes.filter((n) => n.sample).length;
    if (count === 0) {
      toast('There is no sample data to remove.', { tone: 'info' });
      return;
    }
    update((p) => ({
      ...p,
      tasks: p.tasks.filter((t) => !t.sample),
      projects: p.projects.filter((proj) => !proj.sample),
      notes: p.notes.filter((n) => !n.sample),
      sessions: p.sessions.filter((s) => !s.sample),
    }));
    toast('Sample data removed. Your own records were kept.', { tone: 'success' });
  }, [update, toast]);

  const clearAllData = useCallback(async () => {
    const prev = dataRef.current;
    if (!prev) return;
    const next: AppData = { tasks: [], projects: [], notes: [], sessions: [], prefs: prev.prefs };
    dataRef.current = next;
    setData(next);
    try {
      await saveAll(next);
    } catch {
      await wipeAll().catch(() => undefined);
    }
    toast('All tasks, projects, notes and focus sessions were cleared.', { tone: 'success' });
  }, [toast]);

  const importBundle = useCallback(
    (bundle: ValidatedImport) => {
      const prev = dataRef.current;
      if (!prev) return { tasks: 0, projects: 0, notes: 0, sessions: 0 };
      const merged = mergeImported(prev, bundle);
      update((p) => ({
        ...p,
        tasks: merged.tasks,
        projects: merged.projects,
        notes: merged.notes,
        sessions: merged.sessions,
      }));
      return merged.counts;
    },
    [update],
  );

  const exportState = useCallback((): AppData => {
    return dataRef.current ?? { tasks: [], projects: [], notes: [], sessions: [], prefs: EMPTY_PREFS };
  }, []);

  const openTaskModal = useCallback((options?: { taskId?: string; defaults?: Partial<Task> }) => {
    setTaskModal({ open: true, taskId: options?.taskId ?? null, defaults: options?.defaults });
  }, []);
  const closeTaskModal = useCallback(() => setTaskModal({ open: false, taskId: null }), []);

  const openProjectModal = useCallback((projectId?: string) => {
    setProjectModal({ open: true, projectId: projectId ?? null });
  }, []);
  const closeProjectModal = useCallback(() => setProjectModal({ open: false, projectId: null }), []);

  const askConfirm = useCallback((options: ConfirmOptions) => {
    setConfirmDialog({ ...options, open: true });
  }, []);
  const closeConfirm = useCallback(() => setConfirmDialog(null), []);

  // Keep project references tidy when projects are deleted: already handled in deleteProject.

  const value: AppContextValue = {
    loaded: data !== null,
    loadError,
    retryLoad: () => void load(),
    tasks: data?.tasks ?? [],
    projects: data?.projects ?? [],
    notes: data?.notes ?? [],
    sessions: data?.sessions ?? [],
    prefs: data?.prefs ?? EMPTY_PREFS,
    addTask,
    updateTask,
    deleteTask,
    toggleTask,
    duplicateTask,
    bulkDelete,
    bulkComplete,
    reorderTasks,
    addProject,
    updateProject,
    deleteProject,
    toggleProjectArchive,
    addNote,
    updateNote,
    deleteNote,
    addSession,
    updatePrefs,
    loadSampleData,
    removeSampleData,
    clearAllData,
    importBundle,
    exportState,
    toasts,
    toast,
    dismissToast,
    taskModal,
    openTaskModal,
    closeTaskModal,
    projectModal,
    openProjectModal,
    closeProjectModal,
    confirmDialog,
    askConfirm,
    closeConfirm,
  };

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider.');
  return ctx;
}

/** Helper used by components that create tasks for a specific date. */
export function dateDefaults(dueDate: string): Partial<Task> {
  return { dueDate };
}

/** Re-export for convenience in components that only need a simple countdown label. */
export function describeRecurrence(recurrence: Task['recurrence']): string {
  switch (recurrence) {
    case 'daily':
      return 'Repeats daily';
    case 'weekly':
      return 'Repeats weekly';
    case 'monthly':
      return 'Repeats monthly';
    default:
      return 'Does not repeat';
  }
}

// Keep tree-shaking friendly helpers used across pages.
export { addDaysToKey, addMonthsToKey, todayKey };

export type { Subtask };
