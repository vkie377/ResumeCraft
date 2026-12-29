import type {
  EducationItem,
  ExperienceItem,
  ProjectItem,
  ResumeData,
  SectionKey,
  SkillsData,
} from '../types/resume';
import { createEmptyResume, createEmptySkills, createId } from './resumeDefaults';

export interface ParsedResumeDraft {
  resume: ResumeData;
  unmappedNotes: string[];
  method: 'heuristic' | 'ai';
}

const HEADING_PATTERNS: Array<{ key: SectionKey; patterns: RegExp[] }> = [
  { key: 'summary', patterns: [/^(professional\s+)?summary$/i, /^profile$/i, /^objective$/i, /^about(\s+me)?$/i, /^executive\s+summary$/i] },
  { key: 'experience', patterns: [/^(work\s+|professional\s+|relevant\s+)?experience$/i, /^employment(\s+history)?$/i, /^work\s+history$/i, /^internships?$/i] },
  { key: 'education', patterns: [/^education(\s+&\s+training)?$/i, /^academic\s+background$/i, /^academics$/i, /^qualifications$/i] },
  { key: 'projects', patterns: [/^(selected\s+|personal\s+|academic\s+|key\s+)?projects?$/i] },
  { key: 'skills', patterns: [/^(technical\s+|core\s+|key\s+)?skills?$/i, /^skills?\s*(&|and)\s*tools$/i, /^technologies$/i, /^competencies$/i] },
  { key: 'certifications', patterns: [/^certifications?$/i, /^licenses?\s*(&|and)\s*certifications?$/i, /^certificates?$/i] },
  { key: 'awards', patterns: [/^awards?(\s*(&|and)\s*(honors?|achievements?))?$/i, /^honors?$/i, /^achievements?$/i] },
  { key: 'publications', patterns: [/^publications?$/i, /^research(\s+papers?)?$/i] },
  { key: 'volunteering', patterns: [/^volunteer(ing|\s+experience|\s+work)?$/i, /^community(\s+service)?$/i] },
  { key: 'extracurricular', patterns: [/^extracurricular(\s+activities)?$/i, /^activities(\s*(&|and)\s*leadership)?$/i, /^leadership$/i] },
  { key: 'languages', patterns: [/^languages?$/i, /^spoken\s+languages?$/i] },
  { key: 'coursework', patterns: [/^relevant\s+coursework$/i, /^coursework$/i] },
  { key: 'references', patterns: [/^references?$/i] },
];

const EMAIL_MATCH = /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/;
const PHONE_CANDIDATE = /(?:\+?\d{1,3}[\s.-]?)?(?:\(?\d{2,5}\)?[\s.-]?){2,4}\d{2,5}/g;
function extractPhone(text: string): string {
  const matches = text.match(PHONE_CANDIDATE) ?? [];
  for (const raw of matches) {
    const trimmed = raw.trim();
    if (/^(?:19|20)\d{2}\s*[-–—]\s*(?:19|20)\d{2}$/.test(trimmed)) continue;
    const digits = trimmed.replace(/\D/g, '');
    if (digits.length >= 10 && digits.length <= 15) return trimmed;
  }
  return '';
}
const LINKEDIN_MATCH = /(?:https?:\/\/)?(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9._%-]+/i;
const GITHUB_MATCH = /(?:https?:\/\/)?(?:www\.)?github\.com\/[A-Za-z0-9._%-]+/i;
const URL_MATCH = /(?:https?:\/\/|www\.)[^\s|,;)]+/gi;
const DATE_RANGE_MATCH =
  /((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\b(?:19|20)\d{2}\b)\s*(?:[-–—]|to)\s*((?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)[a-z]*\.?\s+\d{4}|\d{1,2}\/\d{4}|\b(?:19|20)\d{2}\b|Present|Current|Now)/i;
const SINGLE_YEAR_MATCH = /\b(?:19|20)\d{2}\b/;
const BULLET_PREFIX = /^\s*(?:[-•*▪◦‣–—]|\d+[.)])\s+/;
const GPA_MATCH = /\b(?:GPA|CGPA)\s*[:\-]?\s*([0-9]+(?:\.[0-9]+)?(?:\s*\/\s*[0-9]+(?:\.[0-9]+)?)?)/i;

