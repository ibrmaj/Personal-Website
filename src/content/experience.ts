import { metric, technical } from './portfolioText';
import type { PortfolioText } from './portfolioText';

export interface ExperienceEntry {
  title: string;
  role: string;
  dates?: string;
  location?: string;
  bullets: readonly PortfolioText[];
  technologies: readonly string[];
}

export const experience: { entries: readonly ExperienceEntry[] } = {
  entries: [
    {
      title: 'High Q Technologies',
      role: 'Software Engineering Intern',
      dates: 'May 2026 – Present',
      location: 'Waterloo, ON',
      bullets: [
        ['Developed ', technical('C++ firmware'), ' for embedded motor control, including homing, clamping and fault handling.'],
        ['Developed an ImGui application and optimized ClearCore firmware, increasing telemetry readout rates from ', metric('1 Hz to 35 Hz'), '.'],
        ['Built a ', technical('hardware-in-the-loop testing suite'), ' using Python, pytest and TCP/JSON communication.'],
        ['Improved application iteration time by ', metric('up to 25%'), ' through multithreaded data persistence.'],
        'Developed Python and PyQt tools for monitoring and recording instrument telemetry.',
      ],
      technologies: ['C++', 'Python', 'ClearCore', 'Dear ImGui', 'PyQt', 'pytest', 'Embedded Systems'],
    },
    {
      title: 'NeurotechUofT',
      role: 'Software Subsystem — Project IRIS',
      dates: 'September 2026 – Present',
      location: 'Toronto, ON',
      bullets: [
        ['Developing an assistive communication system that translates eye gestures into computer navigation commands using ', technical('electrooculography (EOG)'), '.'],
        'Implemented gesture-to-command integration with the Windows On-Screen Keyboard.',
        ['Developed classification simulation and ', technical('state-machine logic'), ' to improve input reliability and prevent unintended selections.'],
      ],
      technologies: ['Python', 'EOG', 'State Machines', 'Assistive Technology'],
    },
    {
      title: 'BACSA — University of Toronto',
      role: 'Web Developer',
      dates: 'September 2025 – April 2026',
      location: 'Toronto, ON',
      bullets: [
        ['Built reusable ', technical('React and TypeScript'), ' components based on Figma designs.'],
        'Improved website accessibility through semantic HTML and automated accessibility testing.',
        'Implemented unit and end-to-end tests to support reliable releases.',
      ],
      technologies: ['React', 'TypeScript', 'Jest', 'Playwright'],
    },
    {
      title: 'Lumba Lab — University of Toronto',
      role: 'Research Assistant',
      dates: 'August 2025 – April 2026',
      location: 'Toronto, ON',
      bullets: [
        ['Processed and normalized ', metric('over 10,000 research records'), ' for downstream analysis.'],
        'Developed reproducible data-processing pipelines and reusable Python libraries.',
        ['Reduced code duplication and improved development efficiency by ', metric('35%'), '.'],
      ],
      technologies: ['Python', 'Data Processing', 'Research'],
    },
    {
      title: 'Topline Sports and Events',
      role: 'Software Engineering Intern',
      dates: 'May 2025 – August 2025',
      location: 'Remote',
      bullets: [
        'Developed a production booking and payment system using Next.js, Firebase and Stripe.',
        ['Implemented ', technical('concurrency-safe reservations'), ', payment webhooks and security rules.'],
        ['Automated booking and payment workflows, reducing recurring operational overhead by ', metric('30%'), '.'],
      ],
      technologies: ['Next.js', 'Firebase', 'Stripe', 'TypeScript'],
    },
  ],
};
