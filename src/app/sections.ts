export const sections = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'contributions', label: 'Open Source Contributions' },
  { id: 'resume', label: 'Resume' },
] as const;

export type SectionId = (typeof sections)[number]['id'];
export const initialSection: SectionId = 'about';
