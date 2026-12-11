import { useEffect, useState } from 'react';
import { initialSection, sections } from './sections';
import type { SectionId } from './sections';

export function sectionFromHash(hash: string): SectionId {
  return sections.find(({ id }) => hash === `#${id}`)?.id ?? initialSection;
}

export function useSection(onNavigate: () => void) {
  const [section, setSection] = useState(() => sectionFromHash(window.location.hash));

  useEffect(() => {
    function sync() {
      setSection(sectionFromHash(window.location.hash));
      onNavigate();
    }

    window.addEventListener('hashchange', sync);
    window.addEventListener('popstate', sync);
    return () => {
      window.removeEventListener('hashchange', sync);
      window.removeEventListener('popstate', sync);
    };
  }, [onNavigate]);

  function select(next: SectionId) {
    if (next === section) return;
    window.history.pushState(null, '', `#${next}`);
    setSection(next);
  }

  function reset() {
    if (section !== initialSection || (window.location.hash && window.location.hash !== '#about')) {
      window.history.pushState(null, '', '#about');
    }
    setSection(initialSection);
  }

  return { section, select, reset };
}
