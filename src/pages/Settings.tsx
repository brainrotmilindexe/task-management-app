import { useEffect, useRef, useState, type ChangeEvent, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import {
  Bell,
  Check,
  Database,
  Download,
  FolderPlus,
  Info,
  Keyboard,
  Palette,
  Timer,
  Trash2,
  Upload,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { APP_NAME, APP_TAGLINE, APP_VERSION } from '../store/defaults';
import { ACCENT_OPTIONS, THEMES, runThemeTransition } from '../themes';
import type { CalendarView, Priority, ThemeId } from '../types';
import { PRIORITY_META } from '../types';
import { Badge, Button, PageHeader, Toggle } from '../components/ui';
import { todayKey } from '../lib/dates';
import {
  buildExport,
  parseImportFile,
  tasksToCsv,
} from '../lib/importExport';
import {
  getNotificationPermission,
  notificationsSupported,
  requestNotificationPermission,
  sendBrowserNotification,
  type PermissionState,
} from '../lib/notify';
import { clamp, downloadFile } from '../lib/utils';

const SECTION_LINKS: Array<{ id: string; label: string }> = [
  { id: 'appearance', label: 'Appearance' },
  { id: 'notifications', label: 'Notifications' },
  { id: 'focus-settings', label: 'Focus timer' },
  { id: 'data', label: 'Data management' },
  { id: 'shortcuts', label: 'Keyboard shortcuts' },
  { id: 'about', label: 'About' },
];

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);
const modKey = isMac ? '⌘' : 'Ctrl';

const SKILLS = [
  'Frontend development',
  'React and TypeScript',
  'UI/UX design',
  'Responsive web development',
  'State management',
  'Persistent data storage',
  'Data visualisation',
  'Accessibility',
  'Application architecture',
  'Deployment',
];

function SettingsSection({
  id,
  title,
  description,
  icon: Icon,
  children,
}: {
  id: string;
  title: string;
  description: string;
  icon: LucideIcon;
  children: ReactNode;
}) {
  return (
    <section id={id} className="card scroll-mt-24 overflow-hidden" aria-labelledby={`${id}-heading`}>
      <div className="flex items-start gap-3 border-b border-line px-4 py-4 sm:px-5">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-soft text-primary">
          <Icon size={18} aria-hidden="true" />
        </span>
        <div className="min-w-0">
          <h2 id={`${id}-heading`} className="section-title">
            {title}
          </h2>
          <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{description}</p>
        </div>
      </div>
      <div className="p-4 sm:p-5">{children}</div>
    </section>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
  disabled,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  disabled?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
      <div className="min-w-0">
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="mt-0.5 text-xs leading-relaxed text-muted">{description}</p>
      </div>
      <Toggle checked={checked} onChange={onChange} label={label} disabled={disabled} />
    </div>
  );
}

export default function Settings() {
  const {
    tasks,
    projects,
    notes,
    sessions,
    prefs,
    updatePrefs,
    loadSampleData,
    removeSampleData,
    clearAllData,
    importBundle,
    exportState,
    askConfirm,
    toast,
  } = useApp();
  const location = useLocation();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [permission, setPermission] = useState<PermissionState>(() => getNotificationPermission());

  // Scroll to the section named in the URL hash (e.g. /settings#appearance).
  useEffect(() => {
    if (!location.hash) return;
    const id = location.hash.slice(1);
    const timer = window.setTimeout(() => {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 90);
    return () => window.clearTimeout(timer);
  }, [location.hash, location.key]);

  // Keep the displayed permission in sync if the user changes it in browser settings.
  useEffect(() => {
    const refresh = () => setPermission(getNotificationPermission());
    refresh();
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const selectTheme = (theme: ThemeId) => {
    if (theme === prefs.theme) return;
    runThemeTransition();
    updatePrefs({ theme });
  };

  const selectAccent = (accent: string | null) => {
    runThemeTransition();
    updatePrefs({ accent });
  };

  const updateNotificationPref = (
    key: 'dueReminders' | 'overdue' | 'focusComplete' | 'browserEnabled',
    value: boolean,
  ) => {
    updatePrefs({ notifications: { ...prefs.notifications, [key]: value } });
  };

  const handleBrowserToggle = async (next: boolean) => {
    if (!next || prefs.notifications.browserEnabled) {
      updateNotificationPref('browserEnabled', next);
      return;
    }
    if (!notificationsSupported()) {
      toast('This browser does not support notifications. In-app alerts still work.', { tone: 'error' });
      return;
    }
    let perm = getNotificationPermission();
    if (perm === 'default') {
      perm = await requestNotificationPermission();
      setPermission(perm);
    }
    if (perm === 'granted') {
      updateNotificationPref('browserEnabled', true);
      toast('Browser notifications are on. You can send a test notification below.', { tone: 'success' });
    } else if (perm === 'denied') {
      setPermission(perm);
      toast('Notifications are blocked for this site. Allow them in your browser site settings first.', {
        tone: 'error',
        duration: 6000,
      });
    } else {
      setPermission(perm);
      toast('Permission was not granted, so browser notifications stay off.', { tone: 'info' });
    }
  };

  const handleEnableClick = async () => {
    const perm = await requestNotificationPermission();
    setPermission(perm);
    if (perm === 'granted') {
      updateNotificationPref('browserEnabled', true);
      toast('Browser notifications are on.', { tone: 'success' });
    } else if (perm === 'denied') {
      toast('Notifications are blocked. Allow them in your browser site settings.', { tone: 'error', duration: 6000 });
    } else {
      toast('Permission was not granted.', { tone: 'info' });
    }
  };

  const handleTestNotification = () => {
    const ok = sendBrowserNotification('Task Management App', 'Test notification. Reminders are working on this device.');
    if (ok) toast('Test notification sent.', { tone: 'success' });
    else toast('The browser did not show a notification. Check your system notification settings.', { tone: 'error' });
  };

  const updateFocusMinutes = (key: 'focusMinutes' | 'shortMinutes' | 'longMinutes', raw: string) => {
    if (raw === '') return;
    const value = Math.round(Number(raw));
    if (!Number.isFinite(value)) return;
    updatePrefs({ focus: { ...prefs.focus, [key]: clamp(value, 1, 180) } });
  };

  const handleExportJson = () => {
    const json = JSON.stringify(buildExport(exportState()), null, 2);
    downloadFile(`task-management-app-backup-${todayKey()}.json`, json, 'application/json');
    toast('Backup downloaded as JSON.', { tone: 'success' });
  };

  const handleExportCsv = () => {
    const csv = tasksToCsv(tasks, projects);
    downloadFile(`task-management-app-tasks-${todayKey()}.csv`, `\uFEFF${csv}`, 'text/csv;charset=utf-8');
    toast('Tasks exported as CSV.', { tone: 'success' });
  };

  const handleFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const bundle = parseImportFile(text);
      const total = bundle.tasks.length + bundle.projects.length + bundle.notes.length + bundle.sessions.length;
      if (total === 0) {
        toast('The backup does not contain any tasks, projects, notes or focus sessions.', { tone: 'info' });
        return;
      }
      askConfirm({
        title: 'Import backup?',
        message: `The file contains ${bundle.tasks.length} tasks, ${bundle.projects.length} projects, ${bundle.notes.length} notes and ${bundle.sessions.length} focus sessions. They will be added to your workspace. Nothing already here is overwritten: any colliding IDs receive new ones.`,
        confirmLabel: 'Import items',
        onConfirm: () => {
          const counts = importBundle(bundle);
          toast(
            `Imported ${counts.tasks} tasks, ${counts.projects} projects, ${counts.notes} notes and ${counts.sessions} focus sessions.`,
            { tone: 'success', duration: 6000 },
          );
        },
      });
    } catch (error) {
      toast(error instanceof Error ? error.message : 'The file could not be imported.', { tone: 'error', duration: 7000 });
    }
  };

  const sampleTasks = tasks.filter((t) => t.sample).length;
  const sampleProjects = projects.filter((p) => p.sample).length;
  const sampleNotes = notes.filter((n) => n.sample).length;
  const hasSample = sampleTasks + sampleProjects + sampleNotes > 0;

  const handleClearAll = () => {
    askConfirm({
      title: 'Clear all data?',
      message: `This permanently removes ${tasks.length} tasks, ${projects.length} projects, ${notes.length} notes and ${sessions.length} focus sessions from this device. Your theme and preferences are kept. This cannot be undone, so export a backup first if you need one.`,
      confirmLabel: 'Clear all data',
      tone: 'danger',
      onConfirm: () => void clearAllData(),
    });
  };

  const shortcuts: Array<{ keys: string[]; label: string }> = [
    { keys: [modKey, 'K'], label: 'Open search and the command palette' },
    { keys: ['N'], label: 'Create a new task' },
    { keys: ['Esc'], label: 'Close dialogs, menus and the command palette' },
    { keys: ['↑', '↓'], label: 'Move through command palette results' },
    { keys: ['Enter'], label: 'Run the selected command palette result' },
    { keys: ['Enter'], label: 'Add a subtask while the subtask field is focused' },
    { keys: ['Tab'], label: 'Move to the next control (Shift + Tab moves back)' },
  ];

  return (
    <>
      <PageHeader
        title="Customize Your Workspace"
        description="Settings, appearance, notifications and data tools. Every preference is stored on this device."
      />

      <nav aria-label="Settings sections" className="scrollbar-thin -mx-1 mb-4 flex gap-1.5 overflow-x-auto px-1 pb-1">
        {SECTION_LINKS.map((link) => (
          <button
            key={link.id}
            type="button"
            onClick={() => scrollToSection(link.id)}
            className="shrink-0 rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] font-medium text-muted transition-colors hover:border-primary hover:bg-hover hover:text-ink"
          >
            {link.label}
          </button>
        ))}
      </nav>

      <div className="space-y-5">
        {/* Appearance */}
        <SettingsSection
          id="appearance"
          title="Appearance"
          description="Choose a theme, accent colour and sensible defaults for new items."
          icon={Palette}
        >
          <h3 className="text-[13px] font-semibold text-ink">Theme</h3>
          <p className="mt-0.5 text-xs text-muted">
            Eight complete themes, plus a System Default option that follows your device appearance. All themes are free.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-4" role="group" aria-label="Theme selection">
            {THEMES.map((theme) => {
              const active = prefs.theme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => selectTheme(theme.id)}
                  aria-pressed={active}
                  className={`rounded-2xl border p-2 text-left transition-all duration-150 ${
                    active ? 'border-primary bg-primary-soft' : 'border-line hover:border-primary hover:bg-hover'
                  }`}
                >
                  <span
                    className="block overflow-hidden rounded-xl border"
                    style={{ borderColor: theme.preview.border, background: theme.preview.bg }}
                    aria-hidden="true"
                  >
                    <span className="flex h-[78px]">
                      <span
                        className="flex w-7 flex-col gap-1.5 p-1.5"
                        style={{ background: theme.preview.surface, borderRight: `1px solid ${theme.preview.border}` }}
                      >
                        <span className="h-1.5 w-4 rounded-full" style={{ background: theme.preview.primary }} />
                        <span className="h-1 w-3.5 rounded-full" style={{ background: theme.preview.text, opacity: 0.3 }} />
                        <span className="h-1 w-3 rounded-full" style={{ background: theme.preview.text, opacity: 0.3 }} />
                        <span className="h-1 w-3.5 rounded-full" style={{ background: theme.preview.text, opacity: 0.3 }} />
                      </span>
                      <span className="flex flex-1 flex-col gap-1.5 p-1.5">
                        <span className="flex items-center justify-between">
                          <span className="h-1.5 w-10 rounded-full" style={{ background: theme.preview.text, opacity: 0.55 }} />
                          <span className="h-2.5 w-2.5 rounded-full" style={{ background: theme.preview.primary }} />
                        </span>
                        <span className="flex gap-1.5">
                          <span
                            className="h-7 flex-1 rounded-md border"
                            style={{ background: theme.preview.surface, borderColor: theme.preview.border }}
                          />
                          <span
                            className="h-7 flex-1 rounded-md border"
                            style={{ background: theme.preview.surface, borderColor: theme.preview.border }}
                          />
                        </span>
                        <span className="flex items-center gap-1">
                          <span className="h-2 w-6 rounded-full" style={{ background: theme.preview.primary }} />
                          <span className="h-2 w-2 rounded-full" style={{ background: theme.preview.accent }} />
                          <span className="h-1 flex-1 rounded-full" style={{ background: theme.preview.border }} />
                        </span>
                      </span>
                    </span>
                  </span>
                  <span className="mt-2 flex items-start justify-between gap-1.5 px-0.5">
                    <span className="min-w-0">
                      <span className="block truncate text-[13px] font-semibold text-ink">{theme.name}</span>
                      <span className="mt-0.5 line-clamp-2 block text-[11px] leading-snug text-muted">
                        {theme.description}
                      </span>
                    </span>
                    {active && (
                      <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-primary text-on-primary">
                        <Check size={12} strokeWidth={3} aria-hidden="true" />
                      </span>
                    )}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="mt-6">
            <h3 className="text-[13px] font-semibold text-ink">Accent colour</h3>
            <p className="mt-0.5 text-xs text-muted">
              Overrides the theme primary colour for buttons, links, highlights and charts.
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2.5" role="group" aria-label="Accent colour selection">
              <button
                type="button"
                onClick={() => selectAccent(null)}
                aria-pressed={prefs.accent === null}
                className={`inline-flex h-9 items-center gap-2 rounded-full border px-3 text-[13px] font-medium transition-colors ${
                  prefs.accent === null
                    ? 'border-primary bg-primary-soft text-primary'
                    : 'border-line bg-surface text-muted hover:bg-hover hover:text-ink'
                }`}
              >
                {prefs.accent === null && <Check size={14} strokeWidth={3} aria-hidden="true" />}
                Theme default
              </button>
              {ACCENT_OPTIONS.map((option) => {
                const active = prefs.accent === option.color;
                return (
                  <button
                    key={option.color}
                    type="button"
                    onClick={() => selectAccent(option.color)}
                    aria-label={`Accent ${option.name}`}
                    aria-pressed={active}
                    title={option.name}
                    className="flex h-9 w-9 items-center justify-center rounded-full transition-transform hover:scale-105"
                    style={{
                      background: option.color,
                      boxShadow: active ? '0 0 0 2px var(--surface), 0 0 0 4px var(--primary)' : undefined,
                    }}
                  >
                    {active && <Check size={15} strokeWidth={3} className="text-white" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="default-priority" className="field-label">
                Default priority for new tasks
              </label>
              <select
                id="default-priority"
                className="input h-9"
                value={prefs.defaultPriority}
                onChange={(e) => updatePrefs({ defaultPriority: e.target.value as Priority })}
              >
                {(['urgent', 'high', 'medium', 'low'] as Priority[]).map((p) => (
                  <option key={p} value={p}>
                    {PRIORITY_META[p].label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="default-calendar" className="field-label">
                Default calendar view
              </label>
              <select
                id="default-calendar"
                className="input h-9"
                value={prefs.defaultCalendarView}
                onChange={(e) => updatePrefs({ defaultCalendarView: e.target.value as CalendarView })}
              >
                <option value="month">Month</option>
                <option value="week">Week</option>
                <option value="day">Day</option>
              </select>
            </div>
          </div>
        </SettingsSection>

        {/* Notifications */}
        <SettingsSection
          id="notifications"
          title="Notifications"
          description="Control browser notifications and in-app reminders. Permission is never requested automatically."
          icon={Bell}
        >
          <div className="divide-y divide-line">
            <ToggleRow
              label="Browser notifications"
              description={
                permission === 'granted'
                  ? 'Allowed in this browser. Turn this on to receive the reminders selected below.'
                  : permission === 'denied'
                    ? 'Blocked in this browser. Allow notifications for this site in your browser settings to use them.'
                    : permission === 'unsupported'
                      ? 'This browser does not support system notifications. In-app alerts still work.'
                      : 'Permission has not been requested yet. Turning this on asks the browser for permission.'
              }
              checked={prefs.notifications.browserEnabled}
              onChange={(next) => void handleBrowserToggle(next)}
              disabled={permission === 'unsupported' || permission === 'denied'}
            />
            <ToggleRow
              label="Due-date reminders"
              description="Show a browser notification when a task due today is less than 15 minutes away."
              checked={prefs.notifications.dueReminders}
              onChange={(next) => updateNotificationPref('dueReminders', next)}
            />
            <ToggleRow
              label="Overdue notifications"
              description="Show a browser notification when an open task passes its due date. Sent once per task per day while the app is open."
              checked={prefs.notifications.overdue}
              onChange={(next) => updateNotificationPref('overdue', next)}
            />
            <ToggleRow
              label="Focus-session notifications"
              description="Show a browser notification when a focus session or break timer finishes."
              checked={prefs.notifications.focusComplete}
              onChange={(next) => updateNotificationPref('focusComplete', next)}
            />
          </div>

          <div className="mt-4 rounded-xl bg-elevated p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[13px] font-semibold text-ink">Browser permission</p>
                {permission === 'granted' && <Badge tone="success">Allowed</Badge>}
                {permission === 'denied' && <Badge tone="error">Blocked</Badge>}
                {permission === 'default' && <Badge tone="neutral">Not requested</Badge>}
                {permission === 'unsupported' && <Badge tone="neutral">Not supported</Badge>}
              </div>
              {permission === 'default' && (
                <Button size="sm" onClick={() => void handleEnableClick()}>
                  Enable browser notifications
                </Button>
              )}
              {permission === 'granted' && (
                <Button size="sm" variant="secondary" onClick={handleTestNotification}>
                  Send test notification
                </Button>
              )}
            </div>
            <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-muted">
              <li>Permission is requested only when you click a button here. It is never requested on page load.</li>
              <li>
                Browser notifications are sent by this page. They arrive while the app is open in a tab or installed
                window. A closed app cannot send reminders, because there is no server.
              </li>
              <li>
                {permission === 'denied'
                  ? 'To unblock, open your browser site settings for this address and allow notifications, then reload the page.'
                  : 'Your browser and operating system may also block notifications (for example, Do Not Disturb mode).'}
              </li>
              <li>The in-app notification centre (bell icon) always shows overdue and due-today tasks.</li>
            </ul>
          </div>
        </SettingsSection>

        {/* Focus timer */}
        <SettingsSection
          id="focus-settings"
          title="Focus timer"
          description="Set default timer lengths and the ambient glow used in Focus Mode."
          icon={Timer}
        >
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label htmlFor="focus-minutes" className="field-label">
                Focus session (minutes)
              </label>
              <input
                id="focus-minutes"
                type="number"
                min={1}
                max={180}
                inputMode="numeric"
                className="input h-9"
                value={prefs.focus.focusMinutes}
                onChange={(e) => updateFocusMinutes('focusMinutes', e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="short-minutes" className="field-label">
                Short break (minutes)
              </label>
              <input
                id="short-minutes"
                type="number"
                min={1}
                max={180}
                inputMode="numeric"
                className="input h-9"
                value={prefs.focus.shortMinutes}
                onChange={(e) => updateFocusMinutes('shortMinutes', e.target.value)}
              />
            </div>
            <div>
              <label htmlFor="long-minutes" className="field-label">
                Long break (minutes)
              </label>
              <input
                id="long-minutes"
                type="number"
                min={1}
                max={180}
                inputMode="numeric"
                className="input h-9"
                value={prefs.focus.longMinutes}
                onChange={(e) => updateFocusMinutes('longMinutes', e.target.value)}
              />
            </div>
          </div>
          <p className="mt-2.5 text-xs text-muted">
            Values must be between 1 and 180 minutes. Custom sessions in Focus Mode use the length you enter there.
          </p>
          <div className="mt-4 border-t border-line pt-3">
            <ToggleRow
              label="Ambient glow"
              description="Show a soft animated glow behind the timer while a session runs. Disabled automatically when your system asks for reduced motion."
              checked={prefs.focus.ambient}
              onChange={(next) => updatePrefs({ focus: { ...prefs.focus, ambient: next } })}
            />
          </div>
        </SettingsSection>

        {/* Data management */}
        <SettingsSection
          id="data"
          title="Data management"
          description="Back up, restore and clean up your local workspace. Everything is stored in this browser."
          icon={Database}
        >
          <div className="rounded-xl bg-elevated p-3.5 text-[13px] leading-relaxed text-muted">
            <p className="font-semibold text-ink">Local-first architecture</p>
            <p className="mt-1">
              This is a single-user, device-local application. There is no account, no cloud synchronisation and no
              server. Tasks, projects, notes, focus sessions and preferences are stored in your browser&apos;s
              IndexedDB on this device. They survive refreshes and browser restarts, and they remain available offline.
            </p>
            <p className="mt-1.5">
              Data does not follow you to another browser or device. Clearing this site&apos;s browser data removes it.
              Use the JSON backup below to keep a copy or move your workspace.
            </p>
          </div>

          <div className="mt-4 flex flex-wrap gap-2">
            <Button onClick={handleExportJson}>
              <Download size={15} aria-hidden="true" /> Export all data (JSON)
            </Button>
            <Button variant="secondary" onClick={() => fileInputRef.current?.click()}>
              <Upload size={15} aria-hidden="true" /> Import JSON backup
            </Button>
            <Button variant="secondary" onClick={handleExportCsv}>
              <Download size={15} aria-hidden="true" /> Export tasks as CSV
            </Button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={(e) => void handleFileChange(e)}
              aria-label="Choose a JSON backup file to import"
            />
          </div>
          <p className="mt-2.5 text-xs text-muted">
            Imported files are validated before anything changes. Records are added without overwriting existing data;
            colliding IDs are given new ones. CSV export includes all task fields and is useful for spreadsheets.
          </p>

          <div className="mt-5 grid gap-3 lg:grid-cols-2">
            <div className="rounded-xl border border-line p-3.5">
              <h3 className="text-[13px] font-semibold text-ink">Sample workspace</h3>
              {hasSample ? (
                <>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Sample data is loaded: {sampleTasks} tasks, {sampleProjects} projects and {sampleNotes} notes. Sample
                    items are flagged and easy to remove. Removing them never touches your own records.
                  </p>
                  <Button variant="danger-ghost" size="sm" className="mt-3" onClick={removeSampleData}>
                    <Trash2 size={14} aria-hidden="true" /> Remove sample data
                  </Button>
                </>
              ) : (
                <>
                  <p className="mt-1 text-xs leading-relaxed text-muted">
                    Load a realistic demo workspace with projects, tasks and notes. Sample items are flagged, and you can
                    remove them at any time without affecting your own records.
                  </p>
                  <Button variant="secondary" size="sm" className="mt-3" onClick={loadSampleData}>
                    <FolderPlus size={14} aria-hidden="true" /> Load sample workspace
                  </Button>
                </>
              )}
            </div>

            <div className="rounded-xl border border-line p-3.5">
              <h3 className="text-[13px] font-semibold text-ink">Clear all data</h3>
              <p className="mt-1 text-xs leading-relaxed text-muted">
                Remove every task, project, note and focus session from this device. Theme and preferences are kept. This
                cannot be undone, so export a backup first if you might need it.
              </p>
              <Button variant="danger" size="sm" className="mt-3" onClick={handleClearAll}>
                <Trash2 size={14} aria-hidden="true" /> Clear all data
              </Button>
            </div>
          </div>
        </SettingsSection>

        {/* Shortcuts */}
        <SettingsSection
          id="shortcuts"
          title="Keyboard shortcuts"
          description="Work faster with the keyboard. Shortcuts are ignored while you type in a text field."
          icon={Keyboard}
        >
          <ul className="divide-y divide-line">
            {shortcuts.map((shortcut, index) => (
              <li key={`${shortcut.label}-${index}`} className="flex flex-wrap items-center justify-between gap-2 py-2.5 first:pt-0 last:pb-0">
                <span className="text-[13px] text-ink">{shortcut.label}</span>
                <span className="flex items-center gap-1">
                  {shortcut.keys.map((key, keyIndex) => (
                    <span key={`${key}-${keyIndex}`} className="flex items-center gap-1">
                      {keyIndex > 0 && shortcut.keys[0] === modKey && shortcut.keys.length === 2 && (
                        <span className="text-[11px] text-muted">+</span>
                      )}
                      <kbd className="kbd">{key}</kbd>
                    </span>
                  ))}
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-muted">
            Shortcuts let you open search, create a task, move around dialogs and control the command palette without a
            mouse.
          </p>
        </SettingsSection>

        {/* About */}
        <SettingsSection
          id="about"
          title="About This Project"
          description="Background, purpose and technical context for this application."
          icon={Info}
        >
          <div className="flex items-center gap-3">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary text-on-primary">
              <Check size={22} strokeWidth={3} aria-hidden="true" />
            </span>
            <div>
              <p className="font-display text-base font-bold text-ink">{APP_NAME}</p>
              <p className="text-xs text-muted">
                {APP_TAGLINE} · v{APP_VERSION}
              </p>
            </div>
          </div>

          <dl className="mt-4 space-y-3 text-[13px] leading-relaxed">
            <div>
              <dt className="font-semibold text-ink">Project</dt>
              <dd className="text-muted">{APP_NAME}.</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Academic context</dt>
              <dd className="text-muted">B.Tech Mechanical Engineering portfolio project.</dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Purpose</dt>
              <dd className="text-muted">
                Demonstrate practical software engineering skills through the development of a comprehensive productivity
                application.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Why this application exists</dt>
              <dd className="text-muted">
                The aim is to provide a unified, customisable, local-first productivity environment that combines task
                organisation, project tracking, daily and weekly planning, focus management, notes and analytics in one
                place. Calendar tools focus mainly on scheduling, and conversational assistants focus mainly on answering
                questions. A dedicated task manager keeps persistent, structured task data, gives direct workflow
                controls, and shows continuous progress in one interface. It does not claim to replace every productivity
                tool; it is built for a focused personal workflow.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Skills demonstrated</dt>
              <dd className="mt-1.5 flex flex-wrap gap-1.5">
                {SKILLS.map((skill) => (
                  <span key={skill} className="rounded-full bg-elevated px-2.5 py-1 text-[12px] font-medium text-muted">
                    {skill}
                  </span>
                ))}
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Architecture and privacy</dt>
              <dd className="text-muted">
                Single-user, device-local application. No accounts, no cloud sync, no tracking scripts, no ads and no
                paid features. Every feature is free. Data lives in IndexedDB on this device. The app is installable as a
                Progressive Web App and caches its shell for offline use.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">Limitations</dt>
              <dd className="text-muted">
                Browser notifications only arrive while the app is open. Data does not sync across devices. Clearing
                browser storage removes local data unless you have exported a backup.
              </dd>
            </div>
            <div>
              <dt className="font-semibold text-ink">License</dt>
              <dd className="text-muted">MIT License. Free to use, study and share.</dd>
            </div>
          </dl>
          <p className="mt-4 rounded-xl bg-primary-soft px-3.5 py-2.5 text-xs leading-relaxed text-ink">
            Every feature in {APP_NAME} is free. There are no premium tiers, locked themes, subscriptions or upgrade
            prompts.
          </p>
        </SettingsSection>
      </div>
    </>
  );
}
