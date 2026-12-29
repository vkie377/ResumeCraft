import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import type {
  AccentChoice,
  FontChoice,
  FontSizeChoice,
  MarginChoice,
  ResumeData,
  SavedResumeSummary,
  SpacingChoice,
  TemplateId,
} from '../types/resume';
import { createId } from '../utils/resumeDefaults';
import { normalizeResumeData } from '../utils/storage';
import { OperationType, db, handleFirestoreError } from './firebase';

const VALID_TEMPLATES = new Set<TemplateId>(['classic', 'modern', 'minimal', 'technical']);
const VALID_FONTS = new Set<FontChoice>(['editorial', 'serif', 'sans', 'technical']);
const VALID_SIZES = new Set<FontSizeChoice>(['compact', 'standard', 'comfortable']);
const VALID_ACCENTS = new Set<AccentChoice>(['sage', 'charcoal', 'slate', 'umber', 'forest', 'graphite']);
const VALID_MARGINS = new Set<MarginChoice>(['narrow', 'standard', 'wide']);
const VALID_SPACINGS = new Set<SpacingChoice>(['tight', 'balanced', 'relaxed']);
const EMAIL_PATTERN = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function clampStr(value: unknown, maxLen: number): string {
  if (typeof value !== 'string') return '';
  return value.slice(0, maxLen);
}

function clampStringArray(value: unknown, maxItems: number, maxLen = 120): string[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is string => typeof item === 'string')
    .slice(0, maxItems)
    .map((item) => item.slice(0, maxLen));
}

function clampObjectArray<T>(value: unknown, maxItems: number, mapItem: (raw: Record<string, unknown>) => T): T[] {
  if (!Array.isArray(value)) return [];
  return value
    .filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === 'object')
    .slice(0, maxItems)
    .map(mapItem);
}

export function sanitizeEmailForBlueprint(email: string): string {
  const trimmed = email.trim().slice(0, 254);
  return EMAIL_PATTERN.test(trimmed) ? trimmed : '';
}

export function deriveResumeTitle(resume: ResumeData, fallback = 'Untitled Resume'): string {
  const name = resume.personal.fullName.trim();
  const role = resume.personal.title.trim();
  const raw = name && role ? `${name} — ${role}` : name || role || fallback;
  return raw.slice(0, 160).trim() || 'Untitled Resume';
}

function toTimestampMs(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (value && typeof value === 'object' && 'seconds' in value && typeof value.seconds === 'number') {
    return value.seconds * 1000;
  }
  return Date.now();
}

/**
 * Produces a strictly bounded, native-map payload matching firebase-blueprint.json
 * and firestore.rules so outgoing writes cannot fail schema or shadow-field checks.
 */
