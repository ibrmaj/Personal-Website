export const sections = [
  { id: 'about', label: 'About' },
  { id: 'experience', label: 'Experience' },
  { id: 'projects', label: 'Projects' },
  { id: 'hobbies', label: 'Hobbies' },
  { id: 'resume', label: 'Resume' },
] as const;

export type SectionId = (typeof sections)[number]['id'];
export const initialSection: SectionId = 'about';
