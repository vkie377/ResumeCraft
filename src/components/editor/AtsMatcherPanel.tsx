import { useMemo, useState } from 'react';
import { AlertCircle, ArrowRight, Copy, Loader2, Wand2 } from 'lucide-react';
import type { AiMatchResult, IssueSeverity, ResumeData, StepKey } from '../../types/resume';
import { matchJobWithAi } from '../../utils/apiClient';
import { analyzeResumeAts } from '../../utils/atsAnalyzer';
import { resumeToPlainText } from '../../utils/exportText';
import { matchJobDescription } from '../../utils/jobMatcher';
import { TEXTAREA_CLASS } from './forms/FormControls';

interface AtsMatcherPanelProps {
  resume: ResumeData;
  jobDescription: string;
  onChangeJobDescription: (next: string) => void;
  onJumpToStep: (step: StepKey) => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const SEVERITY_LABEL: Record<IssueSeverity, { text: string; className: string }> = {
  critical: { text: 'Critical', className: 'text-status-err font-semibold' },
  warning: { text: 'Warning', className: 'text-status-warn font-semibold' },
  suggestion: { text: 'Suggestion', className: 'text-ink-muted font-medium' },
};

export function AtsMatcherPanel({
  resume,
  jobDescription,
  onChangeJobDescription,
  onJumpToStep,
  onNotify,
}: AtsMatcherPanelProps) {
  const [subTab, setSubTab] = useState<'ats' | 'match'>('ats');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);
  const [aiMatch, setAiMatch] = useState<AiMatchResult | null>(null);

  const ats = useMemo(() => analyzeResumeAts(resume, jobDescription), [resume, jobDescription]);
  const match = useMemo(() => matchJobDescription(resume, jobDescription), [resume, jobDescription]);

  const runAiMatch = async () => {
    setAiError(null);
    setAiMatch(null);
    setAiLoading(true);
    try {
      const res = await matchJobWithAi({
        resumeText: resumeToPlainText(resume),
        jobDescription,
      });
      setAiMatch(res);
    } catch (err) {
      setAiError(err instanceof Error ? err.message : 'Unable to run AI comparison right now.');
    } finally {
      setAiLoading(false);
    }
  };

