import { useEffect, useMemo, useState } from 'react';
import { AlertCircle, Check, Copy, Printer, X } from 'lucide-react';
import type { MarginChoice, ResumeData } from '../../types/resume';
import { resumeToPlainText } from '../../utils/exportText';
import { hasResumeContent } from '../../utils/resumeDefaults';
import { ResumeDocument } from '../templates/ResumeDocument';
import type { FitReport } from '../templates/ResumeDocument';
import { ScaledResumePreview } from '../templates/ScaledResumePreview';

const MARGIN_MM: Record<MarginChoice, string> = {
  narrow: '10mm',
  standard: '14mm',
  wide: '18mm',
};

interface ExportModalProps {
  open: boolean;
  resume: ResumeData;
  fitReport?: FitReport;
  onSwitchToTwoPages?: () => void;
  onClose: () => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

export function ExportModal({
  open,
  resume,
  fitReport,
  onSwitchToTwoPages,
  onClose,
  onNotify,
}: ExportModalProps) {
  const [viewMode, setViewMode] = useState<'sheet' | 'text'>('sheet');
  const [copied, setCopied] = useState(false);

  const plainText = useMemo(() => resumeToPlainText(resume), [resume]);
  const empty = !hasResumeContent(resume);
  const wordCount = plainText.split(/\s+/).filter(Boolean).length;
  const estPages = fitReport?.estimatedPages ?? Math.max(1, Math.ceil(wordCount / 520));
  const marginLabel = MARGIN_MM[resume.design.pageMargin] ?? '14mm';

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handlePrint = () => {
    const previousTitle = document.title;
    const safeName = resume.personal.fullName
      .trim()
      .replace(/[\\/:*?"<>|]+/g, '')
      .slice(0, 60);
    document.title = safeName ? `${safeName} — Resume` : 'ResumeCraft — Resume';

    const restore = () => {
      document.title = previousTitle;
      window.removeEventListener('afterprint', restore);
    };
    window.addEventListener('afterprint', restore);
    window.print();
    window.setTimeout(restore, 1500);
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(plainText);
      setCopied(true);
      onNotify('success', 'Resume text copied to clipboard.');
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      onNotify('error', 'Clipboard access was blocked. Switch to Plain text view and copy manually.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col bg-canvas"
      role="dialog"
      aria-modal="true"
      aria-labelledby="export-modal-title"
    >
      <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-line bg-surface px-5 sm:px-8">
        <div className="min-w-0">
          <h2 id="export-modal-title" className="text-base font-semibold text-ink truncate">
            Preview &amp; Export
          </h2>
          <p className="text-xs text-ink-muted tabular-nums">
            A4 ({marginLabel} margins) · {wordCount} words · {estPages} {estPages === 1 ? 'page' : 'pages'}
          </p>
        </div>

        <div className="hidden sm:inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1">
          <button
            type="button"
            aria-pressed={viewMode === 'sheet'}
            onClick={() => setViewMode('sheet')}
            className={`min-h-8 rounded-md px-3 py-1 text-xs font-medium rc-transition whitespace-nowrap ${
              viewMode === 'sheet' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Formatted sheet
          </button>
          <button
            type="button"
            aria-pressed={viewMode === 'text'}
            onClick={() => setViewMode('text')}
            className={`min-h-8 rounded-md px-3 py-1 text-xs font-medium rc-transition whitespace-nowrap ${
              viewMode === 'text' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            Plain text
          </button>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            disabled={empty}
            onClick={() => void handleCopy()}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-45 rc-transition whitespace-nowrap"
          >
            {copied ? <Check className="h-4 w-4 text-sage" /> : <Copy className="h-4 w-4" />}
            <span className="hidden sm:inline">{copied ? 'Copied' : 'Copy text'}</span>
          </button>
          <button
            type="button"
            disabled={empty}
            onClick={handlePrint}
            className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover disabled:opacity-45 rc-transition whitespace-nowrap"
          >
            <Printer className="h-4 w-4" />
            Download PDF
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close export preview"
            className="flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink-muted hover:bg-surface-subtle hover:text-ink rc-transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8 sm:py-8">
        <div className="mx-auto max-w-[840px]">
          <p className="mb-4 text-xs text-ink-muted text-center">
            In the print dialog, choose <span className="font-medium text-ink">A4</span> paper, <span className="font-medium text-ink">Save as PDF</span>, disable <span className="font-medium text-ink">Headers and footers</span>, and keep margins on <span className="font-medium text-ink">Default</span> ({marginLabel} whitespace is applied on every page)
            {resume.design.template === 'modern' ? (
              <>
                . Enable <span className="font-medium text-ink">Background graphics</span> for the sidebar tint
              </>
            ) : null}
            .
          </p>

          {resume.design.pageTarget === 1 && fitReport?.overflowsSinglePage ? (
            <div className="mb-4 border border-status-warn/30 bg-status-warn-bg px-4 py-2.5 text-xs text-status-warn flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0" />
                Exceeds 1 A4 page at a readable font size ({fitReport.estimatedPages} pages).
              </span>
              {onSwitchToTwoPages ? (
                <button
                  type="button"
                  onClick={onSwitchToTwoPages}
                  className="font-medium underline underline-offset-2 whitespace-nowrap"
                >
                  Use 2 pages
                </button>
              ) : null}
            </div>
          ) : null}

          <div className="sm:hidden mb-4 flex justify-center">
            <div className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1">
              <button
                type="button"
                aria-pressed={viewMode === 'sheet'}
                onClick={() => setViewMode('sheet')}
                className={`min-h-8 rounded-md px-3 py-1 text-xs font-medium rc-transition ${
                  viewMode === 'sheet' ? 'bg-surface text-ink' : 'text-ink-muted'
                }`}
              >
                Formatted sheet
              </button>
              <button
                type="button"
                aria-pressed={viewMode === 'text'}
                onClick={() => setViewMode('text')}
                className={`min-h-8 rounded-md px-3 py-1 text-xs font-medium rc-transition ${
                  viewMode === 'text' ? 'bg-surface text-ink' : 'text-ink-muted'
                }`}
              >
                Plain text
              </button>
            </div>
          </div>

          {viewMode === 'sheet' ? (
            <div className="mx-auto max-w-[794px]">
              <ScaledResumePreview maxScale={1} showPageGuides>
                <ResumeDocument resume={resume} forcedFitTier={fitReport?.fitTier} />
              </ScaledResumePreview>
            </div>
          ) : (
            <pre className="whitespace-pre-wrap rounded-xl border border-line bg-surface p-6 font-mono text-xs leading-relaxed text-ink">
              {plainText || 'Your resume is currently empty.'}
            </pre>
          )}
        </div>
      </div>
    </div>
  );
}
