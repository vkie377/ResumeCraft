import { Plus } from 'lucide-react';
import type { ResumeData, SectionKey } from '../../../types/resume';
import { createId } from '../../../utils/resumeDefaults';
import { isValidUrlInput } from '../../../utils/url';
import {
  EntryToolbar,
  Field,
  INPUT_CLASS,
  SectionHeader,
  TEXTAREA_CLASS,
  moveArrayItem,
} from './FormControls';

export type OptionalSectionKey = Extract<
  SectionKey,
  | 'certifications'
  | 'awards'
  | 'publications'
  | 'volunteering'
  | 'extracurricular'
  | 'languages'
  | 'coursework'
  | 'references'
>;

interface AdditionalSectionsFormProps {
  sectionKey: OptionalSectionKey;
  resume: ResumeData;
  enabled: boolean;
  onUpdateResume: (updater: (prev: ResumeData) => ResumeData) => void;
  onToggleEnabled: () => void;
  onConfirmDelete: (title: string, description: string, action: () => void) => void;
}

const META: Record<OptionalSectionKey, { title: string; description: string; addLabel: string; emptyHint: string }> = {
  certifications: {
    title: 'Certifications',
    description: 'Verified professional licenses, credentials, and completed certificates.',
    addLabel: 'Add certification',
    emptyHint: 'Include the certificate name, issuing organization, and completion date.',
  },
  awards: {
    title: 'Awards & Achievements',
    description: 'Scholarships, honors, competitions, or notable recognition.',
    addLabel: 'Add award',
    emptyHint: 'Highlight distinctions relevant to your academic or professional background.',
  },
  publications: {
    title: 'Publications',
    description: 'Peer-reviewed papers, conference proceedings, technical articles, or reports.',
    addLabel: 'Add publication',
    emptyHint: 'Provide the title, venue or publisher, date, and an optional link.',
  },
  volunteering: {
    title: 'Volunteer Experience',
    description: 'Community work, mentoring, or nonprofit contributions.',
    addLabel: 'Add volunteer role',
    emptyHint: 'List your role, organization, timeframe, and a short summary of your contribution.',
  },
  extracurricular: {
    title: 'Extracurricular Activities',
    description: 'Student clubs, societies, leadership committees, or campus initiatives.',
    addLabel: 'Add activity',
    emptyHint: 'Include organizations where you took an active or organizing role.',
  },
  languages: {
    title: 'Languages',
    description: 'Spoken or written languages and your working proficiency.',
    addLabel: 'Add language',
    emptyHint: 'For example: English (Native), Hindi (Fluent), Spanish (Conversational).',
  },
  coursework: {
    title: 'Relevant Coursework',
    description: 'Standalone list of key subjects or specialized workshops.',
    addLabel: 'Add course',
    emptyHint: 'Useful if you want coursework displayed in its own dedicated section.',
  },
  references: {
    title: 'References',
    description: 'Professional or academic referees, or a simple note stating availability upon request.',
    addLabel: 'Add reference',
    emptyHint: 'Only list referee contact details if you have their permission.',
  },
};

