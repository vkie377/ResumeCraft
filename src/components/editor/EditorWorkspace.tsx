import { useState } from 'react';
import { AlertCircle, ArrowLeft, ArrowRight, Eye, FolderOpen, PenLine, Printer, User } from 'lucide-react';
import type {
  EditorTab,
  ResumeData,
  SectionKey,
  SkillCategory,
  StepKey,
} from '../../types/resume';
import { isSectionFilled } from '../../utils/resumeDefaults';
import { ResumeDocument } from '../templates/ResumeDocument';
import type { FitReport } from '../templates/ResumeDocument';
import { ScaledResumePreview } from '../templates/ScaledResumePreview';
import { AiAssistantPanel } from './AiAssistantPanel';
import type { AiPanelMode } from './AiAssistantPanel';
import { AtsMatcherPanel } from './AtsMatcherPanel';
import { DesignStudio } from './DesignStudio';
import { ExportModal } from './ExportModal';
import { ImportFlow } from './ImportFlow';
import { SectionStepper } from './SectionStepper';
import { AdditionalSectionsForm } from './forms/AdditionalSectionsForm';
import type { OptionalSectionKey } from './forms/AdditionalSectionsForm';
import { EducationForm } from './forms/EducationForm';
import { ExperienceForm } from './forms/ExperienceForm';
import type { BulletRewriteTarget } from './forms/ExperienceForm';
import { PersonalForm } from './forms/PersonalForm';
import { ProjectsForm } from './forms/ProjectsForm';
import { SkillsForm } from './forms/SkillsForm';

interface EditorWorkspaceProps {
  resume: ResumeData;
  jobDescription: string;
  activeTab: EditorTab;
  lastSavedLabel: string | null;
  fitReport: FitReport;
  onFitReport: (report: FitReport) => void;
  isSignedIn: boolean;
  emailVerified: boolean;
  syncStatusLabel?: string | null;
  onOpenAccount: () => void;
  onChangeTab: (tab: EditorTab) => void;
  onUpdateResume: (updater: (prev: ResumeData) => ResumeData) => void;
  onChangeJobDescription: (next: string) => void;
  onGoHome: () => void;
  onClearAll: () => void;
  onConfirm: (title: string, description: string, action: () => void, destructive?: boolean) => void;
  onNotify: (tone: 'success' | 'error' | 'info', text: string) => void;
}

const WORKSPACE_TABS: Array<{ id: EditorTab; label: string }> = [
  { id: 'content', label: 'Content' },
  { id: 'design', label: 'Design' },
  { id: 'assistant', label: 'AI Assist' },
  { id: 'ats', label: 'ATS & Match' },
  { id: 'import', label: 'Import' },
];

const OPTIONAL_KEYS = new Set<string>([
  'certifications',
  'awards',
  'publications',
  'volunteering',
  'extracurricular',
  'languages',
  'coursework',
  'references',
]);

