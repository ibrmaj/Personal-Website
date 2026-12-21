import { sections } from '../app/sections';
import { useSyncExternalStore } from 'react';
import { peripherals } from './connections';
import type { SignalBus } from './signals';
import { Anchor, Led } from './parts';
import styles from './hardware.module.css';

const positions = (count: number, start: number, spacing: number) =>
  Array.from({ length: count }, (_, index) => start + index * spacing);

const topPins = positions(22, 62, 12);
const bottomPins = positions(16, 90, 13);
const chipPins = positions(11, 158, 7);
const chipSidePins = positions(11, 126, 7);
const passiveParts = [
  [73, 112, 'R1'], [93, 116, 'R2'], [93, 132, 'C1'], [106, 198, 'C2'],
  [107, 214, 'R3'], [130, 220, 'C3'], [245, 91, 'C4'], [270, 91, 'C5'],
  [296, 91, 'R4'], [303, 179, 'R5'], [303, 192, 'C6'], [303, 205, 'R6'],
] as const;

function SerialLeds({ signals, enabled }: { signals: SignalBus; enabled: boolean }) {
  const tx = useSyncExternalStore(signals.subscribe, () => signals.level('tx'));
  const rx = useSyncExternalStore(signals.subscribe, () => signals.level('gpio') || signals.level('irq'));
  return <><Led x={330} y={236} active={enabled && tx} /><Led x={346} y={236} active={enabled && rx} /></>;
}

