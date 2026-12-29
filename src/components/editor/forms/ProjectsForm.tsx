import { Plus } from 'lucide-react';
import type { ProjectItem } from '../../../types/resume';
import { createId } from '../../../utils/resumeDefaults';
import { isValidUrlInput } from '../../../utils/url';
import {
  EntryToolbar,
  Field,
  INPUT_CLASS,
  SectionHeader,
  TEXTAREA_CLASS,
  moveArrayItem,
} from './FormControls';

interface ProjectsFormProps {
  items: ProjectItem[];
  enabled: boolean;
  onChange: (next: ProjectItem[]) => void;
  onToggleEnabled: () => void;
  onConfirmDelete: (title: string, description: string, action: () => void) => void;
}

export function ProjectsForm({
  items,
  enabled,
  onChange,
  onToggleEnabled,
  onConfirmDelete,
}: ProjectsFormProps) {
  const addItem = () => {
    onChange([
      ...items,
      {
        id: createId(),
        name: '',
        description: '',
        technologies: '',
        projectUrl: '',
        githubUrl: '',
      },
    ]);
  };

  const updateItem = (id: string, patch: Partial<ProjectItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  return (
    <div>
      <SectionHeader
        title="Projects"
        description="Selected personal, academic, open-source, or professional projects demonstrating practical work."
        enabled={enabled}
        onToggleEnabled={onToggleEnabled}
        hasItems={items.length > 0}
        onClearSection={() =>
          onConfirmDelete(
            'Remove all projects?',
            'This clears every entry in your Projects section.',
            () => onChange([]),
          )
        }
      />

      {items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line-strong bg-surface-subtle/60 px-6 py-10 text-center">
          <p className="text-sm font-medium text-ink">No projects listed yet</p>
          <p className="mt-1 text-xs text-ink-muted">
            Add projects you built or contributed to, including the tools used and live links if available.
          </p>
          <button
            type="button"
            onClick={addItem}
            className="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition"
          >
            <Plus className="h-4 w-4" />
            Add project
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-8 divide-y divide-line">
          {items.map((item, idx) => {
            const heading = item.name.trim() || 'Untitled project';
            const liveErr = !isValidUrlInput(item.projectUrl) ? 'Enter a valid URL.' : null;
            const ghErr = !isValidUrlInput(item.githubUrl) ? 'Enter a valid URL.' : null;
            return (
              <div key={item.id} className={idx > 0 ? 'pt-8' : ''}>
                <EntryToolbar
                  label={heading}
                  index={idx}
                  total={items.length}
                  onMoveUp={() => onChange(moveArrayItem(items, idx, idx - 1))}
                  onMoveDown={() => onChange(moveArrayItem(items, idx, idx + 1))}
                  onDelete={() =>
                    onConfirmDelete(
                      `Delete "${heading}"?`,
                      'This project will be removed from your resume.',
                      () => onChange(items.filter((p) => p.id !== item.id)),
                    )
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field id={`proj-name-${item.id}`} label="Project name" required className="sm:col-span-2">
                    <input
                      id={`proj-name-${item.id}`}
                      type="text"
                      value={item.name}
                      onChange={(e) => updateItem(item.id, { name: e.target.value })}
                      placeholder="Project title"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`proj-desc-${item.id}`} label="Description" className="sm:col-span-2">
                    <textarea
                      id={`proj-desc-${item.id}`}
                      rows={3}
                      value={item.description}
                      onChange={(e) => updateItem(item.id, { description: e.target.value })}
                      placeholder="Explain what it solves, your contribution, and any real outcome."
                      className={TEXTAREA_CLASS}
                    />
                  </Field>

                  <Field id={`proj-tech-${item.id}`} label="Technologies used" className="sm:col-span-2">
                    <input
                      id={`proj-tech-${item.id}`}
                      type="text"
                      value={item.technologies}
                      onChange={(e) => updateItem(item.id, { technologies: e.target.value })}
                      placeholder="e.g. React, TypeScript, PostgreSQL"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`proj-url-${item.id}`} label="Project URL" hint="Optional" error={liveErr}>
                    <input
                      id={`proj-url-${item.id}`}
                      type="url"
                      value={item.projectUrl}
                      onChange={(e) => updateItem(item.id, { projectUrl: e.target.value })}
                      placeholder="project.example.com"
                      aria-invalid={Boolean(liveErr)}
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`proj-gh-${item.id}`} label="GitHub URL" hint="Optional" error={ghErr}>
                    <input
                      id={`proj-gh-${item.id}`}
                      type="url"
                      value={item.githubUrl}
                      onChange={(e) => updateItem(item.id, { githubUrl: e.target.value })}
                      placeholder="github.com/user/repo"
                      aria-invalid={Boolean(ghErr)}
                      className={INPUT_CLASS}
                    />
                  </Field>
                </div>
              </div>
            );
          })}

          <div className="pt-6">
            <button
              type="button"
              onClick={addItem}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle rc-transition"
            >
              <Plus className="h-4 w-4" />
              Add another project
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
