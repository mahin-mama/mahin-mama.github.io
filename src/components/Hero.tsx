import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT } from '../data/content';
import { HeroComposition } from './graphics/HeroComposition';

gsap.registerPlugin(ScrollTrigger);

interface HeroProps {
  onScrollToAbout: () => void;
}

export const Hero: React.FC<HeroProps> = ({ onScrollToAbout }) => {
  const sectionRef = useRef<HTMLElement>(null);
  const graphicParallaxRef = useRef<HTMLDivElement>(null);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const supportRef = useRef<HTMLDivElement>(null);
  const metaRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

      if (headingRef.current) {
        tl.fromTo(
          headingRef.current,
          { y: 26, opacity: 0 },
          { y: 0, opacity: 1, duration: 0.78 },
          0.1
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

      if (window.innerWidth >= 768 && graphicParallaxRef.current && sectionRef.current) {
        gsap.to(graphicParallaxRef.current, {
          yPercent: 10,
          ease: 'none',
          scrollTrigger: {
            trigger: sectionRef.current,
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        });
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  return (
    <section
      id="hero"
      ref={sectionRef}
      aria-label="Home"
      className="relative min-h-[92svh] w-full bg-[#171C25] text-[#F2EEE5] flex flex-col justify-end overflow-hidden"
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
            <div className="flex items-center gap-3 mb-4 md:mb-5">
              <span aria-hidden="true" className="w-7 h-[2px] bg-[#B87950]" />
              <p className="font-mono text-xs uppercase tracking-[0.18em] text-[#D99F79]">
                {SITE_CONTENT.hero.introLabel}
              </p>
            </div>
            <h1
              ref={headingRef}
              className="font-serif font-normal text-[clamp(3.1rem,6.5vw,5.75rem)] leading-[0.96] tracking-[-0.02em] text-[#F2EEE5]"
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
          className="mt-10 md:mt-14 pt-5 border-t border-[#B87950]/35 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <span className="font-mono text-[11px] md:text-xs uppercase tracking-[0.14em] text-[#C9C2B5]/80">
            {SITE_CONTENT.hero.graphicCaption}
          </span>

          <button
            type="button"
            onClick={onScrollToAbout}
            className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 bg-[#794B55]/90 hover:bg-[#B87950] text-[#F2EEE5] font-mono text-xs uppercase tracking-[0.14em] transition-colors self-start sm:self-auto"
          >
            <span>{SITE_CONTENT.hero.scrollIndicator}</span>
          </button>
        </div>
      </div>
    </section>
  );
};
