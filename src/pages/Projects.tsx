import { useMemo } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock,
  FolderKanban,
  FolderPlus,
  ListTodo,
  Pencil,
  Plus,
  Trash2,
} from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { Project, Task } from '../types';
import {
  Badge,
  Button,
  EmptyState,
  PageHeader,
  ProgressBar,
} from '../components/ui';
import { TaskItem } from '../components/TaskItem';
import { formatRelativeDate, formatShortDate, todayKey } from '../lib/dates';
import { compareByDue, cx, isOverdue, projectProgress } from '../lib/utils';

function formatCreated(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
}

function ProjectCard({
  project,
  tasks,
  onEdit,
  onArchive,
  onDelete,
}: {
  project: Project;
  tasks: Task[];
  onEdit: () => void;
  onArchive: () => void;
  onDelete: () => void;
}) {
  const progress = projectProgress(tasks, project.id);
  const linked = tasks.filter((t) => t.projectId === project.id);
  const overdue = linked.filter(isOverdue).length;
  const archived = project.status === 'archived';

  return (
    <article className={cx('card flex flex-col overflow-hidden transition-shadow duration-200 hover:shadow-pop', archived && 'opacity-90')}>
      <div className="h-1.5 w-full" style={{ background: project.color }} aria-hidden="true" />
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <Link
              to={`/projects/${project.id}`}
              className="block truncate font-display text-[15px] font-bold text-ink transition-colors hover:text-primary"
            >
              {project.name}
            </Link>
            <div className="mt-1 flex flex-wrap items-center gap-1.5">
              <Badge tone={archived ? 'neutral' : 'success'}>{archived ? 'Archived' : 'Active'}</Badge>
              {overdue > 0 && (
                <Badge tone="error">
                  <AlertTriangle size={11} aria-hidden="true" />
                  {overdue} overdue
                </Badge>
              )}
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-0.5">
            <button
              type="button"
              onClick={onEdit}
              aria-label={`Edit project "${project.name}"`}
              title="Edit project"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              <Pencil size={15} aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={onArchive}
              aria-label={archived ? `Restore project "${project.name}"` : `Archive project "${project.name}"`}
              title={archived ? 'Restore project' : 'Archive project'}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-elevated hover:text-ink"
            >
              {archived ? <ArchiveRestore size={15} aria-hidden="true" /> : <Archive size={15} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={onDelete}
              aria-label={`Delete project "${project.name}"`}
              title="Delete project"
              className="flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-error-soft hover:text-error"
            >
              <Trash2 size={15} aria-hidden="true" />
            </button>
          </div>
        </div>

        <p className="mt-2 line-clamp-2 min-h-[34px] text-[13px] leading-relaxed text-muted">
          {project.description || 'No description added.'}
        </p>

        <div className="mt-3">
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="text-muted">
              {progress.done} of {progress.total} {progress.total === 1 ? 'task' : 'tasks'} completed
            </span>
            <span className="font-semibold tabular-nums text-ink">{progress.percent}%</span>
          </div>
          <ProgressBar value={progress.percent} color={project.color} label={`${project.name} progress`} />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
          <span className="inline-flex items-center gap-1">
            <CalendarDays size={12} aria-hidden="true" /> Created {formatCreated(project.createdAt)}
          </span>
          {project.targetDate && (
            <span className="inline-flex items-center gap-1">
              <Clock size={12} aria-hidden="true" /> Target {formatRelativeDate(project.targetDate)}
            </span>
          )}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-line pt-3">
          <span className="text-[11px] text-muted">{linked.length} linked tasks</span>
          <Link
            to={`/projects/${project.id}`}
            className="inline-flex items-center gap-1 text-[13px] font-semibold text-primary hover:underline"
          >
            Open project <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function Projects() {
  const { projectId } = useParams<{ projectId?: string }>();
  if (projectId) return <ProjectDetail projectId={projectId} />;
  return <ProjectsList />;
}

function ProjectsList() {
  const { projects, tasks, openProjectModal, deleteProject, toggleProjectArchive, loadSampleData, askConfirm } = useApp();

  const active = useMemo(
    () => projects.filter((p) => p.status === 'active').sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [projects],
  );
  const archived = useMemo(
    () => projects.filter((p) => p.status === 'archived').sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
    [projects],
  );

  const confirmDelete = (project: Project) => {
    askConfirm({
      title: `Delete project "${project.name}"?`,
      message:
        'The project will be removed. Its tasks and notes are kept, but they will no longer have a project. You can undo this right after.',
      confirmLabel: 'Delete project',
      tone: 'danger',
      onConfirm: () => deleteProject(project.id),
    });
  };

  const hasSample = projects.some((p) => p.sample) || tasks.some((t) => t.sample);

  return (
    <>
      <PageHeader
        title="Your Projects"
        description="Group related tasks, track progress automatically and keep target dates in view."
        actions={
          <Button onClick={() => openProjectModal()}>
            <Plus size={16} aria-hidden="true" /> New project
          </Button>
        }
      />

      {projects.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={FolderKanban}
            title="No projects yet"
            description="Projects group related tasks and calculate progress for you. Create one for a course, a portfolio build or a long-term goal."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button onClick={() => openProjectModal()}>
                  <FolderPlus size={16} aria-hidden="true" /> Create project
                </Button>
                {!hasSample && (
                  <Button variant="secondary" onClick={loadSampleData}>
                    Load sample workspace
                  </Button>
                )}
              </div>
            }
          />
        </div>
      ) : (
        <div className="space-y-8">
          {active.length === 0 ? (
            <div className="card">
              <EmptyState
                compact
                icon={FolderKanban}
                title="No active projects"
                description="Restore an archived project or create a new one to see it here."
                action={
                  <Button size="sm" onClick={() => openProjectModal()}>
                    <Plus size={15} aria-hidden="true" /> New project
                  </Button>
                }
              />
            </div>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {active.map((project) => (
                <ProjectCard
                  key={project.id}
                  project={project}
                  tasks={tasks}
                  onEdit={() => openProjectModal(project.id)}
                  onArchive={() => toggleProjectArchive(project.id)}
                  onDelete={() => confirmDelete(project)}
                />
              ))}
            </div>
          )}

          {archived.length > 0 && (
            <section aria-label="Archived projects">
              <div className="mb-3 flex items-center gap-2">
                <h2 className="section-title">Archived projects</h2>
                <span className="rounded-full bg-elevated px-2 py-0.5 text-[11px] font-semibold text-muted">
                  {archived.length}
                </span>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                {archived.map((project) => (
                  <ProjectCard
                    key={project.id}
                    project={project}
                    tasks={tasks}
                    onEdit={() => openProjectModal(project.id)}
                    onArchive={() => toggleProjectArchive(project.id)}
                    onDelete={() => confirmDelete(project)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </>
  );
}

function ProjectDetail({ projectId }: { projectId: string }) {
  const {
    projects,
    tasks,
    openTaskModal,
    openProjectModal,
    deleteProject,
    toggleProjectArchive,
    toggleTask,
    deleteTask,
    duplicateTask,
    askConfirm,
  } = useApp();
  const navigate = useNavigate();
  const project = projects.find((p) => p.id === projectId);

  if (!project) {
    return (
      <>
        <Link
          to="/projects"
          className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
        >
          <ArrowLeft size={15} aria-hidden="true" /> All projects
        </Link>
        <div className="card">
          <EmptyState
            icon={FolderKanban}
            title="Project not found"
            description="This project may have been deleted. Open the projects page to see what is available."
            action={
              <Button onClick={() => navigate('/projects')}>
                <ArrowLeft size={15} aria-hidden="true" /> Back to projects
              </Button>
            }
          />
        </div>
      </>
    );
  }

  const linked = tasks.filter((t) => t.projectId === project.id);
  const total = linked.length;
  const completed = linked.filter((t) => t.status === 'completed').length;
  const pending = total - completed;
  const overdue = linked.filter(isOverdue).length;
  const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
  const archived = project.status === 'archived';
  const today = todayKey();

  const sorted = [...linked].sort((a, b) => {
    if ((a.status === 'completed') !== (b.status === 'completed')) {
      return a.status === 'completed' ? 1 : -1;
    }
    return compareByDue(a, b);
  });

  const handleDelete = () => {
    askConfirm({
      title: `Delete project "${project.name}"?`,
      message: `The project will be removed. Its ${total} linked ${total === 1 ? 'task is' : 'tasks are'} kept, without a project. You can undo this right after.`,
      confirmLabel: 'Delete project',
      tone: 'danger',
      onConfirm: () => {
        deleteProject(project.id);
        navigate('/projects');
      },
    });
  };

  const stats = [
    { label: 'Total tasks', value: total, icon: ListTodo, className: 'bg-primary-soft text-primary' },
    { label: 'Completed', value: completed, icon: CheckCircle2, className: 'bg-success-soft text-success' },
    { label: 'Pending', value: pending, icon: Clock, className: 'bg-accent-soft text-accent' },
    { label: 'Overdue', value: overdue, icon: AlertTriangle, className: 'bg-error-soft text-error' },
  ];

  const handleQuickAdd = () => {
    openTaskModal({ defaults: { projectId: project.id, dueDate: today } });
  };

  return (
    <>
      <Link
        to="/projects"
        className="mb-4 inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition-colors hover:text-ink"
      >
        <ArrowLeft size={15} aria-hidden="true" /> All projects
      </Link>

      <header className="mb-5 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              aria-hidden="true"
              className="h-3 w-3 shrink-0 rounded-full"
              style={{ background: project.color }}
            />
            <h1 className="page-title break-words">{project.name}</h1>
            <Badge tone={archived ? 'neutral' : 'success'}>{archived ? 'Archived' : 'Active'}</Badge>
          </div>
          {project.description && <p className="mt-2 max-w-2xl text-sm text-muted">{project.description}</p>}
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted">
            <span className="inline-flex items-center gap-1.5">
              <CalendarDays size={13} aria-hidden="true" /> Created {formatCreated(project.createdAt)}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock size={13} aria-hidden="true" />
              {project.targetDate ? `Target date: ${formatShortDate(project.targetDate)} (${formatRelativeDate(project.targetDate)})` : 'No target date'}
            </span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button onClick={handleQuickAdd}>
            <Plus size={16} aria-hidden="true" /> Add task
          </Button>
          <Button variant="secondary" onClick={() => openProjectModal(project.id)}>
            <Pencil size={15} aria-hidden="true" /> Edit
          </Button>
          <Button variant="secondary" onClick={() => toggleProjectArchive(project.id)}>
            {archived ? (
              <>
                <ArchiveRestore size={15} aria-hidden="true" /> Restore
              </>
            ) : (
              <>
                <Archive size={15} aria-hidden="true" /> Archive
              </>
            )}
          </Button>
          <Button variant="danger-ghost" onClick={handleDelete} aria-label={`Delete project "${project.name}"`}>
            <Trash2 size={15} aria-hidden="true" /> Delete
          </Button>
        </div>
      </header>

      <div className="mb-4 grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <article key={stat.label} className="card flex items-center gap-3 p-4">
              <span className={cx('flex h-10 w-10 shrink-0 items-center justify-center rounded-xl', stat.className)}>
                <Icon size={18} aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="text-xs text-muted">{stat.label}</p>
                <p className="font-display text-2xl font-extrabold leading-tight tabular-nums text-ink">{stat.value}</p>
              </div>
            </article>
          );
        })}
      </div>

      <section className="card mb-4 p-4 sm:p-5" aria-label="Project completion">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="section-title">Completion</h2>
            <p className="mt-1 text-sm text-muted">
              {total === 0
                ? 'Add tasks to this project to calculate progress.'
                : `${completed} of ${total} tasks completed · ${percent}%`}
            </p>
          </div>
          <span className="font-display text-3xl font-extrabold tabular-nums text-ink">{percent}%</span>
        </div>
        <ProgressBar className="mt-3 h-2.5" value={percent} color={project.color} label={`${project.name} completion`} />
      </section>

      <section className="card overflow-hidden" aria-label="Project tasks">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3 sm:px-5">
          <div>
            <h2 className="section-title">Project tasks</h2>
            <p className="mt-0.5 text-xs text-muted">Open tasks first, then completed tasks.</p>
          </div>
          <Button size="sm" onClick={() => openTaskModal({ defaults: { projectId: project.id } })}>
            <Plus size={15} aria-hidden="true" /> Add task
          </Button>
        </div>
        <div className="p-3 sm:p-4">
          {sorted.length === 0 ? (
            <EmptyState
              compact
              icon={ListTodo}
              title="No tasks in this project"
              description="Add a task and choose this project to start tracking progress automatically."
              action={
                <Button size="sm" onClick={() => openTaskModal({ defaults: { projectId: project.id } })}>
                  <Plus size={15} aria-hidden="true" /> Add first task
                </Button>
              }
            />
          ) : (
            <div className="space-y-2">
              {sorted.map((task) => (
                <TaskItem
                  key={task.id}
                  task={task}
                  hideProject
                  onEdit={(t) => openTaskModal({ taskId: t.id })}
                  onToggle={(t) => toggleTask(t.id)}
                  onDuplicate={(t) => duplicateTask(t.id)}
                  onDelete={(t) => deleteTask(t.id)}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
