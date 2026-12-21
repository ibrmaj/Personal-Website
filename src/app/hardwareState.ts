import { connectionOrder, wires } from '../hardware/connections';
import type { ConnectionId } from '../hardware/connections';
import { initialSection } from './sections';
import type { SectionId } from './sections';
import { configurations } from './easterEggs';
import type { CaptureMode } from '../hardware/signals';

type Startup = 'quick' | 'manual';
export type Firmware = 'off' | 'booting' | 'running' | 'bootloader';
export type MonitorView = 'portfolio' | 'diagnostics' | 'analyser' | 'bootloader';
export type DipBits = readonly [boolean, boolean, boolean, boolean];

export interface AssemblySnapshot {
  version: 1 | 2;
  mode: Startup;
  connected: readonly ConnectionId[];
}

export interface HardwareState {
  startup: Startup | null;
  assembling: boolean;
  generation: number;
  connections: Partial<Record<ConnectionId, true>>;
  firmware: Firmware;
  bootStage: 'lamp-test' | 'initializing';
  section: SectionId;
  view: MonitorView;
  dip: DipBits;
  captureRunning: boolean;
  activity: number;
  status: string;
  bootCount: number;
  navigationCount: number;
  interruptCount: number;
  jokeUntil: number;
  armedUntil: number;
  powerCycles: number;
  deliberateOff: boolean;
  pendingCycle: boolean;
}

export type HardwareAction =
  | { type: 'manual' | 'quick' | 'restore' | 'view-portfolio' | 'workspace-reset' | 'reset' | 'clear-status' | 'dismiss-joke' }
  | { type: 'mystery' | 'expire-joke'; at: number }
  | { type: 'mystery-hold'; at: number }
  | { type: 'arm-boot' }
  | { type: 'expire-arm'; deadline: number }
  | { type: 'board-reset'; at: number; held: boolean }
  | { type: 'connection'; id: ConnectionId; connected: boolean }
  | { type: 'quick-step'; generation: number; id: ConnectionId }
  | { type: 'finish-quick'; generation: number }
  | { type: 'boot-stage' | 'boot-done'; generation: number }
  | { type: 'select'; section: SectionId; source: 'lever' | 'history' }
  | { type: 'dip'; index: 0 | 1 | 2 | 3; on: boolean }
  | { type: 'capture-toggle' }
  | { type: 'show-view'; view: 'portfolio' | 'diagnostics' };

const assemblyKey = 'ibrahim-mcu-assembly';
const zeroDip: DipBits = [false, false, false, false];

export function parseAssembly(value: unknown): AssemblySnapshot | undefined {
  if (!value || typeof value !== 'object' || !('version' in value) || (value.version !== 1 && value.version !== 2) ||
      !('mode' in value) || (value.mode !== 'quick' && value.mode !== 'manual') ||
      !('connected' in value) || !Array.isArray(value.connected)) return;
  const connected: ConnectionId[] = [];
  const seen = new Set<unknown>();
  for (const storedId of value.connected) {
    const id = storedId === 'hobbies' ? 'contributions' : storedId;
    if (seen.has(id)) return;
    seen.add(id);
    if (value.version === 1 && id === 'analyser') continue;
    const known = connectionOrder.find(connection => connection === id);
    if (!known) return;
    connected.push(known);
  }
  return { version: 2, mode: value.mode, connected };
}

export function readAssembly() {
  try { return parseAssembly(JSON.parse(localStorage.getItem(assemblyKey) ?? 'null')); }
  catch { return undefined; }
}

export function writeAssembly(state: Pick<HardwareState, 'startup' | 'assembling' | 'connections'>) {
  if (state.assembling) return;
  try {
    if (!state.startup) localStorage.removeItem(assemblyKey);
    else localStorage.setItem(assemblyKey, JSON.stringify({
      version: 2, mode: state.startup, connected: connectionOrder.filter(id => state.connections[id]),
    } satisfies AssemblySnapshot));
  } catch { /* Storage is optional. */ }
}

