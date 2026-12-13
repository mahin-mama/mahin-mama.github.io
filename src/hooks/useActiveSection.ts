import { useEffect, useState } from 'react';
import type { SectionId } from '../data/content';

export function useActiveSection(sectionIds: SectionId[]): SectionId {
  const [activeSection, setActiveSection] = useState<SectionId>(sectionIds[0] ?? 'hero');

  useEffect(() => {
    const elements = sectionIds
      .map((id) => document.getElementById(id))
      .filter((el): el is HTMLElement => el !== null);

    if (elements.length === 0) return;

    let sectionOffsets: { id: SectionId; top: number }[] = [];
    let maxScrollHeight = document.documentElement.scrollHeight;
    let rafId = 0;
    let scheduled = false;

    const measure = () => {
      maxScrollHeight = document.documentElement.scrollHeight;
      sectionOffsets = elements.map((el) => ({
        id: el.id as SectionId,
        top: el.offsetTop,
      }));
    };

    const updateActive = () => {
      scheduled = false;
      if (window.scrollY <= 8) {
        setActiveSection(sectionIds[0] ?? 'hero');
        return;
      }

      const atBottom = window.innerHeight + window.scrollY >= maxScrollHeight - 24;
      if (atBottom) {
        setActiveSection(sectionIds[sectionIds.length - 1] ?? 'contact');
        return;
      }

      const viewportMarker = window.scrollY + Math.min(window.innerHeight, 960) * 0.35;
      let current: SectionId = sectionIds[0] ?? 'hero';

      for (let i = 0; i < sectionOffsets.length; i++) {
        if (viewportMarker >= sectionOffsets[i].top) {
          current = sectionOffsets[i].id;
        }
      }
      setActiveSection(current);
    };

    const handleScroll = () => {
      if (!scheduled) {
        scheduled = true;
        rafId = window.requestAnimationFrame(updateActive);
      }
    };

    const handleResize = () => {
      measure();
      handleScroll();
    };

    const resizeObserver = new ResizeObserver(() => {
      measure();
      handleScroll();
    });
    resizeObserver.observe(document.body);

    measure();
    updateActive();
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', handleResize, { passive: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', handleResize);
    };
  }, [sectionIds]);

  return activeSection;
}
