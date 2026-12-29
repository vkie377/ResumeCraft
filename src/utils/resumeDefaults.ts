import type {
  DesignSettings,
  ResumeData,
  SectionConfig,
  SectionKey,
  SkillsData,
} from '../types/resume';

export function createId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `rc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 9)}`;
}

export const DEFAULT_SECTIONS: SectionConfig[] = [
  { key: 'summary', label: 'Summary', enabled: true, optional: false },
  { key: 'experience', label: 'Experience', enabled: true, optional: false },
  { key: 'education', label: 'Education', enabled: true, optional: false },
  { key: 'projects', label: 'Projects', enabled: true, optional: false },
  { key: 'skills', label: 'Skills', enabled: true, optional: false },
  { key: 'certifications', label: 'Certifications', enabled: false, optional: true },
  { key: 'awards', label: 'Awards & Achievements', enabled: false, optional: true },
  { key: 'publications', label: 'Publications', enabled: false, optional: true },
  { key: 'volunteering', label: 'Volunteer Experience', enabled: false, optional: true },
  { key: 'extracurricular', label: 'Extracurricular Activities', enabled: false, optional: true },
  { key: 'languages', label: 'Languages', enabled: false, optional: true },
  { key: 'coursework', label: 'Relevant Coursework', enabled: false, optional: true },
  { key: 'references', label: 'References', enabled: false, optional: true },
];

export const DEFAULT_DESIGN: DesignSettings = {
  template: 'classic',
  fontFamily: 'serif',
  fontSize: 'standard',
  accentColor: 'sage',
  pageMargin: 'standard',
  lineSpacing: 'balanced',
  pageTarget: 1,
  autoFit: true,
};

export function createEmptySkills(): SkillsData {
  return {
    technical: [],
    languages: [],
    frameworks: [],
    tools: [],
    soft: [],
  };
}

export function createEmptyResume(): ResumeData {
  return {
    personal: {
      fullName: '',
      title: '',
      email: '',
      phone: '',
      location: '',
      linkedin: '',
      github: '',
      portfolio: '',
      summary: '',
    },
    education: [],
    experience: [],
    projects: [],
    skills: createEmptySkills(),
    certifications: [],
    awards: [],
    publications: [],
    volunteering: [],
    extracurricular: [],
    languages: [],
    coursework: [],
    references: [],
    referencesOnRequest: false,
    sections: DEFAULT_SECTIONS.map((section) => ({ ...section })),
    design: { ...DEFAULT_DESIGN },
  };
}

export function getAllSkills(skills: SkillsData): string[] {
  return [
    ...skills.technical,
    ...skills.languages,
    ...skills.frameworks,
    ...skills.tools,
    ...skills.soft,
  ]
    .map((s) => s.trim())
    .filter(Boolean);
}

export function isSectionFilled(resume: ResumeData, key: SectionKey): boolean {
  switch (key) {
    case 'summary':
      return resume.personal.summary.trim().length > 0;
    case 'experience':
      return resume.experience.some((e) => Boolean(e.company.trim() || e.jobTitle.trim()));
    case 'education':
      return resume.education.some((e) => Boolean(e.institution.trim() || e.degree.trim()));
    case 'projects':
      return resume.projects.some((p) => Boolean(p.name.trim() || p.description.trim()));
    case 'skills':
      return getAllSkills(resume.skills).length > 0;
    case 'certifications':
      return resume.certifications.some((c) => Boolean(c.name.trim()));
    case 'awards':
      return resume.awards.some((a) => Boolean(a.title.trim()));
    case 'publications':
      return resume.publications.some((p) => Boolean(p.title.trim()));
    case 'volunteering':
      return resume.volunteering.some((v) => Boolean(v.organization.trim() || v.role.trim()));
    case 'extracurricular':
      return resume.extracurricular.some((e) => Boolean(e.organization.trim() || e.role.trim()));
    case 'languages':
      return resume.languages.some((l) => Boolean(l.language.trim()));
    case 'coursework':
      return resume.coursework.some((c) => Boolean(c.course.trim()));
    case 'references':
      return resume.referencesOnRequest || resume.references.some((r) => Boolean(r.name.trim()));
  }
}

export function isPersonalFilled(resume: ResumeData): boolean {
  const { fullName, email, phone, title, location } = resume.personal;
  return Boolean(fullName.trim() || email.trim() || phone.trim() || title.trim() || location.trim());
}

export function hasResumeContent(resume: ResumeData): boolean {
  if (isPersonalFilled(resume)) return true;
  return resume.sections.some((section) => isSectionFilled(resume, section.key));
}

export function getCompletionStats(resume: ResumeData): { completed: number; total: number; percent: number } {
  const enabledSections = resume.sections.filter((s) => s.enabled);
  const total = 1 + enabledSections.length;
  const completed =
    (isPersonalFilled(resume) ? 1 : 0) +
    enabledSections.filter((s) => isSectionFilled(resume, s.key)).length;
  return {
    completed,
    total,
    percent: total === 0 ? 0 : Math.round((completed / total) * 100),
  };
}

export function formatDateRange(start: string, end: string, current?: boolean): string {
  const s = start.trim();
  const e = current ? 'Present' : end.trim();
  if (s && e) return `${s} – ${e}`;
  return s || e;
}

export const TEMPLATE_META = [
  {
    id: 'classic' as const,
    name: 'Classic ATS',
    tagline: 'Single-column traditional layout',
    description: 'Clear horizontal dividers and predictable top-to-bottom reading order suited for automated screening systems.',
    recommendedFont: 'serif' as const,
  },
  {
    id: 'modern' as const,
    name: 'Modern',
    tagline: 'Balanced two-column layout',
    description: 'Places skills, education, and links in a quiet tinted sidebar beside your primary experience track.',
    recommendedFont: 'sans' as const,
  },
  {
    id: 'minimal' as const,
    name: 'Minimal',
    tagline: 'Editorial typography and whitespace',
    description: 'Restrained display heading, generous margins, and aligned date rails inspired by printed monographs.',
    recommendedFont: 'editorial' as const,
  },
  {
    id: 'technical' as const,
    name: 'Technical',
    tagline: 'Structured developer layout',
    description: 'Crisp monospace dates and stack labels with compact vertical rhythm for engineering and research roles.',
    recommendedFont: 'technical' as const,
  },
];

export const ACCENT_SWATCHES = [
  { id: 'sage' as const, label: 'Deep Sage', swatchClass: 'bg-[#354c40]' },
  { id: 'charcoal' as const, label: 'Charcoal', swatchClass: 'bg-[#1d1f1d]' },
  { id: 'slate' as const, label: 'Slate Ink', swatchClass: 'bg-[#2c3e50]' },
  { id: 'umber' as const, label: 'Warm Umber', swatchClass: 'bg-[#4d3e33]' },
  { id: 'forest' as const, label: 'Muted Forest', swatchClass: 'bg-[#243b30]' },
  { id: 'graphite' as const, label: 'Graphite', swatchClass: 'bg-[#454a4d]' },
];

export const FONT_OPTIONS = [
  { id: 'serif' as const, label: 'Classic Serif', sample: 'Source Serif 4' },
  { id: 'editorial' as const, label: 'Editorial Pair', sample: 'Fraunces + Jakarta' },
  { id: 'sans' as const, label: 'Clean Sans', sample: 'Plus Jakarta Sans' },
  { id: 'technical' as const, label: 'Technical Mono', sample: 'Jakarta + IBM Plex Mono' },
];
