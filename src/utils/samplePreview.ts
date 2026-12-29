import type { ResumeData } from '../types/resume';
import { DEFAULT_DESIGN, DEFAULT_SECTIONS } from './resumeDefaults';

/**
 * Strictly used to render live anonymous specimens inside the Homepage hero
 * and template gallery. Actual user resumes always start completely blank.
 */
export const GALLERY_SPECIMEN_RESUME: ResumeData = {
  personal: {
    fullName: 'YOUR NAME',
    title: 'YOUR PROFESSIONAL TITLE',
    email: 'name@example.com',
    phone: '+00 000 000 0000',
    location: 'City, Country',
    linkedin: 'linkedin.com/in/your-name',
    github: 'github.com/your-username',
    portfolio: 'yourportfolio.example.com',
    summary:
      'Brief overview of your background, core strengths, and the type of role you are targeting. Keep this concise—two to three clear sentences highlighting relevant skills and practical experience.',
  },
  experience: [
    {
      id: 'spec-exp-1',
      company: 'ABC COMPANY',
      jobTitle: 'Job Title',
      employmentType: 'Full-time',
      location: 'City, Country',
      startDate: 'Jan 2023',
      endDate: '',
      current: true,
      responsibilities: [
        'Describe a core responsibility or project you led using clear, action-oriented language.',
        'Outline tools, methods, or teams you collaborated with to deliver reliable outcomes.',
      ],
      achievements: [
        'Add a measurable result or concrete improvement supported by your actual work.',
      ],
    },
    {
      id: 'spec-exp-2',
      company: 'DEF COMPANY',
      jobTitle: 'Previous Role',
      employmentType: 'Full-time',
      location: 'City, Country',
      startDate: 'Jun 2021',
      endDate: 'Dec 2022',
      current: false,
      responsibilities: [
        'Summarize day-to-day contributions and key deliverables completed during this role.',
        'Highlight relevant problem-solving, documentation, or process improvements.',
      ],
      achievements: [
        'Share one brief milestone or outcome demonstrating your impact on the team.',
      ],
    },
  ],
  education: [
    {
      id: 'spec-edu-1',
      institution: 'XYZ UNIVERSITY',
      degree: 'Degree Name',
      specialization: 'Field of Study',
      startDate: 'Sep 2017',
      endDate: 'May 2021',
      gpa: '3.8 / 4.0',
      coursework: 'Course One, Course Two, Course Three',
    },
  ],
  projects: [
    {
      id: 'spec-proj-1',
      name: 'PROJECT NAME',
      description:
        'Concise explanation of what the project solves, your specific role, and the final deliverable or outcome.',
      technologies: 'Technology 1, Technology 2, Technology 3',
      projectUrl: 'project.example.com',
      githubUrl: 'github.com/your-username/project-name',
    },
  ],
  skills: {
    technical: ['Core Skill 1', 'Core Skill 2', 'Core Skill 3', 'Core Skill 4'],
    languages: ['Language 1', 'Language 2', 'Language 3'],
    frameworks: ['Framework 1', 'Framework 2'],
    tools: ['Tool 1', 'Tool 2', 'Tool 3'],
    soft: ['Communication', 'Collaboration', 'Problem Solving'],
  },
  certifications: [
    {
      id: 'spec-cert-1',
      name: 'CERTIFICATION NAME',
      issuer: 'ISSUING ORGANIZATION',
      date: '2024',
      credentialUrl: '',
    },
  ],
  awards: [],
  publications: [],
  volunteering: [],
  extracurricular: [],
  languages: [
    { id: 'spec-lang-1', language: 'Language A', proficiency: 'Native' },
    { id: 'spec-lang-2', language: 'Language B', proficiency: 'Fluent' },
  ],
  coursework: [],
  references: [],
  referencesOnRequest: false,
  sections: DEFAULT_SECTIONS.map((section) =>
    section.key === 'certifications' ? { ...section, enabled: true } : { ...section },
  ),
  design: { ...DEFAULT_DESIGN, fontSize: 'compact', pageTarget: 1, autoFit: true },
};
