import { afterEach, describe, expect, it, vi } from 'vitest';
import { clampBrightness, defaultSettings, readSettings, saveSettings } from './peripheralSettings';
import { sectionFromHash } from './useSection';

afterEach(() => vi.unstubAllGlobals());

describe('portfolio hashes', () => {
  it.each(['experience', 'projects', 'hobbies', 'resume'])('opens %s directly', section => {
    expect(sectionFromHash(`#${section}`)).toBe(section);
  });

  it.each(['', '#about', '#contact', '#hero', '#skills', '#missing'])('uses About for %s', hash => {
    expect(sectionFromHash(hash)).toBe('about');
  });
});

describe('peripheral preferences', () => {
  it('clamps brightness, including invalid values', () => {
    expect(clampBrightness(-10)).toBe(0);
    expect(clampBrightness(110)).toBe(100);
    expect(clampBrightness(NaN)).toBe(50);
  });

  it('reads brightness and heartbeat and writes only those preferences', () => {
    const storage = { getItem: vi.fn(() => '{"brightness":180,"heartbeat":false,"sound":true}'), setItem: vi.fn() };
    vi.stubGlobal('localStorage', storage);
    const settings = readSettings();
    expect(settings).toEqual({ brightness: 100, heartbeat: false });
    saveSettings(settings);
    expect(storage.setItem).toHaveBeenCalledWith('portfolio-peripherals', '{"brightness":100,"heartbeat":false}');
  });

  it('falls back when storage is unavailable', () => {
    const reject = () => { throw new Error('Storage disabled'); };
    vi.stubGlobal('localStorage', { getItem: reject, setItem: reject });
    expect(readSettings()).toEqual(defaultSettings);
    expect(() => saveSettings(defaultSettings)).not.toThrow();
  });
});
