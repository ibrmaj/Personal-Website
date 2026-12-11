import { useLayoutEffect, useRef } from 'react';
import type { CSSProperties } from 'react';
import { sections } from '../app/sections';
import type { SectionId } from '../app/sections';
import { modules } from './Modules';
import styles from './monitor.module.css';

interface SerialMonitorProps {
  section: SectionId;
  resetKey?: number;
  booting?: boolean;
  status?: string;
  brightness?: number;
}

export function SerialMonitor({ section, resetKey = 0, booting = false, status = '', brightness = 50 }: SerialMonitorProps) {
  const Module = modules[section];
  const screen = useRef<HTMLDivElement>(null);
  const sectionLabel = sections.find(item => item.id === section)?.label;
  const shift = Math.round((brightness - 50) * 0.24);
  const style = { '--monitor-screen': `rgb(${16 + shift} ${28 + shift} ${41 + shift})` } as CSSProperties;

  useLayoutEffect(() => {
    if (screen.current) screen.current.scrollTop = 0;
  }, [section, resetKey]);

  return (
    <section id="serial-monitor" className={styles.frame} aria-labelledby="monitor-label" tabIndex={-1}>
      <span className={styles.jack} data-anchor="monitor" aria-hidden="true" />
      <header className={styles.header}>
        <span className={styles.screw} aria-hidden="true" />
        <span id="monitor-label">SERIAL MONITOR</span>
        <span className={styles.indicator} aria-hidden="true" />
        <span className={styles.screw} aria-hidden="true" />
      </header>
      <div className={styles.announcement} role="status" aria-atomic="true">{sectionLabel} selected</div>
      <div ref={screen} className={styles.screen} style={style} tabIndex={0} role="region" aria-label="Serial monitor content">
        <div className={status ? `${styles.command} ${styles.stickyStatus}` : styles.command}>
          {booting && !status && (
            <span key={resetKey} className={styles.boot} aria-hidden="true">
              <span>[ BOOT ] ibrahim_fw v1.0.0</span>
              <span>[ OK ] GPIO initialized</span>
              <span>[ OK ] Serial monitor ready</span>
            </span>
          )}
          {!status && <span className={booting ? styles.bootFallback : undefined} aria-hidden="true">&gt; load_module("{section}");</span>}
          <span role="status">{status}</span>
        </div>
        <div key={section} className={styles.module}><Module /></div>
      </div>
      <div className={styles.footer} aria-hidden="true">
        <span className={styles.screw} /><span className={styles.screw} />
      </div>
    </section>
  );
}
