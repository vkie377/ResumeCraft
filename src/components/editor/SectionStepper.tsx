import { useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  Plus,
  Trash2,
} from 'lucide-react';
import type { ResumeData, SectionKey, StepKey } from '../../types/resume';
import {
  getCompletionStats,
  isPersonalFilled,
  isSectionFilled,
} from '../../utils/resumeDefaults';

interface SectionStepperProps {
  resume: ResumeData;
  activeStep: StepKey;
  onSelectStep: (step: StepKey) => void;
  onToggleSection: (key: SectionKey) => void;
  onMoveSection: (key: SectionKey, direction: 'up' | 'down') => void;
  onRemoveOptionalSection: (key: SectionKey) => void;
  onAddOptionalSection: (key: SectionKey) => void;
  onClearAll: () => void;
  lastSavedLabel: string | null;
}

export function SectionStepper({
  resume,
  activeStep,
  onSelectStep,
  onToggleSection,
  onMoveSection,
  onRemoveOptionalSection,
  onAddOptionalSection,
  onClearAll,
  lastSavedLabel,
}: SectionStepperProps) {
  const [pickerOpen, setPickerOpen] = useState(false);
  const stats = getCompletionStats(resume);

  const visibleSections = resume.sections.filter(
    (s) => !s.optional || s.enabled || isSectionFilled(resume, s.key),
  );
  const availableOptional = resume.sections.filter(
    (s) => s.optional && !s.enabled && !isSectionFilled(resume, s.key),
  );

  const personalFilled = isPersonalFilled(resume);

  return (
    <aside className="flex flex-col border-b lg:border-b-0 lg:border-r border-line bg-surface lg:w-[252px] shrink-0">
      <div className="p-4 border-b border-line">
        <div className="flex items-baseline justify-between gap-2 text-xs">
          <span className="font-medium text-ink">Progress</span>
          <span className="font-mono tabular-nums text-ink-muted">
            {stats.completed}/{stats.total} sections
          </span>
        </div>
        <progress
          value={stats.completed}
          max={Math.max(1, stats.total)}
          aria-label={`Resume completion: ${stats.completed} of ${stats.total} sections`}
          className="mt-2 h-1.5 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-surface-muted [&::-webkit-progress-value]:bg-sage [&::-moz-progress-bar]:bg-sage"
        />
        {lastSavedLabel ? (
          <p className="mt-2 text-[11px] text-ink-muted tabular-nums">
            Saved {lastSavedLabel}
          </p>
        ) : (
          <p className="mt-2 text-[11px] text-ink-muted">
            Autosaves locally in this browser
          </p>
        )}
      </div>

      {/* Horizontal pill-free scroll strip on mobile, vertical list on desktop */}
      <nav aria-label="Resume sections" className="p-2 flex-1 lg:overflow-y-auto">
        <div className="flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible pb-1 lg:pb-0">
          <button
            type="button"
            onClick={() => onSelectStep('personal')}
            aria-current={activeStep === 'personal' ? 'step' : undefined}
            className={`group flex min-h-10 shrink-0 lg:w-full items-center justify-between gap-2 rounded-lg px-3 py-2 text-left text-sm rc-transition whitespace-nowrap ${
              activeStep === 'personal'
                ? 'bg-sage-soft font-medium text-ink'
                : 'text-ink-secondary hover:bg-surface-subtle hover:text-ink'
            }`}
          >
            <span className="truncate">Personal Info</span>
            {personalFilled ? (
              <Check className="h-3.5 w-3.5 shrink-0 text-sage" aria-label="Populated" />
            ) : null}
          </button>

          {visibleSections.map((section, idx) => {
            const isActive = activeStep === section.key;
            const filled = isSectionFilled(resume, section.key);
            const fullIdx = resume.sections.findIndex((s) => s.key === section.key);
            return (
              <div
                key={section.key}
                className={`group flex shrink-0 lg:w-full items-center rounded-lg rc-transition ${
                  isActive
                    ? 'bg-sage-soft'
                    : 'hover:bg-surface-subtle'
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectStep(section.key)}
                  aria-current={isActive ? 'step' : undefined}
                  className={`flex min-h-10 flex-1 min-w-0 items-center justify-between gap-2 px-3 py-2 text-left text-sm whitespace-nowrap ${
                    isActive ? 'font-medium text-ink' : 'text-ink-secondary group-hover:text-ink'
                  } ${!section.enabled ? 'opacity-55 line-through' : ''}`}
                >
                  <span className="truncate">{section.label}</span>
                  {filled && section.enabled ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-sage" aria-label="Populated" />
                  ) : null}
                </button>

                <div className="hidden lg:flex items-center pr-1 opacity-0 group-hover:opacity-100 focus-within:opacity-100 rc-transition">
                  <button
                    type="button"
                    disabled={idx === 0 || fullIdx <= 0}
                    onClick={() => onMoveSection(section.key, 'up')}
                    aria-label={`Move ${section.label} up`}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:text-ink disabled:opacity-25"
                  >
                    <ArrowUp className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === visibleSections.length - 1 || fullIdx >= resume.sections.length - 1}
                    onClick={() => onMoveSection(section.key, 'down')}
                    aria-label={`Move ${section.label} down`}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:text-ink disabled:opacity-25"
                  >
                    <ArrowDown className="h-3 w-3" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSection(section.key)}
                    aria-label={section.enabled ? `Hide ${section.label}` : `Show ${section.label}`}
                    className="flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:text-ink"
                  >
                    {section.enabled ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  </button>
                  {section.optional ? (
                    <button
                      type="button"
                      onClick={() => onRemoveOptionalSection(section.key)}
                      aria-label={`Remove ${section.label}`}
                      className="flex h-6 w-6 items-center justify-center rounded text-ink-muted hover:text-status-err"
                    >
                      <Trash2 className="h-3 w-3" />
                    </button>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>

        {availableOptional.length > 0 ? (
          <div className="mt-3 pt-3 border-t border-line">
            <button
              type="button"
              onClick={() => setPickerOpen((v) => !v)}
              aria-expanded={pickerOpen}
              className="flex min-h-9 w-full items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium text-sage hover:bg-sage-soft rc-transition"
            >
              <Plus className="h-3.5 w-3.5" />
              Add optional section
            </button>
            {pickerOpen ? (
              <div className="mt-1.5 space-y-0.5 pl-1">
                {availableOptional.map((section) => (
                  <button
                    key={section.key}
                    type="button"
                    onClick={() => {
                      onAddOptionalSection(section.key);
                      setPickerOpen(false);
                    }}
                    className="flex min-h-8 w-full items-center justify-between rounded-md px-2.5 py-1 text-left text-xs text-ink-secondary hover:bg-surface-subtle hover:text-ink rc-transition"
                  >
                    <span>{section.label}</span>
                    <Plus className="h-3 w-3 text-ink-muted" />
                  </button>
                ))}
              </div>
            ) : null}
          </div>
        ) : null}
      </nav>

      <div className="hidden lg:block p-3 border-t border-line">
        <button
          type="button"
          onClick={onClearAll}
          className="flex min-h-9 w-full items-center justify-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium text-ink-muted hover:border-[#e3c0c0] hover:bg-status-err-bg hover:text-status-err rc-transition"
        >
          Clear stored resume
        </button>
      </div>
    </aside>
  );
}
