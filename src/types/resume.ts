export type SectionKey =
  | 'summary'
  | 'experience'
  | 'education'
  | 'projects'
  | 'skills'
  | 'certifications'
  | 'awards'
  | 'publications'
  | 'volunteering'
  | 'extracurricular'
  | 'languages'
  | 'coursework'
  | 'references';

export type StepKey = 'personal' | SectionKey;

export interface SectionConfig {
  key: SectionKey;
  label: string;
  enabled: boolean;
  optional: boolean;
}

export interface PersonalInfo {
  fullName: string;
  title: string;
  email: string;
  phone: string;
  location: string;
  linkedin: string;
  github: string;
  portfolio: string;
  summary: string;
}

export interface EducationItem {
  id: string;
  institution: string;
  degree: string;
  specialization: string;
  startDate: string;
  endDate: string;
  gpa: string;
  coursework: string;
}

export interface ExperienceItem {
  id: string;
  company: string;
  jobTitle: string;
  employmentType: string;
  location: string;
  startDate: string;
  endDate: string;
  current: boolean;
  responsibilities: string[];
  achievements: string[];
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  technologies: string;
  projectUrl: string;
  githubUrl: string;
}

export interface SkillsData {
  technical: string[];
  languages: string[];
  frameworks: string[];
  tools: string[];
  soft: string[];
}

export type SkillCategory = keyof SkillsData;

export interface CertificationItem {
  id: string;
  name: string;
  issuer: string;
  date: string;
  credentialUrl: string;
}

export interface AwardItem {
  id: string;
  title: string;
  issuer: string;
  date: string;
  description: string;
}

export interface PublicationItem {
  id: string;
  title: string;
  publisher: string;
  date: string;
  url: string;
  summary: string;
}

export interface VolunteerItem {
  id: string;
  organization: string;
  role: string;
  duration: string;
  description: string;
}

export interface ExtracurricularItem {
  id: string;
  organization: string;
  role: string;
  duration: string;
  description: string;
}

export interface LanguageItem {
  id: string;
  language: string;
  proficiency: string;
}

export interface CourseworkItem {
  id: string;
  course: string;
  institution: string;
  term: string;
}

export interface ReferenceItem {
  id: string;
  name: string;
  role: string;
  organization: string;
  contact: string;
}

export type TemplateId = 'classic' | 'modern' | 'minimal' | 'technical';
export type FontChoice = 'editorial' | 'serif' | 'sans' | 'technical';
export type FontSizeChoice = 'compact' | 'standard' | 'comfortable';
export type AccentChoice = 'sage' | 'charcoal' | 'slate' | 'umber' | 'forest' | 'graphite';
export type MarginChoice = 'narrow' | 'standard' | 'wide';
export type SpacingChoice = 'tight' | 'balanced' | 'relaxed';

export type PageTarget = 1 | 2;

export interface DesignSettings {
  template: TemplateId;
  fontFamily: FontChoice;
  fontSize: FontSizeChoice;
  accentColor: AccentChoice;
  pageMargin: MarginChoice;
  lineSpacing: SpacingChoice;
  pageTarget: PageTarget;
  autoFit: boolean;
}

export interface SavedResumeSummary {
  id: string;
  title: string;
  updatedAtMs: number;
  createdAtMs: number;
  template: TemplateId;
}

export interface ResumeData {
  personal: PersonalInfo;
  education: EducationItem[];
  experience: ExperienceItem[];
  projects: ProjectItem[];
  skills: SkillsData;
  certifications: CertificationItem[];
  awards: AwardItem[];
  publications: PublicationItem[];
  volunteering: VolunteerItem[];
  extracurricular: ExtracurricularItem[];
  languages: LanguageItem[];
  coursework: CourseworkItem[];
  references: ReferenceItem[];
  referencesOnRequest: boolean;
  sections: SectionConfig[];
  design: DesignSettings;
}

export type IssueSeverity = 'critical' | 'warning' | 'suggestion';

export interface AtsIssue {
  id: string;
  severity: IssueSeverity;
  category: string;
  message: string;
  recommendation: string;
  targetStep?: StepKey;
}

export interface AtsCategoryScore {
  name: string;
  score: number;
  maxScore: number;
  status: 'strong' | 'fair' | 'needs-work';
  summary: string;
}

export interface AtsSectionAnalysis {
  key: SectionKey | 'personal';
  label: string;
  included: boolean;
  status: 'complete' | 'partial' | 'empty';
  note: string;
}

export interface AtsReport {
  overallScore: number;
  wordCount: number;
  estimatedPages: number;
  categories: AtsCategoryScore[];
  sections: AtsSectionAnalysis[];
  issues: AtsIssue[];
  strengths: string[];
}

export interface JobMatchReport {
  estimatedMatchPercent: number;
  matchingKeywords: string[];
  weaklyRepresented: string[];
  missingKeywords: string[];
  relevantExperience: Array<{
    id: string;
    label: string;
    matchedTerms: string[];
  }>;
  skillsToHighlight: string[];
  suggestions: string[];
}

export interface AiSummaryResult {
  improved: string;
  explanation: string;
  incompleteInfoNote: string;
  changes: string[];
}

export interface AiBulletResult {
  improved: string;
  alternatives: string[];
  suggestedVerbs: string[];
  explanation: string;
  incompleteInfoNote: string;
}

export interface AiAnalyzeResult {
  suggestedSkills: Array<{ skill: string; category: string; evidence: string }>;
  missingSections: Array<{ section: string; reason: string }>;
  clarityNotes: Array<{ area: string; suggestion: string }>;
  incompleteInfoNote: string;
}

export interface AiMatchResult {
  alignmentSummary: string;
  skillsToHighlight: Array<{ skill: string; reason: string }>;
  gapsToConsider: Array<{ keyword: string; note: string }>;
  wordingAdaptations: Array<{ target: string; original: string; suggested: string; reason: string }>;
  incompleteInfoNote: string;
}

export type EditorTab = 'content' | 'design' | 'assistant' | 'ats' | 'import';
export type AppView = 'landing' | 'editor';
