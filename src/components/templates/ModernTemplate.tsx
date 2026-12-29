import type { ResumeData, SectionKey } from '../../types/resume';
import { getContactItems, renderSectionBody } from './templateSections';

const SIDEBAR_KEYS = new Set<SectionKey>([
  'skills',
  'education',
  'languages',
  'certifications',
  'coursework',
  'references',
]);

export function ModernTemplate({ resume }: { resume: ResumeData }) {
  const { personal, sections } = resume;
  const contacts = getContactItems(personal);

  const sideSections = sections.filter((s) => s.enabled && SIDEBAR_KEYS.has(s.key));
  const mainSections = sections.filter((s) => s.enabled && !SIDEBAR_KEYS.has(s.key));

  return (
    <div className="rc-doc-pad">
      <div className="rc-modern-grid grid grid-cols-[216px_1fr] items-stretch">
        <aside className="rc-doc-accent-bg border-r rc-doc-rule p-5 rc-doc-sections">
          {contacts.length > 0 ? (
            <section>
              <h2 className="rc-doc-section-title rc-doc-heading rc-doc-accent text-[0.88em] font-semibold tracking-[0.03em] border-b rc-doc-rule pb-1 mb-1.5">
                Contact
              </h2>
              <div className="space-y-1 text-[0.84em] break-words">
                {contacts.map((item) => (
                  <div key={item.key}>
                    {item.href ? (
                      <a href={item.href} target="_blank" rel="noopener noreferrer" className="hover:underline">
                        {item.text}
                      </a>
                    ) : (
                      <span>{item.text}</span>
                    )}
                  </div>
                ))}
              </div>
            </section>
          ) : null}

          {sideSections.map((section) => {
            const body = renderSectionBody(resume, section.key, { variant: 'modern-side' });
            if (!body) return null;
            return (
              <section key={section.key}>
                <h2 className="rc-doc-section-title rc-doc-heading rc-doc-accent text-[0.88em] font-semibold tracking-[0.03em] border-b rc-doc-rule pb-1 mb-1.5">
                  {section.label}
                </h2>
                {body}
              </section>
            );
          })}
        </aside>

        <main className="pl-6 py-1">
          <header className="pb-4 border-b rc-doc-rule">
            {personal.fullName.trim() ? (
              <h1 className="rc-doc-heading text-[2em] font-semibold tracking-tight leading-tight">
                {personal.fullName.trim()}
              </h1>
            ) : null}
            {personal.title.trim() ? (
              <p className="mt-1 text-[1.04em] rc-doc-accent font-medium">{personal.title.trim()}</p>
            ) : null}
          </header>

          <div className="mt-4 rc-doc-sections">
            {mainSections.map((section) => {
              const body = renderSectionBody(resume, section.key, { variant: 'modern-main' });
              if (!body) return null;
              return (
                <section key={section.key}>
                  <h2 className="rc-doc-section-title rc-doc-heading rc-doc-accent text-[0.98em] font-semibold tracking-[0.02em] mb-1.5">
                    {section.label}
                  </h2>
                  {body}
                </section>
              );
            })}
          </div>
        </main>
      </div>
    </div>
  );
}
