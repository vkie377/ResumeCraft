import type { ResumeData } from '../types/resume';
import { formatDateRange } from './resumeDefaults';
import { formatDisplayUrl } from './url';

export function resumeToPlainText(resume: ResumeData): string {
  const lines: string[] = [];
  const { personal } = resume;

  if (personal.fullName.trim()) {
    lines.push(personal.fullName.trim());
  }
  if (personal.title.trim()) {
    lines.push(personal.title.trim());
  }

  const contact = [
    personal.email.trim(),
    personal.phone.trim(),
    personal.location.trim(),
    formatDisplayUrl(personal.linkedin),
    formatDisplayUrl(personal.github),
    formatDisplayUrl(personal.portfolio),
  ].filter(Boolean);

  if (contact.length > 0) {
    lines.push(contact.join(' | '));
  }

  for (const section of resume.sections) {
    if (!section.enabled) continue;

    switch (section.key) {
      case 'summary': {
        if (!personal.summary.trim()) break;
        lines.push('', 'SUMMARY', personal.summary.trim());
        break;
      }
      case 'experience': {
        const items = resume.experience.filter((e) => e.company.trim() || e.jobTitle.trim());
        if (items.length === 0) break;
        lines.push('', 'EXPERIENCE');
        for (const item of items) {
          const header = [item.jobTitle.trim(), item.company.trim()].filter(Boolean).join(' — ');
          const meta = [
            item.employmentType.trim(),
            item.location.trim(),
            formatDateRange(item.startDate, item.endDate, item.current),
          ]
            .filter(Boolean)
            .join(' | ');
          if (header) lines.push(header);
          if (meta) lines.push(meta);
          for (const b of [...item.responsibilities, ...item.achievements]) {
            if (b.trim()) lines.push(`- ${b.trim()}`);
          }
          lines.push('');
        }
        break;
      }
      case 'education': {
        const items = resume.education.filter((e) => e.institution.trim() || e.degree.trim());
        if (items.length === 0) break;
        lines.push('', 'EDUCATION');
        for (const item of items) {
          const degree = [item.degree.trim(), item.specialization.trim()].filter(Boolean).join(', ');
          const meta = [
            formatDateRange(item.startDate, item.endDate),
            item.gpa.trim() ? `GPA: ${item.gpa.trim()}` : '',
          ]
            .filter(Boolean)
            .join(' | ');
          if (item.institution.trim()) lines.push(item.institution.trim());
          if (degree || meta) lines.push([degree, meta].filter(Boolean).join(' — '));
          if (item.coursework.trim()) lines.push(`Relevant coursework: ${item.coursework.trim()}`);
          lines.push('');
        }
        break;
      }
      case 'projects': {
        const items = resume.projects.filter((p) => p.name.trim() || p.description.trim());
        if (items.length === 0) break;
        lines.push('', 'PROJECTS');
        for (const item of items) {
          const links = [formatDisplayUrl(item.projectUrl), formatDisplayUrl(item.githubUrl)]
            .filter(Boolean)
            .join(' | ');
          lines.push([item.name.trim(), links].filter(Boolean).join(' — '));
          if (item.description.trim()) lines.push(item.description.trim());
          if (item.technologies.trim()) lines.push(`Technologies: ${item.technologies.trim()}`);
          lines.push('');
        }
        break;
      }
      case 'skills': {
        const groups: Array<[string, string[]]> = [
          ['Technical', resume.skills.technical],
          ['Languages', resume.skills.languages],
          ['Frameworks', resume.skills.frameworks],
          ['Tools', resume.skills.tools],
          ['Soft Skills', resume.skills.soft],
        ].filter(([, list]) => list.length > 0) as Array<[string, string[]]>;
        if (groups.length === 0) break;
        lines.push('', 'SKILLS');
        for (const [label, list] of groups) {
          lines.push(`${label}: ${list.join(', ')}`);
        }
        break;
      }
      case 'certifications': {
        const items = resume.certifications.filter((c) => c.name.trim());
        if (items.length === 0) break;
        lines.push('', 'CERTIFICATIONS');
        for (const item of items) {
          lines.push(
            `- ${[item.name.trim(), item.issuer.trim(), item.date.trim(), formatDisplayUrl(item.credentialUrl)].filter(Boolean).join(' | ')}`,
          );
        }
        break;
      }
      case 'awards': {
        const items = resume.awards.filter((a) => a.title.trim());
        if (items.length === 0) break;
        lines.push('', 'AWARDS & ACHIEVEMENTS');
        for (const item of items) {
          lines.push(`- ${[item.title.trim(), item.issuer.trim(), item.date.trim()].filter(Boolean).join(' | ')}`);
          if (item.description.trim()) lines.push(`  ${item.description.trim()}`);
        }
        break;
      }
      case 'publications': {
        const items = resume.publications.filter((p) => p.title.trim());
        if (items.length === 0) break;
        lines.push('', 'PUBLICATIONS');
        for (const item of items) {
          lines.push(
            `- ${[item.title.trim(), item.publisher.trim(), item.date.trim(), formatDisplayUrl(item.url)].filter(Boolean).join(' | ')}`,
          );
          if (item.summary.trim()) lines.push(`  ${item.summary.trim()}`);
        }
        break;
      }
      case 'volunteering': {
        const items = resume.volunteering.filter((v) => v.organization.trim() || v.role.trim());
        if (items.length === 0) break;
        lines.push('', 'VOLUNTEER EXPERIENCE');
        for (const item of items) {
          lines.push([item.role.trim(), item.organization.trim(), item.duration.trim()].filter(Boolean).join(' | '));
          if (item.description.trim()) lines.push(`- ${item.description.trim()}`);
        }
        break;
      }
      case 'extracurricular': {
        const items = resume.extracurricular.filter((e) => e.organization.trim() || e.role.trim());
        if (items.length === 0) break;
        lines.push('', 'EXTRACURRICULAR ACTIVITIES');
        for (const item of items) {
          lines.push([item.role.trim(), item.organization.trim(), item.duration.trim()].filter(Boolean).join(' | '));
          if (item.description.trim()) lines.push(`- ${item.description.trim()}`);
        }
        break;
      }
      case 'languages': {
        const items = resume.languages.filter((l) => l.language.trim());
        if (items.length === 0) break;
        lines.push('', 'LANGUAGES');
        lines.push(
          items
            .map((l) => [l.language.trim(), l.proficiency.trim()].filter(Boolean).join(' (' ) + (l.proficiency.trim() ? ')' : ''))
            .join(', '),
        );
        break;
      }
      case 'coursework': {
        const items = resume.coursework.filter((c) => c.course.trim());
        if (items.length === 0) break;
        lines.push('', 'RELEVANT COURSEWORK');
        for (const item of items) {
          lines.push(`- ${[item.course.trim(), item.institution.trim(), item.term.trim()].filter(Boolean).join(' | ')}`);
        }
        break;
      }
      case 'references': {
        const items = resume.references.filter((r) => r.name.trim());
        if (!resume.referencesOnRequest && items.length === 0) break;
        lines.push('', 'REFERENCES');
        if (resume.referencesOnRequest && items.length === 0) {
          lines.push('Available upon request.');
        } else {
          for (const item of items) {
            lines.push(
              `- ${[item.name.trim(), item.role.trim(), item.organization.trim(), item.contact.trim()].filter(Boolean).join(' | ')}`,
            );
          }
        }
        break;
      }
    }
  }

  return lines.join('\n').replace(/\n{3,}/g, '\n\n').trim();
}
