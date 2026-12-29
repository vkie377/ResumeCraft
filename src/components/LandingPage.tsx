import { useState } from 'react';
import { ArrowRight, ChevronDown, Menu, X } from 'lucide-react';
import type { ResumeData, TemplateId } from '../types/resume';
import { TEMPLATE_META } from '../utils/resumeDefaults';
import { GALLERY_SPECIMEN_RESUME } from '../utils/samplePreview';
import { ResumeDocument } from './templates/ResumeDocument';
import { ScaledResumePreview } from './templates/ScaledResumePreview';
import deskLinenImg from '../assets/images/editorial_desk_linen_1797518529115.jpg';
import paperCraftImg from '../assets/images/paper_craft_detail_1797518528894.jpg';

interface LandingPageProps {
  hasSavedDraft: boolean;
  isSignedIn: boolean;
  onOpenAccount: () => void;
  onCreateResume: (template?: TemplateId) => void;
  onImportResume: () => void;
  onContinueDraft: () => void;
}

const FEATURES = [
  {
    num: '01',
    title: 'Guided, flexible structure',
    body: 'Move step by step through core details and eight optional sections. Add, hide, edit, or reorder any section to match your stage of career.',
  },
  {
    num: '02',
    title: 'PDF, DOCX, and text import',
    body: 'Extract text directly inside your browser using PDF.js and Mammoth.js, then inspect and edit every mapped field before loading the editor.',
  },
  {
    num: '03',
    title: 'Grounded AI writing assistant',
    body: 'Refine summaries, strengthen weak bullets, suggest evidenced skills, and organize rough notes. Every revision appears beside your original until approved.',
  },
  {
    num: '04',
    title: 'Transparent ATS analysis',
    body: 'Review contact completeness, date consistency, readability, layout compatibility, and keyword signals. Scores are estimates, not guarantees.',
  },
  {
    num: '05',
    title: 'Job description matching',
    body: 'Paste a role posting to compare overlapping terms, weakly covered keywords, and relevant experience—without adding skills you do not possess.',
  },
  {
    num: '06',
    title: 'Print-ready PDF and text export',
    body: 'Preview the full sheet, download via a dedicated print layout free of editor chrome, or copy a clean plain-text version for online portals.',
  },
];

const STEPS = [
  {
    num: '01',
    title: 'Choose a starting point',
    body: 'Begin with a blank guided builder or upload an existing PDF or DOCX file (or paste plain text).',
  },
  {
    num: '02',
    title: 'Organize and verify your details',
    body: 'Keep dates, links, and facts accurate. Toggle optional sections such as publications, certifications, or volunteering as needed.',
  },
  {
    num: '03',
    title: 'Check readability and fit',
    body: 'Run the ATS checker, compare against a target job description, and optionally ask the AI assistant to propose clearer wording.',
  },
  {
    num: '04',
    title: 'Pick a layout and export',
    body: 'Switch between four templates, tune fonts, margins, and muted accents, preview the final page, and save as PDF.',
  },
];

const FAQS = [
  {
    q: 'Do I need an account to create a resume?',
    a: 'Your first resume is completely free with no account required—drafts stay saved in your browser. Sign in with your email to save resumes to your account and create more than one resume.',
  },
  {
    q: 'Are my uploaded PDF or DOCX files stored on a server?',
    a: 'No. PDF and DOCX extraction runs locally in your browser using PDF.js and Mammoth.js. The only time text leaves your browser is when you explicitly click an AI assistant action, which sends only the relevant snippet to the server proxy without server-side retention.',
  },
  {
    q: 'Can I import a scanned or image-based PDF?',
    a: 'Not yet. Optical character recognition (OCR) is not implemented in this version. If you upload a scanned PDF, ResumeCraft warns you when little selectable text is found so you can upload a text-based file or paste the content directly.',
  },
  {
    q: 'Will the AI assistant invent experience, skills, or metrics?',
    a: 'No. The assistant is instructed strictly never to fabricate history, credentials, or statistics. It displays your original text next to any suggestion, explains when details are incomplete, and never replaces content until you click approve.',
  },
  {
    q: 'Does a high ATS score guarantee passing an employer’s screening system?',
    a: 'No. Employers configure applicant tracking systems differently and evaluate candidates against specific role criteria. The ATS checker provides an estimate based on common structure, consistency, and readability signals.',
  },
  {
    q: 'How do I download a clean PDF without browser headers or footers?',
    a: 'Click Export PDF, inspect the full-page preview, and choose Save as PDF in the print dialog. In the print settings panel, uncheck “Headers and footers” and enable “Background graphics” if you use the Modern template’s tinted sidebar.',
  },
];