function matchHeading(line: string): SectionKey | null {
  const cleaned = line
    .trim()
    .replace(/^#+\s*/, '')
    .replace(/[:|—–-]+$/, '')
    .trim();
  if (!cleaned || cleaned.length > 42 || BULLET_PREFIX.test(line)) return null;
  for (const group of HEADING_PATTERNS) {
    if (group.patterns.some((re) => re.test(cleaned))) {
      return group.key;
    }
  }
  return null;
}

function splitSkillList(raw: string): string[] {
  return raw
    .split(/[,;|•]/)
    .map((item) => item.trim().replace(/^[-*]\s*/, ''))
    .filter((item) => item.length > 0 && item.length <= 60);
}

function dedupeStrings(items: string[]): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of items) {
    const cleaned = raw.trim();
    const key = cleaned.toLowerCase();
    if (!cleaned || seen.has(key)) continue;
    seen.add(key);
    out.push(cleaned);
  }
  return out;
}

function parseSkills(lines: string[]): SkillsData {
  const skills = createEmptySkills();
  for (const raw of lines) {
    const line = raw.trim().replace(BULLET_PREFIX, '');
    if (!line) continue;
    const colonIdx = line.indexOf(':');
    if (colonIdx > 0 && colonIdx < 32) {
      const label = line.slice(0, colonIdx).toLowerCase();
      const values = splitSkillList(line.slice(colonIdx + 1));
      if (/lang/.test(label)) {
        skills.languages.push(...values);
      } else if (/frame|librar/.test(label)) {
        skills.frameworks.push(...values);
      } else if (/tool|platform|cloud|devops|software/.test(label)) {
        skills.tools.push(...values);
      } else if (/soft|interpersonal|communication|leadership/.test(label)) {
        skills.soft.push(...values);
      } else {
        skills.technical.push(...values);
      }
    } else {
      skills.technical.push(...splitSkillList(line));
    }
  }
  return {
    technical: dedupeStrings(skills.technical),
    languages: dedupeStrings(skills.languages),
    frameworks: dedupeStrings(skills.frameworks),
    tools: dedupeStrings(skills.tools),
    soft: dedupeStrings(skills.soft),
  };
}

function parseExperience(lines: string[]): ExperienceItem[] {
  const items: ExperienceItem[] = [];
  let current: ExperienceItem | null = null;

  const pushCurrent = () => {
    if (current && (current.company || current.jobTitle || current.responsibilities.length > 0)) {
      items.push(current);
    }
  };

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    if (BULLET_PREFIX.test(trimmed)) {
      const text = trimmed.replace(BULLET_PREFIX, '').trim();
      if (!text) continue;
      if (!current) {
        current = {
          id: createId(),
          company: '',
          jobTitle: '',
          employmentType: '',
          location: '',
          startDate: '',
          endDate: '',
          current: false,
          responsibilities: [],
          achievements: [],
        };
      }
      current.responsibilities.push(text);
      continue;
    }

    const dateMatch = trimmed.match(DATE_RANGE_MATCH);
    if (dateMatch) {
      const withoutDate = trimmed.replace(dateMatch[0], '').replace(/[|,•–—-]\s*$/, '').trim();
      const isCurrent = /present|current|now/i.test(dateMatch[2]);

      if (current && !current.startDate && current.responsibilities.length === 0) {
        current.startDate = dateMatch[1].trim();
        current.endDate = isCurrent ? '' : dateMatch[2].trim();
        current.current = isCurrent;
        if (withoutDate) {
          if (!current.company && current.jobTitle) {
            current.company = withoutDate;
          } else if (!current.jobTitle) {
            current.jobTitle = withoutDate;
          } else if (!current.location) {
            current.location = withoutDate;
          }
        }
        continue;
      }

      pushCurrent();
      const parts = withoutDate
        .split(/\s*[|—–]\s*|\s+at\s+/i)
        .map((p) => p.trim())
        .filter(Boolean);

      current = {
        id: createId(),
        jobTitle: parts[0] ?? '',
        company: parts[1] ?? '',
        location: parts[2] ?? '',
        employmentType: /intern/i.test(trimmed) ? 'Internship' : '',
        startDate: dateMatch[1].trim(),
        endDate: isCurrent ? '' : dateMatch[2].trim(),
        current: isCurrent,
        responsibilities: [],
        achievements: [],
      };
      continue;
    }

    // Non-bullet line without date range
    if (!current || current.responsibilities.length > 0) {
      pushCurrent();
      const parts = trimmed
        .split(/\s*[|—–]\s*|\s+at\s+/i)
        .map((p) => p.trim())
        .filter(Boolean);
      current = {
        id: createId(),
        jobTitle: parts[0] ?? trimmed,
        company: parts[1] ?? '',
        location: parts[2] ?? '',
        employmentType: /intern/i.test(trimmed) ? 'Internship' : '',
        startDate: '',
        endDate: '',
        current: false,
        responsibilities: [],
        achievements: [],
      };
    } else if (!current.company && trimmed.length < 90) {
      const parts = trimmed.split(/\s*[|—–]\s*/).map((p) => p.trim()).filter(Boolean);
      current.company = parts[0] ?? trimmed;
      if (parts[1] && !current.location) current.location = parts[1];
    } else {
      current.responsibilities.push(trimmed);
    }
  }

  pushCurrent();
  return items;
}

