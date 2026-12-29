import type { PersonalInfo, ResumeData, SectionKey } from '../../types/resume';
import { formatDateRange } from '../../utils/resumeDefaults';
import { formatDisplayUrl, sanitizeHref } from '../../utils/url';

export function SafeLink({
  rawUrl,
  label,
  className = 'hover:underline',
}: {
  rawUrl: string;
  label?: string;
  className?: string;
}) {
  const display = (label ?? formatDisplayUrl(rawUrl)).trim();
  if (!display) return null;
  const href = sanitizeHref(rawUrl);
  if (!href) return <span>{display}</span>;
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={className}>
      {display}
    </a>
  );
}

export function getContactItems(personal: PersonalInfo): Array<{ key: string; text: string; href?: string }> {
  const items: Array<{ key: string; text: string; href?: string }> = [];
  if (personal.email.trim()) {
    items.push({ key: 'email', text: personal.email.trim(), href: sanitizeHref(personal.email) ?? undefined });
  }
  if (personal.phone.trim()) {
    items.push({ key: 'phone', text: personal.phone.trim() });
  }
  if (personal.location.trim()) {
    items.push({ key: 'location', text: personal.location.trim() });
  }
  if (personal.linkedin.trim()) {
    items.push({ key: 'linkedin', text: formatDisplayUrl(personal.linkedin), href: sanitizeHref(personal.linkedin) ?? undefined });
  }
  if (personal.github.trim()) {
    items.push({ key: 'github', text: formatDisplayUrl(personal.github), href: sanitizeHref(personal.github) ?? undefined });
  }
  if (personal.portfolio.trim()) {
    items.push({ key: 'portfolio', text: formatDisplayUrl(personal.portfolio), href: sanitizeHref(personal.portfolio) ?? undefined });
  }
  return items;
}

export function getSkillGroups(resume: ResumeData): Array<{ label: string; items: string[] }> {
  return [
    { label: 'Technical', items: resume.skills.technical },
    { label: 'Languages', items: resume.skills.languages },
    { label: 'Frameworks', items: resume.skills.frameworks },
    { label: 'Tools', items: resume.skills.tools },
    { label: 'Soft Skills', items: resume.skills.soft },
  ].filter((g) => g.items.length > 0);
}

interface SectionRenderOptions {
  variant: 'classic' | 'modern-main' | 'modern-side' | 'minimal' | 'technical';
}

