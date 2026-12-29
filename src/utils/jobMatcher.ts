import type { JobMatchReport, ResumeData } from '../types/resume';
import { COMMON_STOPWORDS } from './atsAnalyzer';
import { resumeToPlainText } from './exportText';
import { getAllSkills } from './resumeDefaults';

const CURATED_PHRASES = [
  'machine learning', 'deep learning', 'data analysis', 'data science', 'data engineering',
  'data visualization', 'natural language processing', 'computer vision', 'system design',
  'design systems', 'user research', 'usability testing', 'product management',
  'project management', 'agile methodologies', 'cross-functional', 'stakeholder management',
  'rest api', 'restful api', 'graphql', 'microservices', 'distributed systems',
  'cloud computing', 'ci/cd', 'continuous integration', 'continuous deployment',
  'version control', 'unit testing', 'integration testing', 'end-to-end testing',
  'automated testing', 'test automation', 'code review', 'performance optimization',
  'web accessibility', 'responsive design', 'information architecture', 'wireframing',
  'prototyping', 'financial modeling', 'market research', 'content strategy',
  'technical writing', 'public speaking', 'customer success', 'account management',
  'supply chain', 'quality assurance', 'root cause analysis', 'incident response',
  'information security', 'cybersecurity', 'access control', 'database design',
  'query optimization', 'etl pipelines', 'power bi', 'google analytics', 'microsoft excel',
  'node.js', 'next.js', 'vue.js', 'react native', 'tailwind css', 'spring boot',
  'ruby on rails', 'c++', 'c#', '.net', 'objective-c', 'go', 'rust', 'sql', 'nosql',
  'postgresql', 'mysql', 'mongodb', 'redis', 'elasticsearch', 'kafka', 'rabbitmq',
  'docker', 'kubernetes', 'terraform', 'ansible', 'aws', 'azure', 'gcp',
  'google cloud', 'github actions', 'jenkins', 'linux', 'bash', 'git', 'figma',
  'sketch', 'adobe xd', 'storybook', 'jira', 'linear', 'notion', 'confluence',
  'tableau', 'looker', 'snowflake', 'bigquery', 'spark', 'airflow', 'dbt', 'pandas',
  'numpy', 'scikit-learn', 'pytorch', 'tensorflow', 'typescript', 'javascript',
  'python', 'java', 'kotlin', 'swift', 'php', 'ruby', 'scala', 'r', 'matlab',
  'html', 'css', 'sass', 'webpack', 'vite', 'express', 'fastapi', 'django', 'flask',
  'angular', 'svelte', 'react', 'redux', 'prisma', 'drizzle', 'firebase', 'supabase',
  'salesforce', 'hubspot', 'seo', 'sem', 'a/b testing', 'wcag', 'soc 2', 'hipaa', 'gdpr',
];

