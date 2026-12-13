import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import { SITE_CONTENT, type InterestAccent, type InterestItem } from '../data/content';
import { GSAP_EASE, MOTION_DURATION, MOTION_EASE } from '../data/motion';
import { InterestGraphic } from './graphics/InterestGraphic';

gsap.registerPlugin(ScrollTrigger);

const ACCENT_THEME: Record<
  InterestAccent,
  {
    surface: string;
    topRule: string;
    graphicBorder: string;
    labelText: string;
    buttonStyle: string;
    topicBorder: string;
  }
> = {
  olive: {
    surface:
      'bg-[#232922] border border-[#85866A]/55 hover:border-[#A6A888]',
    topRule: 'bg-[#85866A]',
    graphicBorder: 'border border-[#85866A]/40 border-b-2 border-b-[#85866A]',
    labelText: 'text-[#B9BB9D]',
    buttonStyle:
      'border border-[#85866A]/65 text-[#F2EEE5] hover:bg-[#85866A] hover:text-[#171C25]',
    topicBorder: 'border-[#85866A]/40',
  },
  burgundy: {
    surface:
      'bg-[#291C22] border border-[#794B55]/60 hover:border-[#A66E7A]',
    topRule: 'bg-[#794B55]',
    graphicBorder: 'border border-[#794B55]/45 border-b-2 border-b-[#794B55]',
    labelText: 'text-[#D6A3AE]',
    buttonStyle:
      'border border-[#794B55]/75 text-[#F2EEE5] hover:bg-[#794B55] hover:text-[#F2EEE5]',
    topicBorder: 'border-[#794B55]/45',
  },
  steel: {
    surface:
      'bg-[#202D3B] border border-[#34475A] hover:border-[#6A8BAD]',
    topRule: 'bg-[#5B7D9E]',
    graphicBorder: 'border border-[#5B7D9E]/45 border-b-2 border-b-[#5B7D9E]',
    labelText: 'text-[#A2BFD9]',
    buttonStyle:
      'border border-[#5B7D9E]/75 text-[#F2EEE5] hover:bg-[#34475A] hover:text-[#F2EEE5]',
    topicBorder: 'border-[#5B7D9E]/45',
  },
  copper: {
    surface:
      'bg-[#2B201A] border border-[#B87950]/55 hover:border-[#D4976E]',
    topRule: 'bg-[#B87950]',
    graphicBorder: 'border border-[#B87950]/45 border-b-2 border-b-[#B87950]',
    labelText: 'text-[#E0A984]',
    buttonStyle:
      'border border-[#B87950]/70 text-[#F2EEE5] hover:bg-[#B87950] hover:text-[#171C25]',
    topicBorder: 'border-[#B87950]/40',
  },
};

interface InterestCardProps {
  item: InterestItem;
  className?: string;
}

