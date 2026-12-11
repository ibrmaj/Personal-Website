import { Anchor, Led, Screw } from './parts';
import styles from './hardware.module.css';

export const peripherals = [
  { id: 'heartbeat', label: 'Heartbeat' },
  { id: 'mystery', label: 'Mystery' },
  { id: 'brightness', label: 'Brightness' },
  { id: 'buzzer', label: 'Buzzer' },
] as const;

type PeripheralId = (typeof peripherals)[number]['id'];

export function Peripheral({ id, active = false, brightness = 50 }: {
  id: PeripheralId;
  active?: boolean;
  brightness?: number;
}) {
  return (
    <svg viewBox="0 0 84 67" aria-hidden="true">
      <rect x="38" y="48" width="8" height="16" rx="2" fill="var(--deep-outline)" />
      <path d="M42 51v10" stroke="var(--metal)" strokeWidth="2" />
      <Anchor name={id} x={42} y={61} />
      {id === 'heartbeat' && (
        <g>
          <rect x="14" y="10" width="56" height="44" rx="5" fill="var(--board-accent)" stroke="var(--deep-outline)" strokeWidth="2" />
          <Screw x={22} y={18} radius={3} /><Screw x={62} y={46} radius={3} />
          {active && <circle className={styles.heartbeat} cx="42" cy="32" r="14" fill="var(--active)" opacity=".15" />}
          <Led x={42} y={32} radius={8} active={active} />
        </g>
      )}
      {id === 'mystery' && (
        <g>
          <rect x="14" y="10" width="56" height="44" rx="5" fill="var(--metal)" stroke="var(--deep-outline)" strokeWidth="2" />
          <Screw x={22} y={18} radius={3} /><Screw x={62} y={46} radius={3} />
          <circle cx="42" cy="32" r="14" fill="var(--deep-outline)" />
          <circle cx="42" cy="32" r="11" fill="var(--red)" />
          <text x="42" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--deep-outline)">?</text>
        </g>
      )}
      {id === 'brightness' && (
        <g>
          <circle cx="42" cy="32" r="23" fill="var(--metal)" stroke="var(--deep-outline)" strokeWidth="2" />
          <g stroke="var(--outline)" strokeWidth="1.5">
            {[-135, -90, -45, 0, 45, 90, 135].map(angle => <path key={angle} d="M42 11v4" transform={`rotate(${angle} 42 32)`} />)}
          </g>
          <circle cx="42" cy="32" r="15" fill="var(--dark-metal)" stroke="var(--deep-outline)" strokeWidth="2" />
          <path d="M42 21v10" stroke="var(--light-metal)" strokeWidth="3" strokeLinecap="round" transform={`rotate(${brightness * 2.7 - 135} 42 32)`} />
        </g>
      )}
      {id === 'buzzer' && (
        <g>
          <circle cx="42" cy="32" r="23" fill="var(--metal)" stroke="var(--deep-outline)" strokeWidth="2" />
          <circle cx="42" cy="32" r="19" fill="var(--outline)" />
          <circle cx="42" cy="32" r="10" fill="none" stroke="var(--dark-metal)" />
          <circle cx="42" cy="32" r="4" fill="var(--deep-outline)" />
          <circle cx="53" cy="42" r="2" fill={active ? 'var(--active)' : 'var(--inactive)'} />
          <path d="M50 19h6m-3-3v6" stroke="var(--metal)" />
        </g>
      )}
    </svg>
  );
}