export function AdditionalSectionsForm({
  sectionKey,
  resume,
  enabled,
  onUpdateResume,
  onToggleEnabled,
  onConfirmDelete,
}: AdditionalSectionsFormProps) {
  const info = META[sectionKey];
  const list = resume[sectionKey];

  const handleAdd = () => {
    onUpdateResume((prev) => {
      switch (sectionKey) {
        case 'certifications':
          return { ...prev, certifications: [...prev.certifications, { id: createId(), name: '', issuer: '', date: '', credentialUrl: '' }] };
        case 'awards':
          return { ...prev, awards: [...prev.awards, { id: createId(), title: '', issuer: '', date: '', description: '' }] };
        case 'publications':
          return { ...prev, publications: [...prev.publications, { id: createId(), title: '', publisher: '', date: '', url: '', summary: '' }] };
        case 'volunteering':
          return { ...prev, volunteering: [...prev.volunteering, { id: createId(), organization: '', role: '', duration: '', description: '' }] };
        case 'extracurricular':
          return { ...prev, extracurricular: [...prev.extracurricular, { id: createId(), organization: '', role: '', duration: '', description: '' }] };
        case 'languages':
          return { ...prev, languages: [...prev.languages, { id: createId(), language: '', proficiency: '' }] };
        case 'coursework':
          return { ...prev, coursework: [...prev.coursework, { id: createId(), course: '', institution: '', term: '' }] };
        case 'references':
          return { ...prev, references: [...prev.references, { id: createId(), name: '', role: '', organization: '', contact: '' }] };
      }
    });
  };

  const clearSection = () => {
    onConfirmDelete(
      `Remove all entries in ${info.title}?`,
      `This will clear ${info.title} and hide it from your resume until you add new entries.`,
      () =>
        onUpdateResume((prev) => ({
          ...prev,
          [sectionKey]: [],
          ...(sectionKey === 'references' ? { referencesOnRequest: false } : {}),
          sections: prev.sections.map((s) => (s.key === sectionKey ? { ...s, enabled: false } : s)),
        })),
    );
  };

  const patchItem = (id: string, patch: Record<string, string>) => {
    onUpdateResume((prev) => ({
      ...prev,
      [sectionKey]: prev[sectionKey].map((item) => (item.id === id ? { ...item, ...patch } : item)),
    }));
  };

  const reorder = (from: number, to: number) => {
    onUpdateResume((prev) => ({
      ...prev,
      [sectionKey]: moveArrayItem(prev[sectionKey] as Array<{ id: string }>, from, to),
    }));
  };

  const deleteItem = (id: string, label: string) => {
    onConfirmDelete(`Delete "${label}"?`, 'This entry will be removed from your resume.', () =>
      onUpdateResume((prev) => ({
        ...prev,
        [sectionKey]: (prev[sectionKey] as Array<{ id: string }>).filter((i) => i.id !== id),
      })),
    );
  };

  return (
    <div>
      <SectionHeader
        title={info.title}
        description={info.description}
        enabled={enabled}
        onToggleEnabled={onToggleEnabled}
        hasItems={list.length > 0 || (sectionKey === 'references' && resume.referencesOnRequest)}
        onClearSection={clearSection}
      />

      {sectionKey === 'references' ? (
        <label className="mt-5 inline-flex items-center gap-2.5 text-sm text-ink cursor-pointer">
          <input
            type="checkbox"
            checked={resume.referencesOnRequest}
            onChange={(e) =>
              onUpdateResume((prev) => ({ ...prev, referencesOnRequest: e.target.checked }))
            }
            className="h-4 w-4 rounded border-line-strong accent-sage"
          />
          Display “Available upon request.” when no individual references are listed
        </label>
      ) : null}

      {list.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed border-line-strong bg-surface-subtle/60 px-6 py-9 text-center">
          <p className="text-sm font-medium text-ink">No {info.title.toLowerCase()} added yet</p>
          <p className="mt-1 text-xs text-ink-muted">{info.emptyHint}</p>
          <button
            type="button"
            onClick={handleAdd}
            className="mt-5 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-sage px-4 py-2 text-sm font-medium text-white hover:bg-sage-hover rc-transition"
          >
            <Plus className="h-4 w-4" />
            {info.addLabel}
          </button>
        </div>
      ) : (
        <div className="mt-6 space-y-7 divide-y divide-line">
          {sectionKey === 'certifications' &&
            resume.certifications.map((item, idx) => {
              const label = item.name.trim() || 'Untitled certification';
              const err = !isValidUrlInput(item.credentialUrl) ? 'Enter a valid URL.' : null;
              return (
                <div key={item.id} className={idx > 0 ? 'pt-7' : ''}>
                  <EntryToolbar label={label} index={idx} total={list.length} onMoveUp={() => reorder(idx, idx - 1)} onMoveDown={() => reorder(idx, idx + 1)} onDelete={() => deleteItem(item.id, label)} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field id={`cert-n-${item.id}`} label="Certification name" required className="sm:col-span-2">
                      <input id={`cert-n-${item.id}`} value={item.name} onChange={(e) => patchItem(item.id, { name: e.target.value })} placeholder="Credential name" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`cert-i-${item.id}`} label="Issuing organization">
                      <input id={`cert-i-${item.id}`} value={item.issuer} onChange={(e) => patchItem(item.id, { issuer: e.target.value })} placeholder="Issuer" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`cert-d-${item.id}`} label="Date">
                      <input id={`cert-d-${item.id}`} value={item.date} onChange={(e) => patchItem(item.id, { date: e.target.value })} placeholder="e.g. Oct 2024" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`cert-u-${item.id}`} label="Credential URL" hint="Optional" error={err} className="sm:col-span-2">
                      <input id={`cert-u-${item.id}`} value={item.credentialUrl} onChange={(e) => patchItem(item.id, { credentialUrl: e.target.value })} placeholder="Verification link" className={INPUT_CLASS} />
                    </Field>
                  </div>
                </div>
              );
            })}

          {sectionKey === 'awards' &&
            resume.awards.map((item, idx) => {
              const label = item.title.trim() || 'Untitled award';
              return (
                <div key={item.id} className={idx > 0 ? 'pt-7' : ''}>
                  <EntryToolbar label={label} index={idx} total={list.length} onMoveUp={() => reorder(idx, idx - 1)} onMoveDown={() => reorder(idx, idx + 1)} onDelete={() => deleteItem(item.id, label)} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field id={`aw-t-${item.id}`} label="Award title" required className="sm:col-span-2">
                      <input id={`aw-t-${item.id}`} value={item.title} onChange={(e) => patchItem(item.id, { title: e.target.value })} placeholder="Title" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`aw-i-${item.id}`} label="Issuer">
                      <input id={`aw-i-${item.id}`} value={item.issuer} onChange={(e) => patchItem(item.id, { issuer: e.target.value })} placeholder="Organization or event" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`aw-d-${item.id}`} label="Date">
                      <input id={`aw-d-${item.id}`} value={item.date} onChange={(e) => patchItem(item.id, { date: e.target.value })} placeholder="e.g. 2024" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`aw-desc-${item.id}`} label="Description" hint="Optional" className="sm:col-span-2">
                      <textarea id={`aw-desc-${item.id}`} rows={2} value={item.description} onChange={(e) => patchItem(item.id, { description: e.target.value })} placeholder="Brief context" className={TEXTAREA_CLASS} />
                    </Field>
                  </div>
                </div>
              );
            })}

          {sectionKey === 'publications' &&
            resume.publications.map((item, idx) => {
              const label = item.title.trim() || 'Untitled publication';
              const err = !isValidUrlInput(item.url) ? 'Enter a valid URL.' : null;
              return (
                <div key={item.id} className={idx > 0 ? 'pt-7' : ''}>
                  <EntryToolbar label={label} index={idx} total={list.length} onMoveUp={() => reorder(idx, idx - 1)} onMoveDown={() => reorder(idx, idx + 1)} onDelete={() => deleteItem(item.id, label)} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field id={`pub-t-${item.id}`} label="Title" required className="sm:col-span-2">
                      <input id={`pub-t-${item.id}`} value={item.title} onChange={(e) => patchItem(item.id, { title: e.target.value })} placeholder="Paper or article title" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`pub-p-${item.id}`} label="Publisher or venue">
                      <input id={`pub-p-${item.id}`} value={item.publisher} onChange={(e) => patchItem(item.id, { publisher: e.target.value })} placeholder="Journal, conference, or publication" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`pub-d-${item.id}`} label="Date">
                      <input id={`pub-d-${item.id}`} value={item.date} onChange={(e) => patchItem(item.id, { date: e.target.value })} placeholder="e.g. Nov 2024" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`pub-u-${item.id}`} label="Link / DOI URL" hint="Optional" error={err} className="sm:col-span-2">
                      <input id={`pub-u-${item.id}`} value={item.url} onChange={(e) => patchItem(item.id, { url: e.target.value })} placeholder="doi.org/..." className={INPUT_CLASS} />
                    </Field>
                    <Field id={`pub-s-${item.id}`} label="Summary" hint="Optional" className="sm:col-span-2">
                      <textarea id={`pub-s-${item.id}`} rows={2} value={item.summary} onChange={(e) => patchItem(item.id, { summary: e.target.value })} placeholder="One-line focus" className={TEXTAREA_CLASS} />
                    </Field>
                  </div>
                </div>
              );
            })}

          {(sectionKey === 'volunteering' || sectionKey === 'extracurricular') &&
            resume[sectionKey].map((item, idx) => {
              const label = item.role.trim() || item.organization.trim() || 'Untitled entry';
              return (
                <div key={item.id} className={idx > 0 ? 'pt-7' : ''}>
                  <EntryToolbar label={label} index={idx} total={list.length} onMoveUp={() => reorder(idx, idx - 1)} onMoveDown={() => reorder(idx, idx + 1)} onDelete={() => deleteItem(item.id, label)} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field id={`act-r-${item.id}`} label="Role" required>
                      <input id={`act-r-${item.id}`} value={item.role} onChange={(e) => patchItem(item.id, { role: e.target.value })} placeholder="Role or position" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`act-o-${item.id}`} label="Organization" required>
                      <input id={`act-o-${item.id}`} value={item.organization} onChange={(e) => patchItem(item.id, { organization: e.target.value })} placeholder="Organization or group" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`act-d-${item.id}`} label="Duration" className="sm:col-span-2">
                      <input id={`act-d-${item.id}`} value={item.duration} onChange={(e) => patchItem(item.id, { duration: e.target.value })} placeholder="e.g. Sep 2023 – May 2024" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`act-desc-${item.id}`} label="Description" className="sm:col-span-2">
                      <textarea id={`act-desc-${item.id}`} rows={2} value={item.description} onChange={(e) => patchItem(item.id, { description: e.target.value })} placeholder="What you organized or contributed" className={TEXTAREA_CLASS} />
                    </Field>
                  </div>
                </div>
              );
            })}

          {sectionKey === 'languages' &&
            resume.languages.map((item, idx) => {
              const label = item.language.trim() || 'Untitled language';
              return (
                <div key={item.id} className={idx > 0 ? 'pt-6' : ''}>
                  <EntryToolbar label={label} index={idx} total={list.length} onMoveUp={() => reorder(idx, idx - 1)} onMoveDown={() => reorder(idx, idx + 1)} onDelete={() => deleteItem(item.id, label)} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field id={`lang-n-${item.id}`} label="Language" required>
                      <input id={`lang-n-${item.id}`} value={item.language} onChange={(e) => patchItem(item.id, { language: e.target.value })} placeholder="e.g. English" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`lang-p-${item.id}`} label="Proficiency">
                      <input id={`lang-p-${item.id}`} value={item.proficiency} onChange={(e) => patchItem(item.id, { proficiency: e.target.value })} placeholder="e.g. Native, Fluent, Professional" className={INPUT_CLASS} />
                    </Field>
                  </div>
                </div>
              );
            })}

          {sectionKey === 'coursework' &&
            resume.coursework.map((item, idx) => {
              const label = item.course.trim() || 'Untitled course';
              return (
                <div key={item.id} className={idx > 0 ? 'pt-6' : ''}>
                  <EntryToolbar label={label} index={idx} total={list.length} onMoveUp={() => reorder(idx, idx - 1)} onMoveDown={() => reorder(idx, idx + 1)} onDelete={() => deleteItem(item.id, label)} />
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <Field id={`cw-c-${item.id}`} label="Course title" required className="sm:col-span-2">
                      <input id={`cw-c-${item.id}`} value={item.course} onChange={(e) => patchItem(item.id, { course: e.target.value })} placeholder="e.g. Algorithms & Data Structures" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`cw-t-${item.id}`} label="Term / year">
                      <input id={`cw-t-${item.id}`} value={item.term} onChange={(e) => patchItem(item.id, { term: e.target.value })} placeholder="e.g. Fall 2024" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`cw-i-${item.id}`} label="Institution" hint="Optional" className="sm:col-span-3">
                      <input id={`cw-i-${item.id}`} value={item.institution} onChange={(e) => patchItem(item.id, { institution: e.target.value })} placeholder="School or provider" className={INPUT_CLASS} />
                    </Field>
                  </div>
                </div>
              );
            })}

          {sectionKey === 'references' &&
            resume.references.map((item, idx) => {
              const label = item.name.trim() || 'Untitled reference';
              return (
                <div key={item.id} className={idx > 0 ? 'pt-7' : ''}>
                  <EntryToolbar label={label} index={idx} total={list.length} onMoveUp={() => reorder(idx, idx - 1)} onMoveDown={() => reorder(idx, idx + 1)} onDelete={() => deleteItem(item.id, label)} />
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <Field id={`ref-n-${item.id}`} label="Full name" required>
                      <input id={`ref-n-${item.id}`} value={item.name} onChange={(e) => patchItem(item.id, { name: e.target.value })} placeholder="Name" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`ref-r-${item.id}`} label="Title / relationship">
                      <input id={`ref-r-${item.id}`} value={item.role} onChange={(e) => patchItem(item.id, { role: e.target.value })} placeholder="e.g. Engineering Manager" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`ref-o-${item.id}`} label="Organization">
                      <input id={`ref-o-${item.id}`} value={item.organization} onChange={(e) => patchItem(item.id, { organization: e.target.value })} placeholder="Company or department" className={INPUT_CLASS} />
                    </Field>
                    <Field id={`ref-c-${item.id}`} label="Email or phone">
                      <input id={`ref-c-${item.id}`} value={item.contact} onChange={(e) => patchItem(item.id, { contact: e.target.value })} placeholder="Contact info" className={INPUT_CLASS} />
                    </Field>
                  </div>
                </div>
              );
            })}

          <div className="pt-6">
            <button
              type="button"
              onClick={handleAdd}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-line-strong bg-surface px-4 py-2 text-sm font-medium text-ink hover:bg-surface-subtle rc-transition"
            >
              <Plus className="h-4 w-4" />
              {info.addLabel}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