export function Board({ signals, powered = true, reducedMotion = false }: { signals: SignalBus; powered?: boolean; reducedMotion?: boolean }) {
  return (
    <svg viewBox="0 0 380 300" role="img" aria-label="IBRAHIM MCU development board with USB power, GPIO headers, microcontroller, reset and status LEDs">
      <rect x="3" y="3" width="374" height="294" rx="13" fill="var(--board)" stroke="var(--deep-outline)" strokeWidth="4" />
      <rect x="10" y="10" width="360" height="280" rx="8" fill="none" stroke="var(--board-accent)" strokeWidth="1.5" />
      <g fill="none" stroke="#5282a7" strokeWidth="1.35" opacity=".65">
        {positions(8, 158, 7).map((x, i) => (
          <path key={x} d={`M${x} 116v-${13 + i * 3}l${-42 + i * 8} -25V54`} />
        ))}
        {positions(8, 165, 7).map((x, i) => (
          <path key={x} d={`M${x} 205v${12 + i * 4}l${-41 + i * 9} 19v${25 - i * 4}`} />
        ))}
        <path d="M35 126h48l24 24h40m-96 15h47l12 12h37m-98 8h34l24 24M242 138h26l24-26h41v-54m-91 95h35l18-18h43m-96 39h41l23-24h39m-103 41h24l25 30h42m-67 9h31l16-17h23" />
        <path d="M41 78h47l15 15h32m-91 137h38l19 19h61m104-148 14-13h37l24-24m-81 189h58l16-18h24" />
      </g>
      <g fill="var(--deep-outline)" stroke="#7494af" strokeWidth="2">
        {[[24, 24], [356, 24], [24, 276], [356, 276]].map(([x, y]) => <circle key={`${x},${y}`} cx={x} cy={y} r="8" />)}
      </g>
      <g className={styles.silk}>
        <text x="47" y="24">UPPER GPIO</text>
        <text x="57" y="72">GND</text><text x="89" y="72">3V3</text><text x="321" y="72">5V</text>
        <text x="89" y="252">GPIO</text><text x="277" y="252">SWD</text>
        <text x="17" y="112">USB</text><text x="322" y="127">UART</text>
        <text x="31" y="213">RESET</text><text x="109" y="170">Y1</text>
        <text x="279" y="119">U2</text><text x="276" y="221">U3</text>
      </g>
      <rect x="53" y="34" width="270" height="23" rx="3" fill="var(--deep-outline)" />
      <rect x="81" y="261" width="218" height="23" rx="3" fill="var(--deep-outline)" />
      <g fill="#b3a57c" stroke="#786f58" strokeWidth="1">
        {topPins.map(x => <rect key={x} x={x - 3.5} y="42" width="7" height="7" rx="1" />)}
        {bottomPins.map(x => <rect key={x} x={x - 3.5} y="269" width="7" height="7" rx="1" />)}
      </g>
      <g fill="#3a3936">
        {topPins.map(x => <rect key={x} x={x - 1.5} y="44" width="3" height="3" />)}
        {bottomPins.map(x => <rect key={x} x={x - 1.5} y="271" width="3" height="3" />)}
      </g>
      <g fill="#b3a57c" stroke="#786f58" strokeWidth="1">
        {peripherals.map(({ id: name }, index) => {
          const x = topPins[4 + index * 4];
          return (
            <g key={name}>
              <path d={`M${x} 7V34`} fill="none" stroke="#7895a9" strokeWidth="2" />
              <circle cx={x} cy="7" r="3" />
              <Anchor name={`board-${name}`} x={x} y={7} />
            </g>
          );
        })}
        {sections.map(({ id }, index) => {
          const x = bottomPins[2 + index * 2];
          return (
            <g key={id}>
              <path d={`M${x} 284v9`} fill="none" stroke="#7895a9" strokeWidth="2" />
              <circle cx={x} cy="293" r="3" />
              <Anchor name={`board-${id}`} x={x} y={293} />
            </g>
          );
        })}
      </g>
      <g stroke="var(--outline)" strokeWidth="2">
        <rect x="0" y="126" width="55" height="47" rx="4" fill="var(--metal)" />
        <rect x="0" y="134" width="14" height="31" rx="2" fill="var(--deep-outline)" />
        <path d="M22 133h25m-25 33h25" stroke="var(--dark-metal)" />
        <rect x="333" y="132" width="42" height="36" rx="3" fill="var(--deep-outline)" />
        <rect x="343" y="139" width="27" height="22" rx="2" fill="var(--dark-metal)" />
        <path d="M349 143v14m7-14v14m7-14v14" stroke="var(--metal)" />
        <rect x="32" y="217" width="29" height="25" rx="3" fill="var(--metal)" />
        <circle cx="46.5" cy="229.5" r="8" fill="var(--red)" />
        <rect x="107" y="143" width="22" height="18" rx="5" fill="var(--metal)" />
      </g>
      <Anchor name="board-usb" x={4} y={149.5} />
      <Anchor name="board-monitor" x={375} y={150} />
      <g fill="var(--metal)">
        {chipPins.map(x => <path key={x} d={`M${x - 2} 112h4v13h-4zm0 88h4v13h-4z`} />)}
        {chipSidePins.map(y => <path key={y} d={`M142 ${y - 2}h13v4h-13zm88 0h13v4h-13z`} />)}
        <path d="M265 125h27v4h-27zm0 8h27v4h-27zm0 8h27v4h-27zm0 8h27v4h-27zM259 227h31v4h-31zm0 9h31v4h-31z" />
      </g>
      <g fill="var(--deep-outline)" stroke="var(--outline)" strokeWidth="2">
        <rect x="151" y="121" width="84" height="84" rx="4" />
        <rect x="270" y="122" width="17" height="33" rx="2" />
        <rect x="266" y="225" width="17" height="18" rx="2" />
      </g>
      <circle cx="161" cy="132" r="2.5" fill="var(--dark-metal)" />
      <g className={styles.silk} textAnchor="middle">
        <text x="193" y="158" fontSize="11">MCU</text>
        <text x="193" y="172">U1</text>
        <text x="193" y="185" fill="#8298ad">32-BIT</text>
      </g>
      {passiveParts.map(([x, y, label]) => (
        <g key={label}>
          <rect x={x} y={y} width="13" height="5" rx="1" fill="var(--metal)" />
          <rect x={x + 3} y={y} width="7" height="5" fill={label.startsWith('R') ? 'var(--deep-outline)' : '#ab977a'} />
          <text x={x + 16} y={y + 5} className={styles.silk}>{label}</text>
        </g>
      ))}
      <text x="79" y="91" className={styles.brand}>IBRAHIM MCU</text>
      <text x="80" y="104" className={styles.silk}>REV 1.0</text>
      <Led x={314} y={236} active={powered} /><SerialLeds signals={signals} enabled={powered && !reducedMotion} />
      <g className={styles.silk} textAnchor="middle">
        <text x="314" y="249">PWR</text><text x="330" y="249">TX</text><text x="346" y="249">RX</text>
      </g>
    </svg>
  );
}
