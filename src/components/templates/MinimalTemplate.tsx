import type { ResumeData } from '../../types/resume';
import { getContactItems, renderSectionBody } from './templateSections';

export function MinimalTemplate({ resume }: { resume: ResumeData }) {
  const { personal, sections } = resume;
  const contacts = getContactItems(personal);

  return (
    <div className="rc-doc-pad">
      <header className="pb-4 border-b rc-doc-rule">
        {personal.fullName.trim() ? (
          <h1 className="rc-doc-heading text-[2.15em] font-normal tracking-[-0.02em] leading-[1.08]">
            {personal.fullName.trim()}
          </h1>
        ) : null}
        {personal.title.trim() ? (
          <p className="mt-1 text-[1.02em] rc-doc-muted">{personal.title.trim()}</p>
        ) : null}
        {contacts.length > 0 ? (
          <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[0.84em] rc-doc-muted">
            {contacts.map((item, idx) => (
              <span key={item.key} className="inline-flex items-center gap-2.5">
                {idx > 0 ? <span aria-hidden="true">/</span> : null}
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

      <div className="mt-5 rc-doc-sections">
        {sections.map((section) => {
          if (!section.enabled) return null;
          const body = renderSectionBody(resume, section.key, { variant: 'minimal' });
          if (!body) return null;
          return (
            <section key={section.key} className="grid grid-cols-[136px_1fr] gap-5 items-start">
              <h2 className="rc-doc-section-title text-[0.86em] font-medium rc-doc-accent pt-0.5">
                {section.label}
              </h2>
              <div>{body}</div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
