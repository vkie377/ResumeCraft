import { useEffect, useState } from 'react';
import { AlertCircle, Check, Copy, Loader2, Plus, Wand2, X } from 'lucide-react';
import type {
  AiAnalyzeResult,
  AiBulletResult,
  AiSummaryResult,
  ResumeData,
  SkillCategory,
} from '../../types/resume';
import {
  analyzeResumeWithAi,
  checkServerHealth,
  improveSummaryWithAi,
  rewriteBulletWithAi,
} from '../../utils/apiClient';
import { resumeToPlainText } from '../../utils/exportText';
import { getAllSkills } from '../../utils/resumeDefaults';
import type { BulletRewriteTarget } from './forms/ExperienceForm';
import { INPUT_CLASS, TEXTAREA_CLASS } from './forms/FormControls';

export type AiPanelMode = 'summary' | 'bullet' | 'review' | 'organize';

interface AiAssistantPanelProps {
  resume: ResumeData;
  jobDescription: string;
  initialMode: AiPanelMode;
  bulletTarget: BulletRewriteTarget | null;
  onApplySummary: (nextSummary: string) => void;
  onApplyBullet: (target: BulletRewriteTarget, nextText: string) => void;
  onAddSkill: (skill: string, category: SkillCategory) => void;
  onOpenImportWithText: (rawText: string) => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const VALID_SKILL_CATS: SkillCategory[] = ['technical', 'languages', 'frameworks', 'tools', 'soft'];

export function AiAssistantPanel({
  resume,
  jobDescription,
  initialMode,
  bulletTarget,
  onApplySummary,
  onApplyBullet,
  onAddSkill,
  onOpenImportWithText,
  onNotify,
}: AiAssistantPanelProps) {
  const [mode, setMode] = useState<AiPanelMode>(initialMode);
  const [aiAvailable, setAiAvailable] = useState<boolean | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Summary state
  const [summaryAction, setSummaryAction] = useState<'improve' | 'concise' | 'draft' | 'tailor'>(
    resume.personal.summary.trim() ? 'improve' : 'draft',
  );
  const [summaryResult, setSummaryResult] = useState<AiSummaryResult | null>(null);

  // Bullet state
  const [selectedBulletKey, setSelectedBulletKey] = useState<string>('custom');
  const [customBullet, setCustomBullet] = useState('');
  const [customRoleContext, setCustomRoleContext] = useState('');
  const [bulletAction, setBulletAction] = useState<'strengthen' | 'concise' | 'grammar' | 'verbs' | 'tailor'>('strengthen');
  const [bulletResult, setBulletResult] = useState<AiBulletResult | null>(null);
  const [activeTarget, setActiveTarget] = useState<BulletRewriteTarget | null>(bulletTarget);

  // Skills & gaps state
  const [analyzeResult, setAnalyzeResult] = useState<AiAnalyzeResult | null>(null);

  // Organize notes state
  const [rawNotes, setRawNotes] = useState('');

  useEffect(() => {
    setMode(initialMode);
  }, [initialMode]);

  useEffect(() => {
    if (!bulletTarget) return;
    setActiveTarget(bulletTarget);
    setSelectedBulletKey(`${bulletTarget.experienceId}::${bulletTarget.field}::${bulletTarget.index}`);
    setCustomBullet(bulletTarget.text);
    setCustomRoleContext(bulletTarget.roleContext);
    setBulletResult(null);
    setMode('bullet');
  }, [bulletTarget]);

  useEffect(() => {
    let mounted = true;
    void checkServerHealth().then((h) => {
      if (mounted) setAiAvailable(h.aiAvailable);
    });
    return () => {
      mounted = false;
    };
  }, []);

  const bulletChoices: Array<{ key: string; label: string; target: BulletRewriteTarget }> = [];
  for (const exp of resume.experience) {
    const roleLabel = [exp.jobTitle.trim(), exp.company.trim()].filter(Boolean).join(' — ') || 'Role';
    exp.responsibilities.forEach((text, index) => {
      if (!text.trim()) return;
      bulletChoices.push({
        key: `${exp.id}::responsibilities::${index}`,
        label: `${roleLabel}: ${text.slice(0, 62)}${text.length > 62 ? '…' : ''}`,
        target: { experienceId: exp.id, field: 'responsibilities', index, text, roleContext: roleLabel },
      });
    });
    exp.achievements.forEach((text, index) => {
      if (!text.trim()) return;
      bulletChoices.push({
        key: `${exp.id}::achievements::${index}`,
        label: `${roleLabel} (Achievement): ${text.slice(0, 56)}${text.length > 56 ? '…' : ''}`,
        target: { experienceId: exp.id, field: 'achievements', index, text, roleContext: roleLabel },
      });
    });
  }

  const runSummary = async () => {
    setError(null);
    setSummaryResult(null);
    setLoading(true);
    try {
      const res = await improveSummaryWithAi({
        summary: resume.personal.summary,
        title: resume.personal.title,
        resumeContext: resumeToPlainText(resume),
        jobDescription: summaryAction === 'tailor' ? jobDescription : undefined,
        mode: summaryAction,
      });
      setSummaryResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate summary suggestion.');
    } finally {
      setLoading(false);
    }
  };

  const runBullet = async () => {
    setError(null);
    setBulletResult(null);
    if (customBullet.trim().length < 3) {
      setError('Select or enter a bullet point first.');
      return;
    }
    setLoading(true);
    try {
      const res = await rewriteBulletWithAi({
        bullet: customBullet,
        roleContext: customRoleContext,
        action: bulletAction,
        jobDescription: bulletAction === 'tailor' ? jobDescription : undefined,
      });
      setBulletResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to rewrite bullet point.');
    } finally {
      setLoading(false);
    }
  };

  const runAnalyze = async () => {
    setError(null);
    setAnalyzeResult(null);
    const plain = resumeToPlainText(resume);
    if (plain.length < 20) {
      setError('Add some experience, education, or project details before requesting a review.');
      return;
    }
    setLoading(true);
    try {
      const res = await analyzeResumeWithAi({
        resumeText: plain,
        enabledSections: resume.sections.filter((s) => s.enabled).map((s) => s.label),
      });
      setAnalyzeResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to complete AI review.');
    } finally {
      setLoading(false);
    }
  };

  const existingSkillsLower = new Set(getAllSkills(resume.skills).map((s) => s.toLowerCase()));

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('success', 'Suggestion copied to clipboard.');
    } catch {
      onNotify('error', 'Could not copy automatically. Select and copy the text manually.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <h2 className="font-display text-2xl font-normal tracking-tight text-ink">
          AI Writing Assistant
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Suggestions are grounded strictly in the facts you provide and never replace your text until you approve them.
        </p>
      </div>

      {aiAvailable === false ? (
        <div className="rounded-lg border border-[#e5d2b2] bg-status-warn-bg px-4 py-3 text-xs leading-relaxed text-status-warn">
          AI writing suggestions are not currently configured on this server. All editing, template design, local PDF and DOCX import, ATS checks, keyword matching, and PDF export continue to work normally.
        </div>
      ) : null}

      <div
        role="tablist"
        aria-label="Assistant task"
        className="flex flex-wrap items-center gap-1 rounded-lg bg-surface-muted p-1"
      >
        {(
          [
            ['summary', 'Summary'],
            ['bullet', 'Rewrite bullet'],
            ['review', 'Skills & gaps'],
            ['organize', 'Organize notes'],
          ] as Array<[AiPanelMode, string]>
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={mode === id}
            onClick={() => {
              setMode(id);
              setError(null);
            }}
            className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
              mode === id ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {error ? (
        <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-[#e3c0c0] bg-status-err-bg px-4 py-3 text-sm text-status-err">
          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      ) : null}

      {/* SUMMARY MODE */}
      {mode === 'summary' ? (
        <div className="space-y-4">
          <div>
            <span className="block text-xs font-medium text-ink-secondary mb-2">Goal</span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['improve', 'Improve clarity'],
                  ['concise', 'Make concise'],
                  ['draft', 'Draft from resume'],
                  ['tailor', 'Tailor to job description'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={summaryAction === id}
                  onClick={() => setSummaryAction(id)}
                  className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
                    summaryAction === id
                      ? 'border-sage bg-sage-soft text-ink'
                      : 'border-line bg-surface text-ink-secondary hover:border-line-strong'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
            {summaryAction === 'tailor' && jobDescription.trim().length < 20 ? (
              <p className="mt-2 text-xs text-status-warn">
                No job description is saved yet. Paste one inside the ATS &amp; Match tab first, or choose another goal.
              </p>
            ) : null}
          </div>

          <div className="rounded-lg border border-line bg-surface-subtle/70 p-4">
            <div className="text-xs font-medium text-ink-muted mb-1">Current summary</div>
            <p className="text-sm leading-relaxed text-ink">
              {resume.personal.summary.trim() || 'Empty — choose "Draft from resume" to write one from your entered details.'}
            </p>
          </div>

          <button
            type="button"
            disabled={loading || (summaryAction === 'tailor' && jobDescription.trim().length < 20)}
            onClick={runSummary}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover disabled:opacity-50 rc-transition"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {loading ? 'Generating suggestion…' : 'Generate suggestion'}
          </button>

          {summaryResult ? (
            <div className="space-y-4 border-t border-line pt-5">
              <div className="grid grid-cols-1 gap-3">
                <div className="rounded-lg border border-line bg-surface-subtle p-4">
                  <div className="text-xs font-medium text-ink-muted">Original</div>
                  <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                    {resume.personal.summary.trim() || '(No existing summary)'}
                  </p>
                </div>
                <div className="rounded-lg border border-sage-line bg-sage-soft/60 p-4">
                  <div className="text-xs font-medium text-sage">Suggested revision</div>
                  <p className="mt-1 text-sm leading-relaxed text-ink">
                    {summaryResult.improved}
                  </p>
                </div>
              </div>

              <p className="text-xs leading-relaxed text-ink-secondary">{summaryResult.explanation}</p>
              {summaryResult.changes.length > 0 ? (
                <ul className="list-disc pl-5 text-xs text-ink-muted space-y-1">
                  {summaryResult.changes.map((c, i) => (
                    <li key={`ch-${i}`}>{c}</li>
                  ))}
                </ul>
              ) : null}
              {summaryResult.incompleteInfoNote ? (
                <p className="rounded-md border border-[#e5d2b2] bg-status-warn-bg px-3 py-2 text-xs text-status-warn">
                  Incomplete info: {summaryResult.incompleteInfoNote}
                </p>
              ) : null}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onApplySummary(summaryResult.improved);
                    setSummaryResult(null);
                  }}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition"
                >
                  <Check className="h-4 w-4" />
                  Approve &amp; replace summary
                </button>
                <button
                  type="button"
                  onClick={() => void copyText(summaryResult.improved)}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-3.5 py-2 text-sm font-medium text-ink hover:bg-surface-subtle rc-transition"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy
                </button>
                <button
                  type="button"
                  onClick={() => setSummaryResult(null)}
                  className="inline-flex min-h-10 items-center gap-1 rounded-lg px-3 py-2 text-sm text-ink-muted hover:text-ink rc-transition"
                >
                  <X className="h-4 w-4" />
                  Discard
                </button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* BULLET MODE */}
      {mode === 'bullet' ? (
        <div className="space-y-4">
          {bulletChoices.length > 0 ? (
            <div>
              <label htmlFor="ai-bullet-select" className="block text-xs font-medium text-ink-secondary mb-1.5">
                Choose an experience bullet
              </label>
              <select
                id="ai-bullet-select"
                value={selectedBulletKey}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedBulletKey(val);
                  setBulletResult(null);
                  if (val === 'custom') {
                    setActiveTarget(null);
                  } else {
                    const found = bulletChoices.find((b) => b.key === val);
                    if (found) {
                      setActiveTarget(found.target);
                      setCustomBullet(found.target.text);
                      setCustomRoleContext(found.target.roleContext);
                    }
                  }
                }}
                className={INPUT_CLASS}
              >
                <option value="custom">Custom line (paste below)</option>
                {bulletChoices.map((b) => (
                  <option key={b.key} value={b.key}>
                    {b.label}
                  </option>
                ))}
              </select>
            </div>
          ) : null}

          <div>
            <label htmlFor="ai-bullet-text" className="block text-xs font-medium text-ink-secondary mb-1.5">
              Bullet point text
            </label>
            <textarea
              id="ai-bullet-text"
              rows={3}
              value={customBullet}
              onChange={(e) => setCustomBullet(e.target.value)}
              placeholder="e.g. Helped fix bugs in the billing dashboard and updated API docs"
              className={TEXTAREA_CLASS}
            />
          </div>

          <div>
            <span className="block text-xs font-medium text-ink-secondary mb-2">Improvement focus</span>
            <div className="flex flex-wrap gap-2">
              {(
                [
                  ['strengthen', 'Strengthen'],
                  ['verbs', 'Action verbs'],
                  ['concise', 'Shorten'],
                  ['grammar', 'Grammar & clarity'],
                  ['tailor', 'Match job wording'],
                ] as const
              ).map(([id, label]) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={bulletAction === id}
                  onClick={() => setBulletAction(id)}
                  className={`min-h-9 rounded-lg border px-3 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
                    bulletAction === id
                      ? 'border-sage bg-sage-soft text-ink'
                      : 'border-line bg-surface text-ink-secondary hover:border-line-strong'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={loading || customBullet.trim().length < 3 || (bulletAction === 'tailor' && jobDescription.trim().length < 20)}
            onClick={runBullet}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover disabled:opacity-50 rc-transition"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {loading ? 'Rewriting…' : 'Rewrite bullet'}
          </button>

          {bulletResult ? (
            <div className="space-y-4 border-t border-line pt-5">
              <div className="rounded-lg border border-line bg-surface-subtle p-4">
                <div className="text-xs font-medium text-ink-muted">Original</div>
                <p className="mt-1 text-sm text-ink-secondary">{customBullet}</p>
              </div>

              <div className="rounded-lg border border-sage-line bg-sage-soft/60 p-4">
                <div className="text-xs font-medium text-sage">Primary suggestion</div>
                <p className="mt-1 text-sm text-ink">{bulletResult.improved}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {activeTarget ? (
                    <button
                      type="button"
                      onClick={() => {
                        onApplyBullet(activeTarget, bulletResult.improved);
                        setCustomBullet(bulletResult.improved);
                        setBulletResult(null);
                      }}
                      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sage px-3.5 py-1.5 text-xs font-medium text-white hover:bg-sage-hover rc-transition"
                    >
                      <Check className="h-3.5 w-3.5" />
                      Approve &amp; apply
                    </button>
                  ) : null}
                  <button
                    type="button"
                    onClick={() => void copyText(bulletResult.improved)}
                    className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-surface-subtle rc-transition"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy
                  </button>
                </div>
              </div>

              {bulletResult.alternatives.length > 0 ? (
                <div className="space-y-2">
                  <div className="text-xs font-medium text-ink-secondary">Alternatives</div>
                  {bulletResult.alternatives.map((alt, i) => (
                    <div key={`alt-${i}`} className="flex items-start justify-between gap-3 rounded-lg border border-line bg-surface p-3 text-sm text-ink">
                      <span>{alt}</span>
                      {activeTarget ? (
                        <button
                          type="button"
                          onClick={() => {
                            onApplyBullet(activeTarget, alt);
                            setCustomBullet(alt);
                            setBulletResult(null);
                          }}
                          className="shrink-0 text-xs font-medium text-sage hover:underline underline-offset-4"
                        >
                          Use
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void copyText(alt)}
                          className="shrink-0 text-xs font-medium text-sage hover:underline underline-offset-4"
                        >
                          Copy
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              ) : null}

              {bulletResult.suggestedVerbs.length > 0 ? (
                <p className="text-xs text-ink-secondary">
                  <span className="font-medium text-ink">Action verbs: </span>
                  {bulletResult.suggestedVerbs.join(' · ')}
                </p>
              ) : null}

              <p className="text-xs leading-relaxed text-ink-secondary">{bulletResult.explanation}</p>

              {bulletResult.incompleteInfoNote ? (
                <p className="rounded-md border border-[#e5d2b2] bg-status-warn-bg px-3 py-2 text-xs text-status-warn">
                  Incomplete info: {bulletResult.incompleteInfoNote}
                </p>
              ) : null}

              <button
                type="button"
                onClick={() => setBulletResult(null)}
                className="text-xs text-ink-muted hover:text-ink underline underline-offset-4"
              >
                Discard suggestions
              </button>
            </div>
          ) : null}
        </div>
      ) : null}

      {/* SKILLS & GAPS MODE */}
      {mode === 'review' ? (
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            Scan your current resume text to spot skills already evidenced in your experience or projects, potentially helpful missing sections, and concise clarity notes.
          </p>
          <button
            type="button"
            disabled={loading}
            onClick={runAnalyze}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover disabled:opacity-50 rc-transition"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            {loading ? 'Reviewing resume…' : 'Review skills & missing sections'}
          </button>

          {analyzeResult ? (
            <div className="space-y-6 border-t border-line pt-5">
              {analyzeResult.incompleteInfoNote ? (
                <p className="rounded-md border border-[#e5d2b2] bg-status-warn-bg px-3 py-2 text-xs text-status-warn">
                  {analyzeResult.incompleteInfoNote}
                </p>
              ) : null}

              <section>
                <h3 className="text-sm font-semibold text-ink">Evidenced skills to consider adding</h3>
                <p className="mt-0.5 text-xs text-ink-muted">
                  Only add a skill if it accurately reflects work you can speak to in an interview.
                </p>
                {analyzeResult.suggestedSkills.length === 0 ? (
                  <p className="mt-2 text-xs text-ink-muted">No unlisted skills identified.</p>
                ) : (
                  <div className="mt-3 divide-y divide-line border-y border-line">
                    {analyzeResult.suggestedSkills.map((item, idx) => {
                      const already = existingSkillsLower.has(item.skill.toLowerCase());
                      const cat = VALID_SKILL_CATS.includes(item.category as SkillCategory)
                        ? (item.category as SkillCategory)
                        : 'technical';
                      return (
                        <div key={`sk-${idx}`} className="py-3 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="text-sm font-medium text-ink">
                              {item.skill}{' '}
                              <span className="text-xs font-normal text-ink-muted">· {cat}</span>
                            </div>
                            <p className="mt-0.5 text-xs text-ink-secondary">{item.evidence}</p>
                          </div>
                          <button
                            type="button"
                            disabled={already}
                            onClick={() => onAddSkill(item.skill, cat)}
                            className="inline-flex min-h-8 shrink-0 items-center gap-1 rounded-md border border-line bg-surface px-2.5 py-1 text-xs font-medium text-sage hover:bg-sage-soft disabled:text-ink-muted disabled:hover:bg-surface rc-transition"
                          >
                            {already ? (
                              <>
                                <Check className="h-3 w-3" /> Added
                              </>
                            ) : (
                              <>
                                <Plus className="h-3 w-3" /> Add
                              </>
                            )}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              {analyzeResult.missingSections.length > 0 ? (
                <section>
                  <h3 className="text-sm font-semibold text-ink">Sections worth considering</h3>
                  <ul className="mt-2 space-y-2 text-sm">
                    {analyzeResult.missingSections.map((ms, idx) => (
                      <li key={`ms-${idx}`} className="border-t border-line pt-2 first:border-t-0 first:pt-0">
                        <span className="font-medium text-ink">{ms.section}: </span>
                        <span className="text-ink-secondary">{ms.reason}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}

              {analyzeResult.clarityNotes.length > 0 ? (
                <section>
                  <h3 className="text-sm font-semibold text-ink">Clarity &amp; grammar notes</h3>
                  <ul className="mt-2 space-y-2 text-sm">
                    {analyzeResult.clarityNotes.map((cn, idx) => (
                      <li key={`cn-${idx}`} className="border-t border-line pt-2 first:border-t-0 first:pt-0">
                        <span className="font-medium text-ink">{cn.area}: </span>
                        <span className="text-ink-secondary">{cn.suggestion}</span>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : null}

      {/* ORGANIZE NOTES MODE */}
      {mode === 'organize' ? (
        <div className="space-y-4">
          <p className="text-sm text-ink-secondary">
            Paste rough, unstructured career notes. You will move to the import review screen where you can structure them locally or with Gemini and inspect every field before applying.
          </p>
          <textarea
            rows={9}
            value={rawNotes}
            onChange={(e) => setRawNotes(e.target.value)}
            aria-label="Unstructured resume notes"
            placeholder="Paste notes about jobs, education, projects, links, and skills…"
            className={TEXTAREA_CLASS}
          />
          <button
            type="button"
            disabled={rawNotes.trim().length < 20}
            onClick={() => onOpenImportWithText(rawNotes)}
            className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover disabled:opacity-50 rc-transition"
          >
            Continue to structured import review
          </button>
        </div>
      ) : null}
    </div>
  );
}
