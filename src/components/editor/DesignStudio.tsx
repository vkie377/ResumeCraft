import { AlertCircle, ArrowDown, ArrowUp, Check, Eye, EyeOff, RotateCcw } from 'lucide-react';
import type {
  DesignSettings,
  FontSizeChoice,
  MarginChoice,
  PageTarget,
  ResumeData,
  SectionKey,
  SpacingChoice,
} from '../../types/resume';
import {
  ACCENT_SWATCHES,
  DEFAULT_DESIGN,
  FONT_OPTIONS,
  TEMPLATE_META,
  isSectionFilled,
} from '../../utils/resumeDefaults';
import type { FitReport } from '../templates/ResumeDocument';

interface DesignStudioProps {
  resume: ResumeData;
  fitReport?: FitReport;
  onChangeDesign: (next: DesignSettings) => void;
  onMoveSection: (key: SectionKey, direction: 'up' | 'down') => void;
  onToggleSection: (key: SectionKey) => void;
}

function SegmentedRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: Array<{ id: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <div>
      <span className="block text-xs font-medium text-ink-secondary mb-2">{label}</span>
      <div className="grid grid-cols-3 gap-1 rounded-lg bg-surface-muted p-1">
        {options.map((opt) => {
          const active = value === opt.id;
          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => onChange(opt.id)}
              aria-pressed={active}
              className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
                active ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
              }`}
            >
              {opt.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function DesignStudio({
  resume,
  fitReport,
  onChangeDesign,
  onMoveSection,
  onToggleSection,
}: DesignStudioProps) {
  const { design, sections } = resume;

  const update = (patch: Partial<DesignSettings>) => {
    onChangeDesign({ ...design, ...patch });
  };

  return (
    <div className="space-y-8">
      <div className="pb-5 border-b border-line flex items-start justify-between gap-4">
        <div>
          <h2 className="font-display text-2xl font-normal tracking-tight text-ink">
            Design Studio
          </h2>
          <p className="mt-1 text-sm text-ink-secondary">
            Every change updates your live preview immediately and is preserved when exporting to PDF.
          </p>
        </div>
        <button
          type="button"
          onClick={() => onChangeDesign({ ...DEFAULT_DESIGN })}
          className="inline-flex min-h-9 shrink-0 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink rc-transition whitespace-nowrap"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          Reset
        </button>
      </div>

      {/* Template chooser */}
      <section>
        <h3 className="text-sm font-semibold text-ink mb-3">Template</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {TEMPLATE_META.map((tpl) => {
            const active = design.template === tpl.id;
            return (
              <button
                key={tpl.id}
                type="button"
                aria-pressed={active}
                onClick={() => update({ template: tpl.id, fontFamily: tpl.recommendedFont })}
                className={`rounded-xl border p-4 text-left rc-transition ${
                  active
                    ? 'border-sage bg-sage-soft'
                    : 'border-line bg-surface hover:border-line-strong hover:bg-surface-subtle/60'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="text-sm font-semibold text-ink">{tpl.name}</div>
                    <div className="mt-0.5 text-xs text-ink-muted">{tpl.tagline}</div>
                  </div>
                  {active ? <Check className="h-4 w-4 shrink-0 text-sage" /> : null}
                </div>
                <p className="mt-2.5 text-xs leading-relaxed text-ink-secondary">
                  {tpl.description}
                </p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Typography */}
      <section className="pt-6 border-t border-line space-y-5">
        <h3 className="text-sm font-semibold text-ink">Typography & spacing</h3>

        <div>
          <span className="block text-xs font-medium text-ink-secondary mb-2">Font pairing</span>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            {FONT_OPTIONS.map((font) => {
              const active = design.fontFamily === font.id;
              return (
                <button
                  key={font.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => update({ fontFamily: font.id })}
                  className={`flex min-h-12 items-center justify-between gap-3 rounded-lg border px-3.5 py-2.5 text-left rc-transition ${
                    active
                      ? 'border-sage bg-sage-soft'
                      : 'border-line bg-surface hover:border-line-strong'
                  }`}
                >
                  <div>
                    <div className="text-sm font-medium text-ink">{font.label}</div>
                    <div className="text-[11px] text-ink-muted">{font.sample}</div>
                  </div>
                  {active ? <Check className="h-4 w-4 shrink-0 text-sage" /> : null}
                </button>
              );
            })}
          </div>
        </div>

        <SegmentedRow<FontSizeChoice>
          label="Font size"
          value={design.fontSize}
          options={[
            { id: 'compact', label: 'Compact' },
            { id: 'standard', label: 'Standard' },
            { id: 'comfortable', label: 'Comfortable' },
          ]}
          onChange={(fontSize) => update({ fontSize })}
        />

        <SegmentedRow<SpacingChoice>
          label="Line spacing"
          value={design.lineSpacing}
          options={[
            { id: 'tight', label: 'Tight' },
            { id: 'balanced', label: 'Balanced' },
            { id: 'relaxed', label: 'Relaxed' },
          ]}
          onChange={(lineSpacing) => update({ lineSpacing })}
        />

        <SegmentedRow<MarginChoice>
          label="Page margins (matched in PDF)"
          value={design.pageMargin}
          options={[
            { id: 'narrow', label: 'Narrow (10mm)' },
            { id: 'standard', label: 'Standard (14mm)' },
            { id: 'wide', label: 'Wide (18mm)' },
          ]}
          onChange={(pageMargin) => update({ pageMargin })}
        />

        <div className="pt-2 border-t border-line space-y-3">
          <span className="block text-xs font-medium text-ink-secondary">A4 page target</span>
          <div className="grid grid-cols-2 gap-1 rounded-lg bg-surface-muted p-1">
            {([1, 2] as PageTarget[]).map((count) => {
              const active = design.pageTarget === count;
              return (
                <button
                  key={count}
                  type="button"
                  onClick={() => update({ pageTarget: count })}
                  aria-pressed={active}
                  className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
                    active ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {count === 1 ? '1 page (A4 default)' : '2 pages (A4)'}
                </button>
              );
            })}
          </div>

          {design.pageTarget === 1 ? (
            <label className="flex items-start gap-2.5 cursor-pointer select-none pt-1">
              <input
                type="checkbox"
                checked={design.autoFit}
                onChange={(e) => update({ autoFit: e.target.checked })}
                className="mt-0.5 h-4 w-4 accent-[#3f5549]"
              />
              <span className="text-xs leading-relaxed text-ink-secondary">
                Automatically tighten spacing slightly to fit one A4 page. Text never shrinks below a readable minimum size (8.75pt).
              </span>
            </label>
          ) : (
            <p className="text-xs leading-relaxed text-ink-muted">
              Uses comfortable A4 spacing across two pages with matching white margins on both sheets.
            </p>
          )}

          {design.pageTarget === 1 && fitReport?.overflowsSinglePage ? (
            <div className="border border-status-warn/30 bg-status-warn-bg px-3.5 py-2.5 text-xs leading-relaxed text-status-warn flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                Your content exceeds one A4 page at a readable font size ({fitReport.estimatedPages} pages). Trim older details or{' '}
                <button
                  type="button"
                  onClick={() => update({ pageTarget: 2 })}
                  className="font-medium underline underline-offset-2"
                >
                  switch to 2 pages
                </button>
                .
              </div>
            </div>
          ) : null}
        </div>
      </section>

      {/* Accent Color */}
      <section className="pt-6 border-t border-line">
        <h3 className="text-sm font-semibold text-ink mb-3">Accent tone</h3>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
          {ACCENT_SWATCHES.map((swatch) => {
            const active = design.accentColor === swatch.id;
            return (
              <button
                key={swatch.id}
                type="button"
                aria-pressed={active}
                onClick={() => update({ accentColor: swatch.id })}
                className={`flex min-h-10 items-center gap-2.5 rounded-lg border px-3 py-2 text-left text-xs font-medium rc-transition ${
                  active
                    ? 'border-sage bg-sage-soft text-ink'
                    : 'border-line bg-surface text-ink-secondary hover:border-line-strong hover:text-ink'
                }`}
              >
                <span className={`h-4 w-4 shrink-0 rounded-full ${swatch.swatchClass}`} aria-hidden="true" />
                <span className="truncate">{swatch.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Section ordering */}
      <section className="pt-6 border-t border-line">
        <h3 className="text-sm font-semibold text-ink">Section order & visibility</h3>
        <p className="mt-1 text-xs text-ink-muted mb-3">
          Move sections up or down to change where they appear on your resume. Empty sections are never printed.
        </p>
        <div className="divide-y divide-line border-y border-line">
          {sections.map((section, idx) => {
            const filled = isSectionFilled(resume, section.key);
            return (
              <div key={section.key} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <span className={`text-sm ${section.enabled ? 'text-ink' : 'text-ink-muted line-through'}`}>
                    {section.label}
                  </span>
                  <span className="ml-2 text-xs text-ink-muted">
                    {filled ? 'Has content' : 'Empty'}
                  </span>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveSection(section.key, 'up')}
                    aria-label={`Move ${section.label} up`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-30 rc-transition"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === sections.length - 1}
                    onClick={() => onMoveSection(section.key, 'down')}
                    aria-label={`Move ${section.label} down`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-30 rc-transition"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleSection(section.key)}
                    aria-label={section.enabled ? `Hide ${section.label}` : `Show ${section.label}`}
                    className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink rc-transition"
                  >
                    {section.enabled ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
