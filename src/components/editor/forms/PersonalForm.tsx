import { Wand2 } from 'lucide-react';
import type { PersonalInfo } from '../../../types/resume';
import { isValidEmail, isValidUrlInput } from '../../../utils/url';
import { Field, INPUT_CLASS, SectionHeader, TEXTAREA_CLASS } from './FormControls';

interface PersonalFormProps {
  personal: PersonalInfo;
  onChange: (next: PersonalInfo) => void;
  onOpenAiSummary: () => void;
  summaryOnly?: boolean;
  summaryEnabled?: boolean;
  onToggleSummary?: () => void;
}

export function PersonalForm({
  personal,
  onChange,
  onOpenAiSummary,
  summaryOnly = false,
  summaryEnabled = true,
  onToggleSummary,
}: PersonalFormProps) {
  const update = (field: keyof PersonalInfo, value: string) => {
    onChange({ ...personal, [field]: value });
  };

  const summaryWords = personal.summary.trim().split(/\s+/).filter(Boolean).length;
  const emailError = !isValidEmail(personal.email)
    ? 'Enter a valid email address (for example, name@domain.com).'
    : null;
  const linkedinError = !isValidUrlInput(personal.linkedin)
    ? 'Enter a valid web address (for example, linkedin.com/in/yourname).'
    : null;
  const githubError = !isValidUrlInput(personal.github)
    ? 'Enter a valid web address (for example, github.com/username).'
    : null;
  const portfolioError = !isValidUrlInput(personal.portfolio)
    ? 'Enter a valid web address without spaces.'
    : null;

  if (summaryOnly) {
    return (
      <div>
        <SectionHeader
          title="Professional Summary"
          description="A concise 2 to 4 sentence overview stating your role focus, background, and core strengths."
          enabled={summaryEnabled}
          onToggleEnabled={onToggleSummary}
        />
        <div className="mt-6">
          <div className="mb-2 flex items-center justify-between gap-3">
            <label htmlFor="rc-summary-standalone" className="text-xs font-medium text-ink-secondary">
              Summary text
            </label>
            <div className="flex items-center gap-3">
              <span className="font-mono text-[11px] tabular-nums text-ink-muted">
                {summaryWords} {summaryWords === 1 ? 'word' : 'words'}
              </span>
              <button
                type="button"
                onClick={onOpenAiSummary}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-sage hover:underline underline-offset-4"
              >
                <Wand2 className="h-3.5 w-3.5" />
                Refine with AI
              </button>
            </div>
          </div>
          <textarea
            id="rc-summary-standalone"
            rows={6}
            value={personal.summary}
            onChange={(e) => update('summary', e.target.value)}
            placeholder="Summarize your real background, focus area, and measurable work without first-person pronouns."
            className={TEXTAREA_CLASS}
          />
          <p className="mt-2 text-xs text-ink-muted">
            Tip: Aim for 40–80 words. You can leave this blank or hide the section if you prefer a shorter layout.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div>
      <SectionHeader
        title="Personal Information"
        description="Contact details shown at the top of your resume. Only fill in the links you want to share."
      />

      <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-5">
        <Field id="rc-fullName" label="Full name" required>
          <input
            id="rc-fullName"
            type="text"
            autoComplete="name"
            value={personal.fullName}
            onChange={(e) => update('fullName', e.target.value)}
            placeholder="Your full name"
            className={INPUT_CLASS}
          />
        </Field>

        <Field id="rc-title" label="Professional title" hint="Optional">
          <input
            id="rc-title"
            type="text"
            value={personal.title}
            onChange={(e) => update('title', e.target.value)}
            placeholder="e.g. Software Engineer or Data Analyst"
            className={INPUT_CLASS}
          />
        </Field>

        <Field id="rc-email" label="Email address" required error={emailError}>
          <input
            id="rc-email"
            type="email"
            autoComplete="email"
            value={personal.email}
            onChange={(e) => update('email', e.target.value)}
            placeholder="name@example.com"
            aria-invalid={Boolean(emailError)}
            className={INPUT_CLASS}
          />
        </Field>

        <Field id="rc-phone" label="Phone number">
          <input
            id="rc-phone"
            type="tel"
            autoComplete="tel"
            value={personal.phone}
            onChange={(e) => update('phone', e.target.value)}
            placeholder="+1 (555) 000-0000"
            className={INPUT_CLASS}
          />
        </Field>

        <Field id="rc-location" label="Location" hint="City and region">
          <input
            id="rc-location"
            type="text"
            value={personal.location}
            onChange={(e) => update('location', e.target.value)}
            placeholder="e.g. Bengaluru, IN or Austin, TX"
            className={INPUT_CLASS}
          />
        </Field>

        <Field id="rc-linkedin" label="LinkedIn" error={linkedinError}>
          <input
            id="rc-linkedin"
            type="url"
            value={personal.linkedin}
            onChange={(e) => update('linkedin', e.target.value)}
            placeholder="linkedin.com/in/username"
            aria-invalid={Boolean(linkedinError)}
            className={INPUT_CLASS}
          />
        </Field>

        <Field id="rc-github" label="GitHub" error={githubError}>
          <input
            id="rc-github"
            type="url"
            value={personal.github}
            onChange={(e) => update('github', e.target.value)}
            placeholder="github.com/username"
            aria-invalid={Boolean(githubError)}
            className={INPUT_CLASS}
          />
        </Field>

        <Field id="rc-portfolio" label="Portfolio or website" error={portfolioError}>
          <input
            id="rc-portfolio"
            type="url"
            value={personal.portfolio}
            onChange={(e) => update('portfolio', e.target.value)}
            placeholder="yourdomain.com"
            aria-invalid={Boolean(portfolioError)}
            className={INPUT_CLASS}
          />
        </Field>
      </div>

      <div className="mt-7 pt-6 border-t border-line">
        <div className="mb-1.5 flex items-center justify-between gap-3">
          <label htmlFor="rc-summary" className="text-xs font-medium text-ink-secondary">
            Professional summary
          </label>
          <div className="flex items-center gap-3">
            <span className="font-mono text-[11px] tabular-nums text-ink-muted">
              {summaryWords} {summaryWords === 1 ? 'word' : 'words'}
            </span>
            <button
              type="button"
              onClick={onOpenAiSummary}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-sage hover:underline underline-offset-4"
            >
              <Wand2 className="h-3.5 w-3.5" />
              Refine with AI
            </button>
          </div>
        </div>
        <textarea
          id="rc-summary"
          rows={4}
          value={personal.summary}
          onChange={(e) => update('summary', e.target.value)}
          placeholder="Two to four sentences covering your background, key focus areas, and the kind of work you do."
          className={TEXTAREA_CLASS}
        />
      </div>
    </div>
  );
}
