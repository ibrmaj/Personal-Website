import { useCallback, useEffect, useRef, useState } from 'react';
import { Board } from '../hardware/Board';
import { MechanicalSwitch } from '../hardware/MechanicalSwitch';
import { PeripheralControls } from '../hardware/PeripheralControls';
import { Anchor } from '../hardware/parts';
import { WireLayer } from '../layout/WireLayer';
import styles from '../layout/scene.module.css';
import { SerialMonitor } from '../terminal/SerialMonitor';
import { clampBrightness, readSettings, saveSettings } from './peripheralSettings';
import { sections } from './sections';
import type { SectionId } from './sections';
import { useBuzzer } from './useBuzzer';
import { useSection } from './useSection';

const messages = [
  'The mystery button is working.',
  'No fault found. Curiosity detected.',
  'This signal is purely decorative.',
];

export function App() {
  const [settings, setSettings] = useState(readSettings);
  const [boot, setBoot] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 1);
  const [monitorReset, setMonitorReset] = useState(0);
  const [status, setStatus] = useState('');
  const [activity, setActivity] = useState(0);
  const messageIndex = useRef(0);
  const statusTimer = useRef<number>();
  const mobileScroll = useRef<number>();
  const cancelBoot = useCallback(() => setBoot(0), []);
  const syncHistory = useCallback(() => {
    cancelBoot();
    setActivity(0);
  }, [cancelBoot]);
  const { section, select, reset } = useSection(syncHistory);
  const buzzer = useBuzzer();

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  useEffect(() => {
    if (!boot) return;
    const timer = window.setTimeout(cancelBoot, 950);
    return () => window.clearTimeout(timer);
  }, [boot, cancelBoot]);

  useEffect(() => {
    if (window.location.hash === '#contact') {
      document.getElementById('contact')?.scrollIntoView({ block: 'nearest' });
    }
    return () => {
      window.clearTimeout(statusTimer.current);
      window.cancelAnimationFrame(mobileScroll.current ?? 0);
    };
  }, []);

  function showMystery() {
    setStatus(messages[messageIndex.current % messages.length]);
    messageIndex.current += 1;
    window.clearTimeout(statusTimer.current);
    statusTimer.current = window.setTimeout(() => setStatus(''), 3200);
    buzzer.play(660);
  }

  function resetBoard() {
    reset();
    setMonitorReset(value => value + 1);
    window.clearTimeout(statusTimer.current);
    setStatus('');
    messageIndex.current = 0;
    setBoot(value => window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : value + 1);
    setActivity(0);
    buzzer.play(260);
  }

  function selectSection(id: SectionId) {
    select(id);
    cancelBoot();
    setActivity(value => value + 1);
    buzzer.play(440);
  }

  function revealMonitorOnPointer() {
    if (!window.matchMedia('(max-width: 759px)').matches) return;
    window.cancelAnimationFrame(mobileScroll.current ?? 0);
    mobileScroll.current = window.requestAnimationFrame(() => {
      document.getElementById('serial-monitor')?.scrollIntoView({ block: 'start' });
    });
  }

  return (
    <main className={styles.page}>
      <a className={styles.skip} href="#serial-monitor" onClick={event => {
        event.preventDefault();
        document.getElementById('serial-monitor')?.focus();
      }}>Skip to serial monitor</a>
      <div className={styles.scene}>
        <WireLayer section={section} activity={activity} />
        <PeripheralControls
          brightness={settings.brightness}
          heartbeat={settings.heartbeat}
          sound={buzzer.enabled}
          soundUnavailable={buzzer.unavailable}
          onBrightness={value => setSettings(current => ({ ...current, brightness: clampBrightness(value) }))}
          onHeartbeat={() => setSettings(current => ({ ...current, heartbeat: !current.heartbeat }))}
          onMystery={showMystery}
          onSound={() => { void buzzer.toggle(); }}
        />
        <div className={styles.board} data-wire-size>
          <div className={styles.usb} aria-hidden="true" />
          <Board activity={activity} />
          <button type="button" className={styles.reset} aria-label="Reset board" onClick={resetBoard} />
        </div>
        <div className={styles.switches} role="radiogroup" aria-label="Portfolio sections" data-wire-size>
          {sections.map(({ id, label }) => (
            <label key={id} className={styles.switch} onPointerUp={revealMonitorOnPointer}>
              <input
                type="radio"
                name="portfolio-section"
                value={id}
                aria-label={label}
                checked={id === section}
                onChange={() => selectSection(id)}
              />
              <div aria-hidden="true">
                <MechanicalSwitch label={label} active={id === section}>
                  <Anchor name={`switch-${id}`} x={57} y={10} />
                </MechanicalSwitch>
              </div>
            </label>
          ))}
        </div>
        <div className={styles.monitor} data-wire-size>
          <SerialMonitor section={section} resetKey={monitorReset} booting={Boolean(boot)} status={status} brightness={settings.brightness} />
        </div>
      </div>
    </main>
  );
}
