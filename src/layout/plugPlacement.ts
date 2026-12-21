export interface Point { x: number; y: number }
export interface Bounds { left: number; top: number; right: number; bottom: number }
export interface DropArea { bounds: Bounds; obstacles: readonly Bounds[] }

// Match the entire .plug button, including the invisible touch area.
const plugRadius = 22;
const clearance = plugRadius + 1;

export function plugBounds(point: Point): Bounds {
  return {
    left: point.x - plugRadius, right: point.x + plugRadius,
    top: point.y - plugRadius, bottom: point.y + plugRadius,
  };
}

export function canDrop(point: Point, { bounds, obstacles }: DropArea) {
  const plug = plugBounds(point);
  return plug.left >= bounds.left && plug.right <= bounds.right &&
    plug.top >= bounds.top && plug.bottom <= bounds.bottom &&
    obstacles.every(box => plug.right <= box.left || plug.left >= box.right ||
      plug.bottom <= box.top || plug.top >= box.bottom);
}

export function nearestDrop(point: Point, area: DropArea, maxDistance = Infinity): Point | undefined {
  if (canDrop(point, area)) return point;
  const { bounds, obstacles } = area;
  // The nearest free point lies on a workspace edge, a padded obstacle edge,
  // or an intersection of those edges. Keep one pixel clear of each obstacle.
  const xs = [point.x, bounds.left + plugRadius, bounds.right - plugRadius];
  const ys = [point.y, bounds.top + plugRadius, bounds.bottom - plugRadius];
  for (const box of obstacles) {
    xs.push(box.left - clearance, box.right + clearance);
    ys.push(box.top - clearance, box.bottom + clearance);
  }

  let nearest: Point | undefined;
  let distance = maxDistance;
  for (const x of xs) {
    for (const y of ys) {
      const candidateDistance = Math.hypot(x - point.x, y - point.y);
      if (candidateDistance <= distance && canDrop({ x, y }, area)) {
        distance = candidateDistance;
        nearest = { x, y };
      }
    }
  }
  return nearest;
}
