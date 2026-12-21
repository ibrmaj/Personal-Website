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
      <p className={styles.name}>{about.name}</p>
      <p>{about.introduction}</p>
      <ul id="contact" className={styles.links} aria-label="Professional contact links">
        {about.links.map(({ href, label }) => <li key={label}><a href={href}>{label}</a></li>)}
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
      {experience.notice && <p>{experience.notice}</p>}
      {experience.entries.map(({ title, role, dates, bullets }) => (
        <article key={title}>
          <h2>{title}</h2>
          <p>{role} · {dates}</p>
          <Bullets items={bullets} />
        </article>
      ))}
    </>
  );
}

function Projects() {
  return (
    <>
      <h1>Projects</h1>
      {projects.notice && <p>{projects.notice}</p>}
      {projects.entries.map(({ title, bullets, technologies, links }) => (
        <article key={title}>
          <h2>{title}</h2>
          <Bullets items={bullets} />
          {technologies?.length ? <p>{technologies.join(' · ')}</p> : null}
          {links?.length ? (
            <ul className={styles.links}>
              {links.map(({ label, url }) => (
                <li key={label}>{url ? <a href={url}>{label}</a> : <span className={styles.placeholder}>{label}</span>}</li>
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
      <h1>Open Source Contributions</h1>
      {contributions.notice && <p>{contributions.notice}</p>}
      {contributions.entries.map(({ repository, description, technologies, links }) => (
        <article key={repository}>
          <h2>{repository}</h2>
          <p>{description}</p>
          {technologies.length > 0 && <p>{technologies.join(' · ')}</p>}
          {links && links.length > 0 && (
            <ul className={styles.links}>
              {links.map(({ label, url }) => <li key={url}><a href={url}>{label}</a></li>)}
            </ul>
          )}
        </article>
      ))}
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
