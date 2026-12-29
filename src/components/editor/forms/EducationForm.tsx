import { Plus } from 'lucide-react';
import type { EducationItem } from '../../../types/resume';
import { createId } from '../../../utils/resumeDefaults';
import {
  EntryToolbar,
  Field,
  INPUT_CLASS,
  SectionHeader,
  TEXTAREA_CLASS,
  moveArrayItem,
} from './FormControls';

interface EducationFormProps {
  items: EducationItem[];
  enabled: boolean;
  onChange: (next: EducationItem[]) => void;
  onToggleEnabled: () => void;
  onConfirmDelete: (title: string, description: string, action: () => void) => void;
}

export function EducationForm({
  items,
  enabled,
  onChange,
  onToggleEnabled,
  onConfirmDelete,
}: EducationFormProps) {
  const addItem = () => {
    onChange([
      ...items,
      {
        id: createId(),
        institution: '',
        degree: '',
        specialization: '',
        startDate: '',
        endDate: '',
        gpa: '',
        coursework: '',
      },
    ]);
  };

  const updateItem = (id: string, patch: Partial<EducationItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  return (
    <div>
      <SectionHeader
        title="Education"
        description="Degrees, diplomas, or ongoing academic programs in reverse chronological order."
        enabled={enabled}
        onToggleEnabled={onToggleEnabled}
        hasItems={items.length > 0}
        onClearSection={() =>
          onConfirmDelete(
            'Remove all education entries?',
            'This clears every entry in your Education section. You can add new ones anytime.',
            () => onChange([]),
          )
        }
      />

      {items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line-strong bg-surface-subtle/60 px-6 py-10 text-center">
          <p className="text-sm font-medium text-ink">No education entries yet</p>
          <p className="mt-1 text-xs text-ink-muted">
            Add your university, college, school, or relevant degree program.
          </p>
          <button
            type="button"
            onClick={addItem}
            className="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition"
          >
            <Plus className="h-4 w-4" />
            Add education
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-8 divide-y divide-line">
          {items.map((item, idx) => {
            const heading = item.institution.trim() || item.degree.trim() || 'Untitled education';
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
                      'This education entry will be removed from your resume.',
                      () => onChange(items.filter((e) => e.id !== item.id)),
                    )
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field id={`edu-inst-${item.id}`} label="Institution" required className="sm:col-span-2">
                    <input
                      id={`edu-inst-${item.id}`}
                      type="text"
                      value={item.institution}
                      onChange={(e) => updateItem(item.id, { institution: e.target.value })}
                      placeholder="University or institution name"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`edu-deg-${item.id}`} label="Degree" required>
                    <input
                      id={`edu-deg-${item.id}`}
                      type="text"
                      value={item.degree}
                      onChange={(e) => updateItem(item.id, { degree: e.target.value })}
                      placeholder="e.g. B.Tech, B.S., M.A."
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`edu-spec-${item.id}`} label="Specialization / major">
                    <input
                      id={`edu-spec-${item.id}`}
                      type="text"
                      value={item.specialization}
                      onChange={(e) => updateItem(item.id, { specialization: e.target.value })}
                      placeholder="e.g. Computer Science"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`edu-start-${item.id}`} label="Start date">
                    <input
                      id={`edu-start-${item.id}`}
                      type="text"
                      value={item.startDate}
                      onChange={(e) => updateItem(item.id, { startDate: e.target.value })}
                      placeholder="e.g. Aug 2021"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`edu-end-${item.id}`} label="End date (or expected)">
                    <input
                      id={`edu-end-${item.id}`}
                      type="text"
                      value={item.endDate}
                      onChange={(e) => updateItem(item.id, { endDate: e.target.value })}
                      placeholder="e.g. May 2025"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`edu-gpa-${item.id}`} label="GPA / CGPA" hint="Optional">
                    <input
                      id={`edu-gpa-${item.id}`}
                      type="text"
                      value={item.gpa}
                      onChange={(e) => updateItem(item.id, { gpa: e.target.value })}
                      placeholder="e.g. 3.8 / 4.0 or 8.7 / 10"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`edu-course-${item.id}`} label="Relevant coursework" hint="Optional" className="sm:col-span-2">
                    <textarea
                      id={`edu-course-${item.id}`}
                      rows={2}
                      value={item.coursework}
                      onChange={(e) => updateItem(item.id, { coursework: e.target.value })}
                      placeholder="Comma-separated courses relevant to your target role"
                      className={TEXTAREA_CLASS}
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
              Add another education entry
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
