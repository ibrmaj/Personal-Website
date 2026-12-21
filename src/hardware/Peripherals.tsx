import { Anchor, Led, Screw } from './parts';
import type { PeripheralId } from './connections';

const segments = {
  A: 'M6 2h9l2 2-2 2H6L4 4Z',
  B: 'M16 7l2-2 2 2v8l-2 2-2-2Z',
  C: 'M16 20l2-2 2 2v8l-2 2-2-2Z',
  D: 'M6 29h9l2 2-2 2H6l-2-2Z',
  E: 'M1 20l2-2 2 2v8l-2 2-2-2Z',
  F: 'M1 7l2-2 2 2v8l-2 2-2-2Z',
  G: 'M6 15h9l2 2-2 2H6l-2-2Z',
} as const;

const glyphs: Record<string, string> = {
  '0': 'ABCDEF', '1': 'BC', '2': 'ABDEG', '3': 'ABCDG',
  '4': 'BCFG', '5': 'ACDFG', '6': 'ACDEFG', '7': 'ABC',
  '8': 'ABCDEFG', '9': 'ABCDFG', '-': 'G',
  b: 'CDEFG', L: 'DEF',
};

export function SegmentDigit({ x, glyph }: { x: number; glyph: string }) {
  return (
    <g transform={`translate(${x} 13)`}>
      {Object.entries(segments).map(([segment, path]) => (
        <path key={segment} d={path} fill={glyphs[glyph]?.includes(segment) ? '#ec7978' : '#49323c'} />
      ))}
    </g>
  );
}

export function Peripheral({ id, active = false, code = '' }: {
  id: PeripheralId; active?: boolean; code?: string;
}) {
  return (
    <svg viewBox="0 0 104 67" aria-hidden="true">
      <rect x="48" y="48" width="8" height="16" rx="2" fill="var(--deep-outline)" />
      <path d="M52 51v10" stroke="var(--metal)" strokeWidth="2" />
      <Anchor name={`face-${id}`} x={52} y={61} />
      {id === 'heartbeat' && (
        <g>
          <rect x="24" y="10" width="56" height="44" rx="5" fill="var(--board-accent)" stroke="var(--deep-outline)" strokeWidth="2" />
          <Screw x={32} y={18} radius={3} /><Screw x={72} y={46} radius={3} />
          {active && <circle cx="52" cy="32" r="14" fill="var(--active)" opacity=".15" />}
          <Led x={52} y={32} radius={8} active={active} />
        </g>
      )}
      {id === 'mystery' && (
        <g>
          <rect x="24" y="10" width="56" height="44" rx="5" fill="var(--metal)" stroke="var(--deep-outline)" strokeWidth="2" />
          <Screw x={32} y={18} radius={3} /><Screw x={72} y={46} radius={3} />
          <circle cx="52" cy="32" r="18" fill="var(--deep-outline)" />
          <circle cx="52" cy="32" r="14.5" fill="var(--red)" />
          <text x="52" y="36" textAnchor="middle" fontSize="12" fontWeight="700" fill="var(--deep-outline)">?</text>
        </g>
      )}
      {id === 'dip' && (
        <g>
          <rect x="4" y="5" width="96" height="50" rx="5" fill="var(--deep-outline)" stroke="var(--dark-metal)" strokeWidth="2" />
          <text x="52" y="12" textAnchor="middle" fontSize="6" fill="var(--secondary)">ON ↑</text>
        </g>
      )}
      {id === 'sevenSegment' && (
        <g>
          <rect x="18" y="7" width="68" height="47" rx="5" fill="#241d28" stroke="var(--deep-outline)" strokeWidth="2" />
          <SegmentDigit x={28} glyph={code[0] ?? ''} />
          <SegmentDigit x={54} glyph={code[1] ?? ''} />
        </g>
      )}
    </svg>
  );
}
