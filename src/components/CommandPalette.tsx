import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useNavigate } from 'react-router-dom';
import {
  BarChart3,
  CalendarDays,
  CalendarRange,
  Download,
  FolderPlus,
  FolderKanban,
  Hash,
  LayoutDashboard,
  ListTodo,
  Palette,
  Plus,
  Search,
  Settings,
  StickyNote,
  Timer,
  type LucideIcon,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import { THEMES, runThemeTransition } from '../themes';
import type { ThemeId } from '../types';
import { buildExport } from '../lib/importExport';
import { formatRelativeDate, todayKey } from '../lib/dates';
import { compareByDue, downloadFile } from '../lib/utils';

interface PaletteItem {
  key: string;
  group: string;
  label: string;
  sublabel?: string;
  icon: LucideIcon;
  run: () => void;
  searchOnly?: boolean;
  keywords?: string;
}

export function CommandPalette({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { tasks, projects, notes, openTaskModal, openProjectModal, updatePrefs, exportState, toast } = useApp();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setQuery('');
    setActiveIndex(0);
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.clearTimeout(timer);
      document.body.style.overflow = previousOverflow;
    };
  }, [open]);

  const items = useMemo<PaletteItem[]>(() => {
    const go = (path: string) => () => {
      onClose();
      navigate(path);
    };
    const commands: PaletteItem[] = [
      {
        key: 'cmd-new-task',
        group: 'Commands',
        label: 'Create task',
        sublabel: 'N',
        icon: Plus,
        keywords: 'add new todo task',
        run: () => {
          onClose();
          openTaskModal();
        },
      },
      {
        key: 'cmd-new-project',
        group: 'Commands',
        label: 'Create project',
        icon: FolderPlus,
        keywords: 'add new folder',
        run: () => {
          onClose();
          openProjectModal();
        },
      },
      { key: 'cmd-dashboard', group: 'Commands', label: 'Open Dashboard', icon: LayoutDashboard, keywords: 'home overview', run: go('/') },
      { key: 'cmd-tasks', group: 'Commands', label: 'Open My Tasks', icon: ListTodo, keywords: 'all tasks today upcoming overdue', run: go('/tasks/all') },
      { key: 'cmd-calendar', group: 'Commands', label: 'Open Calendar', icon: CalendarDays, keywords: 'schedule month week day', run: go('/calendar') },
      { key: 'cmd-planner', group: 'Commands', label: 'Open Planner', icon: CalendarRange, keywords: 'week agenda time block', run: go('/planner') },
      { key: 'cmd-focus', group: 'Commands', label: 'Start Focus Mode', icon: Timer, keywords: 'pomodoro timer', run: go('/focus') },
      { key: 'cmd-analytics', group: 'Commands', label: 'Open Analytics', icon: BarChart3, keywords: 'charts statistics productivity', run: go('/analytics') },
      { key: 'cmd-notes', group: 'Commands', label: 'Open Notes', icon: StickyNote, keywords: 'notebook memos', run: go('/notes') },
      { key: 'cmd-settings', group: 'Commands', label: 'Open Settings', icon: Settings, keywords: 'preferences options', run: go('/settings') },
      { key: 'cmd-theme', group: 'Commands', label: 'Change theme', icon: Palette, keywords: 'appearance colour color accent', run: go('/settings#appearance') },
      {
        key: 'cmd-export',
        group: 'Commands',
        label: 'Export all data (JSON)',
        icon: Download,
        keywords: 'backup download save',
        run: () => {
          onClose();
          const json = JSON.stringify(buildExport(exportState()), null, 2);
          downloadFile(`task-management-app-backup-${todayKey()}.json`, json, 'application/json');
          toast('Backup downloaded.', { tone: 'success' });
        },
      },
    ];

    const themeCommands: PaletteItem[] = THEMES.map((theme) => ({
      key: `theme-${theme.id}`,
      group: 'Themes',
      label: `Switch theme: ${theme.name}`,
      icon: Palette,
      keywords: 'theme appearance colour color switch',
      searchOnly: true,
      run: () => {
        runThemeTransition();
        updatePrefs({ theme: theme.id as ThemeId });
        onClose();
        toast(`Theme set to ${theme.name}.`, { tone: 'success' });
      },
    }));

    const q = query.trim().toLowerCase();
    const matches = (text: string) => text.toLowerCase().includes(q);

    const taskItems: PaletteItem[] = q
      ? [...tasks]
          .sort((a, b) => {
            if ((a.status === 'completed') !== (b.status === 'completed')) {
              return a.status === 'completed' ? 1 : -1;
            }
            return compareByDue(a, b);
          })
          .filter((t) => matches(`${t.title} ${t.description} ${t.tags.join(' ')}`))
          .slice(0, 6)
          .map((t) => ({
            key: `task-${t.id}`,
            group: 'Tasks',
            label: t.title,
            sublabel:
              t.status === 'completed'
                ? 'Completed'
                : t.dueDate
                  ? `Due ${formatRelativeDate(t.dueDate)}`
                  : 'No due date',
            icon: ListTodo,
            run: () => {
              onClose();
              openTaskModal({ taskId: t.id });
            },
          }))
      : [];

    const projectItems: PaletteItem[] = q
      ? projects
          .filter((p) => matches(`${p.name} ${p.description}`))
          .slice(0, 4)
          .map((p) => ({
            key: `project-${p.id}`,
            group: 'Projects',
            label: p.name,
            sublabel: p.status === 'archived' ? 'Archived' : 'Active',
            icon: FolderKanban,
            run: go(`/projects/${p.id}`),
          }))
      : [];

    const noteItems: PaletteItem[] = q
      ? notes
          .filter((n) => matches(`${n.title} ${n.body}`))
          .slice(0, 4)
          .map((n) => ({
            key: `note-${n.id}`,
            group: 'Notes',
            label: n.title.trim() || 'Untitled note',
            sublabel: 'Note',
            icon: StickyNote,
            run: () => {
              onClose();
              navigate(`/notes?note=${encodeURIComponent(n.id)}`);
            },
          }))
      : [];

    const allTags = Array.from(new Set(tasks.flatMap((t) => t.tags))).sort();
    const tagItems: PaletteItem[] = q
      ? allTags
          .filter((tag) => tag.toLowerCase().includes(q))
          .slice(0, 4)
          .map((tag) => ({
            key: `tag-${tag}`,
            group: 'Tags',
            label: `#${tag}`,
            sublabel: 'Filter tasks by tag',
            icon: Hash,
            run: go(`/tasks/all?tag=${encodeURIComponent(tag)}`),
          }))
      : [];

    const filteredCommands = [...commands, ...themeCommands].filter((item) => {
      if (!q) return !item.searchOnly;
      return matches(`${item.label} ${item.keywords ?? ''}`);
    });

    return [...filteredCommands, ...taskItems, ...projectItems, ...noteItems, ...tagItems];
  }, [query, tasks, projects, notes, onClose, navigate, openTaskModal, openProjectModal, updatePrefs, exportState, toast]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  useEffect(() => {
    if (!open) return;
    const el = document.getElementById(`palette-item-${activeIndex}`);
    el?.scrollIntoView({ block: 'nearest' });
  }, [activeIndex, open, items]);

  if (!open) return null;

  const groups: Array<{ name: string; entries: Array<{ item: PaletteItem; index: number }> }> = [];
  items.forEach((item, index) => {
    const last = groups[groups.length - 1];
    if (last && last.name === item.group) last.entries.push({ item, index });
    else groups.push({ name: item.group, entries: [{ item, index }] });
  });

  const runItem = (item: PaletteItem | undefined) => {
    if (!item) return;
    item.run();
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-start justify-center bg-black/45 px-3 pt-[8vh] backdrop-blur-[2px] animate-fade-in sm:px-4 sm:pt-[12vh]"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search and command palette"
        className="dropdown-panel flex max-h-[76vh] w-full max-w-xl flex-col overflow-hidden shadow-modal animate-scale-in"
      >
        <div className="flex items-center gap-2.5 border-b border-line px-4">
          <Search size={18} className="shrink-0 text-muted" aria-hidden="true" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-controls="palette-results"
            aria-autocomplete="list"
            aria-activedescendant={items[activeIndex] ? `palette-item-${activeIndex}` : undefined}
            aria-label="Search tasks, projects, notes, tags and commands"
            placeholder="Search tasks, projects, notes or type a command…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                if (items.length > 0) setActiveIndex((i) => (i + 1) % items.length);
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                if (items.length > 0) setActiveIndex((i) => (i - 1 + items.length) % items.length);
              } else if (e.key === 'Enter') {
                e.preventDefault();
                runItem(items[activeIndex]);
              } else if (e.key === 'Escape') {
                e.preventDefault();
                onClose();
              } else if (e.key === 'Home') {
                e.preventDefault();
                setActiveIndex(0);
              } else if (e.key === 'End') {
                e.preventDefault();
                setActiveIndex(Math.max(0, items.length - 1));
              }
            }}
            className="h-14 flex-1 bg-transparent text-[15px] text-ink outline-none placeholder:text-muted"
          />
          <button
            type="button"
            onClick={onClose}
            className="kbd hidden sm:inline-flex"
            aria-label="Close command palette"
          >
            Esc
          </button>
        </div>

        <div
          ref={listRef}
          id="palette-results"
          role="listbox"
          aria-label="Results"
          className="scrollbar-thin flex-1 overflow-y-auto p-2"
        >
          {items.length === 0 ? (
            <div className="px-4 py-10 text-center">
              <p className="text-sm font-medium text-ink">No results for "{query.trim()}"</p>
              <p className="mt-1 text-[13px] text-muted">
                Try a task title, project name, note, tag or a command such as "focus".
              </p>
            </div>
          ) : (
            groups.map((group) => (
              <div key={group.name} className="mb-1 last:mb-0">
                <p className="px-2.5 pb-1 pt-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  {group.name}
                </p>
                {group.entries.map(({ item, index }) => {
                  const Icon = item.icon;
                  const active = index === activeIndex;
                  return (
                    <button
                      key={item.key}
                      id={`palette-item-${index}`}
                      type="button"
                      role="option"
                      aria-selected={active}
                      onMouseMove={() => {
                        if (activeIndex !== index) setActiveIndex(index);
                      }}
                      onClick={() => runItem(item)}
                      className={`flex w-full items-center gap-3 rounded-xl px-2.5 py-2 text-left transition-colors ${
                        active ? 'bg-primary-soft text-ink' : 'text-ink hover:bg-hover'
                      }`}
                    >
                      <span
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                          active ? 'bg-surface text-primary' : 'bg-elevated text-muted'
                        }`}
                      >
                        <Icon size={16} aria-hidden="true" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">{item.label}</span>
                      </span>
                      {item.sublabel && (
                        <span className="hidden max-w-[40%] shrink-0 truncate text-xs text-muted sm:block">
                          {item.sublabel}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))
          )}
        </div>

        <div className="hidden items-center gap-4 border-t border-line px-4 py-2.5 text-[11px] text-muted sm:flex">
          <span className="inline-flex items-center gap-1.5">
            <span className="kbd">↑</span>
            <span className="kbd">↓</span> Navigate
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="kbd">↵</span> Select
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="kbd">Esc</span> Close
          </span>
          <span className="ml-auto">Searches tasks, projects, notes and tags on this device</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