export function createHardware(section: SectionId, snapshot?: AssemblySnapshot): HardwareState {
  const connections: HardwareState['connections'] = {};
  for (const id of snapshot?.connected ?? []) connections[id] = true;
  return {
    startup: snapshot?.mode ?? null, assembling: false, generation: 0, connections,
    firmware: connections.usb ? 'booting' : 'off', bootStage: 'lamp-test',
    section, view: 'portfolio', dip: zeroDip, captureRunning: true, activity: 0, status: '',
    bootCount: 0, navigationCount: 0, interruptCount: 0, powerCycles: 0,
    jokeUntil: 0, armedUntil: 0, deliberateOff: false, pendingCycle: false,
  };
}

export const powered = (state: HardwareState) => Boolean(state.connections.usb);
export const communicating = (state: HardwareState) =>
  powered(state) && state.firmware === 'running' && Boolean(state.connections.monitor);
export const deviceRunning = (state: HardwareState, id: ConnectionId) =>
  state.firmware === 'running' && powered(state) && Boolean(state.connections[id]);

export function captureMode(state: HardwareState): CaptureMode {
  if (!powered(state)) return 'off';
  if (!state.connections.monitor) return 'disconnected';
  return state.captureRunning ? 'running' : 'paused';
}

export function dipCode(bits: DipBits) {
  return bits.reduce((value, on, index) => value + (on ? 8 >> index : 0), 0);
}

export function displayCode(state: HardwareState): string {
  if (!powered(state) || !state.connections.sevenSegment) return '';
  if (state.firmware === 'bootloader') return 'bL';
  if (state.firmware === 'booting' && state.bootStage === 'lamp-test') return '88';
  return state.connections.dip ? String(dipCode(state.dip)).padStart(2, '0') : '--';
}

function boot(state: HardwareState, section: SectionId, pendingCycle = false): HardwareState {
  return {
    ...state, section, firmware: 'booting', bootStage: 'lamp-test', view: 'portfolio',
    generation: state.generation + 1, activity: 0, status: '',
    jokeUntil: 0, armedUntil: 0,
    deliberateOff: false, pendingCycle,
  };
}

function allConnections() {
  return Object.fromEntries(connectionOrder.map(id => [id, true])) as HardwareState['connections'];
}

function changeConnection(state: HardwareState, id: ConnectionId, connected: boolean): HardwareState {
  if (state.assembling || Boolean(state.connections[id]) === connected) return state;
  const connections = { ...state.connections };
  if (connected) connections[id] = true;
  else delete connections[id];

  if (id === 'usb') {
    if (!connected) return {
      ...state, connections, firmware: 'off', generation: state.generation + 1,
      view: 'portfolio', jokeUntil: 0, status: '', activity: 0, pendingCycle: false,
      deliberateOff: state.bootCount > 0, armedUntil: 0,
    };
    return boot({ ...state, connections }, state.bootCount ? initialSection : state.section, state.deliberateOff);
  }

  const label = wires.find(wire => wire.id === id)?.label ?? id;
  return {
    ...state, connections,
    armedUntil: connected ? state.armedUntil : 0,
    jokeUntil: id === 'monitor' && !connected ? 0 : state.jokeUntil,
    activity: id === 'monitor' || id === state.section ? 0 : state.activity,
    status: connected ? `[ OK ] ${label} wire connected` : `[ WARN ] ${label} wire disconnected`,
  };
}

function executeMystery(state: HardwareState, at: number): HardwareState {
  if (!deviceRunning(state, 'mystery')) return state;
  const next = { ...state, interruptCount: state.interruptCount + 1 };
  if (!state.connections.dip) return { ...next, status: '[ WARN ] DIP disconnected' };
  switch (dipCode(state.dip)) {
    case configurations.joke: return state.connections.monitor ? { ...next, jokeUntil: at + 10_000, status: '' } : next;
    case configurations.analyser: return state.connections.monitor
      ? { ...next, jokeUntil: 0, view: 'analyser', status: '' }
      : { ...next, status: '[ WARN ] Connect the monitor wire' };
    default: return { ...next, status: '[ IRQ ] No action for this configuration' };
  }
}

