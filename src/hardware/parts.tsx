export function Anchor({ name, x, y }: { name: string; x: number; y: number }) {
  return <rect data-anchor={name} x={x - 0.5} y={y - 0.5} width="1" height="1" fill="none" pointerEvents="none" />;
}

export function Led({ x, y, radius = 3, active = false }: {
  x: number; y: number; radius?: number; active?: boolean;
}) {
  return (
    <g>
      <circle cx={x} cy={y} r={radius + 2.5} fill="var(--deep-outline)" />
      <circle cx={x} cy={y} r={radius} fill={active ? 'var(--active)' : 'var(--inactive)'} />
    </g>
  );
}

export function Screw({ x, y, radius = 4 }: { x: number; y: number; radius?: number }) {
  return (
    <g stroke="var(--dark-metal)" strokeWidth="1">
      <circle cx={x} cy={y} r={radius} fill="var(--metal)" />
      <path d={`M${x - radius / 2} ${y}h${radius}`} />
    </g>
  );
}
