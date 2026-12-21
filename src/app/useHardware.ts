import { useEffect, useReducer, useState } from 'react';
import { connectionOrder } from '../hardware/connections';
import {
  communicating, createHardware, hardwareReducer, readAssembly, writeAssembly,
} from './hardwareState';
import { sectionFromHash, writeSectionHash } from './useSection';

const motionQuery = '(prefers-reduced-motion: reduce)';

export function useHardware() {
  const [state, dispatch] = useReducer(hardwareReducer, undefined, () =>
    createHardware(sectionFromHash(location.hash), readAssembly()));
  const [reducedMotion, setReducedMotion] = useState(() => matchMedia(motionQuery).matches);

  useEffect(() => {
    const media = matchMedia(motionQuery);
    const change = () => setReducedMotion(media.matches);
    media.addEventListener('change', change);
    return () => media.removeEventListener('change', change);
  }, []);

  const { startup, assembling, connections, generation, firmware, status, jokeUntil, armedUntil } = state;

  useEffect(() => { writeAssembly({ startup, assembling, connections }); }, [startup, assembling, connections]);
  useEffect(() => {
    if (!jokeUntil) return;
    const timer = window.setTimeout(() => dispatch({ type: 'expire-joke', at: jokeUntil }), Math.max(0, jokeUntil - performance.now()));
    return () => window.clearTimeout(timer);
  }, [jokeUntil]);

  useEffect(() => {
    if (!armedUntil || !Number.isFinite(armedUntil)) return;
    const timer = window.setTimeout(() => dispatch({ type: 'expire-arm', deadline: armedUntil }), Math.max(0, armedUntil - performance.now()));
    return () => window.clearTimeout(timer);
  }, [armedUntil]);

  useEffect(() => {
    if (location.hash === '#hobbies') writeSectionHash('contributions', true);
    const sync = () => {
      const section = sectionFromHash(location.hash);
      if (location.hash === '#hobbies') writeSectionHash(section, true);
      dispatch({ type: 'select', section, source: 'history' });
    };
    addEventListener('hashchange', sync);
    addEventListener('popstate', sync);
    return () => {
      removeEventListener('hashchange', sync);
      removeEventListener('popstate', sync);
    };
  }, []);

  useEffect(() => {
    if (!assembling) return;
    const finish = () => dispatch({ type: 'finish-quick', generation });
    if (reducedMotion) {
      const timer = window.setTimeout(finish, 0);
      return () => window.clearTimeout(timer);
    }
    const leads = connectionOrder.filter(id => id !== 'usb');
    const timers = leads.map((id, index) => window.setTimeout(
      () => dispatch({ type: 'quick-step', id, generation }), 45 * (index + 1),
    ));
    timers.push(window.setTimeout(finish, 45 * (leads.length + 1)));
    return () => timers.forEach(timer => window.clearTimeout(timer));
  }, [assembling, generation, reducedMotion]);

  useEffect(() => {
    if (firmware !== 'booting') return;
    const stage = window.setTimeout(() => dispatch({ type: 'boot-stage', generation }), 220);
    const done = window.setTimeout(() => dispatch({ type: 'boot-done', generation }), reducedMotion ? 0 : 950);
    return () => { window.clearTimeout(stage); window.clearTimeout(done); };
  }, [firmware, generation, reducedMotion]);

  useEffect(() => {
    if (!status) return;
    const timeout = window.setTimeout(() => dispatch({ type: 'clear-status' }), 2600);
    return () => window.clearTimeout(timeout);
  }, [status]);

  return { state, dispatch, reducedMotion, healthy: communicating(state) };
}