function parseEducation(lines: string[]): EducationItem[] {
  const items: EducationItem[] = [];
  let current: EducationItem | null = null;

  const pushCurrent = () => {
    if (current && (current.institution || current.degree)) {
      items.push(current);
    }
  };

  for (const raw of lines) {
    const trimmed = raw.trim().replace(BULLET_PREFIX, '');
    if (!trimmed) continue;

    if (/^relevant\s+coursework\s*:/i.test(trimmed) || /^coursework\s*:/i.test(trimmed)) {
      if (current) {
        current.coursework = trimmed.replace(/^(?:relevant\s+)?coursework\s*:/i, '').trim();
      }
      continue;
    }

    const gpaMatch = trimmed.match(GPA_MATCH);
    if (gpaMatch && current && trimmed.length < 48) {
      current.gpa = gpaMatch[1].trim();
      continue;
    }

    const dateMatch = trimmed.match(DATE_RANGE_MATCH);
    const isNewSchool =
      /university|college|institute|school|academy|polytechnic/i.test(trimmed) ||
      (!current && trimmed.length > 3);

    if (isNewSchool && (!current || current.degree || current.startDate || current.endDate)) {
      pushCurrent();
      const withoutDate = dateMatch ? trimmed.replace(dateMatch[0], '').trim() : trimmed;
      const parts = withoutDate.split(/\s*[|—–]\s*/).map((p) => p.trim()).filter(Boolean);
      current = {
        id: createId(),
        institution: parts[0] ?? withoutDate,
        degree: parts[1] ?? '',
        specialization: '',
        startDate: dateMatch ? dateMatch[1].trim() : '',
        endDate: dateMatch ? dateMatch[2].trim() : (trimmed.match(SINGLE_YEAR_MATCH)?.[0] ?? ''),
        gpa: gpaMatch ? gpaMatch[1].trim() : '',
        coursework: '',
      };
      continue;
    }

    if (!current) {
      current = {
        id: createId(),
        institution: trimmed,
        degree: '',
        specialization: '',
        startDate: '',
        endDate: '',
        gpa: '',
        coursework: '',
      };
      continue;
    }

    if (dateMatch) {
      current.startDate = current.startDate || dateMatch[1].trim();
      current.endDate = current.endDate || dateMatch[2].trim();
    }
    if (gpaMatch) {
      current.gpa = gpaMatch[1].trim();
    }

    const cleaned = trimmed
      .replace(dateMatch ? dateMatch[0] : '', '')
      .replace(gpaMatch ? gpaMatch[0] : '', '')
      .replace(/[|,•–—-]\s*$/, '')
      .trim();

    if (cleaned && !current.degree) {
      current.degree = cleaned;
    } else if (cleaned && !current.specialization && cleaned.length < 70) {
      current.specialization = cleaned;
    }
  }

  pushCurrent();
  return items;
}

