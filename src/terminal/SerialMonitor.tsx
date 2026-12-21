import { useLayoutEffect, useRef } from 'react';
import { sections } from '../app/sections';
import { binaryJoke } from '../app/easterEggs';
import { firmwareVersion } from '../app/diagnostics';
import type { SectionId } from '../app/sections';
import { modules } from './Modules';
import { MonitorViews } from './MonitorViews';
import type { MonitorViewProps } from './MonitorViews';
import styles from './monitor.module.css';

interface SerialMonitorProps {
  section: SectionId;
  resetKey?: number;
  powered?: boolean;
  linked?: boolean;
  booting?: boolean;
  status?: string;
  reducedMotion?: boolean;
  controls?: MonitorViewProps;
}

export function SerialMonitor({
  section, resetKey = 0, powered = true, linked = true, booting = false, status = '', reducedMotion = false, controls,
}: SerialMonitorProps) {
  const Module = modules[section];
  const screen = useRef<HTMLDivElement>(null);
  const sectionLabel = sections.find(item => item.id === section)?.label;
  const output = powered && linked;
  const ready = output && !booting;
  const view = controls?.state.view ?? 'portfolio';
  const showJoke = Boolean(controls?.state.jokeUntil);

  useLayoutEffect(() => {
    if (screen.current) screen.current.scrollTop = 0;
  }, [section, resetKey, view, showJoke]);

  return (
    <section id="serial-monitor" className={styles.frame} aria-labelledby="monitor-label" tabIndex={-1}>
      <span className={styles.jack} data-anchor="monitor" aria-hidden="true" />
      <header className={styles.header}>
        <span className={styles.screw} aria-hidden="true" />
        <span id="monitor-label">SERIAL MONITOR</span>
        <span className={styles.indicator} style={{ background: output ? 'var(--active)' : 'var(--inactive)' }} aria-hidden="true" />
        <span className={styles.screw} aria-hidden="true" />
      </header>
      <div className={styles.announcement} role="status" aria-atomic="true">{ready ? `${sectionLabel} selected` : ''}</div>
      <div ref={screen} data-view={view} className={output ? styles.screen : `${styles.screen} ${styles.inactiveScreen}`} tabIndex={0} role="region" aria-label="Serial monitor content">
        {!output && <p className={styles.linkHint} role="status">{powered ? 'NO SIGNAL · Connect the monitor wire' : 'NO POWER · Connect USB'}</p>}
        {output && booting && (reducedMotion ? <p>Initializing {firmwareVersion}</p> : (
          <div key={resetKey} className={`${styles.event} ${styles.boot}`} aria-hidden="true">
            <span>[ BOOT ] {firmwareVersion}</span>
            <span>[ OK ] GPIO initialized</span>
            <span>[ OK ] Serial monitor ready</span>
          </div>
        ))}
        {ready && showJoke && controls && (
          <div className={styles.joke}>
            <p role="status">{binaryJoke}</p>
            <button type="button" onClick={() => {
              screen.current?.focus({ preventScroll: true });
              controls.dispatch({ type: 'dismiss-joke' });
            }}>Dismiss</button>
          </div>
        )}
        {ready && <div hidden={showJoke}>
          <div className={status && view === 'portfolio' ? `${styles.event} ${styles.stickyStatus}` : styles.event}>
            {!status && view === 'portfolio' && <span aria-hidden="true">&gt; load_module("{section}");</span>}
            <span role="status">{status}</span>
          </div>
          <div key={`${section}-${view}`} className={styles.module}>
            {controls && view !== 'portfolio' ? <MonitorViews {...controls} dispatch={action => {
              if (action.type === 'show-view') screen.current?.focus({ preventScroll: true });
              controls.dispatch(action);
            }} /> : <Module />}
          </div>
        </div>}
      </div>
      <div className={styles.footer} aria-hidden="true">
        <span className={styles.screw} /><span className={styles.screw} />
      </div>
    </section>
  );
}
