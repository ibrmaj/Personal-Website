import { useEffect, useState, useSyncExternalStore } from 'react';
import type { Firmware } from '../app/hardwareState';

export const channels = ['gpio', 'heartbeat', 'tx', 'irq'] as const;
export type Signal = (typeof channels)[number];
export type CaptureMode = 'running' | 'paused' | 'off' | 'disconnected';
export interface SignalTransition { channel: Signal; high: boolean; at: number }

const captureWindow = 10_000;
const captureLimit = 256;
const initialLevels = (): Record<Signal, boolean> => ({ gpio: false, heartbeat: false, tx: false, irq: false });

export function createSignals() {
  const levels = initialLevels();
  const listeners = new Set<() => void>();
  let mode: CaptureMode = 'off';
  let events: SignalTransition[] = [];
  let baseline = initialLevels();
  let started = 0;
  let stopped = 0;
  let captureRevision = 0;

  function restart(at: number) {
    events = [];
    baseline = { ...levels };
    started = stopped = at;
  }

  function trim(now: number) {
    while (events.length && (events.length > captureLimit || events[0].at < now - captureWindow)) {
      const edge = events.shift()!;
      baseline[edge.channel] = edge.high;
      started = Math.max(started, edge.at);
    }
  }

  return {
    level: (channel: Signal) => levels[channel],
    captureRevision: () => captureRevision,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
    setCapture(next: CaptureMode, at = performance.now()) {
      if (mode === next) return;
      if (next === 'running') restart(at);
      else if (mode === 'running') { trim(at); stopped = at; }
      mode = next;
      captureRevision++;
      listeners.forEach(listener => listener());
    },
    snapshot(at = performance.now()) {
      const now = mode === 'running' ? at : stopped;
      if (mode === 'running') trim(now);
      const start = Math.max(started, now - captureWindow);
      const endLevels = { ...baseline };
      for (const edge of events) endLevels[edge.channel] = edge.high;
      return { start, now, baseline: { ...baseline }, levels: endLevels, events: [...events] };
    },
    history(at = performance.now()) {
      return this.snapshot(at).events;
    },
    change(channel: Signal, high: boolean, at = performance.now()) {
      if (levels[channel] === high) return false;
      levels[channel] = high;
      if (mode === 'running') {
        events.push({ channel, high, at });
        trim(at);
      }
      listeners.forEach(listener => listener());
      return mode === 'running';
    },
    clear(at = performance.now()) {
      Object.assign(levels, initialLevels());
      restart(at);
      captureRevision++;
      listeners.forEach(listener => listener());
    },
  };
}

export type SignalBus = ReturnType<typeof createSignals>;
export type CaptureSnapshot = ReturnType<SignalBus['snapshot']>;

export function useCapture(signals: SignalBus, mode: CaptureMode, reducedMotion: boolean) {
  const revision = useSyncExternalStore(signals.subscribe, signals.captureRevision);
  const [snapshot, setSnapshot] = useState(() => signals.snapshot());
  useEffect(() => {
    const sample = () => { if (!document.hidden) setSnapshot(signals.snapshot()); };
    sample();
    if (mode !== 'running' || reducedMotion) return;
    const timer = window.setInterval(sample, 160);
    document.addEventListener('visibilitychange', sample);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', sample);
    };
  }, [signals, mode, reducedMotion, revision]);
  return { snapshot, refresh: () => setSnapshot(signals.snapshot()) };
}

export function useHeartbeat(signals: SignalBus, firmware: Firmware, linked: boolean, reducedMotion: boolean, generation: number) {
  const high = useSyncExternalStore(signals.subscribe, () => signals.level('heartbeat'));

  useEffect(() => {
    if (!linked || firmware === 'off') return;
    const steps = firmware === 'booting' ? [120, 120] :
      firmware === 'bootloader' ? [130, 130, 130, 610] : [500, 500];
    let index = 0;
    let timer = 0;
    function tick() {
      signals.change('heartbeat', index % 2 === 0);
      timer = window.setTimeout(tick, steps[index]);
      index = (index + 1) % steps.length;
    }
    function updateVisibility() {
      window.clearTimeout(timer);
      index = 0;
      if (!document.hidden) timer = window.setTimeout(tick, 0);
    }
    updateVisibility();
    document.addEventListener('visibilitychange', updateVisibility);
    return () => {
      window.clearTimeout(timer);
      signals.change('heartbeat', false);
      document.removeEventListener('visibilitychange', updateVisibility);
    };
  }, [signals, firmware, linked, generation]);

  return linked && firmware !== 'off' && (reducedMotion || high);
}