function parseProjects(lines: string[]): ProjectItem[] {
  const items: ProjectItem[] = [];
  let current: ProjectItem | null = null;

  const pushCurrent = () => {
    if (current && (current.name || current.description)) {
      items.push(current);
    }
  };

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) continue;

    if (BULLET_PREFIX.test(trimmed)) {
      const text = trimmed.replace(BULLET_PREFIX, '').trim();
      if (!current) {
        current = { id: createId(), name: '', description: text, technologies: '', projectUrl: '', githubUrl: '' };
      } else {
        current.description = current.description ? `${current.description} ${text}` : text;
      }
      continue;
    }

    if (/^(?:technologies|tech\s+stack|stack|built\s+with)\s*:/i.test(trimmed) && current) {
      current.technologies = trimmed.replace(/^(?:technologies|tech\s+stack|stack|built\s+with)\s*:/i, '').trim();
      continue;
    }

    const gh = trimmed.match(GITHUB_MATCH)?.[0] ?? '';
    const urls = trimmed.match(URL_MATCH) ?? [];
    const otherUrl = urls.find((u) => !/github\.com/i.test(u)) ?? '';

    if (trimmed.length < 95 && (!current || current.description.length > 0)) {
      pushCurrent();
      const parts = trimmed
        .replace(gh, '')
        .replace(otherUrl, '')
        .split(/\s*[|—–]\s*/)
        .map((p) => p.trim())
        .filter(Boolean);
      current = {
        id: createId(),
        name: parts[0] ?? trimmed,
        technologies: parts[1] ?? '',
        description: '',
        githubUrl: gh,
        projectUrl: otherUrl,
      };
    } else if (current) {
      current.description = current.description ? `${current.description} ${trimmed}` : trimmed;
      if (gh && !current.githubUrl) current.githubUrl = gh;
      if (otherUrl && !current.projectUrl) current.projectUrl = otherUrl;
    }
  }

  pushCurrent();
  return items;
}

