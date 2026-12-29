import { Check, Copy, FileText, Loader2, LogOut, Pencil, Plus, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { SavedResumeSummary } from '../../types/resume';
import { TEMPLATE_META } from '../../utils/resumeDefaults';

interface MyResumesModalProps {
  open: boolean;
  userEmail: string;
  emailVerified: boolean;
  resumes: SavedResumeSummary[];
  activeResumeId: string | null;
  loading: boolean;
  syncError: string | null;
  onClose: () => void;
  onVerifyClick: () => void;
  onSelect: (id: string) => void;
  onCreateNew: () => void;
  onRename: (id: string, title: string) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onDelete: (id: string) => void;
  onSignOut: () => void;
}

function formatDate(ms: number): string {
  try {
    return new Date(ms).toLocaleDateString(undefined, {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  } catch {
    return '';
  }
}

export function MyResumesModal({
  open,
  userEmail,
  emailVerified,
  resumes,
  activeResumeId,
  loading,
  syncError,
  onClose,
  onVerifyClick,
  onSelect,
  onCreateNew,
  onRename,
  onDuplicate,
  onDelete,
  onSignOut,
}: MyResumesModalProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) {
      setEditingId(null);
      return;
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const startRename = (item: SavedResumeSummary) => {
    setEditingId(item.id);
    setDraftTitle(item.title);
  };

  const commitRename = async (id: string) => {
    setBusyId(id);
    try {
      await onRename(id, draftTitle);
      setEditingId(null);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="my-resumes-title"
    >
      <div className="w-full max-w-xl border border-line bg-surface flex flex-col max-h-[85vh]">
        <div className="flex items-start justify-between gap-4 border-b border-line px-6 py-5">
          <div className="min-w-0">
            <h2 id="my-resumes-title" className="font-display text-2xl font-normal text-ink tracking-tight">
              My resumes
            </h2>
            <p className="mt-1 text-xs text-ink-muted truncate">
              Signed in as {userEmail}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 shrink-0 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-subtle rc-transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-4">
          {!emailVerified ? (
            <div className="border border-status-warn/30 bg-status-warn-bg px-4 py-3 text-sm text-status-warn flex flex-wrap items-center justify-between gap-3">
              <span>Verify your email address to save and sync multiple resumes.</span>
              <button
                type="button"
                onClick={onVerifyClick}
                className="text-xs font-medium underline underline-offset-2 whitespace-nowrap"
              >
                Verify now
              </button>
            </div>
          ) : null}

          {syncError ? (
            <div className="border border-status-err/30 bg-status-err-bg px-4 py-3 text-sm text-status-err">
              {syncError}
            </div>
          ) : null}

          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-ink-muted tabular-nums">
              {resumes.length} {resumes.length === 1 ? 'resume' : 'resumes'} saved
            </span>
            <button
              type="button"
              onClick={onCreateNew}
              disabled={!emailVerified}
              className="h-9 px-3.5 bg-sage text-white text-sm font-medium hover:bg-sage-hover disabled:opacity-50 rc-transition inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Plus className="h-4 w-4" />
              <span>New resume</span>
            </button>
          </div>

          {loading ? (
            <div className="py-10 flex items-center justify-center gap-2 text-sm text-ink-muted">
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Loading saved resumes…</span>
            </div>
          ) : resumes.length === 0 ? (
            <div className="border border-dashed border-line-strong bg-canvas px-6 py-10 text-center">
              <FileText className="h-5 w-5 text-ink-muted mx-auto mb-2" />
              <p className="text-sm font-medium text-ink">No saved resumes yet</p>
              <p className="mt-1 text-xs text-ink-muted">
                {emailVerified
                  ? 'Create a new resume or keep editing — changes sync automatically.'
                  : 'Verify your email first to save resumes to your account.'}
              </p>
            </div>
          ) : (
            <ul className="divide-y divide-line border border-line">
              {resumes.map((item) => {
                const isActive = item.id === activeResumeId;
                const templateName =
                  TEMPLATE_META.find((t) => t.id === item.template)?.name ?? item.template;
                const isEditing = editingId === item.id;

                return (
                  <li
                    key={item.id}
                    className={`px-4 py-3.5 flex items-center justify-between gap-3 ${
                      isActive ? 'bg-sage-soft/50' : 'bg-surface'
                    }`}
                  >
                    <div className="min-w-0 flex-1">
                      {isEditing ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={draftTitle}
                            onChange={(e) => setDraftTitle(e.target.value)}
                            maxLength={160}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void commitRename(item.id);
                              if (e.key === 'Escape') setEditingId(null);
                            }}
                            autoFocus
                            className="h-8 flex-1 min-w-0 border border-line-strong bg-surface px-2.5 text-sm text-ink focus:border-sage focus:outline-none"
                          />
                          <button
                            type="button"
                            disabled={busyId === item.id}
                            onClick={() => void commitRename(item.id)}
                            aria-label="Save title"
                            className="h-8 w-8 flex items-center justify-center bg-sage text-white hover:bg-sage-hover disabled:opacity-60"
                          >
                            <Check className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSelect(item.id)}
                          className="text-left block w-full min-w-0 group"
                        >
                          <div className="text-sm font-medium text-ink group-hover:text-sage truncate">
                            {item.title}
                            {isActive ? (
                              <span className="ml-2 text-xs font-normal text-sage">· Active</span>
                            ) : null}
                          </div>
                          <div className="mt-0.5 text-xs text-ink-muted tabular-nums">
                            {templateName} · Updated {formatDate(item.updatedAtMs)}
                          </div>
                        </button>
                      )}
                    </div>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => startRename(item)}
                        disabled={!emailVerified || busyId === item.id}
                        aria-label="Rename resume"
                        title="Rename"
                        className="h-8 w-8 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-subtle disabled:opacity-40 rc-transition"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void onDuplicate(item.id)}
                        disabled={!emailVerified || busyId === item.id}
                        aria-label="Duplicate resume"
                        title="Duplicate"
                        className="h-8 w-8 flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-subtle disabled:opacity-40 rc-transition"
                      >
                        <Copy className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDelete(item.id)}
                        disabled={!emailVerified || busyId === item.id}
                        aria-label="Delete resume"
                        title="Delete"
                        className="h-8 w-8 flex items-center justify-center text-ink-muted hover:text-status-err hover:bg-status-err-bg disabled:opacity-40 rc-transition"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-line px-6 py-4">
          <button
            type="button"
            onClick={onSignOut}
            className="text-sm text-ink-muted hover:text-ink inline-flex items-center gap-1.5 rc-transition"
          >
            <LogOut className="h-4 w-4" />
            <span>Sign out</span>
          </button>
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-4 border border-line-strong bg-surface text-sm font-medium text-ink hover:bg-surface-subtle rc-transition"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}