export function hardwareReducer(state: HardwareState, action: HardwareAction): HardwareState {
  switch (action.type) {
    case 'manual':
      return state.startup ? state : { ...state, startup: 'manual' };
    case 'quick':
      if (state.assembling) return state;
      return {
        ...state, startup: 'quick', assembling: true,
        firmware: 'off', connections: {}, generation: state.generation + 1,
        activity: 0, jokeUntil: 0, status: '', pendingCycle: false, deliberateOff: false, armedUntil: 0,
      };
    case 'quick-step':
      return state.assembling && state.generation === action.generation && action.id !== 'usb'
        ? { ...state, connections: { ...state.connections, [action.id]: true } } : state;
    case 'finish-quick':
      return state.assembling && state.generation === action.generation
        ? boot({ ...state, assembling: false, connections: allConnections() }, state.section) : state;
    case 'restore':
    case 'view-portfolio':
      return boot({
        ...state, startup: state.startup ?? 'quick', assembling: false,
        connections: allConnections(), dip: zeroDip, captureRunning: true,
      }, action.type === 'view-portfolio' ? state.section : initialSection);
    case 'workspace-reset':
      return { ...createHardware(initialSection),
        generation: state.generation + 1, bootCount: state.bootCount,
        navigationCount: state.navigationCount, interruptCount: state.interruptCount, powerCycles: state.powerCycles };
    case 'connection':
      return changeConnection(state, action.id, action.connected);
    case 'reset':
      return powered(state) ? boot(state, initialSection) : state;
    case 'board-reset':
      if (!powered(state)) return state;
      if (deviceRunning(state, 'mystery') && (action.held || state.armedUntil > action.at)) {
        return {
          ...state, firmware: 'bootloader', view: 'bootloader',
          generation: state.generation + 1, armedUntil: 0, jokeUntil: 0, activity: 0, status: '',
          bootCount: state.bootCount + 1,
        };
      }
      return boot(state, initialSection);
    case 'boot-stage':
      return state.firmware === 'booting' && state.generation === action.generation
        ? { ...state, bootStage: 'initializing' } : state;
    case 'boot-done': {
      if (state.firmware !== 'booting' || state.generation !== action.generation) return state;
      return {
        ...state, firmware: 'running', bootCount: state.bootCount + 1, pendingCycle: false,
        powerCycles: state.powerCycles + Number(state.pendingCycle),
      };
    }
    case 'select':
      if (action.source === 'lever' && !deviceRunning(state, action.section)) {
        return { ...state, status: '[ WARN ] This switch needs power and its wire' };
      }
      if (action.section === state.section && state.view === 'portfolio' && !state.armedUntil && !state.jokeUntil) return state;
      return {
        ...state, section: action.section, view: state.firmware === 'bootloader' ? 'bootloader' : 'portfolio',
        status: '', armedUntil: 0, jokeUntil: 0,
        activity: action.source === 'lever' ? state.activity + 1 : 0,
        navigationCount: state.navigationCount + Number(action.source !== 'history'),
      };
    case 'dip': {
      if (state.dip[action.index] === action.on) return state;
      const dip: [boolean, boolean, boolean, boolean] = [...state.dip];
      dip[action.index] = action.on;
      return { ...state, dip };
    }
    case 'mystery':
      return executeMystery(state, action.at);
    case 'dismiss-joke':
      return state.jokeUntil ? { ...state, jokeUntil: 0 } : state;
    case 'expire-joke':
      return state.jokeUntil === action.at ? { ...state, jokeUntil: 0 } : state;
    case 'mystery-hold':
      if (!deviceRunning(state, 'mystery')) return state;
      return {
        ...state, interruptCount: state.interruptCount + 1,
        armedUntil: action.at + 5000, status: '[ OK ] Press RESET within 5 s for alternate boot.',
      };
    case 'arm-boot':
      return deviceRunning(state, 'mystery') && communicating(state) && state.view === 'diagnostics'
        ? { ...state, armedUntil: Number.POSITIVE_INFINITY, status: '[ OK ] Alternate boot armed. Press RESET.' } : state;
    case 'expire-arm':
      return state.armedUntil === action.deadline ? { ...state, armedUntil: 0, status: '' } : state;
    case 'capture-toggle':
      return powered(state) && state.connections.monitor ? { ...state, captureRunning: !state.captureRunning } : state;
    case 'show-view':
      if (!communicating(state)) return state;
      return { ...state, view: action.view, jokeUntil: 0, status: '', armedUntil: action.view === 'portfolio' ? 0 : state.armedUntil };
    case 'clear-status':
      return state.status ? { ...state, status: '' } : state;
  }
}
