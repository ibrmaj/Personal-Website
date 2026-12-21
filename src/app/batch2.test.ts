import { describe, expect, it } from 'vitest';
import { createHardware, displayCode, hardwareReducer as step } from './hardwareState';
import type { HardwareState } from './hardwareState';
import { connectionOrder } from '../hardware/connections';
import { createSignals } from '../hardware/signals';
import { tracePath } from '../hardware/Analyser';

const boot = (state: HardwareState) => step(state, { type: 'boot-done', generation: state.generation });
const running = () => boot(step(createHardware('about'), { type: 'restore' }));
const wire = (state: HardwareState, id: (typeof connectionOrder)[number], connected: boolean) =>
  step(state, { type: 'connection', id, connected });
function setDip(state: HardwareState, value: number) {
  return ([0, 1, 2, 3] as const).reduce((next, index) =>
    step(next, { type: 'dip', index, on: Boolean(value & (8 >> index)) }), state);
}

describe('Easter eggs and gesture precedence', () => {
  it('displays every DIP configuration and activates only 3 and 12 on Mystery', () => {
    for (let value = 0; value < 16; value++) {
      const configured = setDip(running(), value);
      expect(configured.view).toBe('portfolio');
      expect(configured.jokeUntil).toBe(0);
      expect(displayCode(configured)).toBe(String(value).padStart(2, '0'));
      const next = step(configured, { type: 'mystery', at: 100 });
      expect(next.jokeUntil).toBe(value === 3 ? 10_100 : 0);
      expect(next.view).toBe(value === 12 ? 'analyser' : 'portfolio');
      if (value !== 3 && value !== 12) expect(next.status).toContain('No action');
    }
    for (const id of ['usb', 'dip', 'mystery', 'monitor'] as const) {
      const next = step(wire(setDip(running(), 3), id, false), { type: 'mystery', at: 100 });
      expect(next.jokeUntil).toBe(0);
    }
  });

  it('restarts the joke timer, restores the prior view, and clears it on navigation, reset or power loss', () => {
    const analyser = step(setDip(running(), 12), { type: 'mystery', at: 1 });
    const first = step(setDip(analyser, 3), { type: 'mystery', at: 100 });
    const second = step(first, { type: 'mystery', at: 200 });
    expect(second.jokeUntil).toBe(10_200);
    expect(step(second, { type: 'expire-joke', at: 10_100 })).toBe(second);
    expect(step(second, { type: 'expire-joke', at: 10_200 })).toMatchObject({ view: 'analyser', section: 'about', jokeUntil: 0 });
    expect(step(second, { type: 'select', section: 'about', source: 'lever' }).jokeUntil).toBe(0);
    expect(step(second, { type: 'reset' }).jokeUntil).toBe(0);
    expect(wire(second, 'usb', false).jokeUntil).toBe(0);
    expect(wire(second, 'monitor', false).jokeUntil).toBe(0);
    const dismissed = step(second, { type: 'dismiss-joke' });
    expect(dismissed).toMatchObject({ view: 'analyser', section: 'about', jokeUntil: 0 });
    expect(step(dismissed, { type: 'expire-joke', at: 10_200 })).toBe(dismissed);
  });

  it('prioritizes held or armed reset, rejects stale arms, and supports accessible arming', () => {
    const base = running();
    const held = step(base, { type: 'board-reset', at: 100, held: true });
    expect(held.firmware).toBe('bootloader');
    expect(displayCode(held)).toBe('bL');
    expect(held.interruptCount).toBe(0);
    expect(boot(step(held, { type: 'board-reset', at: 101, held: false })).firmware).toBe('running');
    const armed = step(base, { type: 'mystery-hold', at: 1000 });
    expect(armed).toMatchObject({ jokeUntil: 0, view: 'portfolio', armedUntil: 6000 });
    expect(step(armed, { type: 'board-reset', at: 5999, held: false }).firmware).toBe('bootloader');
    expect(step(armed, { type: 'board-reset', at: 6000, held: false }).firmware).toBe('booting');
    expect(step(armed, { type: 'expire-arm', deadline: 6000 }).armedUntil).toBe(0);
    expect(wire(armed, 'heartbeat', false).armedUntil).toBe(0);
    expect(step(armed, { type: 'select', section: 'about', source: 'lever' }).armedUntil).toBe(0);
    const accessible = step(step(base, { type: 'show-view', view: 'diagnostics' }), { type: 'arm-boot' });
    expect(step(accessible, { type: 'board-reset', at: 100_000, held: false }).firmware).toBe('bootloader');
  });

});

describe('capture', () => {
  it('retains paused/disconnected traces and starts a new window with real baseline levels', () => {
    const bus = createSignals();
    bus.setCapture('running', 1000);
    expect(bus.change('heartbeat', true, 1050)).toBe(true);
    bus.change('heartbeat', false, 1550);
    bus.setCapture('paused', 1700);
    expect(bus.change('heartbeat', true, 2050)).toBe(false);
    const paused = bus.snapshot(3000);
    expect(paused.events.map(edge => edge.high)).toEqual([true, false]);
    expect(paused.now).toBe(1700);
    expect(tracePath(paused, 'heartbeat', 1, 240)).toMatch(/^M[\d.]+ 36H[\d.]+V26H[\d.]+V36H240$/);
    bus.setCapture('disconnected', 3100);
    expect(bus.snapshot(3500)).toEqual(paused);
    bus.setCapture('running', 4000);
    expect(bus.snapshot(4100)).toMatchObject({ baseline: { heartbeat: true }, events: [], start: 4000 });
    bus.change('heartbeat', false, 4200);
    bus.setCapture('off', 4300);
    expect(bus.snapshot(20_000).events).toHaveLength(1);
  });
});
