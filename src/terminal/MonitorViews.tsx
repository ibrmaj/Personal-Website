import type { HardwareAction, HardwareState } from '../app/hardwareState';
import { captureMode, deviceRunning } from '../app/hardwareState';
import { Analyser } from '../hardware/Analyser';
import type { SignalBus } from '../hardware/signals';
import { Diagnostics } from './Diagnostics';
import { firmwareVersion } from '../app/diagnostics';

export interface MonitorViewProps {
  state: HardwareState;
  signals: SignalBus;
  reducedMotion: boolean;
  sessionSince: number;
  poweredSince: number;
  dispatch: (action: HardwareAction) => void;
}

export function MonitorViews({ state, signals, reducedMotion, sessionSince, poweredSince, dispatch }: MonitorViewProps) {
  const back = () => dispatch({ type: 'show-view', view: 'portfolio' });
  if (state.firmware === 'bootloader') {
    return <>
      <h1>BOOTLOADER MODE</h1>
      <p>Press board RESET or use Reboot firmware below. Restore connections is also available in workspace settings.</p>
      <p>Press MCU Reset to return to the portfolio.</p>
      <button type="button" onClick={() => dispatch({ type: 'reset' })}>Reboot firmware</button>
      <p>{firmwareVersion} · IBRAHIM MCU</p>
    </>;
  }
  switch (state.view) {
    case 'diagnostics': return <>
      <Diagnostics state={state} signals={signals} sessionSince={sessionSince} poweredSince={poweredSince}
        onArm={deviceRunning(state, 'mystery') ? () => dispatch({ type: 'arm-boot' }) : undefined} />
      <p><button type="button" onClick={back}>Return to portfolio</button></p>
    </>;
    case 'analyser': return <Analyser signals={signals} mode={captureMode(state)} reducedMotion={reducedMotion}
      onToggle={() => dispatch({ type: 'capture-toggle' })} onView={back} />;
    default: return null;
  }
}