export function parseResumeHeuristic(rawText: string): ParsedResumeDraft {
  const resume = createEmptyResume();
  const unmappedNotes: string[] = [];
  const normalized = rawText.replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');

  const buckets: Record<SectionKey | 'header', string[]> = {
    header: [],
    summary: [],
    experience: [],
    education: [],
    projects: [],
    skills: [],
    certifications: [],
    awards: [],
    publications: [],
    volunteering: [],
    extracurricular: [],
    languages: [],
    coursework: [],
    references: [],
  };

  let activeBucket: SectionKey | 'header' = 'header';
  for (const line of lines) {
    const matched = matchHeading(line);
    if (matched) {
      activeBucket = matched;
      continue;
    }
    buckets[activeBucket].push(line);
  }

  // Extract contact details from header (fallback to whole text for email/links)
  const headerText = buckets.header.join('\n');
  const email = (headerText.match(EMAIL_MATCH) ?? normalized.match(EMAIL_MATCH))?.[0] ?? '';
  const phone = extractPhone(headerText) || extractPhone(normalized);
  const linkedin = (headerText.match(LINKEDIN_MATCH) ?? normalized.match(LINKEDIN_MATCH))?.[0] ?? '';
  const github = (headerText.match(GITHUB_MATCH) ?? normalized.match(GITHUB_MATCH))?.[0] ?? '';
  const headerUrls = (headerText.match(URL_MATCH) ?? []).filter(
    (u) => !/linkedin\.com|github\.com/i.test(u),
  );

  resume.personal.email = email.trim();
  resume.personal.phone = phone.trim();
  resume.personal.linkedin = linkedin.trim();
  resume.personal.github = github.trim();
  resume.personal.portfolio = headerUrls[0]?.trim() ?? '';

  const nonEmptyHeader = buckets.header.map((l) => l.trim()).filter(Boolean);
  for (const line of nonEmptyHeader) {
    const stripped = line
      .replace(email, '')
      .replace(phone, '')
      .replace(linkedin, '')
      .replace(github, '')
      .replace(resume.personal.portfolio, '')
      .replace(/[|•·]/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim();
    if (!stripped) continue;

    if (!resume.personal.fullName && stripped.length <= 50 && !/\d{3,}/.test(stripped) && stripped.split(' ').length <= 5) {
      resume.personal.fullName = stripped;
    } else if (!resume.personal.title && stripped.length <= 72 && !/^\d/.test(stripped)) {
      resume.personal.title = stripped;
    } else if (!resume.personal.location && stripped.length <= 55 && /,/.test(stripped)) {
      resume.personal.location = stripped;
    } else if (!resume.personal.summary && stripped.length > 70) {
      resume.personal.summary = stripped;
    }
  }

  if (buckets.summary.length > 0) {
    const sum = buckets.summary.map((l) => l.trim()).filter(Boolean).join(' ');
    if (sum) resume.personal.summary = sum;
  }

  resume.experience = parseExperience(buckets.experience);
  resume.education = parseEducation(buckets.education);
  resume.projects = parseProjects(buckets.projects);
  resume.skills = parseSkills(buckets.skills);

  for (const raw of buckets.certifications) {
    const line = raw.trim().replace(BULLET_PREFIX, '');
    if (!line) continue;
    const parts = line.split(/\s*[|—–-]\s*/).map((p) => p.trim()).filter(Boolean);
    resume.certifications.push({
      id: createId(),
      name: parts[0] ?? line,
      issuer: parts[1] ?? '',
      date: parts[2] ?? (line.match(SINGLE_YEAR_MATCH)?.[0] ?? ''),
      credentialUrl: line.match(URL_MATCH)?.[0] ?? '',
    });
  }

  for (const raw of buckets.awards) {
    const line = raw.trim().replace(BULLET_PREFIX, '');
    if (!line) continue;
    const parts = line.split(/\s*[|—–]\s*/).map((p) => p.trim()).filter(Boolean);
    resume.awards.push({
      id: createId(),
      title: parts[0] ?? line,
      issuer: parts[1] ?? '',
      date: parts[2] ?? (line.match(SINGLE_YEAR_MATCH)?.[0] ?? ''),
      description: parts.slice(3).join(' '),
    });
  }

  for (const raw of buckets.publications) {
    const line = raw.trim().replace(BULLET_PREFIX, '');
    if (!line) continue;
    const parts = line.split(/\s*[|—–]\s*/).map((p) => p.trim()).filter(Boolean);
    resume.publications.push({
      id: createId(),
      title: parts[0] ?? line,
      publisher: parts[1] ?? '',
      date: parts[2] ?? (line.match(SINGLE_YEAR_MATCH)?.[0] ?? ''),
      url: line.match(URL_MATCH)?.[0] ?? '',
      summary: '',
    });
  }

  for (const raw of buckets.volunteering) {
    const line = raw.trim().replace(BULLET_PREFIX, '');
    if (!line) continue;
    const parts = line.split(/\s*[|—–]\s*/).map((p) => p.trim()).filter(Boolean);
    resume.volunteering.push({
      id: createId(),
      role: parts[0] ?? line,
      organization: parts[1] ?? '',
      duration: parts[2] ?? '',
      description: parts.slice(3).join(' '),
    });
  }

  for (const raw of buckets.extracurricular) {
    const line = raw.trim().replace(BULLET_PREFIX, '');
    if (!line) continue;
    const parts = line.split(/\s*[|—–]\s*/).map((p) => p.trim()).filter(Boolean);
    resume.extracurricular.push({
      id: createId(),
      role: parts[0] ?? line,
      organization: parts[1] ?? '',
      duration: parts[2] ?? '',
      description: parts.slice(3).join(' '),
    });
  }

  for (const raw of buckets.languages) {
    const line = raw.trim().replace(BULLET_PREFIX, '');
    if (!line) continue;
    for (const piece of line.split(/[,;|]/)) {
      const cleaned = piece.trim();
      if (!cleaned) continue;
      const paren = cleaned.match(/^(.+?)\s*\((.+?)\)$/);
      const dash = cleaned.split(/\s*[:—–-]\s*/);
      if (paren) {
        resume.languages.push({ id: createId(), language: paren[1].trim(), proficiency: paren[2].trim() });
      } else if (dash.length >= 2) {
        resume.languages.push({ id: createId(), language: dash[0].trim(), proficiency: dash[1].trim() });
      } else {
        resume.languages.push({ id: createId(), language: cleaned, proficiency: '' });
      }
    }
  }

  for (const raw of buckets.coursework) {
    const line = raw.trim().replace(BULLET_PREFIX, '');
    if (!line) continue;
    for (const piece of line.split(/[,;|]/)) {
      const cleaned = piece.trim();
      if (cleaned) resume.coursework.push({ id: createId(), course: cleaned, institution: '', term: '' });
    }
  }

  if (buckets.references.some((l) => /upon request|available/i.test(l))) {
    resume.referencesOnRequest = true;
  }

  // Enable optional sections that received data
  const populatedOptional = new Set<SectionKey>();
  if (resume.certifications.length > 0) populatedOptional.add('certifications');
  if (resume.awards.length > 0) populatedOptional.add('awards');
  if (resume.publications.length > 0) populatedOptional.add('publications');
  if (resume.volunteering.length > 0) populatedOptional.add('volunteering');
  if (resume.extracurricular.length > 0) populatedOptional.add('extracurricular');
  if (resume.languages.length > 0) populatedOptional.add('languages');
  if (resume.coursework.length > 0) populatedOptional.add('coursework');
  if (resume.references.length > 0 || resume.referencesOnRequest) populatedOptional.add('references');

  resume.sections = resume.sections.map((section) =>
    populatedOptional.has(section.key) ? { ...section, enabled: true } : section,
  );

  if (
    resume.experience.length === 0 &&
    resume.education.length === 0 &&
    resume.projects.length === 0 &&
    rawText.trim().length > 120
  ) {
    unmappedNotes.push(
      'Standard section headings (such as Experience, Education, or Skills) were not detected. Review the fields below or use "Refine structure with AI" if your text is unstructured.',
    );
  }

  return { resume, unmappedNotes, method: 'heuristic' };
}

function asString(val: unknown): string {
  return typeof val === 'string' ? val.trim() : '';
}

function asStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return val.map((item) => (typeof item === 'string' ? item.trim() : '')).filter(Boolean);
}

