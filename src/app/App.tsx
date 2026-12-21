import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Board } from '../hardware/Board';
import { MechanicalSwitch } from '../hardware/MechanicalSwitch';
import { PeripheralControls } from '../hardware/PeripheralControls';
import type { ConnectionId } from '../hardware/connections';
import { Anchor } from '../hardware/parts';
import { createSignals } from '../hardware/signals';
import { useMysteryGesture } from '../hardware/useMysteryGesture';
import { StartupDialog } from '../layout/StartupDialog';
import { WireLayer } from '../layout/WireLayer';
import { WorkspaceActions } from '../layout/WorkspaceActions';
import styles from '../layout/scene.module.css';
import { SerialMonitor } from '../terminal/SerialMonitor';
import { captureMode, deviceRunning, hardwareReducer, powered } from './hardwareState';
import type { HardwareAction } from './hardwareState';
import { initialSection, sections } from './sections';
import type { SectionId } from './sections';
import { useHardware } from './useHardware';
import { writeSectionHash } from './useSection';

export function App() {
  const { state, dispatch, reducedMotion, healthy } = useHardware();
  const [guidance, setGuidance] = useState('');
  const [positionReset, setPositionReset] = useState(0);
  const [signals] = useState(createSignals);
  const [sessionSince] = useState(() => performance.now());
  const [poweredSince, setPoweredSince] = useState(sessionSince);
  const resetChord = useRef(false);
  const resetHandledOnRelease = useRef(false);
  const signalTimers = useRef(new Map<'gpio' | 'tx' | 'irq', number>());
  const toolbar = useRef<HTMLButtonElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const monitorFocus = useRef(false);
  const frame = useRef(0);
  const power = powered(state);
  const mode = captureMode(state);
  const gesture = useMysteryGesture(deviceRunning(state, 'mystery'), state.generation,
    () => send({ type: 'mystery', at: performance.now() }),
    at => send({ type: 'mystery-hold', at }),
  );

  useLayoutEffect(() => { signals.setCapture(mode); }, [signals, mode]);
  useEffect(() => { if (power) setPoweredSince(performance.now()); }, [power]);
  useEffect(() => {
    if (!state.connections.monitor || (state.firmware !== 'booting' && state.firmware !== 'bootloader')) return;
    const high = window.setTimeout(() => signals.change('tx', true), 80);
    const low = window.setTimeout(() => signals.change('tx', false), 210);
    return () => {
      window.clearTimeout(high);
      window.clearTimeout(low);
      signals.change('tx', false);
    };
  }, [signals, state.firmware, state.generation, state.connections.monitor]);

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  useEffect(() => {
    const timers = signalTimers.current;
    return () => {
      for (const [channel, timer] of timers) {
        clearTimeout(timer);
        signals.change(channel, false);
      }
      timers.clear();
    };
  }, [signals, state.generation]);

  useEffect(() => {
    if (!healthy || !monitorFocus.current) return;
    const monitor = document.getElementById('serial-monitor');
    monitorFocus.current = false;
    monitor?.focus();
  }, [healthy]);

  useEffect(() => {
    if (healthy && location.hash === '#contact') {
      document.getElementById('contact')?.scrollIntoView({ block: 'nearest' });
    }
  }, [healthy, state.section]);

  function focusWorkspace(manual: boolean) {
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      const firstPlug = scene.current?.querySelector<HTMLButtonElement>('[data-connection="usb"] button');
      (manual ? firstPlug ?? toolbar.current : toolbar.current)?.focus();
    });
  }

  function startup(mode: 'quick' | 'manual') {
    if (mode === 'quick') setPositionReset(previous => previous + 1);
    dispatch({ type: mode });
    focusWorkspace(mode === 'manual');
  }

  function connect(id: ConnectionId, connected: boolean) {
    setGuidance('');
    if (id === 'usb' && connected && state.bootCount > 0 && !state.connections.usb) writeSectionHash(initialSection);
    dispatch({ type: 'connection', id, connected });
  }

  function selectSection(id: SectionId) {
    send({ type: 'select', section: id, source: 'lever' });
  }

  function pulse(channel: 'gpio' | 'tx' | 'irq') {
    clearTimeout(signalTimers.current.get(channel));
    signals.change(channel, false);
    signals.change(channel, true);
    signalTimers.current.set(channel, window.setTimeout(() => {
      signals.change(channel, false);
      signalTimers.current.delete(channel);
    }, 130));
  }

  function send(action: HardwareAction) {
    if (action.type === 'reset' || action.type === 'restore' || action.type === 'workspace-reset' || action.type === 'view-portfolio') {
      recover(action.type);
      return;
    }
    if (action.type === 'select' && deviceRunning(state, action.section)) {
      if (action.section !== state.section) writeSectionHash(action.section);
      if (hardwareReducer(state, action) !== state) {
        if (action.source === 'lever') pulse('gpio');
        if (healthy) pulse('tx');
      }
    }
    if ((action.type === 'mystery' || action.type === 'mystery-hold') && deviceRunning(state, 'mystery')) {
      pulse('irq');
      if (healthy) pulse('tx');
    }
    dispatch(action);
  }

  function resetFromBoard() {
    const action = { type: 'board-reset', at: performance.now(), held: resetChord.current || gesture.consume() } as const;
    resetChord.current = false;
    const next = hardwareReducer(state, action);
    if (next.firmware === 'booting') {
      writeSectionHash(initialSection);
      signals.clear();
    }
    dispatch(action);
  }

  function revealMonitorAfterClick(id: SectionId) {
    if (!deviceRunning(state, id) || !healthy || !matchMedia('(max-width: 959px)').matches) return;
    cancelAnimationFrame(frame.current);
    frame.current = requestAnimationFrame(() => {
      document.getElementById('serial-monitor')?.scrollIntoView({ block: 'start' });
    });
  }

  function recover(action: 'restore' | 'reset' | 'workspace-reset' | 'view-portfolio') {
    setGuidance('');
    if (action !== 'reset') setPositionReset(previous => previous + 1);
    if (action !== 'view-portfolio') writeSectionHash(initialSection, action === 'workspace-reset');
    monitorFocus.current = action === 'view-portfolio' || (action === 'reset' && !!document.activeElement?.closest('#serial-monitor'));
    signals.clear();
    gesture.consume();
    dispatch({ type: action });
  }

  const canQuickConnect = state.startup === null || (state.startup === 'manual' && !state.bootCount);

  return (
    <main className={styles.page}>
      <a className={styles.skip} href="#serial-monitor" onClick={event => {
        event.preventDefault();
        document.getElementById('serial-monitor')?.focus();
      }}>Skip to serial monitor</a>
      <WorkspaceActions trigger={toolbar} quick={canQuickConnect} assembling={state.assembling}
        onQuick={() => startup('quick')} onRestore={() => recover('restore')}
        onPortfolio={() => recover('view-portfolio')} diagnosticsAvailable={healthy}
        onDiagnostics={() => {
          send({ type: 'show-view', view: 'diagnostics' });
          cancelAnimationFrame(frame.current);
          frame.current = requestAnimationFrame(() => document.getElementById('serial-monitor')?.focus());
        }} onReset={() => recover('workspace-reset')}
        onSkip={() => {
          dispatch({ type: 'finish-quick', generation: state.generation });
          dispatch({ type: 'boot-done', generation: state.generation + 1 });
          toolbar.current?.focus();
        }} guidance={guidance || (state.assembling ? 'Connecting hardware…' : '')} />
      <div ref={scene} className={styles.scene}>
        <WireLayer state={state} positionReset={positionReset} onConnect={connect} onInvalid={label => setGuidance(`The ${label.toLowerCase()} needs clear space.`)} />
        <PeripheralControls state={state} reducedMotion={reducedMotion} signals={signals} dispatch={send} mysteryHandlers={gesture.handlers} />
        <div className={styles.board} data-wire-size data-wire-obstacle>
          <Board powered={power} signals={signals} reducedMotion={reducedMotion} />
          <button type="button" className={styles.reset} aria-label="Reset board" disabled={!powered(state) || state.assembling}
            onPointerDown={() => {
              resetHandledOnRelease.current = false;
              resetChord.current = gesture.consume();
            }}
            onPointerUp={event => {
              if (event.pointerType === 'touch' && !event.isPrimary && resetChord.current) {
                resetFromBoard();
                resetHandledOnRelease.current = true;
              }
            }}
            onPointerCancel={() => { resetChord.current = false; }}
            onClick={event => {
              if (event.detail > 0 && resetHandledOnRelease.current) {
                resetHandledOnRelease.current = false;
                return;
              }
              resetFromBoard();
            }} />
        </div>
        <div className={styles.switches} role="radiogroup" aria-label="Portfolio sections" data-wire-size>
          {sections.map(({ id, label }) => (
            <label key={id} className={styles.switch} data-wire-obstacle>
              <span className={styles.switchSocket} data-anchor={`switch-${id}`} aria-hidden="true" />
              <input type="radio" name="portfolio-section" value={id} aria-label={label}
                disabled={!deviceRunning(state, id)} checked={id === state.section}
                onClick={event => {
                  if (id === state.section && (state.view !== 'portfolio' || state.armedUntil || state.jokeUntil)) selectSection(id);
                  if (event.detail > 0) revealMonitorAfterClick(id);
                }}
                onChange={() => selectSection(id)} />
              <div aria-hidden="true">
                <MechanicalSwitch label={id === 'contributions' ? 'Contributions' : label} active={id === state.section}
                  indicator={id === state.section && deviceRunning(state, id)}>
                  <Anchor name={`face-${id}`} x={57} y={10} />
                </MechanicalSwitch>
              </div>
            </label>
          ))}
        </div>
        <div className={styles.monitor} data-wire-size data-wire-obstacle>
          <SerialMonitor section={state.section} resetKey={state.generation} powered={power}
            linked={Boolean(state.connections.monitor)} booting={state.firmware === 'booting'}
            status={state.status} reducedMotion={reducedMotion} controls={{ state, signals, reducedMotion, sessionSince, poweredSince, dispatch: send }} />
        </div>
      </div>
      {state.startup === null && <StartupDialog onQuick={() => startup('quick')} onManual={() => startup('manual')} />}
    </main>
  );
}
