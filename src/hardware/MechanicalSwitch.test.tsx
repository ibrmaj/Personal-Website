import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { MechanicalSwitch } from './MechanicalSwitch';

describe('approved mechanical switch', () => {
  it.each([[false, 0, '#64788E'], [true, -78.58, '#95E65B']] as const)(
    'renders active=%s with the correct pivot rotation and LED',
    (active, angle, led) => {
      const svg = renderToStaticMarkup(<MechanicalSwitch label="Experience" active={active} />);
      expect(svg).toContain('viewBox="0 0 112 145"');
      expect(svg).toContain(`transform="rotate(${angle} 57 57)"`);
      expect(svg).toContain(`cx="57" cy="10" r="5" fill="${led}"`);
      expect(svg).toMatch(/x="23" y="26" width="68" height="45" rx="6"/);
      expect(svg).toContain('d="M57 57 L30 90" stroke="#182B3C" stroke-width="15"');
      expect(svg).toContain('d="M57 57 L30 90" stroke="#CBD4DD" stroke-width="9"');
      expect(svg).toMatch(/x="57" y="120"[^>]*font-size="13.5" font-weight="900"/);
    },
  );
});