export function EditorWorkspace({
  resume,
  jobDescription,
  activeTab,
  lastSavedLabel,
  fitReport,
  onFitReport,
  isSignedIn,
  emailVerified,
  syncStatusLabel,
  onOpenAccount,
  onChangeTab,
  onUpdateResume,
  onChangeJobDescription,
  onGoHome,
  onClearAll,
  onConfirm,
  onNotify,
}: EditorWorkspaceProps) {
  const [activeStep, setActiveStep] = useState<StepKey>('personal');
  const [mobilePane, setMobilePane] = useState<'edit' | 'preview'>('edit');
  const [exportOpen, setExportOpen] = useState(false);
  const [aiMode, setAiMode] = useState<AiPanelMode>('summary');
  const [bulletTarget, setBulletTarget] = useState<BulletRewriteTarget | null>(null);
  const [importSeedText, setImportSeedText] = useState('');

  const visibleStepOrder: StepKey[] = [
    'personal',
    ...resume.sections
      .filter((s) => !s.optional || s.enabled || isSectionFilled(resume, s.key))
      .map((s) => s.key),
  ];

  const currentStepIdx = visibleStepOrder.indexOf(activeStep);
  const prevStep = currentStepIdx > 0 ? visibleStepOrder[currentStepIdx - 1] : null;
  const nextStep =
    currentStepIdx >= 0 && currentStepIdx < visibleStepOrder.length - 1
      ? visibleStepOrder[currentStepIdx + 1]
      : null;

  const isSectionEnabled = (key: SectionKey) =>
    resume.sections.find((s) => s.key === key)?.enabled ?? true;

  const toggleSection = (key: SectionKey) => {
    onUpdateResume((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.key === key ? { ...s, enabled: !s.enabled } : s)),
    }));
  };

  const moveSection = (key: SectionKey, direction: 'up' | 'down') => {
    onUpdateResume((prev) => {
      const idx = prev.sections.findIndex((s) => s.key === key);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.sections.length) return prev;
      const copy = [...prev.sections];
      const [moved] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, moved);
      return { ...prev, sections: copy };
    });
  };

  const addOptionalSection = (key: SectionKey) => {
    onUpdateResume((prev) => ({
      ...prev,
      sections: prev.sections.map((s) => (s.key === key ? { ...s, enabled: true } : s)),
    }));
    setActiveStep(key);
  };

  const removeOptionalSection = (key: SectionKey) => {
    const label = resume.sections.find((s) => s.key === key)?.label ?? 'section';
    onConfirm(
      `Remove ${label}?`,
      `This will hide ${label} and clear any entries saved inside it.`,
      () => {
        onUpdateResume((prev) => ({
          ...prev,
          ...(OPTIONAL_KEYS.has(key) ? { [key]: [] } : {}),
          ...(key === 'references' ? { referencesOnRequest: false } : {}),
          sections: prev.sections.map((s) => (s.key === key ? { ...s, enabled: false } : s)),
        }));
        if (activeStep === key) setActiveStep('personal');
        onNotify('info', `${label} removed.`);
      },
      true,
    );
  };

  const handleApplyBullet = (target: BulletRewriteTarget, nextText: string) => {
    onUpdateResume((prev) => ({
      ...prev,
      experience: prev.experience.map((exp) => {
        if (exp.id !== target.experienceId) return exp;
        const copy = [...exp[target.field]];
        copy[target.index] = nextText;
        return { ...exp, [target.field]: copy };
      }),
    }));
    onNotify('success', 'Bullet point updated.');
  };

  const handleAddSkill = (skill: string, category: SkillCategory) => {
    const cleaned = skill.trim();
    if (!cleaned) return;
    onUpdateResume((prev) => {
      if (prev.skills[category].some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
        return prev;
      }
      return {
        ...prev,
        skills: { ...prev.skills, [category]: [...prev.skills[category], cleaned] },
      };
    });
    onNotify('success', `Added "${cleaned}" to Skills.`);
  };

  const showSplitPreview = activeTab !== 'import';

  return (
    <div className="min-h-screen flex flex-col bg-canvas text-ink">
      {/* Strict 3-zone Workspace Header */}
      <header className="sticky top-0 z-30 border-b border-line bg-surface">
        <div className="flex h-14 items-center justify-between gap-4 sm:gap-8 px-4 sm:px-6">
          <div className="flex items-center gap-2 min-w-0 shrink-0">
            <button
              type="button"
              onClick={onGoHome}
              className="font-display text-lg font-semibold tracking-tight text-ink hover:text-sage rc-transition whitespace-nowrap shrink-0"
            >
              ResumeCraft
            </button>
          </div>

          <nav
            aria-label="Workspace modes"
            className="hidden md:flex items-center gap-1 rounded-lg bg-surface-muted p-1"
          >
            {WORKSPACE_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-current={active ? 'page' : undefined}
                  onClick={() => {
                    onChangeTab(tab.id);
                    setMobilePane('edit');
                  }}
                  className={`min-h-8 rounded-md px-3.5 py-1 text-xs font-medium rc-transition whitespace-nowrap shrink-0 ${
                    active ? 'bg-surface text-ink' : 'text-ink-muted hover:text-ink'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAccount}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg border border-line bg-surface px-3 py-1.5 text-xs font-medium text-ink-secondary hover:bg-surface-subtle hover:text-ink rc-transition whitespace-nowrap shrink-0"
            >
              {isSignedIn ? <FolderOpen className="h-3.5 w-3.5" /> : <User className="h-3.5 w-3.5" />}
              <span className="hidden sm:inline">
                {isSignedIn ? (emailVerified ? 'My resumes' : 'Verify email') : 'Sign in'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setExportOpen(true)}
              className="inline-flex min-h-9 items-center gap-1.5 rounded-lg bg-sage px-4 py-1.5 text-xs sm:text-sm font-medium text-white hover:bg-sage-hover rc-transition whitespace-nowrap shrink-0"
            >
              <Printer className="h-3.5 w-3.5" />
              Export PDF
            </button>
          </div>
        </div>

        {/* Compact mobile-only tab strip (non-sticky so sticky height stays well under 15%) */}
      </header>

      <div className="md:hidden border-b border-line bg-surface px-3 py-2 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-1">
          {WORKSPACE_TABS.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  onChangeTab(tab.id);
                  setMobilePane('edit');
                }}
                className={`min-h-9 rounded-md px-3 py-1.5 text-xs font-medium rc-transition whitespace-nowrap shrink-0 ${
                  active ? 'bg-sage-soft text-ink' : 'text-ink-muted hover:text-ink'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tablet / Mobile Edit vs Preview toggle */}
      {showSplitPreview ? (
        <div className="xl:hidden border-b border-line bg-canvas px-4 py-2 flex items-center justify-between gap-3">
          <div className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1">
            <button
              type="button"
              aria-pressed={mobilePane === 'edit'}
              onClick={() => setMobilePane('edit')}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium rc-transition ${
                mobilePane === 'edit' ? 'bg-surface text-ink' : 'text-ink-muted'
              }`}
            >
              <PenLine className="h-3.5 w-3.5" />
              Edit
            </button>
            <button
              type="button"
              aria-pressed={mobilePane === 'preview'}
              onClick={() => setMobilePane('preview')}
              className={`inline-flex min-h-8 items-center gap-1.5 rounded-md px-3 py-1 text-xs font-medium rc-transition ${
                mobilePane === 'preview' ? 'bg-surface text-ink' : 'text-ink-muted'
              }`}
            >
              <Eye className="h-3.5 w-3.5" />
              Live Preview
            </button>
          </div>
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs text-ink-muted hover:text-status-err underline underline-offset-4 whitespace-nowrap"
          >
            Clear data
          </button>
        </div>
      ) : null}

      {/* Workspace Body */}
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        {activeTab === 'content' && (
          <div className={mobilePane === 'preview' ? 'hidden xl:flex' : 'flex flex-col lg:flex-row'}>
            <SectionStepper
              resume={resume}
              activeStep={activeStep}
              onSelectStep={(step) => setActiveStep(step)}
              onToggleSection={toggleSection}
              onMoveSection={moveSection}
              onRemoveOptionalSection={removeOptionalSection}
              onAddOptionalSection={addOptionalSection}
              onClearAll={onClearAll}
              lastSavedLabel={lastSavedLabel}
            />
          </div>
        )}

        {/* Primary interactive pane */}
        <main
          className={`flex-1 min-w-0 ${
            showSplitPreview && mobilePane === 'preview' ? 'hidden xl:block' : 'block'
          } ${showSplitPreview ? 'xl:overflow-y-auto xl:max-h-[calc(100vh-3.5rem)]' : ''}`}
        >
          <div className={`mx-auto px-5 sm:px-8 py-7 sm:py-9 ${showSplitPreview ? 'max-w-2xl' : 'max-w-5xl'}`}>
            {activeTab === 'content' ? (
              <>
                {activeStep === 'personal' ? (
                  <PersonalForm
                    personal={resume.personal}
                    onChange={(personal) => onUpdateResume((prev) => ({ ...prev, personal }))}
                    onOpenAiSummary={() => {
                      setAiMode('summary');
                      onChangeTab('assistant');
                    }}
                  />
                ) : null}

                {activeStep === 'summary' ? (
                  <PersonalForm
                    personal={resume.personal}
                    summaryOnly
                    summaryEnabled={isSectionEnabled('summary')}
                    onToggleSummary={() => toggleSection('summary')}
                    onChange={(personal) => onUpdateResume((prev) => ({ ...prev, personal }))}
                    onOpenAiSummary={() => {
                      setAiMode('summary');
                      onChangeTab('assistant');
                    }}
                  />
                ) : null}

                {activeStep === 'education' ? (
                  <EducationForm
                    items={resume.education}
                    enabled={isSectionEnabled('education')}
                    onChange={(education) => onUpdateResume((prev) => ({ ...prev, education }))}
                    onToggleEnabled={() => toggleSection('education')}
                    onConfirmDelete={(t, d, a) => onConfirm(t, d, a, true)}
                  />
                ) : null}

                {activeStep === 'experience' ? (
                  <ExperienceForm
                    items={resume.experience}
                    enabled={isSectionEnabled('experience')}
                    onChange={(experience) => onUpdateResume((prev) => ({ ...prev, experience }))}
                    onToggleEnabled={() => toggleSection('experience')}
                    onConfirmDelete={(t, d, a) => onConfirm(t, d, a, true)}
                    onRewriteBullet={(target) => {
                      setBulletTarget(target);
                      setAiMode('bullet');
                      onChangeTab('assistant');
                    }}
                  />
                ) : null}

                {activeStep === 'projects' ? (
                  <ProjectsForm
                    items={resume.projects}
                    enabled={isSectionEnabled('projects')}
                    onChange={(projects) => onUpdateResume((prev) => ({ ...prev, projects }))}
                    onToggleEnabled={() => toggleSection('projects')}
                    onConfirmDelete={(t, d, a) => onConfirm(t, d, a, true)}
                  />
                ) : null}

                {activeStep === 'skills' ? (
                  <SkillsForm
                    skills={resume.skills}
                    enabled={isSectionEnabled('skills')}
                    onChange={(skills) => onUpdateResume((prev) => ({ ...prev, skills }))}
                    onToggleEnabled={() => toggleSection('skills')}
                    onConfirmDelete={(t, d, a) => onConfirm(t, d, a, true)}
                    onOpenAiSkills={() => {
                      setAiMode('review');
                      onChangeTab('assistant');
                    }}
                  />
                ) : null}

                {OPTIONAL_KEYS.has(activeStep) ? (
                  <AdditionalSectionsForm
                    sectionKey={activeStep as OptionalSectionKey}
                    resume={resume}
                    enabled={isSectionEnabled(activeStep as SectionKey)}
                    onUpdateResume={onUpdateResume}
                    onToggleEnabled={() => toggleSection(activeStep as SectionKey)}
                    onConfirmDelete={(t, d, a) => onConfirm(t, d, a, true)}
                  />
                ) : null}

                {/* Step-by-step pagination */}
                <div className="mt-10 pt-6 border-t border-line flex items-center justify-between gap-4">
                  <button
                    type="button"
                    disabled={!prevStep}
                    onClick={() => prevStep && setActiveStep(prevStep)}
                    className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle disabled:opacity-35 rc-transition whitespace-nowrap"
                  >
                    <ArrowLeft className="h-4 w-4" />
                    Previous
                  </button>
                  {nextStep ? (
                    <button
                      type="button"
                      onClick={() => setActiveStep(nextStep)}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition whitespace-nowrap"
                    >
                      Next section
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onChangeTab('design')}
                      className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition whitespace-nowrap"
                    >
                      Open Design Studio
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </>
            ) : null}

            {activeTab === 'design' ? (
              <DesignStudio
                resume={resume}
                fitReport={fitReport}
                onChangeDesign={(design) => onUpdateResume((prev) => ({ ...prev, design }))}
                onMoveSection={moveSection}
                onToggleSection={toggleSection}
              />
            ) : null}

            {activeTab === 'assistant' ? (
              <AiAssistantPanel
                resume={resume}
                jobDescription={jobDescription}
                initialMode={aiMode}
                bulletTarget={bulletTarget}
                onApplySummary={(summary) => {
                  onUpdateResume((prev) => ({ ...prev, personal: { ...prev.personal, summary } }));
                  onNotify('success', 'Professional summary updated.');
                }}
                onApplyBullet={handleApplyBullet}
                onAddSkill={handleAddSkill}
                onOpenImportWithText={(text) => {
                  setImportSeedText(text);
                  onChangeTab('import');
                }}
                onNotify={onNotify}
              />
            ) : null}

            {activeTab === 'ats' ? (
              <AtsMatcherPanel
                resume={resume}
                jobDescription={jobDescription}
                onChangeJobDescription={onChangeJobDescription}
                onJumpToStep={(step) => {
                  setActiveStep(step);
                  onChangeTab('content');
                }}
                onNotify={onNotify}
              />
            ) : null}

            {activeTab === 'import' ? (
              <ImportFlow
                currentResume={resume}
                initialRawText={importSeedText}
                onApplyImported={(nextResume, message) => {
                  onUpdateResume(() => nextResume);
                  setImportSeedText('');
                  setActiveStep('personal');
                  onChangeTab('content');
                  onNotify('success', message);
                }}
                onCancelToEditor={() => {
                  setImportSeedText('');
                  onChangeTab('content');
                }}
              />
            ) : null}
          </div>
        </main>

        {/* Live Preview Pane */}
        {showSplitPreview ? (
          <section
            aria-label="Live resume preview"
            className={`${
              mobilePane === 'preview' ? 'block' : 'hidden xl:block'
            } xl:w-[46%] 2xl:w-[580px] shrink-0 border-l border-line bg-surface-subtle xl:overflow-y-auto xl:max-h-[calc(100vh-3.5rem)] px-5 py-6 sm:px-7`}
          >
            <div className="mb-3 flex items-center justify-between gap-3 text-xs text-ink-muted">
              <span className="truncate">
                Live preview · A4 · {fitReport.estimatedPages} {fitReport.estimatedPages === 1 ? 'page' : 'pages'}
                {syncStatusLabel ? ` · ${syncStatusLabel}` : ''}
              </span>
              <button
                type="button"
                onClick={() => setExportOpen(true)}
                className="font-medium text-sage hover:underline underline-offset-4 whitespace-nowrap shrink-0"
              >
                Full preview
              </button>
            </div>
            {resume.design.pageTarget === 1 && fitReport.overflowsSinglePage ? (
              <div className="mb-3 border border-status-warn/30 bg-status-warn-bg px-3.5 py-2 text-xs text-status-warn flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 min-w-0">
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">Exceeds 1 A4 page at readable size.</span>
                </span>
                <button
                  type="button"
                  onClick={() =>
                    onUpdateResume((prev) => ({
                      ...prev,
                      design: { ...prev.design, pageTarget: 2 },
                    }))
                  }
                  className="font-medium underline underline-offset-2 whitespace-nowrap shrink-0"
                >
                  Use 2 pages
                </button>
              </div>
            ) : null}
            <div className="mx-auto max-w-[540px]">
              <ScaledResumePreview showPageGuides>
                <ResumeDocument resume={resume} onFitReport={onFitReport} />
              </ScaledResumePreview>
            </div>
          </section>
        ) : null}
      </div>

      <ExportModal
        open={exportOpen}
        resume={resume}
        fitReport={fitReport}
        onSwitchToTwoPages={() =>
          onUpdateResume((prev) => ({
            ...prev,
            design: { ...prev.design, pageTarget: 2 },
          }))
        }
        onClose={() => setExportOpen(false)}
        onNotify={onNotify}
      />
    </div>
  );
}
