import type {
  AtsCategoryScore,
  AtsIssue,
  AtsReport,
  AtsSectionAnalysis,
  ResumeData,
} from '../types/resume';
import { resumeToPlainText } from './exportText';
import { getAllSkills, isPersonalFilled, isSectionFilled } from './resumeDefaults';
import { isValidEmail, isValidUrlInput } from './url';

const STRONG_VERBS = new Set([
  'accelerated', 'achieved', 'architected', 'audited', 'automated', 'built',
  'collaborated', 'consolidated', 'coordinated', 'created', 'cut', 'delivered',
  'deployed', 'designed', 'developed', 'devised', 'directed', 'documented',
  'drove', 'engineered', 'established', 'evaluated', 'executed', 'expanded',
  'facilitated', 'formulated', 'generated', 'guided', 'identified', 'implemented',
  'improved', 'increased', 'initiated', 'integrated', 'investigated', 'launched',
  'led', 'maintained', 'managed', 'mentored', 'migrated', 'modeled', 'modernized',
  'monitored', 'negotiated', 'optimized', 'orchestrated', 'organized', 'oversaw',
  'partnered', 'piloted', 'planned', 'prepared', 'presented', 'prioritized',
  'produced', 'programmed', 'published', 'rebuilt', 'redesigned', 'reduced',
  'refactored', 'refined', 'released', 'remediated', 'replaced', 'researched',
  'resolved', 'restructured', 'revamped', 'reviewed', 'scaled', 'scheduled',
  'secured', 'shipped', 'simplified', 'solved', 'spearheaded', 'standardized',
  'streamlined', 'strengthened', 'structured', 'supported', 'synthesized',
  'tested', 'trained', 'transformed', 'troubleshot', 'unified', 'upgraded',
  'validated', 'wrote',
]);

const WEAK_OPENERS = /^(?:responsible for|helped|assisted with|worked on|tasked with|duties included|participated in|involved in)\b/i;

