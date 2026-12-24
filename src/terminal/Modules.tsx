import type { ComponentType } from 'react';
import type { SectionId } from '../app/sections';
import { about } from '../content/about';
import { experience } from '../content/experience';
import { contributions } from '../content/contributions';
import type { PortfolioText } from '../content/portfolioText';
import { projects } from '../content/projects';
import { resume } from '../content/resume';
import styles from './monitor.module.css';

function About() {
  return (
    <>
      <h1>{about.greeting}</h1>
      <p>{about.introduction}</p>
      <hr className={styles.aboutSeparator} />
      <h2 className={styles.aboutSubheading}>{about.explore.heading}</h2>
      <p className={styles.aboutInstructions}>
        {about.explore.switches}<span className={styles.aboutDirection}>{' below'}</span>
        {about.explore.mystery}<span className={styles.aboutDirection}>{' above'}</span>
        {about.explore.closing}
      </p>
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

function InlineText({ text }: { text: PortfolioText }) {
  if (typeof text === 'string') return text;
  return text.map((part, index) => typeof part === 'string'
    ? part
    : <strong key={index} className={styles[part.kind]}>{part.text}</strong>);
}

function Bullets({ items }: { items: readonly PortfolioText[] }) {
  return <ul className={styles.bullets}>{items.map((item, index) => <li key={index}><InlineText text={item} /></li>)}</ul>;
}

function Technologies({ names }: { names: readonly string[] }) {
  return <p className={styles.stack}>Technologies: <span>{names.join(', ')}</span></p>;
}

function Experience() {
  return (
    <>
      <h1>Experience</h1>
      {experience.entries.map(({ title, role, dates, location, bullets, technologies }) => (
        <article key={title} className={styles.entry}>
          <h2>{title}</h2>
          <p className={styles.role}>{role}</p>
          {(dates || location) && <p className={styles.metadata}>{[dates, location].filter(Boolean).join(' · ')}</p>}
          <Bullets items={bullets} />
          <Technologies names={technologies} />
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
        <article key={title} className={styles.entry}>
          <h2>{title}</h2>
          <p className={styles.metadata}>{dates}</p>
          <p className={styles.description}><InlineText text={description} /></p>
          <Bullets items={bullets} />
          <Technologies names={technologies} />
          {links?.length ? (
            <ul className={`${styles.links} ${styles.projectLinks}`}>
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
  return (
    <>
      <h1>Resume</h1>
      <p>{resume.title}</p>
      <p><a href={resume.url} target="_blank" rel="noopener noreferrer">Open PDF in new tab</a></p>
      <a className={styles.resumePreview} href={resume.url} target="_blank" rel="noopener noreferrer">
        <img src={resume.preview.url} width={resume.preview.width} height={resume.preview.height}
          alt="Resume preview. Open the original PDF in a new tab." />
      </a>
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
