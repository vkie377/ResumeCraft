import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  FileText,
  Loader2,
  Upload,
  Wand2,
} from 'lucide-react';
import type { ResumeData } from '../../types/resume';
import { parseResumeWithAi } from '../../utils/apiClient';
import {
  MAX_UPLOAD_BYTES,
  extractResumeFile,
  formatBytes,
} from '../../utils/fileExtractor';
import type { ExtractionResult } from '../../utils/fileExtractor';
import { getAllSkills, hasResumeContent } from '../../utils/resumeDefaults';
import {
  mergeImportedResume,
  normalizeAiParsedResume,
  parseResumeHeuristic,
} from '../../utils/resumeParser';
import type { ParsedResumeDraft } from '../../utils/resumeParser';
import { Field, INPUT_CLASS, TEXTAREA_CLASS } from './forms/FormControls';

interface ImportFlowProps {
  currentResume: ResumeData;
  onApplyImported: (nextResume: ResumeData, message: string) => void;
  onCancelToEditor: () => void;
  initialRawText?: string;
}

export function ImportFlow({
  currentResume,
  onApplyImported,
  onCancelToEditor,
  initialRawText = '',
}: ImportFlowProps) {
  const [sourceTab, setSourceTab] = useState<'upload' | 'paste'>(initialRawText ? 'paste' : 'upload');
  const [rawText, setRawText] = useState(initialRawText);
  const [extraction, setExtraction] = useState<ExtractionResult | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isExtracting, setIsExtracting] = useState(false);
  const [isAiParsing, setIsAiParsing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<ParsedResumeDraft | null>(null);
  const [applyMode, setApplyMode] = useState<'replace' | 'merge'>(
    hasResumeContent(currentResume) ? 'merge' : 'replace',
  );
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const existingHasContent = hasResumeContent(currentResume);

  const processFile = async (file: File) => {
    setError(null);
    setExtraction(null);
    setDraft(null);
    setIsExtracting(true);
    try {
      const result = await extractResumeFile(file);
      setExtraction(result);
      setRawText(result.text);
      if (result.text.trim().length >= 20) {
        setDraft(parseResumeHeuristic(result.text));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to extract text from this file.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleParsePasted = () => {
    setError(null);
    const trimmed = rawText.trim();
    if (trimmed.length < 20) {
      setError('Paste at least a few lines (20+ characters) of resume text to extract fields.');
      return;
    }
    if (trimmed.length > 50000) {
      setError('Text exceeds the 50,000 character limit. Trim unrelated content and try again.');
      return;
    }
    setDraft(parseResumeHeuristic(trimmed));
  };

  const handleRefineWithAi = async () => {
    setError(null);
    const trimmed = rawText.trim();
    if (trimmed.length < 20) {
      setError('Provide at least 20 characters of extracted or pasted text before calling AI.');
      return;
    }
    setIsAiParsing(true);
    try {
      const payload = await parseResumeWithAi(trimmed);
      setDraft(normalizeAiParsedResume(payload));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'AI parsing failed. You can still edit the extracted draft below.');
    } finally {
      setIsAiParsing(false);
    }
  };

  const updateDraftPersonal = (field: keyof ResumeData['personal'], value: string) => {
    setDraft((prev) =>
      prev
        ? {
            ...prev,
            resume: {
              ...prev.resume,
              personal: { ...prev.resume.personal, [field]: value },
            },
          }
        : prev,
    );
  };

  const handleConfirmApply = () => {
    if (!draft) return;
    const preservedDesign = currentResume.design;
    if (applyMode === 'merge' && existingHasContent) {
      const merged = mergeImportedResume(currentResume, draft.resume);
      onApplyImported({ ...merged, design: preservedDesign }, 'Imported entries merged into your resume.');
    } else {
      onApplyImported(
        { ...draft.resume, design: preservedDesign },
        'Imported resume loaded. Review each section in the editor.',
      );
    }
  };

  if (draft) {
    const skillCount = getAllSkills(draft.resume.skills).length;
    const optionalCounts = [
      draft.resume.certifications.length > 0 ? `${draft.resume.certifications.length} certifications` : null,
      draft.resume.awards.length > 0 ? `${draft.resume.awards.length} awards` : null,
      draft.resume.publications.length > 0 ? `${draft.resume.publications.length} publications` : null,
      draft.resume.volunteering.length > 0 ? `${draft.resume.volunteering.length} volunteer` : null,
      draft.resume.extracurricular.length > 0 ? `${draft.resume.extracurricular.length} activities` : null,
      draft.resume.languages.length > 0 ? `${draft.resume.languages.length} languages` : null,
      draft.resume.coursework.length > 0 ? `${draft.resume.coursework.length} courses` : null,
    ].filter(Boolean);

    return (
      <div className="mx-auto max-w-4xl space-y-7">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-line pb-5">
          <div>
            <button
              type="button"
              onClick={() => setDraft(null)}
              className="mb-2 inline-flex items-center gap-1.5 text-xs font-medium text-ink-muted hover:text-ink rc-transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to upload or paste
            </button>
            <h1 className="font-display text-2xl sm:text-3xl font-normal tracking-tight text-ink">
              Review extracted details
            </h1>
            <p className="mt-1 text-sm text-ink-secondary">
              Parsed with {draft.method === 'ai' ? 'Gemini AI' : 'local section detection'}. Verify names, dates, links, and facts before loading the editor.
            </p>
          </div>
          <button
            type="button"
            disabled={isAiParsing}
            onClick={handleRefineWithAi}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-55 rc-transition whitespace-nowrap"
          >
            {isAiParsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4 text-sage" />}
            {isAiParsing ? 'Organizing with AI…' : 'Refine structure with AI'}
          </button>
        </div>

        {error ? (
          <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-[#e3c0c0] bg-status-err-bg px-4 py-3 text-sm text-status-err">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        ) : null}

        {extraction?.warnings.map((warning) => (
          <div key={warning} className="rounded-lg border border-[#e5d2b2] bg-status-warn-bg px-4 py-3 text-sm text-status-warn">
            {warning}
          </div>
        ))}

        {draft.unmappedNotes.length > 0 ? (
          <div className="rounded-lg border border-line bg-surface-subtle px-4 py-3.5 text-sm text-ink-secondary">
            <p className="font-medium text-ink">Notes to double-check</p>
            <ul className="mt-1.5 list-disc pl-5 space-y-1 text-xs leading-relaxed">
              {draft.unmappedNotes.map((note, idx) => (
                <li key={`note-${idx}`}>{note}</li>
              ))}
            </ul>
          </div>
        ) : null}

        {/* Editable Personal Info quick review */}
        <section>
          <h2 className="text-sm font-semibold text-ink mb-4">Personal information</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field id="imp-name" label="Full name">
              <input id="imp-name" value={draft.resume.personal.fullName} onChange={(e) => updateDraftPersonal('fullName', e.target.value)} className={INPUT_CLASS} />
            </Field>
            <Field id="imp-title" label="Title">
              <input id="imp-title" value={draft.resume.personal.title} onChange={(e) => updateDraftPersonal('title', e.target.value)} className={INPUT_CLASS} />
            </Field>
            <Field id="imp-email" label="Email">
              <input id="imp-email" value={draft.resume.personal.email} onChange={(e) => updateDraftPersonal('email', e.target.value)} className={INPUT_CLASS} />
            </Field>
            <Field id="imp-phone" label="Phone">
              <input id="imp-phone" value={draft.resume.personal.phone} onChange={(e) => updateDraftPersonal('phone', e.target.value)} className={INPUT_CLASS} />
            </Field>
            <Field id="imp-loc" label="Location">
              <input id="imp-loc" value={draft.resume.personal.location} onChange={(e) => updateDraftPersonal('location', e.target.value)} className={INPUT_CLASS} />
            </Field>
            <Field id="imp-li" label="LinkedIn">
              <input id="imp-li" value={draft.resume.personal.linkedin} onChange={(e) => updateDraftPersonal('linkedin', e.target.value)} className={INPUT_CLASS} />
            </Field>
            <Field id="imp-gh" label="GitHub">
              <input id="imp-gh" value={draft.resume.personal.github} onChange={(e) => updateDraftPersonal('github', e.target.value)} className={INPUT_CLASS} />
            </Field>
            <Field id="imp-web" label="Portfolio">
              <input id="imp-web" value={draft.resume.personal.portfolio} onChange={(e) => updateDraftPersonal('portfolio', e.target.value)} className={INPUT_CLASS} />
            </Field>
          </div>
          <Field id="imp-sum" label="Summary" className="mt-4">
            <textarea id="imp-sum" rows={3} value={draft.resume.personal.summary} onChange={(e) => updateDraftPersonal('summary', e.target.value)} className={TEXTAREA_CLASS} />
          </Field>
        </section>

        {/* Detected sections summary */}
        <section className="border-t border-line pt-6">
          <h2 className="text-sm font-semibold text-ink mb-3">Detected sections</h2>
          <div className="divide-y divide-line border-y border-line text-sm">
            <div className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <span className="font-medium text-ink">Experience</span>
              <span className="text-ink-secondary tabular-nums">
                {draft.resume.experience.length === 0
                  ? 'None detected'
                  : `${draft.resume.experience.length} ${draft.resume.experience.length === 1 ? 'entry' : 'entries'} — ${draft.resume.experience
                      .map((e) => e.jobTitle || e.company || 'Untitled')
                      .slice(0, 3)
                      .join(', ')}`}
              </span>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <span className="font-medium text-ink">Education</span>
              <span className="text-ink-secondary tabular-nums">
                {draft.resume.education.length === 0
                  ? 'None detected'
                  : `${draft.resume.education.length} ${draft.resume.education.length === 1 ? 'entry' : 'entries'} — ${draft.resume.education
                      .map((e) => e.institution || e.degree || 'Untitled')
                      .slice(0, 2)
                      .join(', ')}`}
              </span>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <span className="font-medium text-ink">Projects</span>
              <span className="text-ink-secondary tabular-nums">
                {draft.resume.projects.length === 0
                  ? 'None detected'
                  : `${draft.resume.projects.length} ${draft.resume.projects.length === 1 ? 'project' : 'projects'} — ${draft.resume.projects
                      .map((p) => p.name || 'Untitled')
                      .slice(0, 3)
                      .join(', ')}`}
              </span>
            </div>
            <div className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
              <span className="font-medium text-ink">Skills</span>
              <span className="text-ink-secondary tabular-nums">
                {skillCount === 0
                  ? 'None detected'
                  : `${skillCount} skills (${getAllSkills(draft.resume.skills).slice(0, 8).join(', ')}${skillCount > 8 ? '…' : ''})`}
              </span>
            </div>
            {optionalCounts.length > 0 ? (
              <div className="py-3 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <span className="font-medium text-ink">Additional sections</span>
                <span className="text-ink-secondary">{optionalCounts.join(' · ')}</span>
              </div>
            ) : null}
          </div>
          <p className="mt-2.5 text-xs text-ink-muted">
            You can edit every individual role, bullet, degree, date, and optional section inside the editor once loaded.
          </p>
        </section>

        {/* Raw extracted text inspection */}
        <details className="border-t border-line pt-4">
          <summary className="cursor-pointer text-xs font-medium text-ink-secondary hover:text-ink">
            Inspect raw extracted text ({rawText.length.toLocaleString()} characters)
          </summary>
          <textarea
            rows={8}
            value={rawText}
            onChange={(e) => setRawText(e.target.value)}
            aria-label="Raw extracted resume text"
            className={`${TEXTAREA_CLASS} mt-3 font-mono text-xs`}
          />
          <button
            type="button"
            onClick={handleParsePasted}
            className="mt-2 text-xs font-medium text-sage hover:underline underline-offset-4"
          >
            Re-run local parser on edited text
          </button>
        </details>

        {/* Apply controls */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-line pt-6">
          {existingHasContent ? (
            <div className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1">
              <button
                type="button"
                aria-pressed={applyMode === 'merge'}
                onClick={() => setApplyMode('merge')}
                className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
                  applyMode === 'merge' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Merge with current draft
              </button>
              <button
                type="button"
                aria-pressed={applyMode === 'replace'}
                onClick={() => setApplyMode('replace')}
                className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
                  applyMode === 'replace' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                Replace current draft
              </button>
            </div>
          ) : (
            <span className="text-xs text-ink-muted">Your draft is currently empty.</span>
          )}

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onCancelToEditor}
              className="min-h-10 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle rc-transition whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleConfirmApply}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sage px-5 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition whitespace-nowrap"
            >
              <Check className="h-4 w-4" />
              Open in Editor
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-7">
      <div className="border-b border-line pb-5">
        <h1 className="font-display text-2xl sm:text-3xl font-normal tracking-tight text-ink">
          Import Existing Resume
        </h1>
        <p className="mt-1.5 text-sm leading-relaxed text-ink-secondary">
          Upload a PDF or Word (.docx) file, or paste plain text. Files are extracted directly inside your browser and are never stored on a server. You will review everything before it loads into the editor.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Import method"
        className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={sourceTab === 'upload'}
          onClick={() => {
            setSourceTab('upload');
            setError(null);
          }}
          className={`inline-flex min-h-9 items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium rc-transition whitespace-nowrap ${
            sourceTab === 'upload' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
          }`}
        >
          <Upload className="h-4 w-4" />
          Upload PDF / DOCX
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={sourceTab === 'paste'}
          onClick={() => {
            setSourceTab('paste');
            setError(null);
          }}
          className={`inline-flex min-h-9 items-center gap-2 rounded-md px-4 py-1.5 text-sm font-medium rc-transition whitespace-nowrap ${
            sourceTab === 'paste' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
          }`}
        >
          <FileText className="h-4 w-4" />
          Paste text
        </button>
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-[#e3c0c0] bg-status-err-bg px-4 py-3 text-sm text-status-err">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      {extraction?.warnings.map((warning) => (
        <div key={warning} className="rounded-lg border border-[#e5d2b2] bg-status-warn-bg px-4 py-3 text-sm text-status-warn">
          <p>{warning}</p>
          <button
            type="button"
            onClick={() => setSourceTab('paste')}
            className="mt-2 text-xs font-medium underline underline-offset-4"
          >
            Switch to paste text
          </button>
        </div>
      ))}

      {sourceTab === 'upload' ? (
        <div>
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setIsDragging(false);
              const file = e.dataTransfer.files?.[0];
              if (file) void processFile(file);
            }}
            className={`rounded-xl border border-dashed px-8 py-14 text-center rc-transition ${
              isDragging
                ? 'border-sage bg-sage-soft'
                : 'border-line-strong bg-surface hover:border-sage/70'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              className="sr-only"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void processFile(file);
                e.target.value = '';
              }}
            />

            {isExtracting ? (
              <div className="flex flex-col items-center">
                <Loader2 className="h-6 w-6 animate-spin text-sage" />
                <p className="mt-3 text-sm font-medium text-ink">Extracting text locally…</p>
              </div>
            ) : (
              <>
                <Upload className="mx-auto h-6 w-6 text-ink-muted" />
                <p className="mt-3 text-base font-medium text-ink">
                  Drop your PDF or DOCX here
                </p>
                <p className="mt-1 text-xs text-ink-muted">
                  Maximum file size {formatBytes(MAX_UPLOAD_BYTES)} · Text-based PDF (.pdf) or Word (.docx)
                </p>
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-6 inline-flex min-h-10 items-center rounded-lg bg-sage px-5 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition"
                >
                  Choose file
                </button>
              </>
            )}
          </div>

          {extraction ? (
            <p className="mt-3 text-xs text-ink-muted tabular-nums">
              Last file: {extraction.fileName} ({formatBytes(extraction.fileSizeBytes)}
              {extraction.pageCount ? ` · ${extraction.pageCount} ${extraction.pageCount === 1 ? 'page' : 'pages'}` : ''}
              {' · '}
              {extraction.wordCount} words extracted)
            </p>
          ) : null}

          <p className="mt-4 text-xs leading-relaxed text-ink-muted">
            Note: Legacy <code className="font-mono">.doc</code> files and scanned image-only PDFs are not supported yet (OCR is not included). For scanned resumes, copy and paste the text using the Paste text tab.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          <Field
            id="import-raw-text"
            label="Paste your resume text"
            hint={`${rawText.length.toLocaleString()} / 50,000`}
          >
            <textarea
              id="import-raw-text"
              rows={14}
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              placeholder="Paste the full text of your existing resume or rough career notes here…"
              className={TEXTAREA_CLASS}
            />
          </Field>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleParsePasted}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sage px-5 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition whitespace-nowrap"
            >
              Extract & review fields
              <ArrowRight className="h-4 w-4" />
            </button>

            <button
              type="button"
              disabled={isAiParsing || rawText.trim().length < 20}
              onClick={handleRefineWithAi}
              className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-50 rc-transition whitespace-nowrap"
            >
              {isAiParsing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4 text-sage" />}
              {isAiParsing ? 'Organizing with AI…' : 'Structure directly with AI'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