export function normalizeAiParsedResume(payload: Record<string, unknown>): ParsedResumeDraft {
  const resume = createEmptyResume();
  const p = (payload.personal && typeof payload.personal === 'object'
    ? payload.personal
    : {}) as Record<string, unknown>;

  resume.personal = {
    fullName: asString(p.fullName),
    title: asString(p.title),
    email: asString(p.email),
    phone: asString(p.phone),
    location: asString(p.location),
    linkedin: asString(p.linkedin),
    github: asString(p.github),
    portfolio: asString(p.portfolio),
    summary: asString(p.summary),
  };

  if (Array.isArray(payload.education)) {
    resume.education = payload.education.map((raw) => {
      const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      return {
        id: createId(),
        institution: asString(r.institution),
        degree: asString(r.degree),
        specialization: asString(r.specialization),
        startDate: asString(r.startDate),
        endDate: asString(r.endDate),
        gpa: asString(r.gpa),
        coursework: asString(r.coursework),
      };
    });
  }

  if (Array.isArray(payload.experience)) {
    resume.experience = payload.experience.map((raw) => {
      const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      const endDate = asString(r.endDate);
      const isCurrent = /^present$|^current$|^now$/i.test(endDate);
      return {
        id: createId(),
        company: asString(r.company),
        jobTitle: asString(r.jobTitle),
        employmentType: asString(r.employmentType),
        location: asString(r.location),
        startDate: asString(r.startDate),
        endDate: isCurrent ? '' : endDate,
        current: isCurrent,
        responsibilities: asStringArray(r.responsibilities),
        achievements: asStringArray(r.achievements),
      };
    });
  }

  if (Array.isArray(payload.projects)) {
    resume.projects = payload.projects.map((raw) => {
      const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
      return {
        id: createId(),
        name: asString(r.name),
        description: asString(r.description),
        technologies: asString(r.technologies),
        projectUrl: asString(r.projectUrl),
        githubUrl: asString(r.githubUrl),
      };
    });
  }

  const sk = (payload.skills && typeof payload.skills === 'object'
    ? payload.skills
    : {}) as Record<string, unknown>;
  resume.skills = {
    technical: dedupeStrings(asStringArray(sk.technical)),
    languages: dedupeStrings(asStringArray(sk.languages)),
    frameworks: dedupeStrings(asStringArray(sk.frameworks)),
    tools: dedupeStrings(asStringArray(sk.tools)),
    soft: dedupeStrings(asStringArray(sk.soft)),
  };

  if (Array.isArray(payload.certifications)) {
    resume.certifications = payload.certifications
      .map((raw) => {
        const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
        return {
          id: createId(),
          name: asString(r.name),
          issuer: asString(r.issuer),
          date: asString(r.date),
          credentialUrl: asString(r.credentialUrl),
        };
      })
      .filter((c) => c.name);
  }

  if (Array.isArray(payload.awards)) {
    resume.awards = payload.awards
      .map((raw) => {
        const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
        return {
          id: createId(),
          title: asString(r.title),
          issuer: asString(r.issuer),
          date: asString(r.date),
          description: asString(r.description),
        };
      })
      .filter((a) => a.title);
  }

  if (Array.isArray(payload.publications)) {
    resume.publications = payload.publications
      .map((raw) => {
        const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
        return {
          id: createId(),
          title: asString(r.title),
          publisher: asString(r.publisher),
          date: asString(r.date),
          url: asString(r.url),
          summary: '',
        };
      })
      .filter((pub) => pub.title);
  }

  if (Array.isArray(payload.volunteering)) {
    resume.volunteering = payload.volunteering
      .map((raw) => {
        const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
        return {
          id: createId(),
          organization: asString(r.organization),
          role: asString(r.role),
          duration: asString(r.duration),
          description: asString(r.description),
        };
      })
      .filter((v) => v.organization || v.role);
  }

  if (Array.isArray(payload.languagesSpoken)) {
    resume.languages = payload.languagesSpoken
      .map((raw) => {
        const r = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
        return {
          id: createId(),
          language: asString(r.language),
          proficiency: asString(r.proficiency),
        };
      })
      .filter((l) => l.language);
  }

  resume.sections = resume.sections.map((section) => {
    if (section.key === 'certifications' && resume.certifications.length > 0) return { ...section, enabled: true };
    if (section.key === 'awards' && resume.awards.length > 0) return { ...section, enabled: true };
    if (section.key === 'publications' && resume.publications.length > 0) return { ...section, enabled: true };
    if (section.key === 'volunteering' && resume.volunteering.length > 0) return { ...section, enabled: true };
    if (section.key === 'languages' && resume.languages.length > 0) return { ...section, enabled: true };
    return section;
  });

  return {
    resume,
    unmappedNotes: asStringArray(payload.unmappedNotes),
    method: 'ai',
  };
}