  const copyText = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      onNotify('success', 'Copied to clipboard.');
    } catch {
      onNotify('error', 'Could not copy automatically.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="border-b border-line pb-5">
        <h2 className="font-display text-2xl font-normal tracking-tight text-ink">
          ATS &amp; Job Match
        </h2>
        <p className="mt-1 text-sm text-ink-secondary">
          Inspect formatting, completeness, and keyword alignment. Scores are estimates based on standard resume checks and do not guarantee passing an employer’s screening system.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Analysis view"
        className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1"
      >
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'ats'}
          onClick={() => setSubTab('ats')}
          className={`min-h-9 rounded-md px-4 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
            subTab === 'ats' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
          }`}
        >
          ATS Check
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={subTab === 'match'}
          onClick={() => setSubTab('match')}
          className={`min-h-9 rounded-md px-4 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
            subTab === 'match' ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
          }`}
        >
          Job Match
        </button>
      </div>

      {subTab === 'ats' ? (
        <div className="space-y-8">
          {/* Overall Estimated Score */}
          <div className="rounded-xl border border-line bg-surface p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-4">
              <div>
                <div className="text-xs font-medium text-ink-muted">Estimated readiness score</div>
                <div className="mt-1 flex items-baseline gap-2">
                  <span className="font-display text-4xl font-normal tabular-nums text-ink">
                    {ats.overallScore}
                  </span>
                  <span className="text-sm text-ink-muted tabular-nums">/ 100</span>
                </div>
              </div>
              <div className="text-xs text-ink-secondary tabular-nums space-y-0.5 text-left sm:text-right">
                <div>{ats.wordCount} words · ~{ats.estimatedPages} {ats.estimatedPages === 1 ? 'page' : 'pages'}</div>
                <div>{ats.issues.length} {ats.issues.length === 1 ? 'note' : 'notes'} detected</div>
              </div>
            </div>
            <progress
              value={ats.overallScore}
              max={100}
              aria-label={`Estimated ATS score ${ats.overallScore} out of 100`}
              className="mt-4 h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-surface-muted [&::-webkit-progress-value]:bg-sage [&::-moz-progress-bar]:bg-sage"
            />
            <p className="mt-3 text-xs text-ink-muted">
              Estimate only. Every organization configures its screening criteria differently.
            </p>
          </div>

          {/* Category breakdown */}
          <section>
            <h3 className="text-sm font-semibold text-ink mb-3">Category checks</h3>
            <div className="divide-y divide-line border-y border-line">
              {ats.categories.map((cat) => (
                <div key={cat.name} className="py-3">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="text-sm font-medium text-ink">{cat.name}</span>
                    <span className="font-mono text-xs tabular-nums text-ink-secondary">
                      {cat.score}/{cat.maxScore}
                    </span>
                  </div>
                  <progress
                    value={cat.score}
                    max={cat.maxScore}
                    aria-label={`${cat.name}: ${cat.score} of ${cat.maxScore}`}
                    className="mt-1.5 h-1 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-surface-muted [&::-webkit-progress-value]:bg-sage [&::-moz-progress-bar]:bg-sage"
                  />
                  <p className="mt-1 text-xs text-ink-muted">{cat.summary}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Detected issues */}
          <section>
            <h3 className="text-sm font-semibold text-ink mb-3">Issues &amp; recommendations</h3>
            {ats.issues.length === 0 ? (
              <p className="text-sm text-status-ok">No structural issues detected across active checks.</p>
            ) : (
              <div className="divide-y divide-line border-y border-line">
                {ats.issues.map((issue) => {
                  const sev = SEVERITY_LABEL[issue.severity];
                  return (
                    <div key={issue.id} className="py-3.5 space-y-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-2 text-xs">
                        <span className={sev.className}>{sev.text}</span>
                        <span className="text-ink-muted">{issue.category}</span>
                      </div>
                      <p className="text-sm font-medium text-ink">{issue.message}</p>
                      <p className="text-xs leading-relaxed text-ink-secondary">{issue.recommendation}</p>
                      {issue.targetStep ? (
                        <button
                          type="button"
                          onClick={() => onJumpToStep(issue.targetStep!)}
                          className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-sage hover:underline underline-offset-4"
                        >
                          Edit section
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      ) : null}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Strengths */}
          {ats.strengths.length > 0 ? (
            <section>
              <h3 className="text-sm font-semibold text-ink mb-2">Working well</h3>
              <ul className="list-disc pl-5 space-y-1 text-sm text-ink-secondary">
                {ats.strengths.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* Section-wise analysis */}
          <section>
            <h3 className="text-sm font-semibold text-ink mb-3">Section-wise analysis</h3>
            <div className="divide-y divide-line border-y border-line text-sm">
              {ats.sections.map((sec) => (
                <div key={sec.key} className="py-2.5 flex items-baseline justify-between gap-3">
                  <div>
                    <span className="font-medium text-ink">{sec.label}</span>
                    <span className="ml-2 text-xs text-ink-muted">{sec.note}</span>
                  </div>
                  <span
                    className={`text-xs shrink-0 ${
                      sec.status === 'complete'
                        ? 'text-status-ok font-medium'
                        : sec.status === 'partial'
                          ? 'text-status-warn font-medium'
                          : 'text-ink-muted'
                    }`}
                  >
                    {sec.status === 'complete' ? 'Ready' : sec.status === 'partial' ? 'Partial' : 'Empty'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <label htmlFor="jd-textarea" className="text-xs font-medium text-ink-secondary">
                Job description
              </label>
              {jobDescription.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    onChangeJobDescription('');
                    setAiMatch(null);
                  }}
                  className="text-xs text-ink-muted hover:text-ink underline underline-offset-4"
                >
                  Clear
                </button>
              ) : null}
            </div>
            <textarea
              id="jd-textarea"
              rows={7}
              value={jobDescription}
              onChange={(e) => {
                onChangeJobDescription(e.target.value);
                setAiMatch(null);
              }}
              placeholder="Paste the job title, responsibilities, and qualifications from a real posting…"
              className={TEXTAREA_CLASS}
            />
          </div>

          {jobDescription.trim().length < 20 ? (
            <p className="text-sm text-ink-muted">
              Paste a job description above to compare overlapping terms, weakly represented keywords, and relevant roles automatically.
            </p>
          ) : (
            <>
              <div className="rounded-xl border border-line bg-surface p-5">
                <div className="flex flex-wrap items-baseline justify-between gap-3">
                  <div>
                    <div className="text-xs font-medium text-ink-muted">Estimated keyword overlap</div>
                    <div className="mt-1 font-display text-4xl font-normal tabular-nums text-ink">
                      {match.estimatedMatchPercent}%
                    </div>
                  </div>
                  <div className="text-xs text-ink-secondary tabular-nums space-y-0.5 text-left sm:text-right">
                    <div>{match.matchingKeywords.length} matched</div>
                    <div>{match.weaklyRepresented.length} lightly mentioned · {match.missingKeywords.length} not found</div>
                  </div>
                </div>
                <progress
                  value={match.estimatedMatchPercent}
                  max={100}
                  aria-label={`Estimated keyword overlap ${match.estimatedMatchPercent} percent`}
                  className="mt-4 h-2 w-full overflow-hidden rounded-full [&::-webkit-progress-bar]:bg-surface-muted [&::-webkit-progress-value]:bg-sage [&::-moz-progress-bar]:bg-sage"
                />
                <p className="mt-3 text-xs text-ink-muted">
                  Only include skills and qualifications you actually possess. Missing terms are prompts to check for accurate synonyms, not a checklist to fabricate.
                </p>
              </div>

              <div className="divide-y divide-line border-y border-line text-sm">
                <div className="py-4">
                  <h3 className="text-xs font-semibold text-status-ok mb-1.5">
                    Matching terms ({match.matchingKeywords.length})
                  </h3>
                  <p className="text-sm leading-relaxed text-ink">
                    {match.matchingKeywords.length > 0 ? match.matchingKeywords.join(' · ') : 'None matched yet.'}
                  </p>
                </div>

                {match.weaklyRepresented.length > 0 ? (
                  <div className="py-4">
                    <h3 className="text-xs font-semibold text-status-warn mb-1.5">
                      Mentioned once, emphasized in posting ({match.weaklyRepresented.length})
                    </h3>
                    <p className="text-sm leading-relaxed text-ink-secondary">
                      {match.weaklyRepresented.join(' · ')}
                    </p>
                  </div>
                ) : null}

                <div className="py-4">
                  <h3 className="text-xs font-semibold text-ink-secondary mb-1.5">
                    Not found in resume ({match.missingKeywords.length})
                  </h3>
                  <p className="text-sm leading-relaxed text-ink-muted">
                    {match.missingKeywords.length > 0 ? match.missingKeywords.join(' · ') : 'All top extracted terms appear in your resume.'}
                  </p>
                </div>

                {match.relevantExperience.length > 0 ? (
                  <div className="py-4">
                    <h3 className="text-xs font-semibold text-ink mb-2">Most relevant experience</h3>
                    <div className="space-y-2">
                      {match.relevantExperience.map((item) => (
                        <div key={item.id}>
                          <div className="font-medium text-ink">{item.label}</div>
                          <div className="text-xs text-ink-muted mt-0.5">
                            Overlap: {item.matchedTerms.join(', ')}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                {match.skillsToHighlight.length > 0 ? (
                  <div className="py-4">
                    <h3 className="text-xs font-semibold text-ink mb-1.5">Skills you already show to highlight</h3>
                    <ul className="list-disc pl-5 space-y-1 text-xs text-ink-secondary">
                      {match.skillsToHighlight.map((s) => (
                        <li key={s}>{s}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}

                {match.suggestions.length > 0 ? (
                  <div className="py-4">
                    <h3 className="text-xs font-semibold text-ink mb-1.5">Suggested focus</h3>
                    <ul className="list-disc pl-5 space-y-1 text-xs leading-relaxed text-ink-secondary">
                      {match.suggestions.map((s, i) => (
                        <li key={`jsug-${i}`}>{s}</li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </div>

              {/* Optional AI comparison */}
              <div className="pt-2 space-y-4">
                <button
                  type="button"
                  disabled={aiLoading || resumeToPlainText(resume).length < 20}
                  onClick={runAiMatch}
                  className="inline-flex min-h-10 items-center gap-2 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-50 rc-transition"
                >
                  {aiLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4 text-sage" />}
                  {aiLoading ? 'Running AI comparison…' : 'Run grounded AI tailoring review'}
                </button>

                {aiError ? (
                  <div role="alert" className="flex items-start gap-2.5 rounded-lg border border-[#e3c0c0] bg-status-err-bg px-4 py-3 text-sm text-status-err">
                    <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                    <span>{aiError}</span>
                  </div>
                ) : null}

                {aiMatch ? (
                  <div className="space-y-5 border-t border-line pt-5">
                    <div>
                      <h3 className="text-sm font-semibold text-ink">AI alignment review</h3>
                      <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                        {aiMatch.alignmentSummary}
                      </p>
                    </div>

                    {aiMatch.incompleteInfoNote ? (
                      <p className="rounded-md border border-[#e5d2b2] bg-status-warn-bg px-3 py-2 text-xs text-status-warn">
                        {aiMatch.incompleteInfoNote}
                      </p>
                    ) : null}

                    {aiMatch.wordingAdaptations.length > 0 ? (
                      <div className="space-y-3">
                        <h4 className="text-xs font-semibold text-ink">Suggested wording adaptations</h4>
                        {aiMatch.wordingAdaptations.map((w, i) => (
                          <div key={`wa-${i}`} className="rounded-lg border border-line bg-surface p-4 space-y-2 text-xs">
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-semibold text-ink">{w.target}</span>
                              <button
                                type="button"
                                onClick={() => void copyText(w.suggested)}
                                className="inline-flex items-center gap-1 text-sage hover:underline underline-offset-4"
                              >
                                <Copy className="h-3 w-3" />
                                Copy suggested
                              </button>
                            </div>
                            <p className="text-ink-muted">
                              <span className="font-medium">Original:</span> {w.original}
                            </p>
                            <p className="text-ink">
                              <span className="font-medium text-sage">Suggested:</span> {w.suggested}
                            </p>
                            <p className="text-ink-secondary">{w.reason}</p>
                          </div>
                        ))}
                      </div>
                    ) : null}

                    {aiMatch.gapsToConsider.length > 0 ? (
                      <div>
                        <h4 className="text-xs font-semibold text-ink mb-1.5">
                          Gaps to verify (only add if accurate)
                        </h4>
                        <ul className="space-y-1.5 text-xs text-ink-secondary">
                          {aiMatch.gapsToConsider.map((g, i) => (
                            <li key={`gap-${i}`}>
                              <span className="font-medium text-ink">{g.keyword}:</span> {g.note}
                            </li>
                          ))}
                        </ul>
                      </div>
                    ) : null}
                  </div>
                ) : null}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
