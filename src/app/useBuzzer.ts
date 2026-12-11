import { useEffect, useRef, useState } from 'react';

export function useBuzzer() {
  const audio = useRef<AudioContext | null>(null);
  const requested = useRef(false);
  const [enabled, setEnabled] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => () => {
    requested.current = false;
    const context = audio.current;
    audio.current = null;
    if (context) void context.close().catch(() => {});
  }, []);

  async function toggle() {
    requested.current = !requested.current;
    if (!requested.current) {
      setEnabled(false);
      if (audio.current?.state === 'running') void audio.current.suspend().catch(() => {});
      return;
    }

    try {
      const context = audio.current ?? new AudioContext();
      audio.current = context;
      await context.resume();
      if (requested.current && audio.current === context && context.state === 'running') {
        setEnabled(true);
        setUnavailable(false);
      }
    } catch {
      if (!requested.current) return;
      requested.current = false;
      setEnabled(false);
      setUnavailable(true);
    }
  }

  function play(frequency: number) {
    const context = audio.current;
    if (!requested.current || context?.state !== 'running') return;
    const tone = context.createOscillator();
    const volume = context.createGain();
    const now = context.currentTime;
    tone.frequency.setValueAtTime(frequency, now);
    volume.gain.setValueAtTime(0, now);
    volume.gain.linearRampToValueAtTime(0.035, now + 0.01);
    volume.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    tone.connect(volume).connect(context.destination);
    tone.start(now);
    tone.stop(now + 0.15);
    tone.onended = () => { tone.disconnect(); volume.disconnect(); };
  }

  return { enabled, unavailable, toggle, play };
}
