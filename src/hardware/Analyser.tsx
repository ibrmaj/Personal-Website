import { channels, useCapture } from './signals';
import type { CaptureMode, CaptureSnapshot, Signal, SignalBus } from './signals';
import styles from './analyser.module.css';

const names: Record<Signal, string> = { gpio: 'GPIO', heartbeat: 'HB', tx: 'TX', irq: 'IRQ' };
const colors = ['#b1dd7d', '#75dfa8', '#8ac8ff', '#ebac98'];
const labels: Record<CaptureMode, string> = { running: 'RUN', paused: 'PAUSED', off: 'OFF', disconnected: 'NO LINK' };

export function tracePath(snapshot: CaptureSnapshot, channel: Signal, row: number, width: number) {
  const low = row * 20 + 16;
  const high = low - 10;
  const time = (at: number) => Math.max(0, Math.min(width, width * (at - snapshot.now + 10_000) / 10_000));
  const start = snapshot.start > 0 ? time(snapshot.start) : 0;
  let path = `M${start} ${snapshot.baseline[channel] ? high : low}`;
  for (const edge of snapshot.events) {
    if (edge.channel === channel) path += `H${time(edge.at)}V${edge.high ? high : low}`;
  }
  return path + `H${width}`;
}

function Traces({ snapshot, compact }: { snapshot: CaptureSnapshot; compact: boolean }) {
  const offset = compact ? 25 : 52;
  const width = 240;
  return (
    <svg viewBox={`0 0 ${width + offset} ${compact ? 80 : 101}`} preserveAspectRatio={compact ? 'none' : 'xMidYMid meet'} aria-hidden="true">
      <g transform={`translate(${offset} 0)`}>
        {[0, 48, 96, 144, 192, 240].map((x, index) => (
          <g key={x}>
            <path d={`M${x} 0V80`} stroke="#49627a" strokeWidth="0.6" />
            {!compact && <text textAnchor={index === 5 ? 'end' : 'middle'} x={x} y="96" fill="#b9cbdc" fontSize="8">{index * 2 - 10}s</text>}
          </g>
        ))}
        {channels.map((channel, row) => <g key={channel}>
          <path d={`M0 ${row * 20}h240`} stroke="#49627a" strokeWidth=".6" />
          <text x={compact ? -24 : -50} y={row * 20 + 13} fill={colors[row]} fontSize={compact ? 10 : 8}>
            {compact ? names[channel] : `CH${row + 1} ${names[channel]}`}
          </text>
          <path data-trace={channel} d={tracePath(snapshot, channel, row, width)} stroke={colors[row]} strokeWidth="1.7" fill="none" />
        </g>)}
      </g>
    </svg>
  );
}

interface AnalyserProps {
  signals: SignalBus;
  mode: CaptureMode;
  reducedMotion: boolean;
  onToggle: () => void;
  onView: () => void;
}

export function Analyser({ signals, mode, reducedMotion, onToggle, onView }: AnalyserProps) {
  const { snapshot, refresh } = useCapture(signals, mode, reducedMotion);
  const available = mode === 'running' || mode === 'paused';
  const button = mode === 'running' ? 'Pause capture' : 'Run capture';

  return (
    <div className={styles.expanded}>
      <h1>Logic analyser</h1>
      <p>Capture {labels[mode]}. {mode === 'running' ? 'Rolling 10-second window.' : 'Trace frozen.'}</p>
      <Traces snapshot={snapshot} compact={false} />
      <p>{channels.map(channel => `${names[channel]} ${snapshot.levels[channel] ? 'high' : 'low'}`).join(' · ')}. {snapshot.events.length} transitions.</p>
      <div className={styles.actions}>
        <button type="button" disabled={!available} onClick={onToggle}>{button}</button>
        {reducedMotion && available && <button type="button" onClick={refresh}>Refresh trace</button>}
        <button type="button" onClick={onView}>Return to portfolio</button>
      </div>
    </div>
  );
}
