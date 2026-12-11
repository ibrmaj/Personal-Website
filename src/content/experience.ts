export interface ExperienceEntry {
  title: string;
  role: string;
  dates: string;
  bullets: readonly string[];
}

export const experience: { notice?: string; entries: readonly ExperienceEntry[] } = {
  notice: 'Placeholder content',
  entries: [
    {
      title: 'Placeholder experience 1',
      role: 'Role title goes here',
      dates: 'Dates go here',
      bullets: [
        'Add a responsibility or contribution here.',
        'Use this space for a longer description of the work, including enough context to show how a multi-line bullet wraps inside the serial monitor.',
        'Add another contribution here.',
      ],
    },
    {
      title: 'Placeholder experience 2',
      role: 'Role title goes here',
      dates: 'Dates go here',
      bullets: ['Add a short description of the work here.', 'Add a second bullet here.'],
    },
    {
      title: 'Placeholder experience 3',
      role: 'Role title goes here',
      dates: 'Dates go here',
      bullets: ['Add a responsibility here.', 'Add a contribution here.'],
    },
  ],
};
