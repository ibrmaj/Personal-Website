import { useEffect, useState } from 'react';
import { captureMode, communicating, powered } from '../app/hardwareState';
import type { HardwareState } from '../app/hardwareState';
import { sections } from '../app/sections';
import { wires } from '../hardware/connections';
import { useCapture } from '../hardware/signals';
import type { SignalBus } from '../hardware/signals';
import { dipSummary, firmwareVersion } from '../app/diagnostics';

export function Diagnostics({ state, signals, sessionSince, poweredSince, onArm }: {
  state: HardwareState;
  signals: SignalBus;
  sessionSince: number;
  poweredSince: number;
  onArm?: () => void;
}) {
  const [now, setNow] = useState(() => performance.now());
  const { snapshot } = useCapture(signals, captureMode(state), true);
  useEffect(() => {
    const tick = () => { if (!document.hidden) setNow(performance.now()); };
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, []);
  const events = captureMode(state) === 'running' ? signals.snapshot(now).events : snapshot.events;
  const faults = wires.filter(wire => !state.connections[wire.id]).length;
  const uptime = (since: number) => `${Math.max(0, Math.floor((now - since) / 1000))} s`;

  return (
    <>
      <h1>System diagnostics</h1>
      <p>{firmwareVersion} · Simulated MCU · React, TypeScript, SVG and CSS</p>
      <dl>
        <dt>Firmware mode</dt><dd>{state.firmware}</dd>
        <dt>USB power</dt><dd>{powered(state) ? 'OK' : 'OFF'}</dd>
        <dt>Portfolio module</dt><dd>{sections.find(({ id }) => id === state.section)?.label}</dd>
        <dt>DIP configuration</dt><dd>{dipSummary(state) ?? 'NOT AVAILABLE'}</dd>
        <dt>Heartbeat</dt><dd>{communicating(state) ? state.connections.heartbeat ? 'Healthy, LED linked' : 'Healthy, LED disconnected' : 'Unavailable'}</dd>
        <dt>Logic analyser</dt><dd>{captureMode(state)}</dd>
        <dt>Session uptime</dt><dd>{uptime(sessionSince)}</dd>
        <dt>MCU powered uptime</dt><dd>{powered(state) ? uptime(poweredSince) : '0 s'}</dd>
        <dt>Boot count</dt><dd>{state.bootCount}</dd>
        <dt>Accepted navigation events</dt><dd>{state.navigationCount}</dd>
        <dt>Accepted mystery interrupts</dt><dd>{state.interruptCount}</dd>
        <dt>Completed power cycles</dt><dd>{state.powerCycles}</dd>
      </dl>
      <h2>Connections</h2>
      <p>Connection faults: {faults}</p>
      <ul>{wires.map(({ id, label }) => <li key={id}>{label}: {state.connections[id] ? 'OK' : 'FAIL — disconnected'}</li>)}</ul>
      <h2>Recent captured signal edges</h2>
      {events.length ? <ul>{events.slice(-8).map((edge, index) => (
        <li key={`${edge.at}-${index}`}>{edge.channel.toUpperCase()} {edge.high ? 'rising' : 'falling'} · {((edge.at - sessionSince) / 1000).toFixed(2)} s</li>
      ))}</ul> : <p>No edges in this capture window.</p>}
      {onArm && <button type="button" onClick={onArm}>Arm alternate boot</button>}
    </>
  );
}
