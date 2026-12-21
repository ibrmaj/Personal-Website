import { useLayoutEffect, useMemo, useRef, useState } from 'react';
import type { PointerEvent } from 'react';
import type { HardwareState } from '../app/hardwareState';
import { sections } from '../app/sections';
import { wires } from '../hardware/connections';
import type { ConnectionId } from '../hardware/connections';
import styles from './scene.module.css';
import plugs from './workspace.module.css';
import { canDrop, nearestDrop, plugBounds } from './plugPlacement';
import type { DropArea, Point } from './plugPlacement';

const nearbyDropDistance = 160;
type Wire = (typeof wires)[number];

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
  peripheralFloor: number,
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
    ? mobile
      ? Math.max(source.y + 4, Math.min(target.y - 5, peripheralFloor + 6 + lane * 4))
      : source.y + 7 + upperSpacing * [0, .28, .63, 1][lane]
    : mobile
      ? target.y - 8 - lane * 5
      : target.y - 8 - switchSpacing * [0, .18, .43, .69, 1][lane];

  if (mobile && wire.kind === 'peripheral' && lane < 2) {
    const edge = lane === 0 ? 10 : sceneWidth - 10;
    const upperY = source.y + 6;
    return roundedPath([source, { x: source.x, y: upperY }, { x: edge, y: upperY },
      { x: edge, y }, { x: target.x, y }, target]);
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


interface Socket {
  id: ConnectionId;
  label: string;
  socket: Point;
  loose: Point;
}

interface RoutedWire extends Socket {
  face?: Point;
  wire: Wire;
  fixed: Point;
  mobile: boolean;
  width: number;
  monitorBottom: number;
  peripheralFloor: number;
  previousSwitchX?: number;
}

interface Drag {
  id: ConnectionId;
  pointerId: number;
  threshold: number;
  start: Point;
  point: Point;
  active: boolean;
}

export function WireLayer({ state, positionReset, onConnect, onInvalid }: {
  state: HardwareState;
  positionReset: number;
  onConnect: (id: ConnectionId, connected: boolean) => void;
  onInvalid: (label: string) => void;
}) {
  const overlay = useRef<SVGSVGElement>(null);
  const gesture = useRef<Drag>();
  const [drag, setDrag] = useState<Drag>();
  const [positions, setPositions] = useState(() => new Map<ConnectionId, Point>());
  const [dropArea, setDropArea] = useState<DropArea>({ bounds: { left: 0, top: 0, right: 0, bottom: 0 }, obstacles: [] });
  const [highlight, setHighlight] = useState<ConnectionId>();
  const [routes, setRoutes] = useState<RoutedWire[]>([]);
  const [usb, setUsb] = useState<Socket>();
  const suppressClick = useRef(false);

  useLayoutEffect(() => {
    function cancel() {
      if (!gesture.current) return;
      suppressClick.current = true;
      gesture.current = undefined;
      setDrag(undefined);
    }
    cancel();
    window.addEventListener('blur', cancel);
    return () => window.removeEventListener('blur', cancel);
  }, [state.generation]);

  useLayoutEffect(() => { setPositions(new Map()); }, [positionReset]);

  useLayoutEffect(() => {
    const scene = overlay.current?.parentElement;
    if (!scene) return;
    const workspace = scene.closest('main') ?? scene;
    const anchors = [...scene.querySelectorAll('[data-anchor]')];
    const monitor = scene.querySelector('#serial-monitor');
    const media = matchMedia('(max-width: 959px)');
    let frame = 0;

    function measure() {
      const bounds = scene!.getBoundingClientRect();
      function localBounds(element: Element) {
        const rect = element.getBoundingClientRect();
        return {
          left: rect.left - bounds.left, top: rect.top - bounds.top,
          right: rect.right - bounds.left, bottom: rect.bottom - bounds.top,
        };
      }
      setDropArea({
        bounds: localBounds(workspace),
        obstacles: [...workspace.querySelectorAll('[data-wire-obstacle]')].map(localBounds),
      });
      const mobile = media.matches;
      const monitorBottom = (monitor?.getBoundingClientRect().bottom ?? bounds.bottom) - bounds.top;
      const points = new Map(anchors.map(anchor => {
        const rect = anchor.getBoundingClientRect();
        return [anchor.getAttribute('data-anchor'), {
          x: rect.left - bounds.left + rect.width / 2,
          y: rect.top - bounds.top + rect.height / 2,
        }];
      }));
      const peripheralFloor = Math.max(...wires.filter(wire => wire.kind === 'peripheral').map(wire => points.get(wire.source)?.y ?? 0));
      setRoutes(wires.flatMap(wire => {
        const from = points.get(wire.source);
        const to = points.get(wire.target);
        if (!from || !to) return [];
        const peripheral = wire.kind === 'peripheral';
        const socket = wire.kind === 'monitor'
          ? { x: to.x - (mobile ? 0 : 25), y: to.y - (mobile ? 24 : 0) }
          : peripheral ? from : to;
        const loose = wire.kind === 'monitor' && !mobile
          ? { x: socket.x - 12, y: socket.y + 24 }
          : { x: socket.x + (wire.kind === 'monitor' ? -24 : 24), y: socket.y };
        const previous = sections[wire.lane - 1];
        return [{
          wire, id: wire.id, label: `${wire.label} wire`, socket, loose,
          face: wire.kind === 'monitor' ? to : points.get(`face-${wire.id}`),
          fixed: peripheral ? to : from, mobile, width: bounds.width, monitorBottom,
          peripheralFloor,
          previousSwitchX: previous && points.get(`switch-${previous.id}`)?.x,
        }];
      }));
      const socket = points.get('board-usb');
      if (socket) setUsb({
        id: 'usb', label: 'USB',
        socket: { x: socket.x - 9, y: socket.y },
        loose: { x: socket.x - 32, y: socket.y },
      });
    }

    function schedule() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(measure);
    }
    const observer = new ResizeObserver(measure);
    observer.observe(scene);
    if (workspace !== scene) observer.observe(workspace);
    workspace.querySelectorAll('[data-wire-size], [data-wire-obstacle]').forEach(node => observer.observe(node));
    window.addEventListener('resize', schedule);
    media.addEventListener('change', schedule);
    document.fonts?.addEventListener('loadingdone', schedule);
    measure();
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', schedule);
      media.removeEventListener('change', schedule);
      document.fonts?.removeEventListener('loadingdone', schedule);
      cancelAnimationFrame(frame);
    };
  }, []);

  function localPoint(event: PointerEvent<HTMLButtonElement>) {
    const bounds = overlay.current?.getBoundingClientRect();
    return { x: event.clientX - (bounds?.left ?? 0), y: event.clientY - (bounds?.top ?? 0) };
  }

  function clearDrag() {
    gesture.current = undefined;
    setDrag(undefined);
  }

  function cancelPointer(event: PointerEvent<HTMLButtonElement>) {
    if (gesture.current?.pointerId !== event.pointerId) return;
    suppressClick.current = true;
    clearDrag();
  }

  const sockets = useMemo(() => usb ? [...routes, usb] : routes, [routes, usb]);
  const restingPoints = useMemo(() => {
    const points = new Map<ConnectionId, Point>();
    const obstacles = [...dropArea.obstacles];
    for (const socket of sockets) {
      if (!state.connections[socket.id]) continue;
      points.set(socket.id, socket.socket);
      obstacles.push(plugBounds(socket.socket));
    }
    const looseSockets = sockets.filter(socket => !points.has(socket.id))
      .sort((a, b) => Number(positions.has(b.id)) - Number(positions.has(a.id)));
    for (const socket of looseSockets) {
      const area = { bounds: dropArea.bounds, obstacles };
      const preferred = positions.get(socket.id) ?? socket.loose;
      const point = nearestDrop(preferred, area) ?? socket.loose;
      points.set(socket.id, point);
      obstacles.push(plugBounds(point));
    }
    return points;
  }, [dropArea, positions, sockets, state.connections]);

  function areaFor(id: ConnectionId): DropArea {
    return {
      bounds: dropArea.bounds,
      obstacles: [...dropArea.obstacles, ...[...restingPoints]
        .filter(([other]) => other !== id)
        .map(([, point]) => plugBounds(point))],
    };
  }

  function endpointPoint(socket: Socket) {
    if (drag?.id === socket.id && drag.active) return drag.point;
    return restingPoints.get(socket.id) ?? socket.loose;
  }

  function nearSocket(point: Point, socket: Socket) {
    const { left, right, top, bottom } = dropArea.bounds;
    return point.x >= left && point.x <= right && point.y >= top && point.y <= bottom &&
      Math.hypot(point.x - socket.socket.x, point.y - socket.socket.y) <= 20;
  }

  function reconnect(id: ConnectionId) {
    setPositions(previous => {
      if (!previous.has(id)) return previous;
      const next = new Map(previous);
      next.delete(id);
      return next;
    });
    onConnect(id, true);
  }

  function drawPlug(socket: Socket) {
    const connected = Boolean(state.connections[socket.id]);
    const point = endpointPoint(socket);
    const isUsb = socket.id === 'usb';
    const highlighted = drag?.id === socket.id;
    const moving = highlighted && drag.active;
    const invalid = moving && !nearSocket(point, socket) && !canDrop(point, areaFor(socket.id));
    const name = `${connected ? 'Disconnect' : 'Connect'} ${socket.label}`;

    return (
      <div key={socket.id} className={plugs.endpoint} data-connection={socket.id} data-connected={connected}>
        <span className={plugs.socket} data-highlight={highlighted} style={{ left: socket.socket.x, top: socket.socket.y }} />
        <button
          type="button"
          disabled={state.assembling}
          className={isUsb ? `${plugs.plug} ${plugs.usbPlug}` : plugs.plug}
          style={{ left: point.x, top: point.y, zIndex: moving ? 1 : undefined }}
          data-invalid-drop={invalid || undefined}
          aria-label={name}
          title={name}
          onPointerEnter={event => {
            if (event.pointerType !== 'touch' && matchMedia('(hover: hover)').matches) setHighlight(socket.id);
          }}
          onPointerLeave={() => setHighlight(value => value === socket.id ? undefined : value)}
          onFocus={() => setHighlight(socket.id)}
          onBlur={() => setHighlight(value => value === socket.id ? undefined : value)}
          onPointerDown={event => {
            event.stopPropagation();
            if (!event.isPrimary || event.button !== 0) return;
            suppressClick.current = false;
            const start = localPoint(event);
            gesture.current = { id: socket.id, pointerId: event.pointerId, threshold: event.pointerType === 'touch' ? 12 : 7, start, point, active: false };
            event.currentTarget.setPointerCapture(event.pointerId);
          }}
          onPointerMove={event => {
            const current = gesture.current;
            if (current?.id !== socket.id || current.pointerId !== event.pointerId) return;
            event.stopPropagation();
            const pointer = localPoint(event);
            if (!current.active && Math.hypot(pointer.x - current.start.x, pointer.y - current.start.y) < current.threshold) return;
            const next = { ...current, active: true, point: pointer };
            gesture.current = next;
            setDrag(next);
          }}
          onPointerUp={event => {
            event.stopPropagation();
            const current = gesture.current;
            if (current?.id !== socket.id || current.pointerId !== event.pointerId) return;
            const pointer = localPoint(event);
            if (current.active || Math.hypot(pointer.x - current.start.x, pointer.y - current.start.y) >= current.threshold) {
              suppressClick.current = true;
              if (nearSocket(pointer, socket)) reconnect(socket.id);
              else {
                const area = areaFor(socket.id);
                const valid = canDrop(pointer, area);
                const position = nearestDrop(pointer, area, nearbyDropDistance) ??
                  (connected ? nearestDrop(socket.loose, area) : restingPoints.get(socket.id));
                if (position) setPositions(previous => new Map(previous).set(socket.id, position));
                if (connected) onConnect(socket.id, false);
                if (!valid) onInvalid(socket.label);
              }
            }
            clearDrag();
          }}
          onPointerCancel={cancelPointer}
          onLostPointerCapture={cancelPointer}
          onClick={event => {
            event.stopPropagation();
            if (event.detail > 0 && suppressClick.current) { suppressClick.current = false; return; }
            if (connected) onConnect(socket.id, false);
            else reconnect(socket.id);
          }}
        />
      </div>
    );
  }

  return (
    <>
      <svg ref={overlay} className={styles.wires} aria-hidden="true">
        {routes.map(routeInfo => {
          const { wire, id, socket, fixed, face, mobile, width, monitorBottom, peripheralFloor, previousSwitchX } = routeInfo;
          const plugged = Boolean(state.connections[id]);
          const moving = drag?.id === id && drag.active;
          const endpoint = endpointPoint(routeInfo);
          const peripheral = wire.kind === 'peripheral';
          const path = route(wire, peripheral ? endpoint : fixed, peripheral ? fixed : endpoint, width, mobile, monitorBottom, peripheralFloor, previousSwitchX);
          return (
            <g key={id} data-wire-path={id} fill="none" strokeLinecap="round" strokeLinejoin="round">
              <path d={path} stroke="var(--deep-outline)" strokeWidth="5" />
              <path d={path} stroke={highlight === id || moving ? 'var(--text)' : wire.color} strokeWidth="2" />
              {face && <line x1={face.x} y1={face.y} x2={socket.x} y2={socket.y} stroke={wire.color} strokeWidth="2" />}
              {plugged && state.connections.monitor && state.activity > 0 && (id === state.section || id === 'monitor') && (
                <path key={state.activity} className={id === 'monitor' ? styles.monitorPulse : styles.switchPulse}
                  d={path} pathLength="1" stroke="var(--terminal-green)" strokeWidth="3" />
              )}
            </g>
          );
        })}
      </svg>
      <div className={plugs.connectors} data-assembling={state.assembling} data-dragging={drag?.active || undefined}>
        {routes.map(drawPlug)}
        {usb && drawPlug(usb)}
      </div>
    </>
  );
}