function buildResumePayload(ownerId: string, title: string, resume: ResumeData) {
  const safeTitle = title.trim().slice(0, 160) || deriveResumeTitle(resume);
  const d = resume.design;

  return {
    ownerId,
    title: safeTitle,
    personal: {
      fullName: clampStr(resume.personal.fullName, 160),
      title: clampStr(resume.personal.title, 160),
      email: clampStr(resume.personal.email, 254),
      phone: clampStr(resume.personal.phone, 60),
      location: clampStr(resume.personal.location, 160),
      linkedin: clampStr(resume.personal.linkedin, 300),
      github: clampStr(resume.personal.github, 300),
      portfolio: clampStr(resume.personal.portfolio, 300),
      summary: clampStr(resume.personal.summary, 4000),
    },
    education: clampObjectArray(resume.education, 20, (e) => ({
      id: clampStr(e.id, 128) || createId(),
      institution: clampStr(e.institution, 200),
      degree: clampStr(e.degree, 200),
      specialization: clampStr(e.specialization, 200),
      startDate: clampStr(e.startDate, 60),
      endDate: clampStr(e.endDate, 60),
      gpa: clampStr(e.gpa, 60),
      coursework: clampStr(e.coursework, 800),
    })),
    experience: clampObjectArray(resume.experience, 30, (e) => ({
      id: clampStr(e.id, 128) || createId(),
      company: clampStr(e.company, 200),
      jobTitle: clampStr(e.jobTitle, 200),
      employmentType: clampStr(e.employmentType, 80),
      location: clampStr(e.location, 160),
      startDate: clampStr(e.startDate, 60),
      endDate: clampStr(e.endDate, 60),
      current: Boolean(e.current),
      responsibilities: clampStringArray(e.responsibilities, 25, 600),
      achievements: clampStringArray(e.achievements, 25, 600),
    })),
    projects: clampObjectArray(resume.projects, 30, (p) => ({
      id: clampStr(p.id, 128) || createId(),
      name: clampStr(p.name, 200),
      description: clampStr(p.description, 1500),
      technologies: clampStr(p.technologies, 400),
      projectUrl: clampStr(p.projectUrl, 300),
      githubUrl: clampStr(p.githubUrl, 300),
    })),
    skills: {
      technical: clampStringArray(resume.skills.technical, 60, 120),
      languages: clampStringArray(resume.skills.languages, 60, 120),
      frameworks: clampStringArray(resume.skills.frameworks, 60, 120),
      tools: clampStringArray(resume.skills.tools, 60, 120),
      soft: clampStringArray(resume.skills.soft, 60, 120),
    },
    certifications: clampObjectArray(resume.certifications, 30, (c) => ({
      id: clampStr(c.id, 128) || createId(),
      name: clampStr(c.name, 240),
      issuer: clampStr(c.issuer, 200),
      date: clampStr(c.date, 60),
      credentialUrl: clampStr(c.credentialUrl, 300),
    })),
    awards: clampObjectArray(resume.awards, 30, (a) => ({
      id: clampStr(a.id, 128) || createId(),
      title: clampStr(a.title, 200),
      issuer: clampStr(a.issuer, 200),
      date: clampStr(a.date, 60),
      description: clampStr(a.description, 800),
    })),
    publications: clampObjectArray(resume.publications, 30, (p) => ({
      id: clampStr(p.id, 128) || createId(),
      title: clampStr(p.title, 240),
      publisher: clampStr(p.publisher, 200),
      date: clampStr(p.date, 60),
      url: clampStr(p.url, 300),
      summary: clampStr(p.summary, 1000),
    })),
    volunteering: clampObjectArray(resume.volunteering, 30, (v) => ({
      id: clampStr(v.id, 128) || createId(),
      organization: clampStr(v.organization, 200),
      role: clampStr(v.role, 200),
      duration: clampStr(v.duration, 100),
      description: clampStr(v.description, 1000),
    })),
    extracurricular: clampObjectArray(resume.extracurricular, 30, (e) => ({
      id: clampStr(e.id, 128) || createId(),
      organization: clampStr(e.organization, 200),
      role: clampStr(e.role, 200),
      duration: clampStr(e.duration, 100),
      description: clampStr(e.description, 1000),
    })),
    languages: clampObjectArray(resume.languages, 20, (l) => ({
      id: clampStr(l.id, 128) || createId(),
      language: clampStr(l.language, 100),
      proficiency: clampStr(l.proficiency, 100),
    })),
    coursework: clampObjectArray(resume.coursework, 40, (c) => ({
      id: clampStr(c.id, 128) || createId(),
      course: clampStr(c.course, 200),
      institution: clampStr(c.institution, 200),
      term: clampStr(c.term, 80),
    })),
    references: clampObjectArray(resume.references, 20, (r) => ({
      id: clampStr(r.id, 128) || createId(),
      name: clampStr(r.name, 160),
      role: clampStr(r.role, 160),
      organization: clampStr(r.organization, 200),
      contact: clampStr(r.contact, 240),
    })),
    referencesOnRequest: Boolean(resume.referencesOnRequest),
    sections: clampObjectArray(resume.sections, 20, (s) => ({
      key: clampStr(s.key, 60),
      label: clampStr(s.label, 80),
      enabled: Boolean(s.enabled),
      optional: Boolean(s.optional),
    })),
    design: {
      template: VALID_TEMPLATES.has(d.template) ? d.template : 'classic',
      fontFamily: VALID_FONTS.has(d.fontFamily) ? d.fontFamily : 'serif',
      fontSize: VALID_SIZES.has(d.fontSize) ? d.fontSize : 'standard',
      accentColor: VALID_ACCENTS.has(d.accentColor) ? d.accentColor : 'sage',
      pageMargin: VALID_MARGINS.has(d.pageMargin) ? d.pageMargin : 'standard',
      lineSpacing: VALID_SPACINGS.has(d.lineSpacing) ? d.lineSpacing : 'balanced',
      pageTarget: d.pageTarget === 2 ? 2 : 1,
      autoFit: typeof d.autoFit === 'boolean' ? d.autoFit : true,
    },
  };
}

export interface UserProfileRecord {
  uid: string;
  email: string;
  displayName: string;
  freeTrialUsed: boolean;
}