export function renderSectionBody(
  resume: ResumeData,
  key: SectionKey,
  { variant }: SectionRenderOptions,
) {
  const isMonoMeta = variant === 'technical';
  const metaClass = isMonoMeta
    ? 'font-mono text-[0.78em] tabular-nums rc-doc-muted'
    : 'text-[0.86em] tabular-nums rc-doc-muted';

  switch (key) {
    case 'summary': {
      const text = resume.personal.summary.trim();
      if (!text) return null;
      return <p className="text-[0.95em]">{text}</p>;
    }

    case 'experience': {
      const items = resume.experience.filter(
        (e) => e.company.trim() || e.jobTitle.trim() || e.responsibilities.some((b) => b.trim()) || e.achievements.some((b) => b.trim()),
      );
      if (items.length === 0) return null;
      return (
        <div className="space-y-3.5">
          {items.map((item) => {
            const dates = formatDateRange(item.startDate, item.endDate, item.current);
            const bullets = [...item.responsibilities, ...item.achievements].filter((b) => b.trim());
            const subline = [item.company.trim(), item.employmentType.trim(), item.location.trim()]
              .filter(Boolean)
              .join(' · ');
            return (
              <div key={item.id} className="rc-doc-item">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                  <div className="font-semibold text-[1em]">
                    {item.jobTitle.trim() || item.company.trim()}
                    {variant === 'technical' && item.jobTitle.trim() && item.company.trim() ? (
                      <span className="font-normal rc-doc-muted"> — {item.company.trim()}</span>
                    ) : null}
                  </div>
                  {dates ? <span className={`${metaClass} shrink-0`}>{dates}</span> : null}
                </div>
                {variant !== 'technical' && subline ? (
                  <div className="text-[0.9em] rc-doc-muted mt-0.5">{subline}</div>
                ) : null}
                {variant === 'technical' && (item.employmentType.trim() || item.location.trim()) ? (
                  <div className="font-mono text-[0.76em] rc-doc-muted mt-0.5">
                    {[item.employmentType.trim(), item.location.trim()].filter(Boolean).join(' · ')}
                  </div>
                ) : null}
                {bullets.length > 0 ? (
                  <ul className="mt-1.5 list-disc pl-4.5 space-y-1 text-[0.94em]">
                    {bullets.map((bullet, idx) => (
                      <li key={`${item.id}-b-${idx}`} className="pl-0.5">
                        {bullet.trim()}
                      </li>
                    ))}
                  </ul>
                ) : null}
              </div>
            );
          })}
        </div>
      );
    }

    case 'education': {
      const items = resume.education.filter((e) => e.institution.trim() || e.degree.trim());
      if (items.length === 0) return null;
      return (
        <div className="space-y-2.5">
          {items.map((item) => {
            const dates = formatDateRange(item.startDate, item.endDate);
            const degreeLine = [item.degree.trim(), item.specialization.trim()].filter(Boolean).join(', ');
            if (variant === 'modern-side') {
              return (
                <div key={item.id} className="rc-doc-item text-[0.9em]">
                  <div className="font-semibold">{item.institution.trim()}</div>
                  {degreeLine ? <div className="mt-0.5">{degreeLine}</div> : null}
                  <div className="text-[0.86em] rc-doc-muted tabular-nums mt-0.5">
                    {[dates, item.gpa.trim() ? `GPA ${item.gpa.trim()}` : ''].filter(Boolean).join(' · ')}
                  </div>
                  {item.coursework.trim() ? (
                    <div className="text-[0.84em] rc-doc-muted mt-1">
                      Coursework: {item.coursework.trim()}
                    </div>
                  ) : null}
                </div>
              );
            }
            return (
              <div key={item.id} className="rc-doc-item">
                <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                  <div className="font-semibold text-[0.98em]">{item.institution.trim()}</div>
                  {dates ? <span className={`${metaClass} shrink-0`}>{dates}</span> : null}
                </div>
                {(degreeLine || item.gpa.trim()) ? (
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4 text-[0.93em] mt-0.5">
                    <span>{degreeLine}</span>
                    {item.gpa.trim() ? (
                      <span className={`${metaClass} shrink-0`}>GPA: {item.gpa.trim()}</span>
                    ) : null}
                  </div>
                ) : null}
                {item.coursework.trim() ? (
                  <p className="text-[0.88em] rc-doc-muted mt-1">
                    <span className="font-medium text-inherit">Coursework:</span> {item.coursework.trim()}
                  </p>
                ) : null}
              </div>
            );
          })}
        </div>
      );
    }

    case 'projects': {
      const items = resume.projects.filter((p) => p.name.trim() || p.description.trim());
      if (items.length === 0) return null;
      return (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="rc-doc-item">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                <div className="font-semibold text-[0.98em]">{item.name.trim()}</div>
                {(item.projectUrl.trim() || item.githubUrl.trim()) ? (
                  <div className={`${metaClass} flex flex-wrap items-center gap-x-2`}>
                    {item.projectUrl.trim() ? <SafeLink rawUrl={item.projectUrl} /> : null}
                    {item.projectUrl.trim() && item.githubUrl.trim() ? <span aria-hidden="true">·</span> : null}
                    {item.githubUrl.trim() ? <SafeLink rawUrl={item.githubUrl} /> : null}
                  </div>
                ) : null}
              </div>
              {item.description.trim() ? (
                <p className="text-[0.93em] mt-1">{item.description.trim()}</p>
              ) : null}
              {item.technologies.trim() ? (
                <p className={`${variant === 'technical' ? 'font-mono text-[0.8em]' : 'text-[0.86em]'} rc-doc-muted mt-1`}>
                  Stack: {item.technologies.trim()}
                </p>
              ) : null}
            </div>
          ))}
        </div>
      );
    }

    case 'skills': {
      const groups = getSkillGroups(resume);
      if (groups.length === 0) return null;
      if (variant === 'modern-side') {
        return (
          <div className="space-y-2 text-[0.88em]">
            {groups.map((g) => (
              <div key={g.label} className="rc-doc-item">
                <div className="font-semibold">{g.label}</div>
                <div className="rc-doc-muted mt-0.5">{g.items.join(', ')}</div>
              </div>
            ))}
          </div>
        );
      }
      if (variant === 'technical') {
        return (
          <div className="space-y-1 text-[0.92em]">
            {groups.map((g) => (
              <div key={g.label} className="grid grid-cols-[120px_1fr] gap-3 rc-doc-item">
                <span className="font-mono text-[0.84em] rc-doc-accent">{g.label}</span>
                <span>{g.items.join(', ')}</span>
              </div>
            ))}
          </div>
        );
      }
      return (
        <div className="space-y-1 text-[0.93em]">
          {groups.map((g) => (
            <div key={g.label} className="rc-doc-item">
              <span className="font-semibold">{g.label}: </span>
              <span>{g.items.join(', ')}</span>
            </div>
          ))}
        </div>
      );
    }

    case 'certifications': {
      const items = resume.certifications.filter((c) => c.name.trim());
      if (items.length === 0) return null;
      return (
        <div className="space-y-1.5 text-[0.92em]">
          {items.map((item) => (
            <div key={item.id} className="rc-doc-item flex flex-wrap items-baseline justify-between gap-x-3">
              <div>
                <span className="font-semibold">{item.name.trim()}</span>
                {item.issuer.trim() ? <span className="rc-doc-muted"> · {item.issuer.trim()}</span> : null}
                {item.credentialUrl.trim() ? (
                  <span className="rc-doc-muted">
                    {' '}· <SafeLink rawUrl={item.credentialUrl} label="Credential" />
                  </span>
                ) : null}
              </div>
              {item.date.trim() ? <span className={`${metaClass} shrink-0`}>{item.date.trim()}</span> : null}
            </div>
          ))}
        </div>
      );
    }

    case 'awards': {
      const items = resume.awards.filter((a) => a.title.trim());
      if (items.length === 0) return null;
      return (
        <div className="space-y-2 text-[0.92em]">
          {items.map((item) => (
            <div key={item.id} className="rc-doc-item">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <div>
                  <span className="font-semibold">{item.title.trim()}</span>
                  {item.issuer.trim() ? <span className="rc-doc-muted"> · {item.issuer.trim()}</span> : null}
                </div>
                {item.date.trim() ? <span className={`${metaClass} shrink-0`}>{item.date.trim()}</span> : null}
              </div>
              {item.description.trim() ? <p className="rc-doc-muted mt-0.5 text-[0.95em]">{item.description.trim()}</p> : null}
            </div>
          ))}
        </div>
      );
    }

    case 'publications': {
      const items = resume.publications.filter((p) => p.title.trim());
      if (items.length === 0) return null;
      return (
        <div className="space-y-2 text-[0.92em]">
          {items.map((item) => (
            <div key={item.id} className="rc-doc-item">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <div>
                  <span className="font-semibold">{item.title.trim()}</span>
                  {item.publisher.trim() ? <span className="rc-doc-muted"> · {item.publisher.trim()}</span> : null}
                  {item.url.trim() ? (
                    <span className="rc-doc-muted">
                      {' '}· <SafeLink rawUrl={item.url} />
                    </span>
                  ) : null}
                </div>
                {item.date.trim() ? <span className={`${metaClass} shrink-0`}>{item.date.trim()}</span> : null}
              </div>
              {item.summary.trim() ? <p className="rc-doc-muted mt-0.5 text-[0.95em]">{item.summary.trim()}</p> : null}
            </div>
          ))}
        </div>
      );
    }

    case 'volunteering':
    case 'extracurricular': {
      const list = key === 'volunteering' ? resume.volunteering : resume.extracurricular;
      const items = list.filter((v) => v.organization.trim() || v.role.trim());
      if (items.length === 0) return null;
      return (
        <div className="space-y-2 text-[0.92em]">
          {items.map((item) => (
            <div key={item.id} className="rc-doc-item">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <div>
                  <span className="font-semibold">{item.role.trim() || item.organization.trim()}</span>
                  {item.role.trim() && item.organization.trim() ? (
                    <span className="rc-doc-muted"> · {item.organization.trim()}</span>
                  ) : null}
                </div>
                {item.duration.trim() ? <span className={`${metaClass} shrink-0`}>{item.duration.trim()}</span> : null}
              </div>
              {item.description.trim() ? <p className="mt-0.5 text-[0.95em]">{item.description.trim()}</p> : null}
            </div>
          ))}
        </div>
      );
    }

    case 'languages': {
      const items = resume.languages.filter((l) => l.language.trim());
      if (items.length === 0) return null;
      if (variant === 'modern-side') {
        return (
          <div className="space-y-1 text-[0.88em]">
            {items.map((l) => (
              <div key={l.id} className="flex justify-between gap-2">
                <span className="font-medium">{l.language.trim()}</span>
                {l.proficiency.trim() ? <span className="rc-doc-muted">{l.proficiency.trim()}</span> : null}
              </div>
            ))}
          </div>
        );
      }
      return (
        <p className="text-[0.93em]">
          {items
            .map((l) => (l.proficiency.trim() ? `${l.language.trim()} (${l.proficiency.trim()})` : l.language.trim()))
            .join(' · ')}
        </p>
      );
    }

    case 'coursework': {
      const items = resume.coursework.filter((c) => c.course.trim());
      if (items.length === 0) return null;
      if (items.every((c) => !c.institution.trim() && !c.term.trim())) {
        return <p className="text-[0.92em]">{items.map((c) => c.course.trim()).join(' · ')}</p>;
      }
      return (
        <div className="space-y-1 text-[0.92em]">
          {items.map((c) => (
            <div key={c.id} className="flex flex-wrap justify-between gap-x-3 rc-doc-item">
              <span>
                <span className="font-medium">{c.course.trim()}</span>
                {c.institution.trim() ? <span className="rc-doc-muted"> · {c.institution.trim()}</span> : null}
              </span>
              {c.term.trim() ? <span className={metaClass}>{c.term.trim()}</span> : null}
            </div>
          ))}
        </div>
      );
    }

    case 'references': {
      const items = resume.references.filter((r) => r.name.trim());
      if (!resume.referencesOnRequest && items.length === 0) return null;
      if (resume.referencesOnRequest && items.length === 0) {
        return <p className="text-[0.92em] rc-doc-muted">Available upon request.</p>;
      }
      return (
        <div className={variant === 'modern-side' ? 'space-y-2 text-[0.88em]' : 'grid grid-cols-2 gap-4 text-[0.92em]'}>
          {items.map((r) => (
            <div key={r.id} className="rc-doc-item">
              <div className="font-semibold">{r.name.trim()}</div>
              {(r.role.trim() || r.organization.trim()) ? (
                <div className="rc-doc-muted text-[0.92em]">
                  {[r.role.trim(), r.organization.trim()].filter(Boolean).join(', ')}
                </div>
              ) : null}
              {r.contact.trim() ? <div className="rc-doc-muted text-[0.9em]">{r.contact.trim()}</div> : null}
            </div>
          ))}
        </div>
      );
    }
  }
}
