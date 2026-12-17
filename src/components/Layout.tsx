import {
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  BarChart3,
  Bell,
  CalendarDays,
  CalendarRange,
  CheckCircle2,
  CheckSquare,
  Clock,
  Download,
  FolderKanban,
  Info,
  Keyboard,
  LayoutDashboard,
  ListTodo,
  Menu,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Plus,
  Search,
  Settings,
  StickyNote,
  Timer,
  User,
  WifiOff,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { APP_NAME, APP_VERSION } from '../store/defaults';
import { runThemeTransition, THEMES } from '../themes';
import type { Task } from '../types';
import {
  addDaysToKey,
  formatRelativeDate,
  formatTime,
  parseDateKey,
  toDateKey,
  todayKey,
} from '../lib/dates';
import { buildExport } from '../lib/importExport';
import {
  notificationsSupported,
  sendBrowserNotification,
} from '../lib/notify';
import { compareByDue, cx, downloadFile, isEditableTarget, isImportant } from '../lib/utils';
import { Button } from './ui';
import { CommandPalette } from './CommandPalette';
import { TaskModalHost } from './TaskModal';
import { ProjectModalHost } from './ProjectModal';
import { ConfirmDialogHost, ToastHost } from './Feedback';

const TASK_VIEWS = [
  { view: 'all', label: 'All Tasks' },
  { view: 'today', label: 'Today' },
  { view: 'upcoming', label: 'Upcoming' },
  { view: 'overdue', label: 'Overdue' },
  { view: 'completed', label: 'Completed' },
  { view: 'important', label: 'Important' },
] as const;

const WORKSPACE_LINKS: Array<{ to: string; label: string; icon: LucideIcon }> = [
  { to: '/projects', label: 'Projects', icon: FolderKanban },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/planner', label: 'Planner', icon: CalendarRange },
  { to: '/focus', label: 'Focus Mode', icon: Timer },
  { to: '/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/notes', label: 'Notes', icon: StickyNote },
];

const isMac =
  typeof navigator !== 'undefined' && /Mac|iPhone|iPad|iPod/.test(navigator.platform || navigator.userAgent);

const shortcutModifier = isMac ? '⌘' : 'Ctrl';

/* --------------------------------- Sidebar --------------------------------- */

function Sidebar({
  mobileOpen,
  collapsed,
  onClose,
  onToggleCollapse,
}: {
  mobileOpen: boolean;
  collapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}) {
  const { tasks } = useApp();
  const location = useLocation();

  useEffect(() => {
    onClose();
    // Close the mobile drawer whenever the route changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [location.pathname, location.search]);

  const counts = useMemo(() => {
    const c = { today: 0, overdue: 0, upcoming: 0, completed: 0, important: 0 };
    const today = todayKey();
    const in7 = addDaysToKey(today, 7);
    for (const t of tasks) {
      if (t.status === 'completed') {
        c.completed++;
        continue;
      }
      if (t.dueDate === today) c.today++;
      if (t.dueDate && t.dueDate < today) c.overdue++;
      if (t.dueDate && t.dueDate > today && t.dueDate <= in7) c.upcoming++;
      if (isImportant(t)) c.important++;
    }
    return c;
  }, [tasks]);

  const tasksActive = location.pathname.startsWith('/tasks');

  const subBadge = (view: string): number => {
    if (view === 'today') return counts.today;
    if (view === 'overdue') return counts.overdue;
    return 0;
  };

  return (
    <>
      {mobileOpen && (
        <div
          className="fixed inset-0 z-[55] bg-black/45 backdrop-blur-[2px] animate-fade-in lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}
      <aside
        aria-label="Main navigation"
        className={cx(
          'fixed inset-y-0 left-0 z-[60] flex w-[264px] flex-col border-r border-line bg-sidebar transition-[transform,width] duration-200 ease-out lg:translate-x-0',
          collapsed ? 'lg:w-[76px]' : 'lg:w-[264px]',
          mobileOpen ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className={cx('flex h-16 items-center gap-2.5 px-4', collapsed && 'lg:justify-center lg:px-2')}>
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary text-on-primary shadow-sm">
            <CheckSquare size={19} strokeWidth={2.5} aria-hidden="true" />
          </div>
          <span
            className={cx(
              'min-w-0 font-display text-[15px] font-extrabold leading-[1.15] tracking-tight text-ink',
              collapsed && 'lg:hidden',
            )}
          >
            Task Management
            <br />
            App
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation menu"
            className="ml-auto flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-hover hover:text-ink lg:hidden"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <nav className="scrollbar-thin flex-1 overflow-y-auto px-3 pb-4 pt-1">
          <p className={cx('mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.09em] text-muted', collapsed && 'lg:hidden')}>
            Overview
          </p>
          <NavLink
            to="/"
            end
            title={collapsed ? 'Dashboard' : undefined}
            className={({ isActive }) =>
              cx(
                'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                collapsed && 'lg:justify-center lg:px-0',
                isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-hover hover:text-ink',
              )
            }
          >
            <LayoutDashboard size={18} aria-hidden="true" className="shrink-0" />
            <span className={cx('truncate', collapsed && 'lg:hidden')}>Dashboard</span>
          </NavLink>

          <div className="mt-5">
            <p className={cx('mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.09em] text-muted', collapsed && 'lg:hidden')}>
              Tasks
            </p>
            <NavLink
              to="/tasks/all"
              title={collapsed ? 'My Tasks' : undefined}
              className={cx(
                'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                collapsed && 'lg:justify-center lg:px-0',
                tasksActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-hover hover:text-ink',
              )}
            >
              <ListTodo size={18} aria-hidden="true" className="shrink-0" />
              <span className={cx('truncate', collapsed && 'lg:hidden')}>My Tasks</span>
            </NavLink>
            <div className={cx('ml-[26px] mt-1 space-y-0.5 border-l border-line pl-3', collapsed && 'lg:hidden')}>
              {TASK_VIEWS.map((v) => {
                const badge = subBadge(v.view);
                return (
                  <NavLink
                    key={v.view}
                    to={`/tasks/${v.view}`}
                    className={({ isActive }) =>
                      cx(
                        'flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-[13px] transition-colors',
                        isActive
                          ? 'bg-primary-soft font-medium text-primary'
                          : 'text-muted hover:bg-hover hover:text-ink',
                      )
                    }
                  >
                    <span className="truncate">{v.label}</span>
                    {badge > 0 && (
                      <span className="rounded-full bg-elevated px-1.5 py-px text-[10px] font-semibold tabular-nums text-muted">
                        {badge}
                        <span className="sr-only"> tasks</span>
                      </span>
                    )}
                  </NavLink>
                );
              })}
            </div>
          </div>

          <div className="mt-5">
            <p className={cx('mb-1.5 px-3 text-[10px] font-semibold uppercase tracking-[0.09em] text-muted', collapsed && 'lg:hidden')}>
              Workspace
            </p>
            <div className="space-y-0.5">
              {WORKSPACE_LINKS.map((link) => {
                const Icon = link.icon;
                return (
                  <NavLink
                    key={link.to}
                    to={link.to}
                    title={collapsed ? link.label : undefined}
                    className={({ isActive }) =>
                      cx(
                        'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                        collapsed && 'lg:justify-center lg:px-0',
                        isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-hover hover:text-ink',
                      )
                    }
                  >
                    <Icon size={18} aria-hidden="true" className="shrink-0" />
                    <span className={cx('truncate', collapsed && 'lg:hidden')}>{link.label}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        </nav>

        <div className="border-t border-line px-3 py-3">
          <NavLink
            to="/settings"
            title={collapsed ? 'Settings' : undefined}
            className={({ isActive }) =>
              cx(
                'flex items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium transition-colors',
                collapsed && 'lg:justify-center lg:px-0',
                isActive ? 'bg-primary-soft text-primary' : 'text-muted hover:bg-hover hover:text-ink',
              )
            }
          >
            <Settings size={18} aria-hidden="true" className="shrink-0" />
            <span className={cx('truncate', collapsed && 'lg:hidden')}>Settings</span>
          </NavLink>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            className={cx(
              'mt-0.5 hidden w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium text-muted transition-colors hover:bg-hover hover:text-ink lg:flex',
              collapsed && 'lg:justify-center lg:px-0',
            )}
          >
            {collapsed ? (
              <PanelLeftOpen size={18} aria-hidden="true" className="shrink-0" />
            ) : (
              <PanelLeftClose size={18} aria-hidden="true" className="shrink-0" />
            )}
            <span className={cx('truncate', collapsed && 'lg:hidden')}>Collapse sidebar</span>
          </button>
          <p className={cx('mt-2 px-3 text-[11px] text-muted', collapsed && 'lg:hidden')}>
            Local-first · v{APP_VERSION}
          </p>
        </div>
      </aside>
    </>
  );
}

/* --------------------------------- Header menu ------------------------------ */

function HeaderMenu({
  label,
  trigger,
  children,
  onOpen,
  panelClassName,
}: {
  label: string;
  trigger: ReactNode;
  children: (close: () => void) => ReactNode;
  onOpen?: () => void;
  panelClassName?: string;
}) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('touchstart', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('touchstart', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [open]);

  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) onOpen?.();
  };

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={toggle}
        className="flex h-9 w-9 items-center justify-center rounded-[10px] text-muted transition-colors hover:bg-hover hover:text-ink"
      >
        {trigger}
      </button>
      {open && (
        <div
          role="menu"
          aria-label={label}
          className={cx(
            'dropdown-panel absolute right-0 top-full z-50 mt-2 w-64 origin-top-right p-1.5 animate-scale-in',
            panelClassName,
          )}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ Notification menu --------------------------- */

function NotificationBell() {
  const { tasks, prefs, updatePrefs, openTaskModal } = useApp();

  const items = useMemo(() => {
    const today = todayKey();
    return tasks
      .filter((t) => t.status !== 'completed' && t.dueDate && t.dueDate <= today)
      .sort(compareByDue)
      .map((t) => ({
        task: t,
        overdue: (t.dueDate as string) < today,
        timestamp: new Date(`${t.dueDate}T${t.dueTime ?? '23:59'}:00`).getTime(),
      }));
  }, [tasks]);

  const seenAt = new Date(prefs.notificationsSeenAt).getTime();
  const unread = items.filter((i) => i.timestamp > seenAt).length;
  const supported = notificationsSupported();

  const markSeen = () => {
    if (unread > 0) updatePrefs({ notificationsSeenAt: new Date().toISOString() });
  };

  return (
    <HeaderMenu
      label={`Notifications${unread > 0 ? `, ${unread} unread` : ''}`}
      trigger={
        <span className="relative flex">
          <Bell size={18} aria-hidden="true" />
          {unread > 0 && (
            <span className="absolute -right-2 -top-2 flex h-4 min-w-[16px] items-center justify-center rounded-full px-1 text-[10px] font-bold leading-none text-bg" style={{ background: 'var(--error)' }}>
              {unread > 9 ? '9+' : unread}
            </span>
          )}
        </span>
      }
      onOpen={markSeen}
      panelClassName="w-[min(360px,calc(100vw-24px))] p-0"
    >
      {(close) => (
        <div>
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <div>
              <p className="font-display text-sm font-bold text-ink">Notifications</p>
              <p className="text-[11px] text-muted">Overdue and due-today tasks</p>
            </div>
            <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-medium text-muted">
              {items.length} active
            </span>
          </div>
          <div className="scrollbar-thin max-h-[300px] overflow-y-auto p-1.5">
            {items.length === 0 ? (
              <div className="flex flex-col items-center px-4 py-8 text-center">
                <CheckCircle2 size={22} className="mb-2 text-success" aria-hidden="true" />
                <p className="text-sm font-medium text-ink">You are all caught up</p>
                <p className="mt-1 text-xs text-muted">No overdue tasks and nothing due today.</p>
              </div>
            ) : (
              items.slice(0, 8).map(({ task, overdue }) => (
                <button
                  key={task.id}
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    close();
                    openTaskModal({ taskId: task.id });
                  }}
                  className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-hover"
                >
                  {overdue ? (
                    <AlertCircle size={16} className="mt-0.5 shrink-0 text-error" aria-hidden="true" />
                  ) : (
                    <Clock size={16} className="mt-0.5 shrink-0 text-warning" aria-hidden="true" />
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-ink">{task.title}</span>
                    <span className={cx('block text-[11px]', overdue ? 'text-error' : 'text-muted')}>
                      {overdue ? 'Overdue' : 'Due today'}
                      {task.dueDate ? ` · ${formatRelativeDate(task.dueDate)}` : ''}
                      {task.dueTime ? ` at ${formatTime(task.dueTime)}` : ''}
                      {overdue && ' (overdue)'}
                    </span>
                  </span>
                </button>
              ))
            )}
          </div>
          <div className="border-t border-line px-4 py-2.5">
            <p className="text-[11px] leading-relaxed text-muted">
              {supported
                ? 'Browser notifications are optional. Turn them on in Settings.'
                : 'This browser does not support system notifications. In-app alerts still work.'}
            </p>
          </div>
        </div>
      )}
    </HeaderMenu>
  );
}

/* --------------------------------- Top bar --------------------------------- */

function Topbar({
  onOpenSidebar,
  onOpenPalette,
}: {
  onOpenSidebar: () => void;
  onOpenPalette: () => void;
}) {
  const { prefs, updatePrefs, exportState, toast, openTaskModal } = useApp();
  const navigate = useNavigate();
  const [online, setOnline] = useState(typeof navigator === 'undefined' ? true : navigator.onLine);

  useEffect(() => {
    const handleOnline = () => setOnline(true);
    const handleOffline = () => setOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const exportBackup = () => {
    const json = JSON.stringify(buildExport(exportState()), null, 2);
    downloadFile(`task-management-app-backup-${todayKey()}.json`, json, 'application/json');
    toast('Backup downloaded.', { tone: 'success' });
  };

  const selectTheme = (id: (typeof THEMES)[number]['id']) => {
    runThemeTransition();
    updatePrefs({ theme: id });
  };

  return (
    <header className="sticky top-0 z-40 flex h-16 items-center gap-2 border-b border-line bg-bg px-3 sm:gap-3 sm:px-6 lg:px-8">
      <Button variant="ghost" size="icon" onClick={onOpenSidebar} aria-label="Open navigation menu" className="lg:hidden">
        <Menu size={20} aria-hidden="true" />
      </Button>

      <span className="hidden min-w-0 flex-1 truncate font-display text-[15px] font-bold tracking-tight text-ink sm:block md:hidden">
        {APP_NAME}
      </span>

      <button
        type="button"
        onClick={onOpenPalette}
        className="hidden h-9 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm text-muted transition-colors hover:bg-hover md:flex md:w-full md:max-w-md"
      >
        <Search size={16} aria-hidden="true" className="shrink-0" />
        <span className="flex-1 truncate text-left">Search or jump to…</span>
        <kbd className="kbd">{shortcutModifier} K</kbd>
      </button>

      <div className="ml-auto flex items-center gap-1 sm:gap-1.5 md:ml-0">
        {!online && (
          <span
            className="inline-flex items-center gap-1.5 rounded-full bg-warning-soft px-2 py-1 text-[11px] font-medium text-warning"
            title="You are offline. The app and your saved data still work."
          >
            <WifiOff size={13} aria-hidden="true" />
            <span className="hidden sm:inline">Offline</span>
          </span>
        )}
        <Button
          variant="ghost"
          size="icon"
          onClick={onOpenPalette}
          aria-label="Search and commands"
          className="md:hidden"
        >
          <Search size={18} aria-hidden="true" />
        </Button>
        <Button onClick={() => openTaskModal()} className="px-3 sm:px-3.5" aria-label="New task (shortcut N)">
          <Plus size={16} aria-hidden="true" />
          <span className="hidden sm:inline">New task</span>
        </Button>

        <HeaderMenu
          label="Change theme"
          trigger={<Palette size={18} aria-hidden="true" />}
          panelClassName="w-60"
        >
          {(close) => (
            <div>
              <p className="px-2.5 pb-1 pt-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                Theme
              </p>
              {THEMES.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  role="menuitemradio"
                  aria-checked={prefs.theme === theme.id}
                  onClick={() => {
                    selectTheme(theme.id);
                    close();
                  }}
                  className="menu-item"
                >
                  <span className="flex shrink-0 -space-x-0.5" aria-hidden="true">
                    <span className="h-3.5 w-3.5 rounded-full border border-line" style={{ background: theme.preview.bg }} />
                    <span className="h-3.5 w-3.5 rounded-full border border-line" style={{ background: theme.preview.primary }} />
                    <span className="h-3.5 w-3.5 rounded-full border border-line" style={{ background: theme.preview.accent }} />
                  </span>
                  <span className="flex-1 truncate">{theme.name}</span>
                  {prefs.theme === theme.id && <CheckCircle2 size={15} className="text-primary" aria-hidden="true" />}
                </button>
              ))}
            </div>
          )}
        </HeaderMenu>

        <NotificationBell />

        <HeaderMenu label="Preferences and data menu" trigger={<User size={18} aria-hidden="true" />} panelClassName="w-64">
          {(close) => (
            <div>
              <div className="mb-1 flex items-center gap-2.5 rounded-lg px-2.5 py-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-primary-soft text-primary">
                  <User size={16} aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13px] font-semibold text-ink">Local workspace</span>
                  <span className="block truncate text-[11px] text-muted">Stored on this device</span>
                </span>
              </div>
              <div className="my-1 h-px bg-line" role="separator" />
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  close();
                  navigate('/settings');
                }}
              >
                <Settings size={16} aria-hidden="true" /> Settings
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  close();
                  navigate('/settings#appearance');
                }}
              >
                <Palette size={16} aria-hidden="true" /> Appearance
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  close();
                  exportBackup();
                }}
              >
                <Download size={16} aria-hidden="true" /> Export data (JSON)
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  close();
                  navigate('/settings#shortcuts');
                }}
              >
                <Keyboard size={16} aria-hidden="true" /> Keyboard shortcuts
              </button>
              <button
                type="button"
                role="menuitem"
                className="menu-item"
                onClick={() => {
                  close();
                  navigate('/settings#about');
                }}
              >
                <Info size={16} aria-hidden="true" /> About This Project
              </button>
            </div>
          )}
        </HeaderMenu>
      </div>
    </header>
  );
}

/* ------------------------------- Mobile bottom nav --------------------------- */

function MobileNav({ onOpenMenu }: { onOpenMenu: () => void }) {
  const baseClass = 'flex flex-1 flex-col items-center justify-center gap-1 px-1 py-2 text-[10px] font-medium transition-colors';
  return (
    <nav
      aria-label="Quick navigation"
      className="safe-bottom fixed inset-x-0 bottom-0 z-40 flex border-t border-line bg-surface md:hidden"
    >
      <NavLink
        to="/"
        end
        className={({ isActive }) => cx(baseClass, isActive ? 'text-primary' : 'text-muted')}
      >
        <LayoutDashboard size={19} aria-hidden="true" />
        Dashboard
      </NavLink>
      <NavLink
        to="/tasks/all"
        className={({ isActive }) => cx(baseClass, isActive ? 'text-primary' : 'text-muted')}
      >
        <ListTodo size={19} aria-hidden="true" />
        Tasks
      </NavLink>
      <NavLink
        to="/calendar"
        className={({ isActive }) => cx(baseClass, isActive ? 'text-primary' : 'text-muted')}
      >
        <CalendarDays size={19} aria-hidden="true" />
        Calendar
      </NavLink>
      <NavLink
        to="/focus"
        className={({ isActive }) => cx(baseClass, isActive ? 'text-primary' : 'text-muted')}
      >
        <Timer size={19} aria-hidden="true" />
        Focus
      </NavLink>
      <button type="button" onClick={onOpenMenu} className={cx(baseClass, 'text-muted')} aria-label="Open all navigation">
        <Menu size={19} aria-hidden="true" />
        More
      </button>
    </nav>
  );
}

/* ---------------------------------- Shell ---------------------------------- */

function PageSkeleton() {
  return (
    <div className="space-y-5" role="status" aria-live="polite" aria-label="Loading page">
      <div className="space-y-2">
        <div className="skeleton h-7 w-56" />
        <div className="skeleton h-4 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="skeleton h-24 rounded-2xl" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="skeleton h-72 rounded-2xl lg:col-span-2" />
        <div className="skeleton h-72 rounded-2xl" />
      </div>
    </div>
  );
}

function readNotified(): string[] {
  try {
    const raw = sessionStorage.getItem('tma-notified');
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function AppShell() {
  const {
    prefs,
    updatePrefs,
    tasks,
    taskModal,
    projectModal,
    confirmDialog,
    openTaskModal,
  } = useApp();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const collapsed = prefs.sidebarCollapsed;

  // Scroll to top on page change.
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [location.pathname]);

  // Global keyboard shortcuts.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setPaletteOpen((open) => !open);
        return;
      }
      if (event.key === 'Escape') {
        setPaletteOpen(false);
        return;
      }
      if (isEditableTarget(event.target) || event.ctrlKey || event.metaKey || event.altKey) return;
      if (
        (event.key === 'n' || event.key === 'N') &&
        !paletteOpen &&
        !taskModal.open &&
        !projectModal.open &&
        !confirmDialog
      ) {
        event.preventDefault();
        openTaskModal();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [paletteOpen, taskModal.open, projectModal.open, confirmDialog, openTaskModal]);

  // Optional browser reminders (only when the user has enabled them).
  useEffect(() => {
    const n = prefs.notifications;
    if (!n.browserEnabled || !notificationsSupported()) return;
    const check = () => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      const now = new Date();
      const today = toDateKey(now);
      const notified = readNotified();
      let changed = false;
      for (const task of tasks) {
        if (task.status === 'completed' || !task.dueDate) continue;
        if (n.dueReminders && task.dueDate === today && task.dueTime) {
          const due = parseDateKey(task.dueDate);
          const [h, m] = task.dueTime.split(':').map(Number);
          due.setHours(h, m, 0, 0);
          const minutesLeft = (due.getTime() - now.getTime()) / 60000;
          if (minutesLeft > 0 && minutesLeft <= 15) {
            const key = `due:${task.id}:${task.dueDate}:${task.dueTime}`;
            if (!notified.includes(key)) {
              sendBrowserNotification('Task due soon', `"${task.title}" is due at ${formatTime(task.dueTime)}.`);
              notified.push(key);
              changed = true;
            }
          }
        }
        if (n.overdue && task.dueDate < today) {
          const key = `overdue:${task.id}:${today}`;
          if (!notified.includes(key)) {
            sendBrowserNotification('Task overdue', `"${task.title}" was due ${formatRelativeDate(task.dueDate)}.`);
            notified.push(key);
            changed = true;
          }
        }
      }
      if (changed) {
        try {
          sessionStorage.setItem('tma-notified', JSON.stringify(notified.slice(-300)));
        } catch {
          // Session storage is optional.
        }
      }
    };
    check();
    const timer = window.setInterval(check, 30000);
    return () => window.clearInterval(timer);
  }, [tasks, prefs.notifications]);

  const toggleCollapse = useCallback(() => {
    updatePrefs({ sidebarCollapsed: !prefs.sidebarCollapsed });
  }, [prefs.sidebarCollapsed, updatePrefs]);

  return (
    <div className="min-h-screen bg-bg">
      <a
        href="#main-content"
        className="sr-only z-[100] rounded-lg bg-primary px-4 py-2 text-sm font-medium text-on-primary focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
      >
        Skip to main content
      </a>
      <Sidebar
        mobileOpen={mobileOpen}
        collapsed={collapsed}
        onClose={() => setMobileOpen(false)}
        onToggleCollapse={toggleCollapse}
      />
      <div
        className={cx(
          'flex min-h-screen flex-col transition-[padding] duration-200 ease-out',
          collapsed ? 'lg:pl-[76px]' : 'lg:pl-[264px]',
        )}
      >
        <Topbar onOpenSidebar={() => setMobileOpen(true)} onOpenPalette={() => setPaletteOpen(true)} />
        <main
          id="main-content"
          className="mx-auto w-full max-w-[1440px] flex-1 px-4 pb-28 pt-5 sm:px-6 md:pb-10 lg:px-8 lg:pt-6"
        >
          <Suspense fallback={<PageSkeleton />}>
            <Outlet />
          </Suspense>
        </main>
      </div>
      <MobileNav onOpenMenu={() => setMobileOpen(true)} />
      <CommandPalette open={paletteOpen} onClose={() => setPaletteOpen(false)} />
      <TaskModalHost />
      <ProjectModalHost />
      <ConfirmDialogHost />
      <ToastHost />
    </div>
  );
}

// Re-export type for pages that need a typed task list handler.
export type { Task };
