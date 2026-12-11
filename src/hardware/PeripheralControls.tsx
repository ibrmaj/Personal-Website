import { Peripheral, peripherals } from './Peripherals';
import styles from '../layout/scene.module.css';

interface PeripheralControlsProps {
  brightness: number;
  heartbeat: boolean;
  sound: boolean;
  soundUnavailable: boolean;
  onBrightness: (value: number) => void;
  onHeartbeat: () => void;
  onMystery: () => void;
  onSound: () => void;
}

export function PeripheralControls(props: PeripheralControlsProps) {
  return (
    <div className={styles.peripherals} data-wire-size>
      {peripherals.map(({ id, label }) => (
        <div className={styles.peripheral} key={id}>
          <span>{label}</span>
          {id === 'brightness' ? (
            <div className={styles.knob}>
              <Peripheral id={id} brightness={props.brightness} />
              <input
                type="range"
                min="0"
                max="100"
                value={props.brightness}
                aria-label="Monitor brightness"
                aria-valuetext={`${props.brightness}%`}
                onChange={event => props.onBrightness(event.currentTarget.valueAsNumber)}
              />
            </div>
          ) : (
            <button
              type="button"
              className={styles.peripheralButton}
              aria-label={id === 'buzzer' && props.soundUnavailable ? 'Buzzer (audio unavailable)' : label}
              aria-pressed={id === 'heartbeat' ? props.heartbeat : id === 'buzzer' ? props.sound : undefined}
              onClick={id === 'heartbeat' ? props.onHeartbeat : id === 'mystery' ? props.onMystery : props.onSound}
            >
              <Peripheral id={id} active={id === 'heartbeat' ? props.heartbeat : id === 'buzzer' && props.sound} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}
