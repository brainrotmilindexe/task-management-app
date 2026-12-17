import { useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  Pin,
  Plus,
  Search,
  StickyNote,
  Trash2,
  X,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { Note } from '../types';
import { Button, EmptyState, PageHeader } from '../components/ui';
import { formatDateTime, formatShortDate, isoToDateKey } from '../lib/dates';
import { cx } from '../lib/utils';

export default function Notes() {
  const {
    notes,
    projects,
    addNote,
    updateNote,
    deleteNote,
  } = useApp();
  const [searchParams] = useSearchParams();
  const noteParam = searchParams.get('note');

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [mobilePane, setMobilePane] = useState<'list' | 'editor'>('list');
  const [query, setQuery] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);

  const projectMap = useMemo(() => new Map(projects.map((p) => [p.id, p])), [projects]);

  const sortedNotes = useMemo(
    () =>
      [...notes].sort(
        (a, b) => Number(b.pinned) - Number(a.pinned) || new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime(),
      ),
    [notes],
  );

  const filteredNotes = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return sortedNotes;
    return sortedNotes.filter((n) => `${n.title} ${n.body}`.toLowerCase().includes(q));
  }, [sortedNotes, query]);

  // Deep link from the command palette (?note=<id>).
  useEffect(() => {
    if (noteParam && noteParam !== selectedId && notes.some((n) => n.id === noteParam)) {
      setSelectedId(noteParam);
      setMobilePane('editor');
    }
  }, [noteParam, selectedId, notes]);

  const effectiveId =
    selectedId && notes.some((n) => n.id === selectedId) ? selectedId : (sortedNotes[0]?.id ?? null);
  const selectedNote: Note | null = notes.find((n) => n.id === effectiveId) ?? null;

  const openNote = (id: string) => {
    setSelectedId(id);
    setMobilePane('editor');
  };

  const handleCreate = () => {
    const note = addNote();
    setSelectedId(note.id);
    setMobilePane('editor');
    setQuery('');
    window.setTimeout(() => titleRef.current?.focus(), 60);
  };

  const handleDelete = (note: Note) => {
    deleteNote(note.id);
    if (selectedId === note.id) setSelectedId(null);
    setMobilePane('list');
  };

  return (
    <>
      <PageHeader
        title="Your Notes"
        description="A light place for ideas, meeting notes and revision points. Notes are saved on this device."
        actions={
          <Button onClick={handleCreate}>
            <Plus size={16} aria-hidden="true" /> New note
          </Button>
        }
      />

      {notes.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={StickyNote}
            title="No notes yet"
            description="Write down a project idea, a formula sheet or meeting notes. Pin the important ones so they stay at the top."
            action={
              <Button onClick={handleCreate}>
                <Plus size={16} aria-hidden="true" /> Create first note
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid items-start gap-4 lg:grid-cols-[320px_minmax(0,1fr)]">
          {/* Notes list */}
          <section
            className={cx(
              'card p-3 lg:block',
              mobilePane === 'editor' ? 'hidden' : 'block',
            )}
            aria-label="Notes list"
          >
            <div className="relative mb-3">
              <Search
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted"
                aria-hidden="true"
              />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search notes…"
                aria-label="Search notes"
                className="input h-9 pl-9 pr-9"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear note search"
                  className="absolute right-2 top-1/2 flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-muted transition-colors hover:bg-hover hover:text-ink"
                >
                  <X size={14} aria-hidden="true" />
                </button>
              )}
            </div>

            {filteredNotes.length === 0 ? (
              <div className="px-3 py-8 text-center">
                <p className="text-[13px] font-medium text-ink">No notes match "{query.trim()}"</p>
                <p className="mt-1 text-xs text-muted">Try another word, or clear the search.</p>
                <Button size="sm" variant="secondary" className="mt-3" onClick={() => setQuery('')}>
                  Clear search
                </Button>
              </div>
            ) : (
              <ul className="scrollbar-thin max-h-[calc(100vh-280px)] space-y-1 overflow-y-auto pr-0.5">
                {filteredNotes.map((note) => {
                  const active = note.id === effectiveId;
                  const project = note.projectId ? projectMap.get(note.projectId) : undefined;
                  return (
                    <li key={note.id}>
                      <button
                        type="button"
                        onClick={() => openNote(note.id)}
                        aria-current={active ? 'true' : undefined}
                        className={cx(
                          'block w-full rounded-xl border px-3 py-2.5 text-left transition-colors',
                          active
                            ? 'border-primary bg-primary-soft'
                            : 'border-transparent hover:bg-hover',
                        )}
                      >
                        <span className="flex items-start justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-1.5 text-[13px] font-semibold text-ink">
                            {note.pinned && (
                              <>
                                <Pin size={12} className="shrink-0 text-primary" aria-hidden="true" />
                                <span className="sr-only">Pinned.</span>
                              </>
                            )}
                            <span className="truncate">{note.title.trim() || 'Untitled note'}</span>
                          </span>
                          <span className="shrink-0 text-[10px] text-muted">
                            {formatShortDate(isoToDateKey(note.updatedAt))}
                          </span>
                        </span>
                        <span className="mt-1 line-clamp-2 block text-xs leading-relaxed text-muted">
                          {note.body.trim() || 'No content yet.'}
                        </span>
                        {project && (
                          <span className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-muted">
                            <span
                              aria-hidden="true"
                              className="h-1.5 w-1.5 rounded-full"
                              style={{ background: project.color }}
                            />
                            {project.name}
                          </span>
                        )}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          {/* Editor */}
          <section
            className={cx(
              'card flex min-h-[520px] flex-col lg:flex',
              mobilePane === 'editor' ? 'flex' : 'hidden',
            )}
            aria-label="Note editor"
          >
            {selectedNote ? (
              <>
                <div className="flex flex-wrap items-center gap-2 border-b border-line px-3 py-2.5 sm:px-4">
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setMobilePane('list')}
                    aria-label="Back to notes list"
                    className="lg:hidden"
                  >
                    <ArrowLeft size={17} aria-hidden="true" />
                  </Button>
                  <select
                    aria-label="Associate this note with a project"
                    className="input h-8 w-auto max-w-[200px] py-0 text-[13px]"
                    value={selectedNote.projectId ?? ''}
                    onChange={(e) => updateNote(selectedNote.id, { projectId: e.target.value || null })}
                  >
                    <option value="">No project</option>
                    {projects.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.name}
                      </option>
                    ))}
                  </select>
                  <div className="ml-auto flex items-center gap-1">
                    <Button
                      variant={selectedNote.pinned ? 'soft' : 'ghost'}
                      size="icon-sm"
                      onClick={() => updateNote(selectedNote.id, { pinned: !selectedNote.pinned })}
                      aria-label={selectedNote.pinned ? 'Unpin note' : 'Pin note'}
                      aria-pressed={selectedNote.pinned}
                      title={selectedNote.pinned ? 'Unpin note' : 'Pin note to the top'}
                    >
                      <Pin size={15} aria-hidden="true" />
                    </Button>
                    <Button
                      variant="danger-ghost"
                      size="icon-sm"
                      onClick={() => handleDelete(selectedNote)}
                      aria-label={`Delete note "${selectedNote.title.trim() || 'Untitled note'}"`}
                      title="Delete note"
                    >
                      <Trash2 size={15} aria-hidden="true" />
                    </Button>
                  </div>
                </div>

                <div className="flex flex-1 flex-col px-4 py-4 sm:px-6 sm:py-5">
                  <input
                    ref={titleRef}
                    type="text"
                    value={selectedNote.title}
                    onChange={(e) => updateNote(selectedNote.id, { title: e.target.value })}
                    placeholder="Note title"
                    aria-label="Note title"
                    maxLength={200}
                    className="w-full bg-transparent font-display text-xl font-bold tracking-tight text-ink outline-none placeholder:text-muted sm:text-2xl"
                    style={{ boxShadow: 'none' }}
                  />
                  <p className="mt-1.5 text-[11px] text-muted">
                    Created {formatDateTime(selectedNote.createdAt)} · Edited {formatDateTime(selectedNote.updatedAt)}
                    {selectedNote.pinned ? ' · Pinned' : ''}
                  </p>
                  <div className="mt-3 border-b border-line" />
                  <textarea
                    value={selectedNote.body}
                    onChange={(e) => updateNote(selectedNote.id, { body: e.target.value })}
                    placeholder="Start writing…"
                    aria-label="Note content"
                    className="mt-4 min-h-[340px] w-full flex-1 resize-y bg-transparent text-[15px] leading-7 text-ink outline-none placeholder:text-muted"
                    style={{ boxShadow: 'none' }}
                  />
                  <p className="mt-2 text-right text-[11px] text-muted" aria-live="polite">
                    {selectedNote.body.trim() ? `${selectedNote.body.trim().split(/\s+/).length} words` : 'Empty note'}
                  </p>
                </div>
              </>
            ) : (
              <EmptyState
                icon={StickyNote}
                title="Select a note"
                description="Choose a note from the list, or create a new one."
              />
            )}
          </section>
        </div>
      )}
    </>
  );
}
