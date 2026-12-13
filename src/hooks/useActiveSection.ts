import { useEffect, useState } from 'react';
import type { SectionId } from '../data/content';

export function useActiveSection(sectionIds: SectionId[]): SectionId {
  const [activeSection, setActiveSection] = useState<SectionId>(sectionIds[0] ?? 'hero');

  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    const updateActive = () => {
      if (window.scrollY <= 8) {
        setActiveSection(sectionIds[0] ?? 'hero');
        return;
      }

      const atBottom =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 24;

      if (atBottom) {
        setActiveSection(sectionIds[sectionIds.length - 1] ?? 'contact');
        return;
      }

      const viewportMarker = window.scrollY + Math.min(window.innerHeight, 960) * 0.35;
      let current: SectionId = sectionIds[0] ?? 'hero';

      for (const el of elements) {
        const top = el.offsetTop;
        if (viewportMarker >= top) {
          current = el.id as SectionId;
        }
      }
      setActiveSection(current);
    };

    updateActive();
    window.addEventListener('scroll', updateActive, { passive: true });
    window.addEventListener('resize', updateActive, { passive: true });

    return () => {
      window.removeEventListener('scroll', updateActive);
      window.removeEventListener('resize', updateActive);
    };
  }, [sectionIds]);

  return activeSection;
}
