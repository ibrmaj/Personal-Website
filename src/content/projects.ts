export interface ProjectLink {
  label: string;
  url?: string;
}

export interface ProjectEntry {
  title: string;
  bullets: readonly string[];
  technologies?: readonly string[];
  links?: readonly ProjectLink[];
}

export const projects: { notice?: string; entries: readonly ProjectEntry[] } = {
  notice: 'Placeholder content',
  entries: [
    {
      title: 'Placeholder project 1',
      bullets: ['Add a short project overview here.', 'Describe the implementation or your contribution here.'],
      technologies: ['Technology placeholder', 'Tool placeholder'],
      links: [{ label: 'Repository placeholder' }, { label: 'Demo placeholder' }],
    },
    {
      title: 'Placeholder project 2',
      bullets: ['Use this space for a longer description of the project, its purpose, and the technical details a reader would need to understand it.', 'Add an implementation detail here.'],
      links: [{ label: 'Repository placeholder' }],
    },
    {
      title: 'Placeholder project 3',
      bullets: ['Add a project summary here.', 'Add a second detail here.'],
    },
  ],
};
