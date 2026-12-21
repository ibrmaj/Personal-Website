import { metric, technical } from './portfolioText';
import type { PortfolioText } from './portfolioText';

export interface ProjectLink {
  label: string;
  url: string;
}

export interface ProjectEntry {
  title: string;
  dates: string;
  description: PortfolioText;
  bullets: readonly PortfolioText[];
  technologies: readonly string[];
  links?: readonly ProjectLink[];
}

export const projects: { entries: readonly ProjectEntry[] } = {
  entries: [
    {
      title: 'GPT Sidebar',
      dates: 'August 2025',
      description: ['A Chrome extension for navigating and managing conversations within ChatGPT, used by ', metric('over 50 users'), '.'],
      bullets: [
        ['Implemented ', technical('DOM indexing and mutation tracking'), ' to detect conversation updates.'],
        'Built conversation-aware state persistence using Chrome Storage APIs.',
      ],
      technologies: ['JavaScript', 'Chrome APIs', 'MutationObserver'],
      links: [{ label: 'GitHub', url: 'https://github.com/ibrmaj/gpt-sidebar' }],
    },
    {
      title: 'GaiaScope',
      dates: 'June 2025',
      description: ['An interactive 3D globe for exploring and comparing climate data across ', metric('more than 150 countries'), '.'],
      bullets: [
        'Built a Three.js globe to visualize United Nations climate statistics.',
        ['Integrated the ', technical('Gemini API'), ' to generate insights from climate metrics.'],
      ],
      technologies: ['Python', 'React', 'Three.js', 'Gemini API'],
      links: [{ label: 'GitHub', url: 'https://github.com/ibrmaj/GaiaScope' }],
    },
    {
      title: 'Wordle+',
      dates: 'October – December 2024',
      description: 'A Java desktop word game with authentication and social features.',
      bullets: [
        'Implemented game logic, keyboard input, word validation and dynamic word lists.',
        ['Developed an authentication system with ', technical('hashed credentials and token-based sessions'), '.'],
      ],
      technologies: ['Java', 'Swing', 'AWS'],
      links: [{ label: 'GitHub', url: 'https://github.com/ibrmaj/wordle-plus' }],
    },
  ],
};
