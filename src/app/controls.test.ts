import { describe, expect, it } from 'vitest';
import { connectionOrder } from '../hardware/connections';
import { createSignals } from '../hardware/signals';
import { communicating, createHardware, dipCode, displayCode, hardwareReducer as step, parseAssembly } from './hardwareState';
import type { HardwareState } from './hardwareState';
import { sectionFromHash } from './useSection';

const finishBoot = (state: HardwareState) => step(state, { type: 'boot-done', generation: state.generation });
const manual = () => step(createHardware('about'), { type: 'manual' });
const connected = () => finishBoot(step(createHardware('about'), { type: 'restore' }));

describe('workspace and power', () => {
  it('opens the requested section but starts physically unplugged', () => {
    const state = createHardware(sectionFromHash('#resume'));
    expect(state).toMatchObject({ section: 'resume', firmware: 'off', startup: null, connections: {} });
    expect(displayCode(state)).toBe('');
    expect(sectionFromHash('#hobbies')).toBe('contributions');
    expect(sectionFromHash('#unknown')).toBe('about');
  });

  it('allows a minimal system and retains content on a navigation disconnection', () => {
    let state = manual();
    state = finishBoot(step(state, { type: 'connection', id: 'usb', connected: true }));
    expect(communicating(state)).toBe(false);
    state = step(state, { type: 'connection', id: 'monitor', connected: true });
    expect(communicating(state)).toBe(true);
    expect(state.bootCount).toBe(1);
    state = step(state, { type: 'select', section: 'projects', source: 'history' });
    state = step(state, { type: 'connection', id: 'projects', connected: true });
    state = step(state, { type: 'connection', id: 'projects', connected: false });
    expect(step(state, { type: 'select', section: 'resume', source: 'lever' }).section).toBe('projects');
  });

  it('connects USB last and rejects callbacks from cancelled Quick Connect', () => {
    const quick = step(createHardware('resume'), { type: 'quick' });
    const stepOne = step(quick, { type: 'quick-step', id: 'heartbeat', generation: quick.generation });
    expect(stepOne.connections).toEqual({ heartbeat: true });
    expect(stepOne.firmware).toBe('off');
    const reset = step(stepOne, { type: 'workspace-reset' });
    expect(step(reset, { type: 'finish-quick', generation: quick.generation })).toEqual(reset);
    const done = finishBoot(step(quick, { type: 'finish-quick', generation: quick.generation }));
    expect(done.section).toBe('resume');
    expect(done.connections.usb).toBe(true);
  });

  it('supports full manual assembly and snapshot restoration', () => {
    const state = connectionOrder.reduce(
      (current, id) => step(current, { type: 'connection', id, connected: true }), manual(),
    );
    const booted = finishBoot(state);
    expect(Object.keys(booted.connections)).toHaveLength(connectionOrder.length);
    expect(step(booted, { type: 'workspace-reset' }).connections).toEqual({});
    const restored = finishBoot(createHardware('about', { version: 1, mode: 'manual', connected: connectionOrder }));
    expect(restored.connections).toEqual(booted.connections);
  });

  it('distinguishes reboot, deliberate USB cycles, and full recovery', () => {
    let state = step(connected(), { type: 'dip', index: 0, on: true });
    state = step(state, { type: 'connection', id: 'monitor', connected: false });
    const reset = finishBoot(step(state, { type: 'reset' }));
    expect(reset.dip[0]).toBe(true);
    expect(reset.connections.monitor).toBeUndefined();
    expect(reset.powerCycles).toBe(0);
    const off = step(reset, { type: 'connection', id: 'usb', connected: false });
    const on = finishBoot(step(off, { type: 'connection', id: 'usb', connected: true }));
    expect(on.powerCycles).toBe(1);
    expect(on.connections.monitor).toBeUndefined();
    const restored = finishBoot(step(on, { type: 'restore' }));
    expect(restored.dip).toEqual([false, false, false, false]);
    expect(restored.connections.monitor).toBe(true);
  });

  it('validates snapshot versions, modes, and connection IDs', () => {
    expect(parseAssembly({ version: 1, mode: 'manual', connected: ['monitor'] })?.connected).toEqual(['monitor']);
    for (const connected of [['unknown'], ['usb', 'usb'], [null]]) {
      expect(parseAssembly({ version: 1, mode: 'manual', connected })).toBeUndefined();
    }
    expect(parseAssembly({ version: 1, mode: 'manual', connected: ['usb', 'monitor', 'analyser'] })).toEqual({ version: 2, mode: 'manual', connected: ['usb', 'monitor'] });
    expect(parseAssembly({ version: 2, mode: 'manual', connected: ['hobbies'] })?.connected).toEqual(['contributions']);
    expect(parseAssembly({ version: 3, mode: 'manual', connected: [] })).toBeUndefined();
  });
});

describe('status and shared signals', () => {
  it('represents all 16 DIP values and resolves display priorities', () => {
    for (let value = 0; value < 16; value++) {
      expect(dipCode([8, 4, 2, 1].map(weight => Boolean(value & weight)) as [boolean, boolean, boolean, boolean])).toBe(value);
    }
    const base = connected();
    expect(displayCode(base)).toBe('00');
    const dip = step(base, { type: 'dip', index: 0, on: true });
    expect(displayCode(dip)).toBe('08');
    expect(displayCode(step(dip, { type: 'connection', id: 'dip', connected: false }))).toBe('--');
    expect(displayCode({ ...dip, firmware: 'booting' })).toBe('88');
    expect(displayCode({ ...dip, firmware: 'booting', bootStage: 'initializing' })).toBe('08');
    expect(displayCode({ ...dip, firmware: 'bootloader' })).toBe('bL');
    expect(displayCode(step({ ...dip, firmware: 'bootloader' }, { type: 'connection', id: 'sevenSegment', connected: false }))).toBe('');
    expect(displayCode(step({ ...dip, firmware: 'bootloader' }, { type: 'connection', id: 'usb', connected: false }))).toBe('');
    expect(displayCode(step(dip, { type: 'connection', id: 'monitor', connected: false }))).toBe('08');
  });

  it('deduplicates levels and bounds recorded transitions by count and time', () => {
    const signals = createSignals();
    signals.setCapture('running', 0);
    signals.change('heartbeat', true, 1);
    signals.change('heartbeat', true, 2);
    signals.change('heartbeat', false, 501);
    expect(signals.history(501).map(event => event.high)).toEqual([true, false]);
    for (let index = 0; index < 300; index++) signals.change('gpio', index % 2 === 0, 501 + index);
    expect(signals.history(800)).toHaveLength(256);
    expect(signals.history(20_000)).toEqual([]);
  });
});
