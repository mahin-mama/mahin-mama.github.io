import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT } from '../data/content';
import { GSAP_EASE } from '../data/motion';
import { HeroComposition } from './graphics/HeroComposition';

gsap.registerPlugin(ScrollTrigger);

interface HeroProps {
  onScrollToExplore: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onScrollToExplore }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const foldRef = useRef<HTMLDivElement>(null);
  const graphicParallaxRef = useRef<HTMLDivElement>(null);
  const introLabelRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const supportRef = useRef<HTMLDivElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);
  const scrollArrowRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let cleanupPointer: (() => void) | undefined;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: GSAP_EASE.reveal } });

      if (introLabelRef.current) {
        tl.fromTo(
          introLabelRef.current,
          { y: 12, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.6 },
          0.04
        );
      }

      if (headingRef.current) {
        tl.fromTo(
          headingRef.current,
          { y: 26, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.78 },
          0.12
        );
      }

      if (supportRef.current) {
        tl.fromTo(
          supportRef.current,
          { y: 18, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.7 },
          0.26
        );
      }

      if (metaRef.current) {
        tl.fromTo(
          metaRef.current,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.65 },
          0.42
        );
      }

      if (scrollArrowRef.current) {
        gsap.to(scrollArrowRef.current, {
          y: 3,
          duration: 1.5,
          repeat: -1,
          yoyo: true,
          ease: GSAP_EASE.ambient,
        });
      }

      if (window.innerWidth >= 768 && graphicParallaxRef.current && foldRef.current) {
        gsap.to(graphicParallaxRef.current, {
          yPercent: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: foldRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }

      // Desktop-only restrained pointer depth on geometric composition
      const isDesktopPointer =
        window.innerWidth >= 768 &&
        window.matchMedia('(hover: hover) and (pointer: fine)').matches;

      if (isDesktopPointer && foldRef.current) {
        const foldEl = foldRef.current;
        const primaryNodes = foldEl.querySelectorAll('.hero-pointer-layer');
        const deepNodes = foldEl.querySelectorAll('.hero-pointer-deep');

        if (primaryNodes.length > 0 && deepNodes.length > 0) {
          const xPrimary = gsap.quickTo(primaryNodes, 'x', { duration: 0.9, ease: GSAP_EASE.reveal });
          const yPrimary = gsap.quickTo(primaryNodes, 'y', { duration: 0.9, ease: GSAP_EASE.reveal });
          const xDeep = gsap.quickTo(deepNodes, 'x', { duration: 1.2, ease: GSAP_EASE.reveal });
          const yDeep = gsap.quickTo(deepNodes, 'y', { duration: 1.2, ease: GSAP_EASE.reveal });

          const handlePointerMove = (e: PointerEvent) => {
            if (e.pointerType !== 'mouse') return;
            const rect = foldEl.getBoundingClientRect();
            const nx = (e.clientX - rect.left) / rect.width - 0.5;
            const ny = (e.clientY - rect.top) / rect.height - 0.5;

            xPrimary(nx * 24);
            yPrimary(ny * 18);
            xDeep(nx * -12);
            yDeep(ny * -9);
          };

          const handlePointerLeave = () => {
            xPrimary(0);
            yPrimary(0);
            xDeep(0);
            yDeep(0);
          };

          foldEl.addEventListener('pointermove', handlePointerMove, { passive: true });
          foldEl.addEventListener('pointerleave', handlePointerLeave, { passive: true });

          cleanupPointer = () => {
            foldEl.removeEventListener('pointermove', handlePointerMove);
            foldEl.removeEventListener('pointerleave', handlePointerLeave);
          };
        }
      }
    }, sectionRef);

    return () => {
      cleanupPointer?.();
      ctx.revert();
    };
  }, []);

  const indicatorParts = SITE_CONTENT.hero.scrollIndicator.split('↓');
  const indicatorText = indicatorParts[0]?.trimEnd() ?? SITE_CONTENT.hero.scrollIndicator;
  const hasDownArrow = indicatorParts.length > 1;

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-label="Home"
      className="relative w-full bg-[#171C25] text-[#F2EEE5]"
    >
      {/* Opening Hero Viewport Fold */}
      <div
        ref={foldRef}
        className="relative min-h-[min(92svh,880px)] w-full flex flex-col justify-end overflow-hidden"
      >
        {/* Abstract Swiss & Geometric Artwork Backdrop */}
        <div
          ref={graphicParallaxRef}
          className="absolute inset-0 z-0 will-change-transform"
        >
          <HeroComposition />
        </div>

        {/* Subtle Readability Gradient on Bottom & Left */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-t from-[#171C25] via-[#171C25]/40 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-0 bg-gradient-to-r from-[#171C25]/75 via-[#171C25]/20 to-transparent"
        />

        {/* Editorial Foreground Typography */}
        <div className="relative z-10 editorial-container pt-28 pb-12 md:pb-16 lg:pb-20">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-end">
            <div className="lg:col-span-8">
              <div ref={introLabelRef} className="flex items-center gap-3 mb-4 md:mb-5">
                <span aria-hidden="true" className="w-7 h-[2px] bg-[#B87950]" />
                <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#D99F79]">
                  {SITE_CONTENT.hero.introLabel}
                </p>
              </div>
              <h1
                ref={headingRef}
                className="font-serif font-normal text-[clamp(2.9rem,6.5vw,5.75rem)] leading-[0.96] tracking-[-0.02em] text-[#F2EEE5]"
              >
                {SITE_CONTENT.hero.mainHeading}
              </h1>
            </div>

            <div ref={supportRef} className="lg:col-span-4 lg:pb-1.5">
              <p className="font-serif italic text-2xl md:text-[1.85rem] leading-snug text-[#F2EEE5] mb-3">
                {SITE_CONTENT.hero.tagline}
              </p>
              <p className="font-sans text-sm md:text-[15px] leading-relaxed text-[#C9C2B5] max-w-[38ch]">
                {SITE_CONTENT.hero.description}
              </p>
            </div>
          </div>

          {/* Hairline Divider & Scroll Cue */}
          <div
            ref={metaRef}
            className="mt-10 md:mt-14 pt-5 border-t border-[#B87950]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <span className="font-mono text-[11px] md:text-xs uppercase tracking-[0.14em] text-[#C9C2B5]/85">
              {SITE_CONTENT.hero.graphicCaption}
            </span>

            <button
              type="button"
              onClick={onScrollToExplore}
              className="group inline-flex items-center gap-2 min-h-[44px] px-4 py-2 bg-[#794B55]/90 hover:bg-[#B87950] hover:text-[#171C25] text-[#F2EEE5] font-mono text-xs uppercase tracking-[0.14em] transition-colors duration-300 self-start sm:self-auto cursor-pointer touch-manipulation"
            >
              <span>{indicatorText}</span>
              {hasDownArrow && (
                <span
                  ref={scrollArrowRef}
                  aria-hidden="true"
                  className="inline-block transition-transform duration-300 group-hover:translate-y-0.5"
                >
                  ↓
                </span>
              )}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
