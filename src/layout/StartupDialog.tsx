import { useLayoutEffect, useRef } from 'react';
import { resume } from '../content/resume';
import styles from './workspace.module.css';

export function StartupDialog({ onQuick, onManual }: {
  onQuick: () => void;
  onManual: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const primary = useRef<HTMLButtonElement>(null);

  useLayoutEffect(() => {
    const element = dialog.current;
    if (!element) return;
    element.showModal();
    primary.current?.focus();
    return () => element.close();
  }, []);

  return (
    <dialog ref={dialog} className={styles.dialog} aria-labelledby="startup-title" aria-describedby="startup-description"
      onCancel={event => { event.preventDefault(); onManual(); }}>
      <h1 id="startup-title">Interactive Portfolio</h1>
      <p id="startup-description">Choose how you'd like to explore.</p>
      <div className={styles.startupChoices}>
        <button ref={primary} type="button" onClick={onQuick}><strong>Quick Connect</strong><span>Connect everything and explore.</span></button>
        <button type="button" onClick={onManual}><strong>Manual Connect</strong><span>Connect the wires yourself.</span></button>
      </div>
      <div className={styles.fallback}>
        <a href={resume.url} target="_blank" rel="noopener noreferrer">{resume.linkLabel}</a>
      </div>
    </dialog>
  );
}
