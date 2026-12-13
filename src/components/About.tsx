import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SITE_CONTENT } from '../data/content';
import { GSAP_EASE, MOTION_DURATION } from '../data/motion';
import { AboutMonogram } from './graphics/AboutMonogram';

gsap.registerPlugin(ScrollTrigger);

export const About: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.about-reveal', {
        y: 22,
        opacity: 0,
        duration: MOTION_DURATION.reveal,
        stagger: 0.09,
        ease: GSAP_EASE.reveal,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 80%',
          once: true,
        },
      });

      if (window.innerWidth >= 1024) {
        gsap.fromTo(
          '.about-parallax-figure',
          { y: 18 },
          {
            y: -18,
            ease: 'none',
            scrollTrigger: {
              trigger: sectionRef.current,
              start: 'top bottom',
              end: 'bottom top',
              scrub: true,
            },
          }
        );
      }
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const [leadParagraph, ...remainingParagraphs] = SITE_CONTENT.about.paragraphs;

  return (
    <section
      id="about"
      ref={sectionRef}
      aria-labelledby="about-heading"
      className="bg-[#F2EEE5] text-[#171C25] py-20 md:py-28 lg:py-36"
    >
      <div className="editorial-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column: Concise Editorial Portrait */}
          <div className="lg:col-span-6">
            <div className="about-reveal flex items-center gap-3 mb-4">
              <span aria-hidden="true" className="w-6 h-[2px] bg-[#794B55]" />
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#794B55]">
                {SITE_CONTENT.about.sectionLabel}
              </p>
            </div>
            <h2
              id="about-heading"
              className="about-reveal font-serif text-[clamp(2.45rem,4.4vw,3.75rem)] leading-[1.06] tracking-[-0.015em] text-[#171C25] mb-6"
            >
              {SITE_CONTENT.about.heading}
            </h2>

            <div aria-hidden="true" className="about-reveal w-20 h-[1.5px] bg-[#B87950] mb-7" />

            <p className="about-reveal font-serif text-2xl md:text-[1.72rem] leading-[1.35] text-[#171C25] max-w-[42ch] mb-6 first-letter:text-5xl first-letter:font-medium first-letter:text-[#794B55] first-letter:float-left first-letter:mr-2.5 first-letter:leading-[0.9]">
              {leadParagraph}
            </p>

            <div className="about-reveal space-y-4 text-[15px] md:text-base leading-[1.72] text-[#34475A] max-w-[54ch]">
              {remainingParagraphs.map((paragraph, idx) => (
                <p key={idx}>{paragraph}</p>
              ))}
            </div>
          </div>

          {/* Right Column: Typographic Monogram & Connecting Line Artwork */}
          <div className="lg:col-span-6 about-parallax-figure">
            <figure className="about-reveal bg-[#E8E2D6] border border-[#C9C2B5] border-t-2 border-t-[#85866A] p-4 sm:p-6">
              <AboutMonogram />
              <figcaption className="mt-4 pt-3 border-t border-[#C9C2B5] flex items-center justify-between font-mono text-[11px] uppercase tracking-[0.12em] text-[#794B55]">
                <span>{SITE_CONTENT.about.graphicCaption}</span>
                <span className="text-[#85866A] font-medium" aria-hidden="true">
                  02
                </span>
              </figcaption>
            </figure>
          </div>
        </div>
      </div>
    </section>
  );
};
