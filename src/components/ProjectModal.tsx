import { useState, type FormEvent } from 'react';
import { Check } from 'lucide-react';
import { useApp } from '../store/AppContext';
import type { Project, ProjectStatus } from '../types';
import { PROJECT_COLORS } from '../types';
import { Button, Modal } from './ui';

export function ProjectModalHost() {
  const app = useApp();
  if (!app.projectModal.open) return null;
  return <ProjectFormHost />;
}

function ProjectFormHost() {
  const { projectModal, closeProjectModal, projects, addProject, updateProject, toast } = useApp();
  const editing: Project | undefined = projectModal.projectId
    ? projects.find((p) => p.id === projectModal.projectId)
    : undefined;

  const [name, setName] = useState(editing?.name ?? '');
  const [description, setDescription] = useState(editing?.description ?? '');
  const [color, setColor] = useState(editing?.color ?? PROJECT_COLORS[0]);
  const [targetDate, setTargetDate] = useState(editing?.targetDate ?? '');
  const [status, setStatus] = useState<ProjectStatus>(editing?.status ?? 'active');
  const [nameError, setNameError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) {
      setNameError('Enter a project name.');
      return;
    }
    const payload = {
      name: name.trim().slice(0, 160),
      description: description.trim(),
      color,
      targetDate: targetDate || null,
      status,
    };
    if (editing) {
      updateProject(editing.id, payload);
      toast('Project updated', { tone: 'success' });
    } else {
      addProject(payload);
      toast('Project created', { tone: 'success' });
    }
    closeProjectModal();
  };

  return (
    <Modal
      open
      onClose={closeProjectModal}
      title={editing ? 'Edit project' : 'New project'}
      description={editing ? 'Update the project details.' : 'Group related tasks and track progress together.'}
      size="md"
      footer={
        <>
          <Button variant="secondary" onClick={closeProjectModal}>
            Cancel
          </Button>
          <Button type="submit" form="project-form">
            {editing ? 'Save changes' : 'Create project'}
          </Button>
        </>
      }
    >
      <form id="project-form" onSubmit={handleSubmit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="project-name" className="field-label">
            Name <span className="text-error" aria-hidden="true">*</span>
          </label>
          <input
            id="project-name"
            data-autofocus
            type="text"
            className="input"
            placeholder="e.g. Final year project"
            value={name}
            maxLength={160}
            aria-required="true"
            aria-invalid={Boolean(nameError)}
            aria-describedby={nameError ? 'project-name-error' : undefined}
            onChange={(e) => {
              setName(e.target.value);
              if (nameError) setNameError(null);
            }}
          />
          {nameError && (
            <p id="project-name-error" role="alert" className="mt-1 text-xs font-medium text-error">
              {nameError}
            </p>
          )}
        </div>

        <div>
          <label htmlFor="project-description" className="field-label">
            Description
          </label>
          <textarea
            id="project-description"
            className="input min-h-[76px] resize-y"
            placeholder="What is this project about?"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
          />
        </div>

        <fieldset>
          <legend className="field-label">Colour</legend>
          <div className="flex flex-wrap gap-2">
            {PROJECT_COLORS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setColor(c)}
                aria-label={`Project colour ${c}`}
                aria-pressed={color === c}
                className="flex h-8 w-8 items-center justify-center rounded-full transition-transform hover:scale-105"
                style={{
                  background: c,
                  boxShadow: color === c ? '0 0 0 2px var(--surface), 0 0 0 4px var(--primary)' : undefined,
                }}
              >
                {color === c && <Check size={15} strokeWidth={3} className="text-white" aria-hidden="true" />}
              </button>
            ))}
          </div>
        </fieldset>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="project-target" className="field-label">
              Target date <span className="font-normal text-muted">(optional)</span>
            </label>
            <input
              id="project-target"
              type="date"
              className="input h-[38px]"
              value={targetDate}
              onChange={(e) => setTargetDate(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="project-status" className="field-label">
              Status
            </label>
            <select
              id="project-status"
              className="input h-[38px]"
              value={status}
              onChange={(e) => setStatus(e.target.value as ProjectStatus)}
            >
              <option value="active">Active</option>
              <option value="archived">Archived</option>
            </select>
          </div>
        </div>
      </form>
    </Modal>
  );
}
