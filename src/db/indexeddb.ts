import type { AppData, FocusSession, Note, Prefs, Project, Task } from '../types';
import { DEFAULT_PREFS } from '../store/defaults';

const DB_NAME = 'task-management-app';
const DB_VERSION = 1;

export const STORES = ['tasks', 'projects', 'notes', 'sessions', 'prefs'] as const;
type StoreName = (typeof STORES)[number];

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      for (const name of STORES) {
        if (!db.objectStoreNames.contains(name)) {
          db.createObjectStore(name, { keyPath: name === 'prefs' ? 'key' : 'id' });
        }
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open the local database.'));
  });
}

let dbPromise: Promise<IDBDatabase> | null = null;

function getDb(): Promise<IDBDatabase> {
  if (!dbPromise) dbPromise = openDatabase();
  return dbPromise;
}

function requestToPromise<T>(request: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Database request failed.'));
  });
}

function txDone(tx: IDBTransaction): Promise<void> {
  return new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Database transaction failed.'));
    tx.onabort = () => reject(tx.error ?? new Error('Database transaction was aborted.'));
  });
}

function sanitizePrefs(raw: unknown): Prefs {
  const value = (raw && typeof raw === 'object' ? raw : {}) as Partial<Prefs> & Record<string, unknown>;
  return {
    ...DEFAULT_PREFS,
    ...value,
    notifications: { ...DEFAULT_PREFS.notifications, ...(value.notifications ?? {}) },
    focus: { ...DEFAULT_PREFS.focus, ...(value.focus ?? {}) },
  } as Prefs;
}

export async function loadAll(): Promise<AppData> {
  const db = await getDb();
  const tx = db.transaction(STORES, 'readonly');
  const [tasks, projects, notes, sessions, prefsRow] = await Promise.all([
    requestToPromise(tx.objectStore('tasks').getAll()) as Promise<Task[]>,
    requestToPromise(tx.objectStore('projects').getAll()) as Promise<Project[]>,
    requestToPromise(tx.objectStore('notes').getAll()) as Promise<Note[]>,
    requestToPromise(tx.objectStore('sessions').getAll()) as Promise<FocusSession[]>,
    requestToPromise(tx.objectStore('prefs').get('app')) as Promise<{ key: string; value: unknown } | undefined>,
  ]);
  return {
    tasks: Array.isArray(tasks) ? tasks : [],
    projects: Array.isArray(projects) ? projects : [],
    notes: Array.isArray(notes) ? notes : [],
    sessions: Array.isArray(sessions) ? sessions : [],
    prefs: prefsRow ? sanitizePrefs(prefsRow.value) : { ...DEFAULT_PREFS },
  };
}

/** Persist the full application state in one transaction. */
export async function saveAll(data: AppData): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(STORES, 'readwrite');
  const writeAll = async (name: StoreName, items: Array<{ id: string }>) => {
    const store = tx.objectStore(name);
    store.clear();
    for (const item of items) store.put(item);
  };
  await Promise.all([
    writeAll('tasks', data.tasks),
    writeAll('projects', data.projects),
    writeAll('notes', data.notes),
    writeAll('sessions', data.sessions),
  ]);
  tx.objectStore('prefs').put({ key: 'app', value: data.prefs });
  await txDone(tx);
}

export async function wipeAll(): Promise<void> {
  const db = await getDb();
  const tx = db.transaction(STORES, 'readwrite');
  for (const name of STORES) tx.objectStore(name).clear();
  await txDone(tx);
}
