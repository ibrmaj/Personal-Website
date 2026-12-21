import type { CSSProperties, ReactNode } from 'react';
import styles from './hardware.module.css';

export function MechanicalSwitch({ label, active, indicator = active, children }: {
  label: string;
  active: boolean;
  indicator?: boolean;
  children?: ReactNode;
}) {
  const angle = active ? -78.58 : 0;
  return (
    <svg viewBox="0 0 112 145" xmlns="http://www.w3.org/2000/svg" role="img" aria-label={`${label} switch, ${active ? 'on' : 'off'}`}>
      {children}
      <circle className={styles.switchLed} cx="57" cy="10" r="5" fill={indicator ? '#95E65B' : '#64788E'} stroke="#182B3C" strokeWidth="1.5" />
      <rect x="23" y="26" width="68" height="45" rx="6" fill="#A8B6C5" stroke="#182B3C" strokeWidth="2.5" />
      <circle cx="31" cy="34" r="3" fill="#425368" />
      <circle cx="83" cy="34" r="3" fill="#425368" />
      <circle cx="57" cy="57" r="14" fill="#596D81" stroke="#182B3C" strokeWidth="2" />
      <g className={styles.lever} transform={`rotate(${angle} 57 57)`} style={{ '--lever-angle': `${angle}deg` } as CSSProperties}>
        <path d="M57 57 L30 90" stroke="#182B3C" strokeWidth="15" strokeLinecap="round" />
        <path d="M57 57 L30 90" stroke="#CBD4DD" strokeWidth="9" strokeLinecap="round" />
      </g>
      <circle cx="57" cy="57" r="5" fill="#8395A8" />
      <text x="57" y="120" textAnchor="middle" fontSize="13.5" fontWeight="900" fill="#DCE6F2">{label.toUpperCase()}</text>
    </svg>
  );
}
