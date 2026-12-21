import type { ComponentType } from 'react';
import type { SectionId } from '../app/sections';
import { about } from '../content/about';
import { experience } from '../content/experience';
import { contributions } from '../content/contributions';
import { projects } from '../content/projects';
import { resume } from '../content/resume';
import styles from './monitor.module.css';

function About() {
  return (
    <>
      <h1>{about.greeting}</h1>
      {about.paragraphs.map(paragraph => <p key={paragraph}>{paragraph}</p>)}
      <ul id="contact" className={styles.links} aria-label="Professional contact links">
        {about.links.map(({ href, label }) => {
          const external = !href.startsWith('mailto:');
          return <li key={label}><a href={href} target={external ? '_blank' : undefined}
            rel={external ? 'noopener noreferrer' : undefined}>{label}</a></li>;
        })}
      </ul>
    </>
  );
}

function Bullets({ items }: { items: readonly string[] }) {
  return <ul>{items.map((item, index) => <li key={index}>{item}</li>)}</ul>;
}

function Experience() {
  return (
    <>
      <h1>Experience</h1>
      {experience.entries.map(({ title, role, dates, location, bullets, technologies }) => (
        <article key={title}>
          <h2>{title}</h2>
          <p>{[role, dates, location].filter(Boolean).join(' · ')}</p>
          <Bullets items={bullets} />
          <p>Technologies: {technologies.join(', ')}</p>
        </article>
      ))}
    </>
  );
}

function Projects() {
  return (
    <>
      <h1>Projects</h1>
      {projects.entries.map(({ title, dates, description, bullets, technologies, links }) => (
        <article key={title}>
          <h2>{title}</h2>
          <p>{dates}</p>
          <p>{description}</p>
          <Bullets items={bullets} />
          <p>Technologies: {technologies.join(', ')}</p>
          {links?.length ? (
            <ul className={styles.links}>
              {links.map(({ label, url }) => (
                <li key={url}><a href={url} target="_blank" rel="noopener noreferrer">{label}</a></li>
              ))}
            </ul>
          ) : null}
        </article>
      ))}
    </>
  );
}

function Contributions() {
  return (
    <>
      <h1>{contributions.heading}</h1>
      <p>{contributions.description}</p>
    </>
  );
}

function Resume() {
  const inlinePdfUnavailable = typeof navigator !== 'undefined' && navigator.pdfViewerEnabled === false;
  const fallback = <p>Preview unavailable. Use the link above to open the PDF.</p>;
  return (
    <>
      <h1>Resume</h1>
      <p>{resume.title}</p>
      <p><a href={resume.url} target="_blank" rel="noopener noreferrer">Open in new tab</a></p>
      {inlinePdfUnavailable ? fallback : (
        <object className={styles.resumePreview} data={resume.url} type="application/pdf" aria-label="Resume PDF preview">
          {fallback}
        </object>
      )}
    </>
  );
}

export const modules = {
  about: About,
  experience: Experience,
  projects: Projects,
  contributions: Contributions,
  resume: Resume,
} satisfies Record<SectionId, ComponentType>;