function escapeRegex(term: string): string {
  return term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function countOccurrences(haystack: string, term: string): number {
  if (!term) return 0;
  const escaped = escapeRegex(term);
  const needsLeft = /^[a-z0-9]/i.test(term);
  const needsRight = /[a-z0-9]$/i.test(term);
  const pattern = `${needsLeft ? '\\b' : ''}${escaped}${needsRight ? '\\b' : ''}`;
  try {
    const matches = haystack.match(new RegExp(pattern, 'gi'));
    return matches ? matches.length : 0;
  } catch {
    return 0;
  }
}

function formatTermLabel(term: string): string {
  const upperMap: Record<string, string> = {
    sql: 'SQL', nosql: 'NoSQL', aws: 'AWS', gcp: 'GCP', css: 'CSS', html: 'HTML',
    seo: 'SEO', sem: 'SEM', api: 'API', wcag: 'WCAG', gdpr: 'GDPR', hipaa: 'HIPAA',
    'ci/cd': 'CI/CD', 'rest api': 'REST API', 'restful api': 'RESTful API',
    'c++': 'C++', 'c#': 'C#', '.net': '.NET', 'a/b testing': 'A/B Testing',
    'soc 2': 'SOC 2', php: 'PHP', dbt: 'dbt', 'node.js': 'Node.js', 'next.js': 'Next.js',
    'vue.js': 'Vue.js', graphql: 'GraphQL', typescript: 'TypeScript', javascript: 'JavaScript',
    postgresql: 'PostgreSQL', mysql: 'MySQL', mongodb: 'MongoDB', pytorch: 'PyTorch',
    tensorflow: 'TensorFlow', fastapi: 'FastAPI', 'power bi': 'Power BI', github: 'GitHub',
    'github actions': 'GitHub Actions', bigquery: 'BigQuery',
  };
  if (upperMap[term.toLowerCase()]) return upperMap[term.toLowerCase()];
  if (term.length <= 2) return term.toUpperCase();
  return term
    .split(' ')
    .map((w) => (w.length > 0 ? w[0].toUpperCase() + w.slice(1) : w))
    .join(' ');
}

export function matchJobDescription(resume: ResumeData, jobDescription: string): JobMatchReport {
  const jd = jobDescription.trim();
  if (jd.length < 15) {
    return {
      estimatedMatchPercent: 0,
      matchingKeywords: [],
      weaklyRepresented: [],
      missingKeywords: [],
      relevantExperience: [],
      skillsToHighlight: [],
      suggestions: [],
    };
  }

  const jdLower = jd.toLowerCase();
  const resumeText = resumeToPlainText(resume);
  const resumeLower = resumeText.toLowerCase();
  const listedSkillsLower = new Set(getAllSkills(resume.skills).map((s) => s.toLowerCase()));

  // 1. Collect curated technical/domain phrases found in JD
  const candidateTerms = new Map<string, number>();
  for (const phrase of CURATED_PHRASES) {
    const count = countOccurrences(jdLower, phrase);
    if (count > 0) {
      candidateTerms.set(phrase, count * 2);
    }
  }

  // 2. Collect top frequent domain single words from JD not covered by curated phrases
  const tokens = jdLower.match(/[a-z][a-z0-9+#-]{2,}/g) ?? [];
  const freq = new Map<string, number>();
  for (const token of tokens) {
    if (COMMON_STOPWORDS.has(token)) continue;
    if (/^\d+$/.test(token)) continue;
    freq.set(token, (freq.get(token) ?? 0) + 1);
  }

  const sortedTokens = Array.from(freq.entries())
    .filter(([, count]) => count >= 2 || jd.length < 500)
    .sort((a, b) => b[1] - a[1]);

  for (const [token, count] of sortedTokens) {
    if (candidateTerms.size >= 32) break;
    const alreadyCovered = Array.from(candidateTerms.keys()).some(
      (existing) => existing === token || existing.split(/[\s./]+/).includes(token),
    );
    if (!alreadyCovered) {
      candidateTerms.set(token, count);
    }
  }

  const rankedTerms = Array.from(candidateTerms.entries())
    .sort((a, b) => b[1] - a[1])
    .slice(0, 30);

  const matchingKeywords: string[] = [];
  const weaklyRepresented: string[] = [];
  const missingKeywords: string[] = [];
  let weightedMatched = 0;
  let totalWeight = 0;

  for (const [term, jdWeight] of rankedTerms) {
    const weight = Math.min(4, jdWeight);
    totalWeight += weight;
    const resumeCount = countOccurrences(resumeLower, term);
    const label = formatTermLabel(term);

    if (resumeCount >= 2 || (resumeCount === 1 && jdWeight <= 2)) {
      matchingKeywords.push(label);
      weightedMatched += weight;
    } else if (resumeCount === 1) {
      weaklyRepresented.push(label);
      weightedMatched += weight * 0.6;
    } else {
      missingKeywords.push(label);
    }
  }

  const estimatedMatchPercent =
    totalWeight === 0 || resumeText.trim().length === 0
      ? 0
      : Math.min(99, Math.round((weightedMatched / totalWeight) * 100));

  // Relevant experience / projects
  const relevantExperience: JobMatchReport['relevantExperience'] = [];
  for (const exp of resume.experience) {
    const block = [
      exp.jobTitle,
      exp.company,
      ...exp.responsibilities,
      ...exp.achievements,
    ]
      .join(' ')
      .toLowerCase();
    if (!block.trim()) continue;
    const matchedTerms = rankedTerms
      .map(([term]) => term)
      .filter((term) => countOccurrences(block, term) > 0)
      .slice(0, 8)
      .map(formatTermLabel);
    if (matchedTerms.length > 0) {
      relevantExperience.push({
        id: exp.id,
        label: [exp.jobTitle.trim() || 'Role', exp.company.trim()].filter(Boolean).join(' — '),
        matchedTerms,
      });
    }
  }
  relevantExperience.sort((a, b) => b.matchedTerms.length - a.matchedTerms.length);

  // Skills the user already shows in their resume that match the JD (or appear in text but not in Skills section)
  const skillsToHighlight: string[] = [];
  for (const [term] of rankedTerms) {
    const inResume = countOccurrences(resumeLower, term) > 0;
    if (!inResume) continue;
    const label = formatTermLabel(term);
    if (!listedSkillsLower.has(term.toLowerCase()) && CURATED_PHRASES.includes(term)) {
      skillsToHighlight.push(`${label} (mentioned in resume text, not yet listed under Skills)`);
    } else if (listedSkillsLower.has(term.toLowerCase())) {
      skillsToHighlight.push(label);
    }
  }

  const suggestions: string[] = [];
  if (resumeText.trim().length < 50) {
    suggestions.push('Add your experience, projects, and skills first to generate a meaningful comparison.');
  } else {
    if (skillsToHighlight.some((s) => s.includes('not yet listed'))) {
      suggestions.push('Surface verified skills that already appear in your bullets inside the dedicated Skills section.');
    }
    if (weaklyRepresented.length > 0) {
      suggestions.push(
        `Terms like ${weaklyRepresented.slice(0, 3).join(', ')} are emphasized repeatedly in the posting and appear only once in your resume. If central to your actual work, clarify how you applied them.`,
      );
    }
    if (missingKeywords.length > 0) {
      suggestions.push(
        'Check whether any missing terms are synonyms for experience you already have (for example, naming a specific tool or method you used). Only add skills you genuinely possess.',
      );
    }
    if (relevantExperience.length > 1) {
      suggestions.push(
        `Your most closely aligned entry is "${relevantExperience[0].label}". Ensure its clearest, most relevant bullets appear near the top of that role.`,
      );
    }
    if (!resume.personal.summary.trim()) {
      suggestions.push('Add a brief summary stating the overlap between your background and this role.');
    }
  }

  return {
    estimatedMatchPercent,
    matchingKeywords,
    weaklyRepresented,
    missingKeywords,
    relevantExperience,
    skillsToHighlight: skillsToHighlight.slice(0, 14),
    suggestions,
  };
}