export function mergeImportedResume(existing: ResumeData, incoming: ResumeData): ResumeData {
  const next: ResumeData = {
    ...existing,
    personal: {
      fullName: existing.personal.fullName.trim() || incoming.personal.fullName,
      title: existing.personal.title.trim() || incoming.personal.title,
      email: existing.personal.email.trim() || incoming.personal.email,
      phone: existing.personal.phone.trim() || incoming.personal.phone,
      location: existing.personal.location.trim() || incoming.personal.location,
      linkedin: existing.personal.linkedin.trim() || incoming.personal.linkedin,
      github: existing.personal.github.trim() || incoming.personal.github,
      portfolio: existing.personal.portfolio.trim() || incoming.personal.portfolio,
      summary: existing.personal.summary.trim() || incoming.personal.summary,
    },
    education: [...existing.education, ...incoming.education],
    experience: [...existing.experience, ...incoming.experience],
    projects: [...existing.projects, ...incoming.projects],
    skills: {
      technical: dedupeStrings([...existing.skills.technical, ...incoming.skills.technical]),
      languages: dedupeStrings([...existing.skills.languages, ...incoming.skills.languages]),
      frameworks: dedupeStrings([...existing.skills.frameworks, ...incoming.skills.frameworks]),
      tools: dedupeStrings([...existing.skills.tools, ...incoming.skills.tools]),
      soft: dedupeStrings([...existing.skills.soft, ...incoming.skills.soft]),
    },
    certifications: [...existing.certifications, ...incoming.certifications],
    awards: [...existing.awards, ...incoming.awards],
    publications: [...existing.publications, ...incoming.publications],
    volunteering: [...existing.volunteering, ...incoming.volunteering],
    extracurricular: [...existing.extracurricular, ...incoming.extracurricular],
    languages: [...existing.languages, ...incoming.languages],
    coursework: [...existing.coursework, ...incoming.coursework],
    references: [...existing.references, ...incoming.references],
    referencesOnRequest: existing.referencesOnRequest || incoming.referencesOnRequest,
    sections: existing.sections.map((section) => {
      const incomingMatch = incoming.sections.find((s) => s.key === section.key);
      return incomingMatch?.enabled ? { ...section, enabled: true } : section;
    }),
  };
  return next;
}