export async function getUserProfile(uid: string): Promise<UserProfileRecord | null> {
  const path = `users/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      email: String(data.email ?? ''),
      displayName: String(data.displayName ?? ''),
      freeTrialUsed: Boolean(data.freeTrialUsed),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function ensureUserProfile(input: {
  uid: string;
  email: string;
  displayName: string;
  freeTrialUsed: boolean;
}): Promise<UserProfileRecord> {
  const path = `users/${input.uid}`;
  const safeEmail = sanitizeEmailForBlueprint(input.email);
  const safeDisplayName = clampStr(input.displayName.trim(), 120);

  try {
    const ref = doc(db, 'users', input.uid);
    const snap = await getDoc(ref);
    if (snap.exists()) {
      const data = snap.data();
      if (input.freeTrialUsed && !data.freeTrialUsed) {
        await updateDoc(ref, {
          freeTrialUsed: true,
          updatedAt: serverTimestamp(),
        });
      }
      return {
        uid: input.uid,
        email: String(data.email ?? safeEmail),
        displayName: String(data.displayName ?? safeDisplayName),
        freeTrialUsed: Boolean(data.freeTrialUsed || input.freeTrialUsed),
      };
    }

    await setDoc(ref, {
      uid: input.uid,
      email: safeEmail,
      displayName: safeDisplayName,
      freeTrialUsed: Boolean(input.freeTrialUsed),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return {
      uid: input.uid,
      email: safeEmail,
      displayName: safeDisplayName,
      freeTrialUsed: Boolean(input.freeTrialUsed),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function listUserResumes(uid: string): Promise<SavedResumeSummary[]> {
  const path = `users/${uid}/resumes`;
  try {
    const q = query(collection(db, 'users', uid, 'resumes'), where('ownerId', '==', uid), limit(50));
    const snap = await getDocs(q);
    const items: SavedResumeSummary[] = snap.docs.map((docSnap) => {
      const data = docSnap.data();
      const rawTemplate = data.design?.template as TemplateId | undefined;
      return {
        id: docSnap.id,
        title: typeof data.title === 'string' && data.title.trim() ? data.title : 'Untitled Resume',
        updatedAtMs: toTimestampMs(data.updatedAt),
        createdAtMs: toTimestampMs(data.createdAt),
        template: rawTemplate && VALID_TEMPLATES.has(rawTemplate) ? rawTemplate : 'classic',
      };
    });
    return items.sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getUserResume(
  uid: string,
  resumeId: string,
): Promise<{ id: string; title: string; data: ResumeData } | null> {
  const path = `users/${uid}/resumes/${resumeId}`;
  try {
    const snap = await getDoc(doc(db, 'users', uid, 'resumes', resumeId));
    if (!snap.exists()) return null;
    const raw = snap.data() as Partial<ResumeData> & { title?: string };
    return {
      id: snap.id,
      title: typeof raw.title === 'string' && raw.title.trim() ? raw.title : 'Untitled Resume',
      data: normalizeResumeData(raw),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createUserResume(
  uid: string,
  title: string,
  resume: ResumeData,
): Promise<SavedResumeSummary> {
  const resumeId = createId();
  const path = `users/${uid}/resumes/${resumeId}`;
  const payload = buildResumePayload(uid, title, resume);

  try {
    await setDoc(doc(db, 'users', uid, 'resumes', resumeId), {
      ...payload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    const now = Date.now();
    return {
      id: resumeId,
      title: payload.title,
      updatedAtMs: now,
      createdAtMs: now,
      template: payload.design.template,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserResume(
  uid: string,
  resumeId: string,
  title: string,
  resume: ResumeData,
): Promise<void> {
  const path = `users/${uid}/resumes/${resumeId}`;
  const payload = buildResumePayload(uid, title, resume);

  try {
    await updateDoc(doc(db, 'users', uid, 'resumes', resumeId), {
      title: payload.title,
      personal: payload.personal,
      education: payload.education,
      experience: payload.experience,
      projects: payload.projects,
      skills: payload.skills,
      certifications: payload.certifications,
      awards: payload.awards,
      publications: payload.publications,
      volunteering: payload.volunteering,
      extracurricular: payload.extracurricular,
      languages: payload.languages,
      coursework: payload.coursework,
      references: payload.references,
      referencesOnRequest: payload.referencesOnRequest,
      sections: payload.sections,
      design: payload.design,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function renameUserResume(uid: string, resumeId: string, newTitle: string): Promise<string> {
  const safeTitle = newTitle.trim().slice(0, 160) || 'Untitled Resume';
  const path = `users/${uid}/resumes/${resumeId}`;
  try {
    await updateDoc(doc(db, 'users', uid, 'resumes', resumeId), {
      title: safeTitle,
      updatedAt: serverTimestamp(),
    });
    return safeTitle;
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserResume(uid: string, resumeId: string): Promise<void> {
  const path = `users/${uid}/resumes/${resumeId}`;
  try {
    await deleteDoc(doc(db, 'users', uid, 'resumes', resumeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
