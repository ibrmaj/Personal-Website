import { dipCode } from './hardwareState';
import type { HardwareState } from './hardwareState';

export const firmwareVersion = 'ibrahim_fw v2.0.0';
export const bitsText = (state: HardwareState) => state.dip.map(Number).join('');

export function dipSummary(state: HardwareState) {
  return state.connections.dip ? `${bitsText(state)} (${dipCode(state.dip)})` : undefined;
}
