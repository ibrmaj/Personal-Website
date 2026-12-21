import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { ReactNode, RefObject } from 'react';
import { configurations } from '../app/easterEggs';
import { resume } from '../content/resume';
import styles from './workspace.module.css';

type Hint = readonly [clue: string, stronger: string, solution: string];
const execute = (value: number) => `Set DIP to ${value.toString(2).padStart(4, '0')} (${value}) and press Mystery.`;
const hints = [
  { id: 'joke', name: 'Binary joke', hint: ['Think in binary.', 'Set the two lowest bits.', execute(configurations.joke)] },
  { id: 'analyser', name: 'Logic Analyser', hint: ['Watch the signals.', 'Set the two highest bits.', execute(configurations.analyser)] },
  { id: 'bootloader', name: 'Secret bootloader', hint: ['Try a different kind of reset.', 'Use Mystery with MCU Reset.', 'Hold Mystery and press MCU Reset. You can also hold Mystery for three seconds, release, then press Reset within five seconds. For an untimed option, open Diagnostics in settings and choose Arm alternate boot.'] },
] satisfies { id: string; name: string; hint: Hint }[];

function HintSteps({ id, name, hint }: { id: string; name: string; hint: Hint }) {
  const key = `ibrahim-mcu-hint-${id}`;
  const [levels, setLevels] = useState(() => {
    try { return Number(sessionStorage.getItem(key)) & 7; }
    catch { return 0; }
  });

  useEffect(() => {
    try {
      if (levels) sessionStorage.setItem(key, String(levels));
      else sessionStorage.removeItem(key);
    } catch { /* Keep the disclosure state in memory. */ }
  }, [key, levels]);

  function toggle(level: number, open: boolean) {
    const bit = 1 << level;
    setLevels(previous => open ? previous | bit : previous & ~bit);
  }

  return <details className={styles.hint} open={Boolean(levels & 1)} onToggle={event => { if (event.target === event.currentTarget) toggle(0, event.currentTarget.open); }}>
    <summary>{name}</summary>
    <p>{hint[0]}</p>
    <details open={Boolean(levels & 2)} onToggle={event => { if (event.target === event.currentTarget) toggle(1, event.currentTarget.open); }}>
      <summary>Stronger hint</summary><p>{hint[1]}</p>
      <details open={Boolean(levels & 4)} onToggle={event => { if (event.target === event.currentTarget) toggle(2, event.currentTarget.open); }}>
        <summary>Exact solution</summary><p>{hint[2]}</p>
      </details>
    </details>
  </details>;
}

function Panel({ title, open, children, onClose }: { title: string; open: boolean; children: ReactNode; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const backdropPress = useRef(false);
  const manual = title === 'Field Manual';
  const titleId = manual ? 'field-manual-title' : 'workspace-settings-title';
  useLayoutEffect(() => {
    const dialog = ref.current;
    if (open) dialog?.showModal();
    return () => dialog?.close();
  }, [open]);

  function close() {
    ref.current?.close();
    onClose();
  }

  return <dialog ref={ref} className={`${styles.dialog} ${manual ? styles.panel : styles.settingsPanel}`} aria-labelledby={titleId}
    onCancel={event => { event.preventDefault(); close(); }}
    onPointerDown={event => { backdropPress.current = event.target === event.currentTarget; }}
    onClick={event => {
      const { left, right, top, bottom } = event.currentTarget.getBoundingClientRect();
      if (backdropPress.current && event.target === event.currentTarget &&
        (event.clientX < left || event.clientX >= right || event.clientY < top || event.clientY >= bottom)) close();
      backdropPress.current = false;
    }}>
    <div className={styles.panelHeading}><h1 id={titleId}>{title}</h1><button type="button" onClick={close}>Close</button></div>
    <div className={manual ? styles.panelContent : undefined}>{children}</div>
  </dialog>;
}

export function WorkspaceActions({ trigger, quick, assembling, onQuick, onSkip, onRestore, onPortfolio, onDiagnostics, diagnosticsAvailable, onReset, guidance }: {
  trigger: RefObject<HTMLButtonElement>;
  quick: boolean;
  assembling: boolean;
  onQuick: () => void;
  onSkip: () => void;
  onRestore: () => void;
  onPortfolio: () => void;
  onDiagnostics: () => void;
  diagnosticsAvailable: boolean;
  onReset: () => void;
  guidance: string;
}) {
  const [panel, setPanel] = useState<'settings' | 'manual'>();
  function close() { setPanel(undefined); }
  function run(action: () => void) { close(); action(); }

  return <>
    <div className={styles.workspaceActions} data-wire-size>
      <span role="status" className={styles.guidance}>{guidance}</span>
      {assembling && <button type="button" data-wire-obstacle onClick={onSkip}>Skip assembly animation</button>}
      <button type="button" data-wire-obstacle ref={trigger} aria-label="Workspace settings" aria-haspopup="dialog" title="Workspace settings" onClick={() => setPanel('settings')}>⚙</button>
      <button type="button" data-wire-obstacle aria-label="Field Manual" aria-haspopup="dialog" title="Field Manual" onClick={() => setPanel('manual')}>?</button>
    </div>
    <Panel title="Workspace settings" open={panel === 'settings'} onClose={close}>
      <div className={styles.settingsList}>
        {quick && !assembling && <button type="button" onClick={() => run(onQuick)}>Quick Connect</button>}
        <button type="button" onClick={() => run(onRestore)}>Restore connections</button>
        <button type="button" onClick={() => run(onPortfolio)}>View portfolio</button>
        <a href={resume.url} target="_blank" rel="noopener noreferrer">{resume.linkLabel}</a>
        <button type="button" disabled={!diagnosticsAvailable} onClick={() => run(onDiagnostics)}>Diagnostics</button>
        <button type="button" onClick={() => run(onReset)}>Reset workspace</button>
      </div>
    </Panel>
    <Panel title="Field Manual" open={panel === 'manual'} onClose={close}>
      <h2>Connect</h2>
      <p>Quick Connect plugs everything in. Manual Connect lets you do it yourself. Click, tap, or drag a plug to connect or unplug it. With a keyboard, use Tab and Enter.</p>
      <h2>Controls and recovery</h2>
      <p>Flip a lever to navigate. CONFIG VALUE shows the DIP setting. Press Mystery to run it. MCU Reset reboots the board and keeps your wiring.</p>
      <p>Need a hand? Open settings to restore connections, reset the workspace, or open the portfolio or resume.</p>
      <h2>Easter egg hints</h2>
      {hints.map(({ id, name, hint }) => <HintSteps key={id} id={id} name={name} hint={hint} />)}
    </Panel>
  </>;
}
