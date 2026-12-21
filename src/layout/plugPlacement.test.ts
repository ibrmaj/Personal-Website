import { describe, expect, it } from 'vitest';
import { canDrop, nearestDrop, plugBounds } from './plugPlacement';
import type { DropArea } from './plugPlacement';

const bounds = { left: 0, top: 0, right: 640, bottom: 480 };
const hardware = { left: 160, right: 410, top: 100, bottom: 350 };
const area: DropArea = { bounds, obstacles: [hardware] };

describe('loose plug placement', () => {
  it('preserves an accessible position and resolves a collision using the full hitbox', () => {
    const free = { x: 100, y: 150 };
    expect(nearestDrop(free, area)).toBe(free);
    expect(canDrop({ x: 150, y: 150 }, area)).toBe(false);
    expect(nearestDrop({ x: 150, y: 150 }, area)).toEqual({ x: 137, y: 150 });
  });

  it('fits the whole plug inside each edge and corner', () => {
    for (const [x, expectedX] of [[-10, 22], [650, 618]]) {
      for (const [y, expectedY] of [[-10, 22], [490, 458]]) {
        expect(nearestDrop({ x, y }, area)).toEqual({ x: expectedX, y: expectedY });
      }
    }
  });

  it('finds separate spots for several plugs and reports when no spot is nearby', () => {
    const first = nearestDrop({ x: 165, y: 220 }, area)!;
    const secondArea = { bounds, obstacles: [hardware, plugBounds(first)] };
    const second = nearestDrop({ x: 165, y: 220 }, secondArea)!;
    expect(canDrop(second, secondArea)).toBe(true);
    expect(second).not.toEqual(first);
    expect(nearestDrop({ x: 280, y: 220 }, secondArea, 15)).toBeUndefined();
    expect(nearestDrop({ x: 280, y: 220 }, { bounds, obstacles: [bounds] })).toBeUndefined();
  });
});
