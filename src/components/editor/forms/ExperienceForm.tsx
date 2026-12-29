import { Plus, Wand2, X } from 'lucide-react';
import type { ExperienceItem } from '../../../types/resume';
import { createId } from '../../../utils/resumeDefaults';
import {
  EntryToolbar,
  Field,
  INPUT_CLASS,
  SectionHeader,
  moveArrayItem,
} from './FormControls';

export interface BulletRewriteTarget {
  experienceId: string;
  field: 'responsibilities' | 'achievements';
  index: number;
  text: string;
  roleContext: string;
}

interface ExperienceFormProps {
  items: ExperienceItem[];
  enabled: boolean;
  onChange: (next: ExperienceItem[]) => void;
  onToggleEnabled: () => void;
  onConfirmDelete: (title: string, description: string, action: () => void) => void;
  onRewriteBullet: (target: BulletRewriteTarget) => void;
}

const EMPLOYMENT_TYPES = ['', 'Full-time', 'Part-time', 'Internship', 'Contract', 'Freelance', 'Apprenticeship'];

export function ExperienceForm({
  items,
  enabled,
  onChange,
  onToggleEnabled,
  onConfirmDelete,
  onRewriteBullet,
}: ExperienceFormProps) {
  const addItem = () => {
    onChange([
      ...items,
      {
        id: createId(),
        company: '',
        jobTitle: '',
        employmentType: '',
        location: '',
        startDate: '',
        endDate: '',
        current: false,
        responsibilities: [''],
        achievements: [],
      },
    ]);
  };

  const updateItem = (id: string, patch: Partial<ExperienceItem>) => {
    onChange(items.map((item) => (item.id === id ? { ...item, ...patch } : item)));
  };

  const updateBullet = (
    item: ExperienceItem,
    field: 'responsibilities' | 'achievements',
    idx: number,
    value: string,
  ) => {
    const next = [...item[field]];
    next[idx] = value;
    updateItem(item.id, { [field]: next });
  };

  const addBullet = (item: ExperienceItem, field: 'responsibilities' | 'achievements') => {
    updateItem(item.id, { [field]: [...item[field], ''] });
  };

  const removeBullet = (item: ExperienceItem, field: 'responsibilities' | 'achievements', idx: number) => {
    updateItem(item.id, { [field]: item[field].filter((_, i) => i !== idx) });
  };

  return (
    <div>
      <SectionHeader
        title="Experience"
        description="Jobs, internships, and contract roles. Use concise bullet points starting with clear action verbs."
        enabled={enabled}
        onToggleEnabled={onToggleEnabled}
        hasItems={items.length > 0}
        onClearSection={() =>
          onConfirmDelete(
            'Remove all experience entries?',
            'This clears every job and internship in your Experience section.',
            () => onChange([]),
          )
        }
      />

      {items.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-line-strong bg-surface-subtle/60 px-6 py-10 text-center">
          <p className="text-sm font-medium text-ink">No experience entries yet</p>
          <p className="mt-1 text-xs text-ink-muted">
            Add full-time roles, internships, research assistantships, or hide this section if you are focusing on projects.
          </p>
          <button
            type="button"
            onClick={addItem}
            className="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition"
          >
            <Plus className="h-4 w-4" />
            Add experience
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-9 divide-y divide-line">
          {items.map((item, idx) => {
            const heading =
              [item.jobTitle.trim(), item.company.trim()].filter(Boolean).join(' — ') ||
              'Untitled role';
            return (
              <div key={item.id} className={idx > 0 ? 'pt-9' : ''}>
                <EntryToolbar
                  label={heading}
                  index={idx}
                  total={items.length}
                  onMoveUp={() => onChange(moveArrayItem(items, idx, idx - 1))}
                  onMoveDown={() => onChange(moveArrayItem(items, idx, idx + 1))}
                  onDelete={() =>
                    onConfirmDelete(
                      `Delete "${heading}"?`,
                      'This role and its bullet points will be removed from your resume.',
                      () => onChange(items.filter((e) => e.id !== item.id)),
                    )
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <Field id={`exp-title-${item.id}`} label="Job title" required>
                    <input
                      id={`exp-title-${item.id}`}
                      type="text"
                      value={item.jobTitle}
                      onChange={(e) => updateItem(item.id, { jobTitle: e.target.value })}
                      placeholder="e.g. Frontend Engineering Intern"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`exp-company-${item.id}`} label="Company or organization" required>
                    <input
                      id={`exp-company-${item.id}`}
                      type="text"
                      value={item.company}
                      onChange={(e) => updateItem(item.id, { company: e.target.value })}
                      placeholder="Organization name"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`exp-type-${item.id}`} label="Employment type">
                    <select
                      id={`exp-type-${item.id}`}
                      value={item.employmentType}
                      onChange={(e) => updateItem(item.id, { employmentType: e.target.value })}
                      className={INPUT_CLASS}
                    >
                      {EMPLOYMENT_TYPES.map((t) => (
                        <option key={t || 'none'} value={t}>
                          {t || 'Select type (optional)'}
                        </option>
                      ))}
                    </select>
                  </Field>

                  <Field id={`exp-loc-${item.id}`} label="Location" hint="Optional">
                    <input
                      id={`exp-loc-${item.id}`}
                      type="text"
                      value={item.location}
                      onChange={(e) => updateItem(item.id, { location: e.target.value })}
                      placeholder="City, Country or Remote"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <Field id={`exp-start-${item.id}`} label="Start date">
                    <input
                      id={`exp-start-${item.id}`}
                      type="text"
                      value={item.startDate}
                      onChange={(e) => updateItem(item.id, { startDate: e.target.value })}
                      placeholder="e.g. Jun 2024"
                      className={INPUT_CLASS}
                    />
                  </Field>

                  <div>
                    <Field id={`exp-end-${item.id}`} label="End date">
                      <input
                        id={`exp-end-${item.id}`}
                        type="text"
                        disabled={item.current}
                        value={item.current ? 'Present' : item.endDate}
                        onChange={(e) => updateItem(item.id, { endDate: e.target.value })}
                        placeholder="e.g. Aug 2025"
                        className={`${INPUT_CLASS} disabled:bg-surface-subtle disabled:text-ink-muted`}
                      />
                    </Field>
                    <label className="mt-2 inline-flex items-center gap-2 text-xs text-ink-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={item.current}
                        onChange={(e) =>
                          updateItem(item.id, {
                            current: e.target.checked,
                            endDate: e.target.checked ? '' : item.endDate,
                          })
                        }
                        className="h-4 w-4 rounded border-line-strong accent-sage"
                      />
                      I currently work here
                    </label>
                  </div>
                </div>

                {/* Responsibilities */}
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-secondary">Responsibilities</span>
                    <button
                      type="button"
                      onClick={() => addBullet(item, 'responsibilities')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-sage hover:underline underline-offset-4"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add bullet
                    </button>
                  </div>
                  <div className="space-y-2">
                    {item.responsibilities.map((bullet, bIdx) => (
                      <div key={`${item.id}-resp-${bIdx}`} className="flex items-start gap-2">
                        <textarea
                          rows={2}
                          aria-label={`Responsibility ${bIdx + 1} for ${heading}`}
                          value={bullet}
                          onChange={(e) => updateBullet(item, 'responsibilities', bIdx, e.target.value)}
                          placeholder="Describe a concrete task or system you built or maintained"
                          className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm leading-snug text-ink placeholder:text-ink-muted/70 focus:border-sage focus:outline-none resize-y"
                        />
                        <div className="flex flex-col gap-1 shrink-0">
                          <button
                            type="button"
                            disabled={bullet.trim().length < 3}
                            onClick={() =>
                              onRewriteBullet({
                                experienceId: item.id,
                                field: 'responsibilities',
                                index: bIdx,
                                text: bullet,
                                roleContext: `${heading}${item.current ? ' (Current role)' : ''}`,
                              })
                            }
                            title="Rewrite with AI"
                            aria-label={`Rewrite responsibility ${bIdx + 1} with AI`}
                            className="flex h-8 w-8 items-center justify-center rounded-md border border-line text-sage hover:bg-sage-soft disabled:opacity-35 rc-transition"
                          >
                            <Wand2 className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => removeBullet(item, 'responsibilities', bIdx)}
                            aria-label={`Remove responsibility ${bIdx + 1}`}
                            className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-status-err-bg hover:text-status-err rc-transition"
                          >
                            <X className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Achievements */}
                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <span className="text-xs font-medium text-ink-secondary">
                      Key achievements <span className="font-normal text-ink-muted">(optional)</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => addBullet(item, 'achievements')}
                      className="inline-flex items-center gap-1 text-xs font-medium text-sage hover:underline underline-offset-4"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Add achievement
                    </button>
                  </div>
                  {item.achievements.length > 0 ? (
                    <div className="space-y-2">
                      {item.achievements.map((bullet, bIdx) => (
                        <div key={`${item.id}-ach-${bIdx}`} className="flex items-start gap-2">
                          <textarea
                            rows={2}
                            aria-label={`Achievement ${bIdx + 1} for ${heading}`}
                            value={bullet}
                            onChange={(e) => updateBullet(item, 'achievements', bIdx, e.target.value)}
                            placeholder="Share a verified result or milestone (only include accurate numbers)"
                            className="w-full rounded-lg border border-line bg-surface px-3 py-2 text-sm leading-snug text-ink placeholder:text-ink-muted/70 focus:border-sage focus:outline-none resize-y"
                          />
                          <div className="flex flex-col gap-1 shrink-0">
                            <button
                              type="button"
                              disabled={bullet.trim().length < 3}
                              onClick={() =>
                                onRewriteBullet({
                                  experienceId: item.id,
                                  field: 'achievements',
                                  index: bIdx,
                                  text: bullet,
                                  roleContext: `${heading}${item.current ? ' (Current role)' : ''}`,
                                })
                              }
                              title="Rewrite with AI"
                              aria-label={`Rewrite achievement ${bIdx + 1} with AI`}
                              className="flex h-8 w-8 items-center justify-center rounded-md border border-line text-sage hover:bg-sage-soft disabled:opacity-35 rc-transition"
                            >
                              <Wand2 className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => removeBullet(item, 'achievements', bIdx)}
                              aria-label={`Remove achievement ${bIdx + 1}`}
                              className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-status-err-bg hover:text-status-err rc-transition"
                            >
                              <X className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-ink-muted">
                      Achievements appear cleanly alongside responsibilities in the rendered resume.
                    </p>
                  )}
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
              Add another role
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
