import type { ResumeData, SectionConfig } from '../types/resume';
import {
  DEFAULT_DESIGN,
  DEFAULT_SECTIONS,
  createEmptyResume,
  createEmptySkills,
} from './resumeDefaults';

const RESUME_KEY = 'resumecraft_resume_v1';
const SAVED_AT_KEY = 'resumecraft_saved_at_v1';
const JD_KEY = 'resumecraft_job_description_v1';
const TRIAL_KEY = 'resumecraft_trial_v1';
const ACTIVE_CLOUD_ID_KEY = 'resumecraft_active_cloud_id_v1';

export interface LocalTrialState {
  usedFreeResume: boolean;
  migratedForUid: string | null;
  startedAt: string | null;
}

function mergeSections(saved: unknown): SectionConfig[] {
  if (!Array.isArray(saved)) {
    return DEFAULT_SECTIONS.map((s) => ({ ...s }));
  }
  const byKey = new Map(DEFAULT_SECTIONS.map((s) => [s.key, s]));
  const result: SectionConfig[] = [];
  const seen = new Set<string>();

  for (const item of saved) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as Record<string, unknown>;
    if (typeof rec.key !== 'string') continue;
    const base = byKey.get(rec.key as SectionConfig['key']);
    if (!base || seen.has(base.key)) continue;
    seen.add(base.key);
    result.push({
      ...base,
      enabled: typeof rec.enabled === 'boolean' ? rec.enabled : base.enabled,
    });
  }

  for (const base of DEFAULT_SECTIONS) {
    if (!seen.has(base.key)) {
      result.push({ ...base });
    }
  }
  return result;
}

export function normalizeResumeData(parsed: Partial<ResumeData> | null | undefined): ResumeData {
  const empty = createEmptyResume();
  if (!parsed || typeof parsed !== 'object') return empty;
  const rawDesign =
    parsed.design && typeof parsed.design === 'object' ? (parsed.design as Partial<ResumeData['design']>) : {};

  return {
    ...empty,
    personal: {
      ...empty.personal,
      ...(parsed.personal && typeof parsed.personal === 'object' ? parsed.personal : {}),
    },
    education: Array.isArray(parsed.education) ? parsed.education : [],
    experience: Array.isArray(parsed.experience) ? parsed.experience : [],
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    skills: {
      ...createEmptySkills(),
      ...(parsed.skills && typeof parsed.skills === 'object' ? parsed.skills : {}),
    },
    certifications: Array.isArray(parsed.certifications) ? parsed.certifications : [],
    awards: Array.isArray(parsed.awards) ? parsed.awards : [],
    publications: Array.isArray(parsed.publications) ? parsed.publications : [],
    volunteering: Array.isArray(parsed.volunteering) ? parsed.volunteering : [],
    extracurricular: Array.isArray(parsed.extracurricular) ? parsed.extracurricular : [],
    languages: Array.isArray(parsed.languages) ? parsed.languages : [],
    coursework: Array.isArray(parsed.coursework) ? parsed.coursework : [],
    references: Array.isArray(parsed.references) ? parsed.references : [],
    referencesOnRequest: Boolean(parsed.referencesOnRequest),
    sections: mergeSections(parsed.sections),
    design: {
      ...DEFAULT_DESIGN,
      ...rawDesign,
      pageTarget: rawDesign.pageTarget === 2 ? 2 : 1,
      autoFit: typeof rawDesign.autoFit === 'boolean' ? rawDesign.autoFit : DEFAULT_DESIGN.autoFit,
    },
  };
}

export function loadResume(): ResumeData {
  try {
    const raw = window.localStorage.getItem(RESUME_KEY);
    if (!raw) return createEmptyResume();
    return normalizeResumeData(JSON.parse(raw) as Partial<ResumeData>);
  } catch {
    return createEmptyResume();
  }
}

export function saveResume(data: ResumeData): { ok: boolean; savedAt: string; error?: string } {
  const savedAt = new Date().toISOString();
  try {
    window.localStorage.setItem(RESUME_KEY, JSON.stringify(data));
    window.localStorage.setItem(SAVED_AT_KEY, savedAt);
    return { ok: true, savedAt };
  } catch {
    return {
      ok: false,
      savedAt,
      error: 'Browser storage is full or unavailable. Export or copy your resume so you do not lose edits.',
    };
  }
}

export function loadLastSaved(): string | null {
  try {
    return window.localStorage.getItem(SAVED_AT_KEY);
  } catch {
    return null;
  }
}

export function clearStoredResume(): void {
  try {
    window.localStorage.removeItem(RESUME_KEY);
    window.localStorage.removeItem(SAVED_AT_KEY);
    window.localStorage.removeItem(JD_KEY);
  } catch {
    // Ignore storage access errors in restricted modes
  }
}

export function loadJobDescription(): string {
  try {
    return window.localStorage.getItem(JD_KEY) ?? '';
  } catch {
    return '';
  }
}

export function saveJobDescription(text: string): void {
  try {
    window.localStorage.setItem(JD_KEY, text);
  } catch {
    // Ignore storage errors
  }
}

export function loadTrialState(): LocalTrialState {
  try {
    const raw = window.localStorage.getItem(TRIAL_KEY);
    if (!raw) {
      return { usedFreeResume: false, migratedForUid: null, startedAt: null };
    }
    const parsed = JSON.parse(raw) as Partial<LocalTrialState>;
    return {
      usedFreeResume: Boolean(parsed.usedFreeResume),
      migratedForUid: typeof parsed.migratedForUid === 'string' ? parsed.migratedForUid : null,
      startedAt: typeof parsed.startedAt === 'string' ? parsed.startedAt : null,
    };
  } catch {
    return { usedFreeResume: false, migratedForUid: null, startedAt: null };
  }
}

export function saveTrialState(next: LocalTrialState): void {
  try {
    window.localStorage.setItem(TRIAL_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors
  }
}

export function markFreeResumeUsed(): LocalTrialState {
  const current = loadTrialState();
  const next: LocalTrialState = {
    ...current,
    usedFreeResume: true,
    startedAt: current.startedAt ?? new Date().toISOString(),
  };
  saveTrialState(next);
  return next;
}

export function loadActiveCloudResumeId(): string | null {
  try {
    return window.localStorage.getItem(ACTIVE_CLOUD_ID_KEY);
  } catch {
    return null;
  }
}

export function saveActiveCloudResumeId(id: string | null): void {
  try {
    if (id) {
      window.localStorage.setItem(ACTIVE_CLOUD_ID_KEY, id);
    } else {
      window.localStorage.removeItem(ACTIVE_CLOUD_ID_KEY);
    }
  } catch {
    // Ignore storage errors
  }
}
