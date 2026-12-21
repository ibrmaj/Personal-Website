import { sections } from '../app/sections';
import type { SectionId } from '../app/sections';

export const peripherals = [
  { id: 'heartbeat', label: 'Heartbeat', color: '#809f75' },
  { id: 'mystery', label: 'Mystery', color: '#bd8080' },
  { id: 'dip', label: 'DIP config', color: '#bba062' },
  { id: 'sevenSegment', label: 'Config value', color: '#829cb9' },
] as const;

export type PeripheralId = (typeof peripherals)[number]['id'];
export type WireId = PeripheralId | SectionId | 'monitor';
export type ConnectionId = WireId | 'usb';

export const wires = [
  ...peripherals.map(({ id, label, color }, lane) => ({
    id, label, color, lane, source: id, target: `board-${id}`, kind: 'peripheral' as const,
  })),
  ...sections.map(({ id, label }, lane) => ({
    id, label, color: ['#d0ae67', '#829cb9', '#80a18d', '#a18eae', '#bc8a76'][lane],
    lane, source: `board-${id}`, target: `switch-${id}`, kind: 'switch' as const,
  })),
  { id: 'monitor', label: 'Monitor', source: 'board-monitor', target: 'monitor', color: '#91a9bc', kind: 'monitor', lane: 0 },
] satisfies { id: WireId; label: string; source: string; target: string; color: string; kind: string; lane: number }[];

export const connectionOrder: readonly ConnectionId[] = [...wires.map(wire => wire.id), 'usb'];
