import type { ReactNode } from 'react';
import { ArrowDown, ArrowUp, Eye, EyeOff, Trash2 } from 'lucide-react';

export const INPUT_CLASS =
  'w-full min-h-10 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm text-ink placeholder:text-ink-muted/70 hover:border-line-strong focus:border-sage focus:outline-none rc-transition';

export const TEXTAREA_CLASS =
  'w-full rounded-lg border border-line bg-surface px-3.5 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 hover:border-line-strong focus:border-sage focus:outline-none rc-transition resize-y';

interface FieldProps {
  id: string;
  label: string;
  hint?: string;
  error?: string | null;
  required?: boolean;
  children: ReactNode;
  className?: string;
}

export function Field({ id, label, hint, error, required, children, className = '' }: FieldProps) {
  return (
    <div className={className}>
      <div className="mb-1.5 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-xs font-medium text-ink-secondary">
          {label}
          {required ? <span className="ml-0.5 text-status-err" aria-hidden="true">*</span> : null}
        </label>
        {hint ? <span className="text-[11px] text-ink-muted">{hint}</span> : null}
      </div>
      {children}
      {error ? (
        <p role="alert" className="mt-1 text-xs text-status-err">
          {error}
        </p>
      ) : null}
    </div>
  );
}

interface SectionHeaderProps {
  title: string;
  description: string;
  enabled?: boolean;
  onToggleEnabled?: () => void;
  onClearSection?: () => void;
  hasItems?: boolean;
}

export function SectionHeader({
  title,
  description,
  enabled = true,
  onToggleEnabled,
  onClearSection,
  hasItems = false,
}: SectionHeaderProps) {
  return (
    <div className="pb-6 border-b border-line flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
      <div>
        <h2 className="font-display text-2xl font-normal tracking-tight text-ink">{title}</h2>
        <p className="mt-1 text-sm text-ink-secondary">{description}</p>
        {!enabled ? (
          <p className="mt-2 text-xs font-medium text-status-warn">
            Hidden from preview and export — your saved entries are preserved.
          </p>
        ) : null}
      </div>
      {(onToggleEnabled || (onClearSection && hasItems)) ? (
        <div className="flex items-center gap-2 shrink-0">
          {onToggleEnabled ? (
            <button
              type="button"
              onClick={onToggleEnabled}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink rc-transition whitespace-nowrap"
            >
              {enabled ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {enabled ? 'Hide section' : 'Show section'}
            </button>
          ) : null}
          {onClearSection && hasItems ? (
            <button
              type="button"
              onClick={onClearSection}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-status-err hover:bg-status-err-bg rc-transition whitespace-nowrap"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Remove all
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

interface EntryToolbarProps {
  label: string;
  index: number;
  total: number;
  onMoveUp: () => void;
  onMoveDown: () => void;
  onDelete: () => void;
}

export function EntryToolbar({
  label,
  index,
  total,
  onMoveUp,
  onMoveDown,
  onDelete,
}: EntryToolbarProps) {
  return (
    <div className="mb-4 flex items-center justify-between gap-3">
      <h3 className="text-sm font-semibold text-ink truncate">
        <span className="font-mono text-xs font-normal tabular-nums text-ink-muted mr-2">
          {String(index + 1).padStart(2, '0')}.
        </span>
        {label}
      </h3>
      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={onMoveUp}
          disabled={index === 0}
          aria-label={`Move ${label} up`}
          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent rc-transition"
        >
          <ArrowUp className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onMoveDown}
          disabled={index === total - 1}
          aria-label={`Move ${label} down`}
          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-surface-subtle hover:text-ink disabled:opacity-35 disabled:hover:bg-transparent rc-transition"
        >
          <ArrowDown className="h-3.5 w-3.5" />
        </button>
        <button
          type="button"
          onClick={onDelete}
          aria-label={`Delete ${label}`}
          className="flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-status-err-bg hover:text-status-err rc-transition"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}

export function moveArrayItem<T>(list: T[], from: number, to: number): T[] {
  if (to < 0 || to >= list.length || from === to) return list;
  const copy = [...list];
  const [moved] = copy.splice(from, 1);
  copy.splice(to, 0, moved);
  return copy;
}
