import type { ResumeData } from '../../types/resume';
import { getContactItems, renderSectionBody } from './templateSections';

export function TechnicalTemplate({ resume }: { resume: ResumeData }) {
  const { personal, sections } = resume;
  const contacts = getContactItems(personal);

  return (
    <div className="rc-doc-pad">
      <header className="pb-3 border-b-2 rc-doc-accent-rule">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
          {personal.fullName.trim() ? (
            <h1 className="rc-doc-heading text-[1.85em] font-bold tracking-tight leading-tight">
              {personal.fullName.trim()}
            </h1>
          ) : null}
          {personal.title.trim() ? (
            <span className="font-mono text-[0.86em] rc-doc-accent">{personal.title.trim()}</span>
          ) : null}
        </div>
        {contacts.length > 0 ? (
          <div className="mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-0.5 font-mono text-[0.76em] rc-doc-muted">
            {contacts.map((item, idx) => (
              <span key={item.key} className="inline-flex items-center gap-2.5">
                {idx > 0 ? <span aria-hidden="true">|</span> : null}
                {item.href ? (
                  <a href={item.href} target="_blank" rel="noopener noreferrer" className="hover:underline">
                    {item.text}
                  </a>
                ) : (
                  <span>{item.text}</span>
                )}
              </span>
            ))}
          </div>
        ) : null}
      </header>

      <div className="mt-3.5 rc-doc-sections">
        {sections.map((section) => {
          if (!section.enabled) return null;
          const body = renderSectionBody(resume, section.key, { variant: 'technical' });
          if (!body) return null;
          return (
            <section key={section.key}>
              <h2 className="rc-doc-section-title font-mono text-[0.84em] font-medium rc-doc-accent border-b rc-doc-rule pb-0.5 mb-1.5">
                {section.label}
              </h2>
              {body}
            </section>
          );
        })}
      </div>
    </div>
  );
}
