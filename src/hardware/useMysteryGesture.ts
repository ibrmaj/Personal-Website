import { useEffect, useRef } from 'react';
import type { ButtonHTMLAttributes } from 'react';

export function useMysteryGesture(enabled: boolean, generation: number, onShort: () => void, onHold: (at: number) => void) {
  const held = useRef<{ pointer: number; since: number }>();
  const suppress = useRef(false);

  function cancel() {
    if (held.current) suppress.current = true;
    held.current = undefined;
  }

  useEffect(() => {
    function cancelWhenHidden() {
      if (document.hidden) cancel();
    }
    window.addEventListener('blur', cancel);
    document.addEventListener('visibilitychange', cancelWhenHidden);
    return () => {
      cancel();
      window.removeEventListener('blur', cancel);
      document.removeEventListener('visibilitychange', cancelWhenHidden);
    };
  }, [enabled, generation]);

  function consume() {
    const active = enabled && Boolean(held.current);
    if (active) cancel();
    return active;
  }

  const handlers: ButtonHTMLAttributes<HTMLButtonElement> = {
    onPointerDown(event) {
      if (!enabled || event.button !== 0 || held.current) return;
      suppress.current = false;
      held.current = { pointer: event.pointerId, since: performance.now() };
      event.currentTarget.setPointerCapture(event.pointerId);
    },
    onPointerUp(event) {
      const press = held.current;
      if (!press || press.pointer !== event.pointerId) return;
      held.current = undefined;
      const now = performance.now();
      const bounds = event.currentTarget.getBoundingClientRect();
      const inside = event.clientX >= bounds.left && event.clientX <= bounds.right &&
        event.clientY >= bounds.top && event.clientY <= bounds.bottom;
      if (!inside) suppress.current = true;
      else if (now - press.since >= 3000) {
        suppress.current = true;
        onHold(now);
      }
    },
    onPointerCancel(event) { if (held.current?.pointer === event.pointerId) cancel(); },
    onLostPointerCapture(event) { if (held.current?.pointer === event.pointerId) cancel(); },
    onBlur: cancel,
    onKeyDown(event) {
      if (event.repeat && (event.key === 'Enter' || event.key === ' ')) event.preventDefault();
    },
    onClick(event) {
      if (event.detail > 0 && suppress.current) { suppress.current = false; return; }
      onShort();
    },
  };

  return { handlers, consume };
}
