import { useLayoutEffect, useRef, useState } from 'react';
import { sections } from '../app/sections';
import type { SectionId } from '../app/sections';
import { peripherals } from '../hardware/Peripherals';
import styles from './scene.module.css';

type Point = { x: number; y: number };
type WireKind = 'peripheral' | 'switch' | 'monitor';
type Wire = { source: string; target: string; color: string; kind: WireKind; lane?: number };

const wires: Wire[] = [
  ...peripherals.map(({ id }, lane): Wire => ({
    source: id, target: `board-${id}`, kind: 'peripheral', lane,
    color: ['#809f75', '#bd8080', '#bba062', '#829cb9'][lane],
  })),
  ...sections.map(({ id }, lane): Wire => ({
    source: `board-${id}`, target: `switch-${id}`, kind: 'switch', lane,
    color: ['#d0ae67', '#829cb9', '#80a18d', '#a18eae', '#bc8a76'][lane],
  })),
  { source: 'board-monitor', target: 'monitor', kind: 'monitor', color: '#91a9bc' },
];

function roundedPath(points: Point[]) {
  const distinct = points.filter((point, i) => !i || point.x !== points[i - 1].x || point.y !== points[i - 1].y);
  return distinct.reduce((path, point, index) => {
    if (!index) return `M ${point.x} ${point.y}`;
    if (index === distinct.length - 1) return `${path} L ${point.x} ${point.y}`;
    const previous = distinct[index - 1];
    const next = distinct[index + 1];
    const before = Math.hypot(point.x - previous.x, point.y - previous.y);
    const after = Math.hypot(point.x - next.x, point.y - next.y);
    const radius = Math.min(8, before / 2, after / 2);
    const start = { x: point.x + (previous.x - point.x) * radius / before, y: point.y + (previous.y - point.y) * radius / before };
    const end = { x: point.x + (next.x - point.x) * radius / after, y: point.y + (next.y - point.y) * radius / after };
    return `${path} L ${start.x} ${start.y} Q ${point.x} ${point.y} ${end.x} ${end.y}`;
  }, '');
}

function route(
  wire: Wire,
  source: Point,
  target: Point,
  sceneWidth: number,
  mobile: boolean,
  monitorBottom: number,
  previousSwitchX?: number,
) {
  const lane = wire.lane ?? 0;
  if (wire.kind === 'monitor') {
    if (mobile) {
      const edge = sceneWidth - 3;
      return roundedPath([source, { x: edge, y: source.y }, { x: edge, y: target.y - 10 }, { x: target.x, y: target.y - 10 }, target]);
    }
    const middle = (source.x + target.x) / 2;
    return roundedPath([source, { x: middle, y: source.y }, { x: middle, y: target.y }, target]);
  }
  if (wire.kind === 'switch' && mobile && lane >= 3) {
    const side = lane === 3 ? 3 : sceneWidth - 13;
    const upperY = source.y + 7 + (lane - 3) * 5;
    const lowerY = target.y - 7;
    return roundedPath([
      source,
      { x: source.x, y: upperY },
      { x: side, y: upperY },
      { x: side, y: lowerY },
      { x: target.x, y: lowerY },
      target,
    ]);
  }
  const upperSpacing = Math.max(0, Math.min(44, target.y - source.y - 14));
  const switchSpacing = Math.max(0, target.y - monitorBottom - 15);
  const y = wire.kind === 'peripheral'
    ? source.y + 7 + upperSpacing * [0, .22, .58, 1][lane]
    : mobile
      ? target.y - 8 - lane * 5
      : target.y - 8 - switchSpacing * [0, .18, .43, .69, 1][lane];

  if (!mobile && wire.source === 'buzzer' && source.x - target.x > 70 && target.y - y > 34) {
    const elbow = target.x + (source.x - target.x) * .39;
    const drop = Math.min(22, (target.y - y) * .45);
    return roundedPath([
      source, { x: source.x, y }, { x: elbow, y },
      { x: elbow, y: y + drop }, { x: target.x, y: y + drop }, target,
    ]);
  }

  if (!mobile && wire.kind === 'switch' && (lane === 2 || lane === 4) && previousSwitchX !== undefined) {
    const start = Math.max(previousSwitchX, source.x);
    if (target.x - start > 56) {
      const elbow = start + (target.x - start) * (lane === 2 ? .32 : .63);
      const drop = lane === 2 ? 10 : 17;
      return roundedPath([
        source, { x: source.x, y }, { x: elbow, y },
        { x: elbow, y: y + drop }, { x: target.x, y: y + drop }, target,
      ]);
    }
  }

  return roundedPath([source, { x: source.x, y }, { x: target.x, y }, target]);
}

export function WireLayer({ section, activity }: { section: SectionId; activity: number }) {
  const overlay = useRef<SVGSVGElement>(null);
  const [paths, setPaths] = useState<{ wire: Wire; path: string }[]>([]);

  useLayoutEffect(() => {
    const container = overlay.current?.parentElement;
    if (!container) return;
    const anchors = [...container.querySelectorAll('[data-anchor]')];
    const monitor = container.querySelector('[aria-labelledby="monitor-label"]');
    const media = window.matchMedia('(max-width: 759px)');
    let frame = 0;

    function measure() {
      if (!container) return;
      const bounds = container.getBoundingClientRect();
      const monitorBottom = (monitor?.getBoundingClientRect().bottom ?? bounds.bottom) - bounds.top;
      const points = new Map(anchors.map(anchor => {
        const rect = anchor.getBoundingClientRect();
        return [anchor.getAttribute('data-anchor'), {
          x: rect.left - bounds.left + rect.width / 2,
          y: rect.top - bounds.top + rect.height / 2,
        }];
      }));
      setPaths(wires.flatMap(wire => {
        const source = points.get(wire.source);
        const target = points.get(wire.target);
        if (!source || !target) return [];
        const previousSection = sections[(wire.lane ?? 0) - 1];
        const previousSwitchX = previousSection && points.get(`switch-${previousSection.id}`)?.x;
        return [{ wire, path: route(wire, source, target, bounds.width, media.matches, monitorBottom, previousSwitchX) }];
      }));
    }

    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }

    const observer = new ResizeObserver(measure);
    observer.observe(container);
    container.querySelectorAll('[data-wire-size]').forEach(element => observer.observe(element));
    media.addEventListener('change', schedule);
    document.fonts?.addEventListener('loadingdone', schedule);
    measure();

    return () => {
      observer.disconnect();
      media.removeEventListener('change', schedule);
      document.fonts?.removeEventListener('loadingdone', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <svg ref={overlay} className={styles.wires} aria-hidden="true">
      {paths.map(({ wire, path }) => (
        <g key={wire.source} fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d={path} stroke="var(--deep-outline)" strokeWidth="5" />
          <path d={path} stroke={wire.color} strokeWidth="2" />
          {activity > 0 && (wire.target === `switch-${section}` || wire.kind === 'monitor') && (
            <path
              key={activity}
              className={wire.kind === 'monitor' ? styles.monitorPulse : styles.switchPulse}
              d={path}
              pathLength="1"
              stroke="var(--terminal-green)"
              strokeWidth="3"
            />
          )}
        </g>
      ))}
    </svg>
  );
}
