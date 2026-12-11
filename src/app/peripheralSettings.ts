export const defaultSettings = { brightness: 50, heartbeat: true };

export function clampBrightness(value: number) {
  return Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : defaultSettings.brightness;
}

export function readSettings() {
  try {
    const stored = localStorage.getItem('portfolio-peripherals');
    if (!stored) return defaultSettings;
    const value: unknown = JSON.parse(stored);
    if (!value || typeof value !== 'object') return defaultSettings;
    return {
      brightness: 'brightness' in value && typeof value.brightness === 'number'
        ? clampBrightness(value.brightness)
        : defaultSettings.brightness,
      heartbeat: 'heartbeat' in value && typeof value.heartbeat === 'boolean'
        ? value.heartbeat
        : defaultSettings.heartbeat,
    };
  } catch {
    return defaultSettings;
  }
}

export function saveSettings(settings: typeof defaultSettings) {
  try {
    localStorage.setItem('portfolio-peripherals', JSON.stringify(settings));
  } catch {
    // The controls still work when storage is unavailable.
  }
}
