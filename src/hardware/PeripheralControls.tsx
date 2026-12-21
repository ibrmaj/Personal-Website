import { deviceRunning, displayCode, powered } from '../app/hardwareState';
import type { ButtonHTMLAttributes } from 'react';
import type { HardwareAction, HardwareState } from '../app/hardwareState';
import { peripherals } from './connections';
import { Peripheral } from './Peripherals';
import { useHeartbeat } from './signals';
import type { SignalBus } from './signals';
import scene from '../layout/scene.module.css';
import styles from '../layout/workspace.module.css';

function Heartbeat({ state, reducedMotion, signals }: { state: HardwareState; reducedMotion: boolean; signals: SignalBus }) {
  const high = useHeartbeat(signals, state.firmware, powered(state) && Boolean(state.connections.monitor), reducedMotion, state.generation);
  const available = Boolean(state.connections.heartbeat && state.connections.monitor && powered(state));
  return (
    <div data-wire-obstacle role="img" aria-label={available ? 'Heartbeat communication LED' : 'Heartbeat LED off'} data-heartbeat={available && high}>
      <Peripheral id="heartbeat" active={available && high} />
    </div>
  );
}

export function PeripheralControls({ state, reducedMotion, signals, dispatch, mysteryHandlers }: {
  state: HardwareState;
  reducedMotion: boolean;
  signals: SignalBus;
  dispatch: (action: HardwareAction) => void;
  mysteryHandlers: ButtonHTMLAttributes<HTMLButtonElement>;
}) {
  const readout = displayCode(state);
  return (
    <div className={scene.peripherals} data-wire-size>
      {peripherals.map(({ id, label }) => (
        <div className={scene.peripheral} key={id}>
          <span data-wire-obstacle>{label}</span>
          {id === 'heartbeat' && <Heartbeat state={state} reducedMotion={reducedMotion} signals={signals} />}
          {id === 'mystery' && (
            <button type="button" className={scene.peripheralButton} data-wire-obstacle aria-label="Mystery"
              aria-disabled={!deviceRunning(state, id)} {...mysteryHandlers}>
              <Peripheral id={id} />
            </button>
          )}
          {id === 'dip' && (
            <div className={styles.dip} data-wire-obstacle role="group" aria-label={deviceRunning(state, id) ? 'DIP configuration' : 'DIP configuration, electrically unavailable'}>
              <Peripheral id={id} />
              <div className={styles.dipInputs}>
                {([0, 1, 2, 3] as const).map(index => (
                  <label key={index}>
                    <input type="checkbox" aria-label={`DIP bit ${8 >> index}`} checked={state.dip[index]}
                      onChange={event => dispatch({ type: 'dip', index, on: event.currentTarget.checked })} />
                    <span className={styles.dipSlider} aria-hidden="true" />
                    <span aria-hidden="true">{8 >> index}</span>
                  </label>
                ))}
              </div>
            </div>
          )}
          {id === 'sevenSegment' && (
            <div role="img" aria-label={`Config value: ${readout === '--' ? 'DIP unavailable' : readout || 'blank'}`} data-display={readout} data-wire-obstacle>
              <Peripheral id={id} code={readout} />
            </div>
          )}
          <span className={scene.peripheralSocket} data-anchor={id} aria-hidden="true" />
        </div>
      ))}
    </div>
  );
}