function classifyDateFormat(dateStr: string): string {
  const s = dateStr.trim();
  if (!s) return 'empty';
  if (/^(present|current|now)$/i.test(s)) return 'present';
  if (/^(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+\d{4}$/i.test(s)) return 'abbr-month-year';
  if (/^(January|February|March|April|May|June|July|August|September|October|November|December)\s+\d{4}$/i.test(s)) return 'full-month-year';
  if (/^\d{1,2}\/\d{4}$/.test(s)) return 'mm-yyyy';
  if (/^\d{4}-\d{2}$/.test(s)) return 'yyyy-mm';
  if (/^\d{4}$/.test(s)) return 'year-only';
  return 'other';
}

function statusFromRatio(score: number, max: number): 'strong' | 'fair' | 'needs-work' {
  const r = max === 0 ? 0 : score / max;
  if (r >= 0.78) return 'strong';
  if (r >= 0.48) return 'fair';
  return 'needs-work';
}

export function analyzeResumeAts(resume: ResumeData, jobDescription = ''): AtsReport {
  const issues: AtsIssue[] = [];
  const strengths: string[] = [];
  const plainText = resumeToPlainText(resume);
  const words = plainText.split(/\s+/).filter(Boolean);
  const wordCount = words.length;
  const estimatedPages = wordCount === 0 ? 1 : Math.max(1, Math.ceil(wordCount / 520));

  // 1. Contact information (15 pts)
  let contactScore = 0;
  const p = resume.personal;
  if (p.fullName.trim()) contactScore += 4;
  else {
    issues.push({
      id: 'missing-name',
      severity: 'critical',
      category: 'Contact information',
      message: 'Full name is missing.',
      recommendation: 'Add your full name in Personal Information so screening systems and recruiters can identify your file.',
      targetStep: 'personal',
    });
  }

  if (p.email.trim() && isValidEmail(p.email)) contactScore += 4;
  else if (p.email.trim()) {
    issues.push({
      id: 'invalid-email',
      severity: 'critical',
      category: 'Contact information',
      message: 'Email address format appears invalid.',
      recommendation: 'Enter a standard email address (for example, name@domain.com).',
      targetStep: 'personal',
    });
  } else {
    issues.push({
      id: 'missing-email',
      severity: 'critical',
      category: 'Contact information',
      message: 'Email address is missing.',
      recommendation: 'Provide a reliable email address in the header.',
      targetStep: 'personal',
    });
  }

  if (p.phone.trim().length >= 7) contactScore += 3;
  else {
    issues.push({
      id: 'missing-phone',
      severity: 'warning',
      category: 'Contact information',
      message: 'Phone number is missing.',
      recommendation: 'Include a reachable phone number with area or country code.',
      targetStep: 'personal',
    });
  }

  if (p.location.trim()) contactScore += 2;
  else {
    issues.push({
      id: 'missing-location',
      severity: 'suggestion',
      category: 'Contact information',
      message: 'Location (city/region) is not listed.',
      recommendation: 'Adding your city and state/country helps with location-based filtering (no street address required).',
      targetStep: 'personal',
    });
  }

  if (p.linkedin.trim() || p.github.trim() || p.portfolio.trim()) contactScore += 2;
  else {
    issues.push({
      id: 'missing-links',
      severity: 'suggestion',
      category: 'Contact information',
      message: 'No LinkedIn, GitHub, or portfolio link is included.',
      recommendation: 'Add at least one relevant profile link if you maintain one.',
      targetStep: 'personal',
    });
  }

  if (contactScore >= 13) strengths.push('Complete, clearly structured contact header.');

  // 2. Section completeness (20 pts)
  let sectionScore = 0;
  const hasSummary = isSectionFilled(resume, 'summary');
  const hasExp = isSectionFilled(resume, 'experience');
  const hasEdu = isSectionFilled(resume, 'education');
  const hasProj = isSectionFilled(resume, 'projects');
  const allSkills = getAllSkills(resume.skills);

  if (hasSummary) sectionScore += 4;
  else {
    issues.push({
      id: 'missing-summary',
      severity: 'suggestion',
      category: 'Section completeness',
      message: 'Professional summary is empty.',
      recommendation: 'A 2–4 sentence summary clarifies your target focus right below your header.',
      targetStep: 'personal',
    });
  }

  if (hasExp) sectionScore += 6;
  else if (hasProj) {
    sectionScore += 3;
    issues.push({
      id: 'no-experience',
      severity: 'suggestion',
      category: 'Section completeness',
      message: 'No work experience entries are listed.',
      recommendation: 'If you are a student or recent graduate, projects are a valid substitute; otherwise add relevant internships or roles.',
      targetStep: 'experience',
    });
  } else {
    issues.push({
      id: 'missing-exp-proj',
      severity: 'critical',
      category: 'Section completeness',
      message: 'Neither Experience nor Projects contains entries.',
      recommendation: 'Add work history, internships, or substantive projects to demonstrate applied skills.',
      targetStep: 'experience',
    });
  }

  if (hasEdu) sectionScore += 4;
  else {
    issues.push({
      id: 'missing-education',
      severity: 'warning',
      category: 'Section completeness',
      message: 'Education section is empty.',
      recommendation: 'Include your degree, program, or relevant training even if in progress.',
      targetStep: 'education',
    });
  }

  if (allSkills.length >= 6) sectionScore += 4;
  else if (allSkills.length > 0) {
    sectionScore += 2;
    issues.push({
      id: 'few-skills',
      severity: 'warning',
      category: 'Section completeness',
      message: `Only ${allSkills.length} skill${allSkills.length === 1 ? '' : 's'} listed.`,
      recommendation: 'List the concrete tools, languages, methods, and skills you genuinely use (typically 8–18 total).',
      targetStep: 'skills',
    });
  } else {
    issues.push({
      id: 'missing-skills',
      severity: 'critical',
      category: 'Section completeness',
      message: 'Skills section is empty.',
      recommendation: 'Add a dedicated Skills section so keyword checks and reviewers can scan your capabilities quickly.',
      targetStep: 'skills',
    });
  }

  if (p.title.trim()) sectionScore += 2;
  else {
    issues.push({
      id: 'missing-title',
      severity: 'suggestion',
      category: 'Section completeness',
      message: 'Professional title is not set.',
      recommendation: 'Adding a clear role headline (for example, "Frontend Developer") anchors how recruiters classify your resume.',
      targetStep: 'personal',
    });
  }

  // 3. Experience & bullet quality (15 pts)
  let bulletScore = 0;
  const allBullets = resume.experience.flatMap((e) =>
    [...e.responsibilities, ...e.achievements].map((b) => b.trim()).filter(Boolean),
  );

  if (allBullets.length === 0) {
    if (resume.projects.length > 0) {
      bulletScore = 6;
    } else {
      bulletScore = 0;
    }
  } else {
    const strongCount = allBullets.filter((b) => {
      const firstWord = b.replace(/^[^A-Za-z]+/, '').split(/\s+/)[0]?.toLowerCase() ?? '';
      return STRONG_VERBS.has(firstWord);
    }).length;
    const weakCount = allBullets.filter((b) => WEAK_OPENERS.test(b)).length;
    const metricCount = allBullets.filter((b) => /\d+(?:%|\+|k|m|x|\s*(?:hours?|days?|weeks?|months?|users?|clients?|projects?|sites?|teams?|ms|s))|\$\d+/i.test(b)).length;
    const tooLongCount = allBullets.filter((b) => b.split(/\s+/).length > 34).length;

    const strongRatio = strongCount / allBullets.length;
    bulletScore += Math.min(6, Math.round(strongRatio * 7));
    bulletScore += weakCount === 0 ? 3 : weakCount === 1 ? 2 : 0;
    bulletScore += metricCount >= 2 ? 4 : metricCount === 1 ? 2 : 0;
    bulletScore += tooLongCount === 0 ? 2 : 1;

    if (weakCount > 0) {
      issues.push({
        id: 'weak-openers',
        severity: 'warning',
        category: 'Content & phrasing',
        message: `${weakCount} bullet point${weakCount === 1 ? '' : 's'} start with passive phrasing (such as "Responsible for" or "Helped").`,
        recommendation: 'Lead with specific action verbs describing what you actually did. Use the AI Assistant to review grounded rewrites.',
        targetStep: 'experience',
      });
    } else if (strongRatio >= 0.65) {
      strengths.push('Most experience bullets open with clear action verbs.');
    }

    if (metricCount === 0) {
      issues.push({
        id: 'no-metrics',
        severity: 'suggestion',
        category: 'Content & phrasing',
        message: 'No measurable scope or outcomes detected in experience bullets.',
        recommendation: 'Where accurate and verifiable, add concrete scope (team size, volume, cadence, or real results). Never guess or invent figures.',
        targetStep: 'experience',
      });
    } else if (metricCount >= 2) {
      strengths.push('Includes concrete, verifiable numbers to show scope.');
    }

    if (tooLongCount > 0) {
      issues.push({
        id: 'long-bullets',
        severity: 'suggestion',
        category: 'Formatting consistency',
        message: `${tooLongCount} bullet point${tooLongCount === 1 ? '' : 's'} exceed 34 words.`,
        recommendation: 'Aim for 1–2 concise lines per bullet (roughly 12–28 words) for faster scanning.',
        targetStep: 'experience',
      });
    }
  }

  // 4. Layout & ATS parsing compatibility (15 pts)
  let layoutScore = 15;
  if (resume.design.template === 'modern') {
    layoutScore -= 3;
    issues.push({
      id: 'two-column-template',
      severity: 'suggestion',
      category: 'Layout & parsing',
      message: 'You are using the two-column Modern template.',
      recommendation: 'Most modern ATS parsers read clean two-column HTML/PDF files accurately, though older portals prefer the single-column Classic ATS, Minimal, or Technical layouts.',
    });
  } else {
    strengths.push('Single-column template supports predictable linear parsing.');
  }

  // Check URL validity
  const urlChecks: Array<[string, string]> = [
    ['LinkedIn', p.linkedin],
    ['GitHub', p.github],
    ['Portfolio', p.portfolio],
    ...resume.projects.map((pr, idx) => [`Project ${idx + 1} URL`, pr.projectUrl] as [string, string]),
    ...resume.projects.map((pr, idx) => [`Project ${idx + 1} GitHub`, pr.githubUrl] as [string, string]),
  ];
  const invalidUrls = urlChecks.filter(([, val]) => val.trim() && !isValidUrlInput(val));
  if (invalidUrls.length > 0) {
    layoutScore -= Math.min(4, invalidUrls.length * 2);
    issues.push({
      id: 'invalid-urls',
      severity: 'warning',
      category: 'Layout & parsing',
      message: `${invalidUrls.length} link${invalidUrls.length === 1 ? '' : 's'} appear malformed (${invalidUrls.map(([l]) => l).join(', ')}).`,
      recommendation: 'Use clean, valid web URLs without spaces or unsupported protocols.',
      targetStep: 'personal',
    });
  }

  // Check unusual glyphs / emojis / excessive pipes
  if (/[\u{1F300}-\u{1FAFF}]/u.test(plainText)) {
    layoutScore -= 3;
    issues.push({
      id: 'emoji-detected',
      severity: 'warning',
      category: 'Layout & parsing',
      message: 'Emoji or decorative Unicode symbols were found in your text.',
      recommendation: 'Replace emoji with plain text so screening systems do not drop or garble characters.',
    });
  }

  // First-person pronoun check in summary/bullets
  const pronounSource = [p.summary, ...allBullets].join(' ');
  if (/\b(I|my|me|myself)\b/.test(pronounSource)) {
    layoutScore -= 2;
    issues.push({
      id: 'first-person',
      severity: 'suggestion',
      category: 'Formatting consistency',
      message: 'First-person pronouns ("I", "my", "me") appear in your summary or bullets.',
      recommendation: 'Standard resume prose uses implied first person (for example, "Built" rather than "I built").',
      targetStep: 'personal',
    });
  }
  layoutScore = Math.max(0, layoutScore);

  // 5. Date consistency (10 pts)
  let dateScore = 10;
  const dateValues = [
    ...resume.experience.flatMap((e) => [e.startDate, e.current ? 'Present' : e.endDate]),
    ...resume.education.flatMap((e) => [e.startDate, e.endDate]),
  ].filter((d) => d.trim().length > 0);

  const formats = new Set(
    dateValues.map(classifyDateFormat).filter((f) => f !== 'empty' && f !== 'present'),
  );
  const missingRoleDates = resume.experience.filter(
    (e) => (e.company.trim() || e.jobTitle.trim()) && (!e.startDate.trim() || (!e.current && !e.endDate.trim())),
  ).length;

  if (missingRoleDates > 0) {
    dateScore -= Math.min(5, missingRoleDates * 3);
    issues.push({
      id: 'missing-dates',
      severity: 'warning',
      category: 'Date consistency',
      message: `${missingRoleDates} experience ${missingRoleDates === 1 ? 'entry is' : 'entries are'} missing a start or end date.`,
      recommendation: 'Include clear start and end dates (or mark as Current) for accurate timeline parsing.',
      targetStep: 'experience',
    });
  }

  if (formats.size > 1) {
    dateScore -= 3;
    issues.push({
      id: 'mixed-dates',
      severity: 'warning',
      category: 'Date consistency',
      message: 'Multiple date formats are mixed across Experience and Education.',
      recommendation: 'Pick one consistent format throughout (for example, "Mar 2024" everywhere).',
      targetStep: 'experience',
    });
  } else if (dateValues.length >= 2 && missingRoleDates === 0) {
    strengths.push('Dates follow a consistent format across entries.');
  }
  dateScore = Math.max(0, dateScore);

  // 6. Readability & length (10 pts)
  let readScore = 10;
  if (wordCount === 0) {
    readScore = 0;
  } else if (wordCount < 150) {
    readScore = 4;
    issues.push({
      id: 'too-short',
      severity: 'warning',
      category: 'Readability',
      message: `Resume is currently ${wordCount} words, which may be too brief.`,
      recommendation: 'Most effective resumes fall between 300 and 750 words for 1–2 pages.',
    });
  } else if (wordCount > 1100) {
    readScore = 6;
    issues.push({
      id: 'too-long',
      severity: 'suggestion',
      category: 'Readability',
      message: `Resume is ${wordCount} words (approximately ${estimatedPages} pages).`,
      recommendation: 'Trim older or less relevant bullets so reviewers can spot your strongest work quickly.',
    });
  } else {
    strengths.push(`Balanced length (${wordCount} words, ~${estimatedPages} ${estimatedPages === 1 ? 'page' : 'pages'}).`);
  }

  const summaryWords = p.summary.trim().split(/\s+/).filter(Boolean).length;
  if (summaryWords > 105) {
    readScore = Math.max(0, readScore - 2);
    issues.push({
      id: 'long-summary',
      severity: 'suggestion',
      category: 'Readability',
      message: `Summary is ${summaryWords} words long.`,
      recommendation: 'Keep the summary between 40 and 85 words (2–4 concise sentences).',
      targetStep: 'personal',
    });
  }

  // 7. Keyword relevance (15 pts)
  let keywordScore = 0;
  if (jobDescription.trim().length >= 30) {
    const jdTokens = Array.from(
      new Set(
        jobDescription
          .toLowerCase()
          .match(/[a-z][a-z0-9+#.-]{2,}/g) ?? [],
      ),
    ).filter((t) => !COMMON_STOPWORDS.has(t));
    const resumeLower = plainText.toLowerCase();
    const matched = jdTokens.filter((t) => resumeLower.includes(t)).length;
    const ratio = jdTokens.length === 0 ? 0 : matched / Math.min(jdTokens.length, 45);
    keywordScore = Math.min(15, Math.round(ratio * 18));
    if (keywordScore < 8) {
      issues.push({
        id: 'low-jd-overlap',
        severity: 'suggestion',
        category: 'Keyword relevance',
        message: 'Low terminology overlap with the saved job description.',
        recommendation: 'Review the Job Match tab to see which relevant experience you can describe using the role’s wording—only adding skills you genuinely have.',
      });
    }
  } else {
    // Baseline specificity without a JD
    const distinctSkillCount = new Set(allSkills.map((s) => s.toLowerCase())).size;
    keywordScore = Math.min(15, Math.round((distinctSkillCount / 10) * 11) + (p.title.trim() ? 4 : 0));
  }

  const categories: AtsCategoryScore[] = [
    {
      name: 'Contact information',
      score: contactScore,
      maxScore: 15,
      status: statusFromRatio(contactScore, 15),
      summary: contactScore >= 13 ? 'Key contact fields present.' : 'Fill missing or invalid header details.',
    },
    {
      name: 'Section completeness',
      score: sectionScore,
      maxScore: 20,
      status: statusFromRatio(sectionScore, 20),
      summary: `${resume.sections.filter((s) => s.enabled && isSectionFilled(resume, s.key)).length} active sections populated.`,
    },
    {
      name: 'Content & phrasing',
      score: bulletScore,
      maxScore: 15,
      status: statusFromRatio(bulletScore, 15),
      summary: allBullets.length > 0 ? `${allBullets.length} experience bullet${allBullets.length === 1 ? '' : 's'} reviewed.` : 'No experience bullets yet.',
    },
    {
      name: 'Layout & parsing',
      score: layoutScore,
      maxScore: 15,
      status: statusFromRatio(layoutScore, 15),
      summary: resume.design.template === 'modern' ? 'Two-column layout in use.' : 'Single-column linear reading order.',
    },
    {
      name: 'Date consistency',
      score: dateScore,
      maxScore: 10,
      status: statusFromRatio(dateScore, 10),
      summary: formats.size <= 1 ? 'Consistent date styling.' : `${formats.size} date formats mixed.`,
    },
    {
      name: 'Readability',
      score: readScore,
      maxScore: 10,
      status: statusFromRatio(readScore, 10),
      summary: `${wordCount} words · ~${estimatedPages} ${estimatedPages === 1 ? 'page' : 'pages'}.`,
    },
    {
      name: 'Keyword relevance',
      score: keywordScore,
      maxScore: 15,
      status: statusFromRatio(keywordScore, 15),
      summary: jobDescription.trim().length >= 30 ? 'Scored against your pasted job description.' : 'Paste a job description for targeted checks.',
    },
  ];

  const overallScore =
    wordCount === 0
      ? 0
      : Math.min(100, categories.reduce((acc, c) => acc + c.score, 0));

  const sections: AtsSectionAnalysis[] = [
    {
      key: 'personal',
      label: 'Personal Information',
      included: true,
      status: p.fullName.trim() && p.email.trim() ? 'complete' : isPersonalFilled(resume) ? 'partial' : 'empty',
      note: p.fullName.trim() && p.email.trim() ? 'Name and email ready.' : 'Add name and email.',
    },
    ...resume.sections
      .filter((s) => s.enabled || isSectionFilled(resume, s.key))
      .map((s): AtsSectionAnalysis => {
        const filled = isSectionFilled(resume, s.key);
        let note = filled ? 'Populated.' : 'Enabled but empty.';
        if (!s.enabled && filled) note = 'Has saved content, currently hidden.';
        if (s.key === 'experience' && filled) note = `${resume.experience.length} ${resume.experience.length === 1 ? 'entry' : 'entries'}.`;
        if (s.key === 'education' && filled) note = `${resume.education.length} ${resume.education.length === 1 ? 'entry' : 'entries'}.`;
        if (s.key === 'projects' && filled) note = `${resume.projects.length} ${resume.projects.length === 1 ? 'project' : 'projects'}.`;
        if (s.key === 'skills' && filled) note = `${allSkills.length} listed.`;
        return {
          key: s.key,
          label: s.label,
          included: s.enabled,
          status: filled ? 'complete' : 'empty',
          note,
        };
      }),
  ];

  const severityRank: Record<AtsIssue['severity'], number> = {
    critical: 0,
    warning: 1,
    suggestion: 2,
  };
  issues.sort((a, b) => severityRank[a.severity] - severityRank[b.severity]);

  return {
    overallScore,
    wordCount,
    estimatedPages,
    categories,
    sections,
    issues,
    strengths,
  };
}

export const COMMON_STOPWORDS = new Set([
  'about', 'above', 'across', 'after', 'again', 'against', 'all', 'also', 'always',
  'among', 'and', 'any', 'are', 'around', 'as', 'at', 'back', 'be', 'because', 'been',
  'before', 'being', 'below', 'between', 'both', 'build', 'building', 'but', 'by',
  'can', 'candidate', 'candidates', 'collaborate', 'company', 'competitive', 'could',
  'create', 'day', 'deep', 'deliver', 'demonstrated', 'department', 'description',
  'detail', 'develop', 'did', 'do', 'does', 'doing', 'done', 'during', 'each',
  'either', 'employee', 'employees', 'employer', 'ensure', 'environment', 'equal',
  'etc', 'every', 'excellent', 'experience', 'fast', 'few', 'for', 'from', 'full',
  'get', 'good', 'great', 'had', 'has', 'have', 'having', 'help', 'her', 'here',
  'high', 'him', 'his', 'how', 'ideal', 'including', 'industry', 'into', 'is', 'it',
  'its', 'job', 'join', 'just', 'keep', 'key', 'know', 'knowledge', 'large', 'lead',
  'like', 'looking', 'make', 'many', 'may', 'might', 'more', 'most', 'must', 'need',
  'needed', 'new', 'next', 'not', 'now', 'of', 'off', 'offer', 'on', 'once', 'one',
  'only', 'opportunity', 'or', 'other', 'our', 'out', 'over', 'own', 'paced', 'part',
  'passionate', 'people', 'per', 'plus', 'position', 'preferred', 'qualifications',
  'quality', 'real', 'related', 'required', 'requirements', 'responsibilities',
  'responsibility', 'right', 'role', 'same', 'scale', 'seeking', 'self', 'should',
  'similar', 'skills', 'some', 'someone', 'strong', 'such', 'support', 'take', 'team',
  'teams', 'than', 'that', 'the', 'their', 'them', 'then', 'there', 'these', 'they',
  'this', 'those', 'through', 'time', 'to', 'together', 'too', 'under', 'understanding',
  'until', 'up', 'use', 'used', 'using', 'very', 'want', 'was', 'way', 'we', 'well',
  'were', 'what', 'when', 'where', 'which', 'while', 'who', 'will', 'with', 'within',
  'without', 'work', 'working', 'world', 'would', 'year', 'years', 'you', 'your',
  'ability', 'able', 'apply', 'benefits', 'degree', 'equal', 'location', 'remote',
  'hybrid', 'onsite', 'salary', 'status', 'culture', 'mission', 'values', 'bonus',
  'paid', 'health', 'dental', 'vision', 'based', 'equivalent', 'minimum', 'proven',
  'track', 'record', 'plus', 'bonus', 'preferred', 'nice', 'must', 'various',
  'seek', 'skilled', 'familiar', 'familiarity', 'proficient', 'proficiency',
  'motivated', 'driven', 'passionate', 'collaborative', 'hands', 'solid',
  'effective', 'effectively', 'highly', 'including', 'across', 'within',
  'multiple', 'using', 'based', 'best', 'practices', 'ensure', 'ensuring',
]);
