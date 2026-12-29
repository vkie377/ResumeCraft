import { useState } from 'react';
import { Plus, Wand2, X } from 'lucide-react';
import type { SkillCategory, SkillsData } from '../../../types/resume';
import { createEmptySkills, getAllSkills } from '../../../utils/resumeDefaults';
import { INPUT_CLASS, SectionHeader } from './FormControls';

interface SkillsFormProps {
  skills: SkillsData;
  enabled: boolean;
  onChange: (next: SkillsData) => void;
  onToggleEnabled: () => void;
  onConfirmDelete: (title: string, description: string, action: () => void) => void;
  onOpenAiSkills: () => void;
}

const GROUPS: Array<{ key: SkillCategory; label: string; placeholder: string }> = [
  { key: 'technical', label: 'Technical skills', placeholder: 'e.g. Data Analysis, System Design, Accessibility' },
  { key: 'languages', label: 'Programming languages', placeholder: 'e.g. Python, TypeScript, SQL' },
  { key: 'frameworks', label: 'Frameworks & libraries', placeholder: 'e.g. React, Node.js, Django' },
  { key: 'tools', label: 'Tools & platforms', placeholder: 'e.g. Git, Docker, Figma, Excel' },
  { key: 'soft', label: 'Soft skills', placeholder: 'e.g. Technical Writing, Facilitation, Mentoring' },
];

export function SkillsForm({
  skills,
  enabled,
  onChange,
  onToggleEnabled,
  onConfirmDelete,
  onOpenAiSkills,
}: SkillsFormProps) {
  const [drafts, setDrafts] = useState<Record<SkillCategory, string>>({
    technical: '',
    languages: '',
    frameworks: '',
    tools: '',
    soft: '',
  });

  const addSkills = (category: SkillCategory) => {
    const raw = drafts[category];
    const parts = raw
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (parts.length === 0) return;

    const existingLower = new Set(skills[category].map((s) => s.toLowerCase()));
    const merged = [...skills[category]];
    for (const part of parts) {
      if (!existingLower.has(part.toLowerCase())) {
        existingLower.add(part.toLowerCase());
        merged.push(part);
      }
    }
    onChange({ ...skills, [category]: merged });
    setDrafts((prev) => ({ ...prev, [category]: '' }));
  };

  const removeSkill = (category: SkillCategory, index: number) => {
    onChange({
      ...skills,
      [category]: skills[category].filter((_, i) => i !== index),
    });
  };

  const totalCount = getAllSkills(skills).length;

  return (
    <div>
      <SectionHeader
        title="Skills"
        description="Group the tools, languages, and capabilities you actively use. Separate multiple items with commas or press Enter."
        enabled={enabled}
        onToggleEnabled={onToggleEnabled}
        hasItems={totalCount > 0}
        onClearSection={() =>
          onConfirmDelete(
            'Clear all skills?',
            'This removes all listed skills across every category.',
            () => onChange(createEmptySkills()),
          )
        }
      />

      <div className="mt-4 flex items-center justify-between gap-3">
        <span className="text-xs text-ink-muted tabular-nums">
          {totalCount} {totalCount === 1 ? 'skill' : 'skills'} listed
        </span>
        <button
          type="button"
          onClick={onOpenAiSkills}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-sage hover:underline underline-offset-4"
        >
          <Wand2 className="h-3.5 w-3.5" />
          Check experience for unlisted skills
        </button>
      </div>

      <div className="mt-5 space-y-6 divide-y divide-line">
        {GROUPS.map((group, idx) => (
          <div key={group.key} className={idx > 0 ? 'pt-6' : ''}>
            <label htmlFor={`skill-${group.key}`} className="block text-sm font-medium text-ink mb-2">
              {group.label}
              {skills[group.key].length > 0 ? (
                <span className="ml-2 font-mono text-xs font-normal tabular-nums text-ink-muted">
                  ({skills[group.key].length})
                </span>
              ) : null}
            </label>

            <div className="flex items-center gap-2">
              <input
                id={`skill-${group.key}`}
                type="text"
                value={drafts[group.key]}
                onChange={(e) => setDrafts((prev) => ({ ...prev, [group.key]: e.target.value }))}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSkills(group.key);
                  }
                }}
                placeholder={group.placeholder}
                className={INPUT_CLASS}
              />
              <button
                type="button"
                onClick={() => addSkills(group.key)}
                className="inline-flex min-h-10 shrink-0 items-center gap-1 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle rc-transition whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                Add
              </button>
            </div>

            {skills[group.key].length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {skills[group.key].map((skill, sIdx) => (
                  <button
                    key={`${group.key}-${skill}-${sIdx}`}
                    type="button"
                    onClick={() => removeSkill(group.key, sIdx)}
                    aria-label={`Remove ${skill} from ${group.label}`}
                    className="inline-flex min-h-8 items-center gap-1.5 rounded-md border border-line bg-surface-subtle px-2.5 py-1 text-xs text-ink hover:border-[#e3c0c0] hover:bg-status-err-bg hover:text-status-err rc-transition"
                  >
                    <span>{skill}</span>
                    <X className="h-3 w-3 opacity-65" />
                  </button>
                ))}
              </div>
            ) : (
              <p className="mt-2 text-xs text-ink-muted">
                Empty categories are automatically omitted from your resume preview.
              </p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
