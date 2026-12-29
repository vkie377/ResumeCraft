import type { ResumeData } from '../../types/resume';
import { getContactItems, renderSectionBody } from './templateSections';

export function ClassicAtsTemplate({ resume }: { resume: ResumeData }) {
  const { personal, sections } = resume;
  const contacts = getContactItems(personal);

  return (
    <div className="rc-doc-pad">
      <header className="text-center pb-3 border-b rc-doc-accent-rule">
        {personal.fullName.trim() ? (
          <h1 className="rc-doc-heading text-[1.95em] font-semibold tracking-tight leading-tight">
            {personal.fullName.trim()}
          </h1>
        ) : null}
        {personal.title.trim() ? (
          <p className="mt-1 text-[1.03em] rc-doc-accent font-medium">{personal.title.trim()}</p>
        ) : null}
        {contacts.length > 0 ? (
          <div className="mt-2 flex flex-wrap items-center justify-center gap-x-2 gap-y-0.5 text-[0.86em] rc-doc-muted">
            {contacts.map((item, idx) => (
              <span key={item.key} className="inline-flex items-center gap-2">
                {idx > 0 ? <span aria-hidden="true">·</span> : null}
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
          const body = renderSectionBody(resume, section.key, { variant: 'classic' });
          if (!body) return null;
          return (
            <section key={section.key}>
              <h2 className="rc-doc-section-title rc-doc-heading rc-doc-accent text-[0.96em] font-semibold tracking-[0.04em] border-b rc-doc-rule pb-1 mb-1.5">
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
