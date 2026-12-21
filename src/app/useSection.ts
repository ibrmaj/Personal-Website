import { initialSection, sections } from './sections';
import type { SectionId } from './sections';

export function sectionFromHash(hash: string): SectionId {
  if (hash === '#hobbies') return 'contributions';
  return sections.find(({ id }) => hash === `#${id}`)?.id ?? initialSection;
}

export function writeSectionHash(section: SectionId, replace = false) {
  const hash = `#${section}`;
  if (location.hash === hash || (!location.hash && section === initialSection)) return;
  if (replace) history.replaceState(null, '', hash);
  else history.pushState(null, '', hash);
}