function makeSpecimen(template: TemplateId): ResumeData {
  const meta = TEMPLATE_META.find((t) => t.id === template);
  return {
    ...GALLERY_SPECIMEN_RESUME,
    design: {
      ...GALLERY_SPECIMEN_RESUME.design,
      template,
      fontFamily: meta?.recommendedFont ?? 'serif',
    },
  };
}

export function LandingPage({
  hasSavedDraft,
  isSignedIn,
  onOpenAccount,
  onCreateResume,
  onImportResume,
  onContinueDraft,
}: LandingPageProps) {
  const [heroTemplate, setHeroTemplate] = useState<TemplateId>('classic');
  const [openFaq, setOpenFaq] = useState<number | null>(0);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  return (
    <div id="home" className="min-h-screen bg-canvas text-ink">
      {/* Strict 3-zone Top Bar Contract */}
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1240px] items-center justify-between gap-8 px-5 sm:px-8">
          <a
            href="#home"
            className="font-display text-xl font-semibold tracking-tight text-ink whitespace-nowrap shrink-0"
          >
            ResumeCraft
          </a>

          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-8 text-sm font-medium text-ink-secondary"
          >
            <a href="#home" className="hover:text-ink hover:underline underline-offset-4 rc-transition whitespace-nowrap shrink-0">
              Home
            </a>
            <a href="#templates" className="hover:text-ink hover:underline underline-offset-4 rc-transition whitespace-nowrap shrink-0">
              Templates
            </a>
            <a href="#features" className="hover:text-ink hover:underline underline-offset-4 rc-transition whitespace-nowrap shrink-0">
              Features
            </a>
            <a href="#how-it-works" className="hover:text-ink hover:underline underline-offset-4 rc-transition whitespace-nowrap shrink-0">
              How it Works
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenAccount}
              className="hidden sm:inline-flex min-h-10 items-center rounded-lg px-3 py-2 text-sm font-medium text-ink-secondary hover:text-ink rc-transition whitespace-nowrap shrink-0"
            >
              {isSignedIn ? 'My resumes' : 'Sign in'}
            </button>
            <button
              type="button"
              onClick={() => (hasSavedDraft ? onContinueDraft() : onCreateResume())}
              className="min-h-10 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition whitespace-nowrap shrink-0"
            >
              Get Started
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={mobileMenuOpen}
              className="md:hidden flex h-10 w-10 items-center justify-center rounded-lg border border-line text-ink hover:bg-surface-subtle rc-transition"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileMenuOpen ? (
          <nav
            aria-label="Mobile"
            className="md:hidden border-t border-line bg-canvas px-5 py-4 flex flex-col gap-3 text-sm font-medium text-ink-secondary"
          >
            {[
              ['#home', 'Home'],
              ['#templates', 'Templates'],
              ['#features', 'Features'],
              ['#how-it-works', 'How it Works'],
            ].map(([href, label]) => (
              <a
                key={href}
                href={href}
                onClick={() => setMobileMenuOpen(false)}
                className="py-1.5 hover:text-ink"
              >
                {label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAccount();
              }}
              className="py-1.5 text-left text-sage font-medium hover:underline"
            >
              {isSignedIn ? 'My resumes' : 'Sign in'}
            </button>
          </nav>
        ) : null}
      </header>

      <main>
        {/* Hero Section */}
        <section className="mx-auto max-w-[1240px] px-5 sm:px-8 pt-12 pb-20 lg:pt-20 lg:pb-28">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
            <div className="lg:col-span-6">
              <p className="text-sm text-ink-muted">
                Students <span aria-hidden="true">·</span> Early career <span aria-hidden="true">·</span> Experienced professionals
              </p>

              <h1 className="mt-5 font-display text-[clamp(2.5rem,4.5vw,3.9rem)] font-normal leading-[1.06] tracking-[-0.025em] text-ink">
                Your Experience. Your Story. <span className="italic">Your Resume.</span>
              </h1>

              <p className="mt-6 max-w-xl text-base sm:text-[17px] leading-[1.65] text-ink-secondary">
                Build a structured resume from scratch or import an existing PDF or Word file. Organize every section, check ATS readability, compare against a job description, and export a print-ready PDF.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={() => onCreateResume()}
                  className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-sage px-6 py-2.5 text-sm font-medium text-white hover:bg-sage-hover rc-transition whitespace-nowrap"
                >
                  Create My Resume
                  <ArrowRight className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={onImportResume}
                  className="inline-flex min-h-11 items-center rounded-lg border border-line-strong bg-surface px-6 py-2.5 text-sm font-medium text-ink hover:bg-surface-subtle rc-transition whitespace-nowrap"
                >
                  Import Existing Resume
                </button>
              </div>

              {hasSavedDraft ? (
                <div className="mt-4">
                  <button
                    type="button"
                    onClick={onContinueDraft}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-sage hover:underline underline-offset-4"
                  >
                    Saved draft in this browser — continue editing
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              ) : null}

              <div className="mt-10 pt-6 border-t border-line flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-ink-muted">
                <span>1 free resume without sign-in</span>
                <span aria-hidden="true">·</span>
                <span>A4 print-ready PDF</span>
                <span aria-hidden="true">·</span>
                <span>Four exportable templates</span>
              </div>
            </div>

            <div className="lg:col-span-6">
              <div className="rounded-xl border border-line bg-surface-subtle p-4 sm:p-6">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div
                    role="tablist"
                    aria-label="Preview template"
                    className="inline-flex items-center gap-1 rounded-lg bg-surface-muted p-1"
                  >
                    {TEMPLATE_META.map((tpl) => {
                      const active = heroTemplate === tpl.id;
                      return (
                        <button
                          key={tpl.id}
                          type="button"
                          role="tab"
                          aria-selected={active}
                          onClick={() => setHeroTemplate(tpl.id)}
                          className={`rounded-md px-3 py-1.5 text-xs font-medium rc-transition whitespace-nowrap ${
                            active
                              ? 'bg-surface text-ink'
                              : 'text-ink-muted hover:text-ink'
                          }`}
                        >
                          {tpl.name}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="overflow-hidden rounded-md bg-surface">
                  <ScaledResumePreview singlePageCrop>
                    <ResumeDocument resume={makeSpecimen(heroTemplate)} />
                  </ScaledResumePreview>
                </div>

                <p className="mt-3 text-center text-xs text-ink-muted">
                  Example layout preview — your own resume starts completely blank.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* Feature Showcase */}
        <section id="features" className="border-t border-line bg-surface py-20 lg:py-28">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14">
              <div className="lg:col-span-4">
                <h2 className="font-display text-[clamp(1.85rem,3vw,2.5rem)] font-normal leading-[1.14] tracking-[-0.02em] text-ink">
                  Built for clarity, not clutter.
                </h2>
                <p className="mt-4 text-[15px] leading-relaxed text-ink-secondary">
                  Both starting paths lead to one calm editor. Keep your work history structured, compare it directly against a posting, and stay in control of every sentence.
                </p>
              </div>

              <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-x-10 gap-y-9">
                {FEATURES.map((feat) => (
                  <div key={feat.num} className="border-t border-line pt-5">
                    <div className="font-mono text-xs tabular-nums text-ink-muted">
                      {feat.num}.
                    </div>
                    <h3 className="mt-2 text-base font-semibold tracking-tight text-ink">
                      {feat.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {feat.body}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Editorial Visual & Trust Split */}
            <div className="mt-16 grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <div className="lg:col-span-7 overflow-hidden rounded-xl border border-line bg-surface-subtle">
                <img
                  src={deskLinenImg}
                  alt="Two blank archival paper sheets and a matte charcoal pen on a pale stone desk"
                  referrerPolicy="no-referrer"
                  className="h-full w-full min-h-[260px] object-cover"
                />
              </div>
              <div className="lg:col-span-5 rounded-xl border border-line bg-surface-subtle p-7 sm:p-9 flex flex-col justify-between">
                <div>
                  <h3 className="font-display text-2xl font-normal tracking-tight text-ink">
                    Your facts stay yours.
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-ink-secondary">
                    ResumeCraft avoids gimmicks and black-box scoring. Drafts live in your browser, uploaded documents stay off the server, and AI suggestions require your explicit approval.
                  </p>
                </div>
                <ul className="mt-7 space-y-2.5 border-t border-line pt-5 text-sm text-ink-secondary">
                  <li>PDF and DOCX files are parsed locally in browser memory.</li>
                  <li>AI never invents jobs, dates, skills, or numbers.</li>
                  <li>Scanned PDFs are flagged honestly since OCR is not included yet.</li>
                  <li>ATS scores reflect practical checks, not guaranteed outcomes.</li>
                </ul>
              </div>
            </div>
          </div>
        </section>

        {/* Template Gallery */}
        <section id="templates" className="border-t border-line bg-canvas py-20 lg:py-28">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="max-w-2xl">
              <h2 className="font-display text-[clamp(1.85rem,3vw,2.5rem)] font-normal leading-[1.14] tracking-[-0.02em] text-ink">
                Four templates, one workspace.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-ink-secondary">
                Switch between layouts at any point without re-entering a single line. Adjust typography, font size, margins, line spacing, accent tone, and section order inside the Design Studio.
              </p>
            </div>

            <div className="mt-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {TEMPLATE_META.map((tpl) => (
                <div
                  key={tpl.id}
                  className="flex flex-col rounded-xl border border-line bg-surface p-4"
                >
                  <button
                    type="button"
                    onClick={() => onCreateResume(tpl.id)}
                    aria-label={`Start with ${tpl.name} template`}
                    className="group block w-full overflow-hidden rounded-md bg-surface-subtle text-left"
                  >
                    <div className="rc-transition group-hover:scale-[1.015]">
                      <ScaledResumePreview singlePageCrop>
                        <ResumeDocument resume={makeSpecimen(tpl.id)} />
                      </ScaledResumePreview>
                    </div>
                  </button>
                  <div className="mt-4 flex-1">
                    <h3 className="text-base font-semibold tracking-tight text-ink">
                      {tpl.name}
                    </h3>
                    <p className="mt-1 text-xs text-ink-muted">{tpl.tagline}</p>
                    <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
                      {tpl.description}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onCreateResume(tpl.id)}
                    className="mt-4 min-h-10 w-full rounded-lg border border-line-strong bg-canvas px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle rc-transition whitespace-nowrap"
                  >
                    Use {tpl.name}
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* How it Works */}
        <section id="how-it-works" className="border-t border-line bg-surface py-20 lg:py-28">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-stretch">
              <div className="lg:col-span-5 overflow-hidden rounded-xl border border-line bg-surface-subtle">
                <img
                  src={paperCraftImg}
                  alt="Stacked uncoated cotton rag paper sheets on muted sage linen"
                  referrerPolicy="no-referrer"
                  className="h-full w-full min-h-[280px] object-cover"
                />
              </div>
              <div className="lg:col-span-7 flex flex-col justify-center">
                <h2 className="font-display text-[clamp(1.85rem,3vw,2.5rem)] font-normal leading-[1.14] tracking-[-0.02em] text-ink">
                  From rough notes to finished PDF.
                </h2>
                <div className="mt-8 divide-y divide-line border-y border-line">
                  {STEPS.map((step) => (
                    <div key={step.num} className="py-5 grid grid-cols-[44px_1fr] gap-4 items-start">
                      <span className="font-mono text-sm tabular-nums text-sage pt-0.5">
                        {step.num}.
                      </span>
                      <div>
                        <h3 className="text-base font-semibold text-ink">{step.title}</h3>
                        <p className="mt-1 text-sm leading-relaxed text-ink-secondary">
                          {step.body}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-line bg-canvas py-20 lg:py-24">
          <div className="mx-auto max-w-3xl px-5 sm:px-8">
            <h2 className="font-display text-[clamp(1.75rem,3vw,2.35rem)] font-normal tracking-[-0.02em] text-ink">
              Frequently asked questions
            </h2>
            <div className="mt-8 divide-y divide-line border-y border-line">
              {FAQS.map((item, idx) => {
                const isOpen = openFaq === idx;
                return (
                  <div key={item.q}>
                    <button
                      type="button"
                      onClick={() => setOpenFaq(isOpen ? null : idx)}
                      aria-expanded={isOpen}
                      className="flex min-h-14 w-full items-center justify-between gap-4 py-4 text-left text-[15px] font-medium text-ink hover:text-sage rc-transition"
                    >
                      <span>{item.q}</span>
                      <ChevronDown
                        className={`h-4 w-4 shrink-0 text-ink-muted rc-transition ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen ? (
                      <p className="pb-5 pr-8 text-sm leading-relaxed text-ink-secondary">
                        {item.a}
                      </p>
                    ) : null}
                  </div>
                );
              })}
            </div>
          </div>
        </section>

        {/* Closing CTA */}
        <section className="border-t border-line bg-surface-subtle py-16 lg:py-20">
          <div className="mx-auto max-w-2xl px-5 sm:px-8 text-center">
            <h2 className="font-display text-[clamp(1.85rem,3vw,2.5rem)] font-normal tracking-[-0.02em] text-ink">
              Start writing on a clean page.
            </h2>
            <p className="mt-3 text-[15px] text-ink-secondary">
              Create your first resume free. Sign in with your email anytime to keep multiple resumes linked to your account.
            </p>
            <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
              <button
                type="button"
                onClick={() => onCreateResume()}
                className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-sage px-6 py-2.5 text-sm font-medium text-white hover:bg-sage-hover rc-transition whitespace-nowrap"
              >
                Create My Resume
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={onImportResume}
                className="min-h-11 px-2 text-sm font-medium text-ink-secondary hover:text-ink hover:underline underline-offset-4 rc-transition whitespace-nowrap"
              >
                Import Existing Resume
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Quiet Footer */}
      <footer className="border-t border-line bg-canvas py-10">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
          <div>
            <span className="font-display text-lg font-semibold tracking-tight text-ink">
              ResumeCraft
            </span>
            <p className="mt-1 text-xs text-ink-muted">
              Drafts saved locally in your browser <span aria-hidden="true">·</span> ATS scores are estimates, not guarantees.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-sm text-ink-secondary">
            <a href="#home" className="hover:text-ink">Home</a>
            <a href="#templates" className="hover:text-ink">Templates</a>
            <a href="#features" className="hover:text-ink">Features</a>
            <a href="#how-it-works" className="hover:text-ink">How it Works</a>
            <a href="#faq" className="hover:text-ink">FAQ</a>
            <button type="button" onClick={() => onCreateResume()} className="hover:text-ink">
              Editor
            </button>
            <button type="button" onClick={onImportResume} className="hover:text-ink">
              Import
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