const InterestCard: React.FC<InterestCardProps> = ({ item, className = '' }) => {
  const [expanded, setExpanded] = useState(false);
  const theme = ACCENT_THEME[item.accent];
  const panelId = `interest-panel-${item.id}`;

  return (
    <article
      className={`interest-card group flex flex-col rounded-[2px] p-5 sm:p-6 lg:p-7 transition-all duration-300 focus-within:border-[#F2EEE5]/50 ${theme.surface} ${className}`}
    >
      {/* Top Accent Bar */}
      <div className="flex items-center justify-between mb-5">
        <div
          className={`h-[3px] transition-all duration-300 ${
            expanded ? 'w-24' : 'w-14 group-hover:w-24'
          } ${theme.topRule}`}
        />
        <span className={`font-mono text-xs tabular-nums ${theme.labelText}`}>
          {item.index}
        </span>
      </div>

      {/* Custom Abstract SVG Graphic Composition */}
      <figure className="flex flex-col">
        <div className={`interest-graphic-wrap overflow-hidden rounded-[2px] ${theme.graphicBorder}`}>
          <InterestGraphic variant={item.accent} label={item.graphicAlt} />
        </div>
        <figcaption className={`mt-2.5 font-mono text-[11px] uppercase tracking-[0.12em] ${theme.labelText}`}>
          {item.graphicCaption}
        </figcaption>
      </figure>

      {/* Editorial Metadata & Heading */}
      <div className="mt-5 pt-4 border-t border-[#C9C2B5]/15 flex flex-col gap-3 flex-1">
        <p className={`font-mono text-[11px] uppercase tracking-[0.12em] ${theme.labelText}`}>
          {item.categoryLabel}
        </p>

        <h3 className="font-serif text-2xl md:text-[1.95rem] leading-[1.15] text-[#F2EEE5]">
          {item.heading}
        </h3>

        <p className="font-sans text-sm md:text-[15px] leading-relaxed text-[#C9C2B5] max-w-[50ch]">
          {item.shortDescription}
        </p>

        {/* Expandable Description & Related Topics */}
        <div className="pt-3 mt-auto">
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            aria-expanded={expanded}
            aria-controls={panelId}
            className={`inline-flex items-center justify-between gap-3 min-h-[44px] px-4 py-2.5 font-mono text-xs uppercase tracking-[0.12em] transition-colors duration-200 touch-manipulation cursor-pointer ${theme.buttonStyle}`}
          >
            <span>
              {expanded
                ? SITE_CONTENT.microcopy.collapseInterest
                : SITE_CONTENT.microcopy.exploreInterest}
            </span>
          </button>

          <AnimatePresence initial={false}>
            {expanded && (
              <motion.div
                id={panelId}
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: MOTION_DURATION.base, ease: MOTION_EASE }}
                className="overflow-hidden"
              >
                <div className={`pt-4 mt-4 border-t space-y-4 ${theme.topicBorder}`}>
                  <div className="space-y-3 font-sans text-sm leading-relaxed text-[#F2EEE5]/90 max-w-[54ch]">
                    {item.longDescription.map((paragraph, i) => (
                      <motion.p
                        key={i}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          duration: MOTION_DURATION.base,
                          delay: 0.06 + i * 0.05,
                          ease: MOTION_EASE,
                        }}
                      >
                        {paragraph}
                      </motion.p>
                    ))}
                  </div>

                  <div className="pt-1">
                    <motion.p
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.28, delay: 0.14 }}
                      className={`font-mono text-[11px] uppercase tracking-[0.12em] mb-2 ${theme.labelText}`}
                    >
                      Related topics
                    </motion.p>
                    <ul className="flex flex-wrap gap-x-2 gap-y-1.5 font-sans text-xs md:text-[13px] leading-relaxed text-[#C9C2B5]">
                      {item.relatedTopics.map((topic, idx) => (
                        <motion.li
                          key={topic}
                          initial={{ opacity: 0, y: 5 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.28,
                            delay: 0.16 + idx * 0.04,
                            ease: MOTION_EASE,
                          }}
                          className="inline-flex items-center gap-2"
                        >
                          <span>{topic}</span>
                          {idx < item.relatedTopics.length - 1 && (
                            <span aria-hidden="true" className="text-[#C9C2B5]/45">
                              ·
                            </span>
                          )}
                        </motion.li>
                      ))}
                    </ul>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </article>
  );
};

export const Interests: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.interests-header', {
        y: 22,
        opacity: 0,
        duration: MOTION_DURATION.reveal,
        ease: GSAP_EASE.reveal,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 82%',
          once: true,
        },
      });

      const cards = gsap.utils.toArray<HTMLElement>('.interest-card');
      cards.forEach((card) => {
        gsap.from(card, {
          y: 26,
          opacity: 0,
          duration: 0.85,
          ease: GSAP_EASE.reveal,
          clearProps: 'transform,opacity',
          scrollTrigger: {
            trigger: card,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const [first, second, third, fourth] = SITE_CONTENT.interests.items;

  return (
    <section
      id="interests"
      ref={sectionRef}
      aria-labelledby="interests-heading"
      className="bg-[#171C25] text-[#F2EEE5] py-20 md:py-28 lg:py-36"
    >
      <div className="editorial-container">
        {/* Section Intro */}
        <div className="interests-header grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end pb-12 md:pb-14 border-b border-[#34475A]">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3 mb-4">
              <span aria-hidden="true" className="w-6 h-[2px] bg-[#B87950]" />
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#E0A984]">
                {SITE_CONTENT.interests.sectionLabel}
              </p>
            </div>
            <h2
              id="interests-heading"
              className="font-serif text-[clamp(2.4rem,4.4vw,3.75rem)] leading-[1.06] tracking-[-0.015em] text-[#F2EEE5]"
            >
              {SITE_CONTENT.interests.heading}
            </h2>
          </div>
          <div className="lg:col-span-5">
            <p className="font-sans text-sm md:text-[15px] leading-relaxed text-[#C9C2B5] max-w-[46ch]">
              {SITE_CONTENT.interests.intro}
            </p>
          </div>
        </div>

        {/* Asymmetric Editorial Grid with Custom SVG Compositions */}
        <div className="mt-12 md:mt-16 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {first && <InterestCard item={first} className="lg:col-span-7" />}
          {second && <InterestCard item={second} className="lg:col-span-5 lg:mt-14" />}
          {third && <InterestCard item={third} className="lg:col-span-5" />}
          {fourth && <InterestCard item={fourth} className="lg:col-span-7 lg:mt-10" />}
        </div>
      </div>
    </section>
  );
};
