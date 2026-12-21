import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { SerialMonitor } from './SerialMonitor';

describe('portfolio content', () => {
  it('keeps the introduction and professional links', () => {
    const html = renderToStaticMarkup(<SerialMonitor section="about" />);
    expect(html).toContain('Ibrahim Majid');
    expect(html).toContain('Computer Science student at the University of Toronto');
    expect(html).toContain('href="https://github.com/ibrmaj"');
    expect(html).toContain('href="https://www.linkedin.com/in/ibrahim-majid/"');
    expect(html).toContain('href="mailto:ibrahim.majid@mail.utoronto.ca"');
  });

  it.each(['experience', 'projects', 'contributions'] as const)('labels %s as placeholder content', section => {
    const html = renderToStaticMarkup(<SerialMonitor section={section} />);
    expect(html).toContain('Placeholder content');
    expect(html).toContain('Placeholder');
    expect(html).not.toContain('<a ');
  });

  it('renders repository and demo placeholders as inert labels', () => {
    const html = renderToStaticMarkup(<SerialMonitor section="projects" />);
    expect(html).toMatch(/<span[^>]*>Repository placeholder<\/span>/);
    expect(html).toMatch(/<span[^>]*>Demo placeholder<\/span>/);
    expect(html).not.toContain('example.com');
  });

  it('links to the existing PDF with explicit new-tab behavior', () => {
    const html = renderToStaticMarkup(<SerialMonitor section="resume" />);
    expect(html).toContain('href="/resume.pdf" target="_blank" rel="noopener noreferrer"');
    expect(html).toContain('data="/resume.pdf" type="application/pdf"');
    expect(html).toContain('Preview unavailable');
    expect(html).not.toContain(' download');
  });
});
