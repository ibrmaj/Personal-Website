interface ContributionLink {
  kind: 'pull-request' | 'issue' | 'commit';
  label: string;
  url: string;
}

interface ContributionEntry {
  repository: string;
  description: string;
  technologies: readonly string[];
  links?: readonly ContributionLink[];
}

export const contributions: { notice?: string; entries: readonly ContributionEntry[] } = {
  notice: 'Placeholder content',
  entries: [
    {
      repository: 'Placeholder repository 1',
      description: 'Describe your contribution and what changed.',
      technologies: ['Technology placeholder'],
    },
    {
      repository: 'Placeholder repository 2',
      description: 'Describe the issue you addressed or the improvement you made.',
      technologies: [],
    },
  ],
};
