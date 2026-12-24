import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SerialMonitor } from './SerialMonitor';

describe('portfolio content', () => {
  it('renders the supplied introduction and safe professional links', () => {
    const html = renderToStaticMarkup(<SerialMonitor section="about" />);
    expect(html).toContain('Computer Science student at the University of Toronto');
    expect(html).toContain('Explore the board.');
    expect(html).toContain('<hr');
    expect(html).not.toContain('Ibrahim Majid');
    for (const href of ['https://github.com/ibrmaj', 'https://www.linkedin.com/in/ibrahim-majid/']) {
      expect(html).toContain(`href="${href}" target="_blank" rel="noopener noreferrer"`);
    }
    expect(html).toContain('href="mailto:ibrahim.majid@mail.utoronto.ca"');
  });

  it('renders experience in order and omits unspecified metadata', () => {
    const html = renderToStaticMarkup(<SerialMonitor section="experience" />);
    expect([...html.matchAll(/<h2>(.*?)<\/h2>/g)].map(match => match[1])).toEqual([
      'High Q Technologies', 'NeurotechUofT', 'BACSA — University of Toronto',
      'Lumba Lab — University of Toronto', 'Topline Sports and Events',
    ]);
    expect(html).toContain('Software Subsystem — Project IRIS');
    expect(html).toContain('September 2026 – Present · Toronto, ON');
    expect(html).toContain('May 2026 – Present · Waterloo, ON');
    expect(html).toMatch(/<strong[^>]*>1 Hz to 35 Hz<\/strong>/);
  });

  it('renders projects in reverse chronology with safe repository links', () => {
    const html = renderToStaticMarkup(<SerialMonitor section="projects" />);
    expect([...html.matchAll(/<h2>(.*?)<\/h2>/g)].map(match => match[1])).toEqual(['GPT Sidebar', 'GaiaScope', 'Wordle+']);
    for (const repo of ['gpt-sidebar', 'GaiaScope', 'wordle-plus']) {
      expect(html).toContain(`href="https://github.com/ibrmaj/${repo}" target="_blank" rel="noopener noreferrer"`);
    }
    expect(html).not.toContain('Project IRIS');
  });

  it('renders only the supplied contributions message', () => {
    const html = renderToStaticMarkup(<SerialMonitor section="contributions" />);
    expect(html).toContain('<h1>Open Source Contributions</h1><p>Coming soon.</p>');
    expect(html).not.toMatch(/<article|<a |placeholder/i);
  });

  it('links to the existing PDF with explicit new-tab behavior', () => {
    const html = renderToStaticMarkup(<SerialMonitor section="resume" />);
    expect(html).toContain('href="/resume.pdf" target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('src="/resume-preview.webp" width="1836" height="2376"');
    expect(html).not.toContain('<object');
    expect(html).not.toContain(' download');
  });
});
