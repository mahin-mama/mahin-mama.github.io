import React, { useEffect, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowUpRight, Check, Copy, Mail } from 'lucide-react';
import { SITE_CONTENT, type ContactChannel } from '../data/content';
import { GSAP_EASE, MOTION_DURATION } from '../data/motion';
import { ContactOrbital } from './graphics/ContactOrbital';

gsap.registerPlugin(ScrollTrigger);

const CHANNEL_ACCENT: Record<string, string> = {
  email: 'text-[#794B55]',
  instagram: 'text-[#B87950]',
  discord: 'text-[#34475A]',
};

export const Contact: React.FC = () => {
  const sectionRef = useRef<HTMLElement>(null);
  const copyTimerRef = useRef<number | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [activePlaceholderId, setActivePlaceholderId] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.contact-reveal', {
        y: 20,
        opacity: 0,
        duration: MOTION_DURATION.reveal,
        stagger: 0.08,
        ease: GSAP_EASE.reveal,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 84%',
          once: true,
        },
      });

      if (window.innerWidth >= 1024) {
        gsap.fromTo(
          '.contact-orbital-parallax',
          { y: 14 },
          {
            y: -14,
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

  const handleCopy = async (id: string, value: string) => {
    let succeeded = false;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(value);
        succeeded = true;
      }
    } catch {
      succeeded = false;
    }

    if (!succeeded) {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = value;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        succeeded = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        succeeded = false;
      }
    }

    if (succeeded) {
      setCopiedId(id);
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        copyTimerRef.current = null;
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 2200);
    }
  };

  const handleChannelClick = (channel: ContactChannel) => {
    if (!channel.href) {
      setActivePlaceholderId((prev) => (prev === channel.id ? null : channel.id));
    }
  };

  const primaryEmailChannel = SITE_CONTENT.contact.channels.find(
    (c) => c.actionType === 'email'
  );

  return (
    <section
      id="contact"
      ref={sectionRef}
      aria-labelledby="contact-heading"
      className="bg-[#F2EEE5] text-[#171C25] py-20 md:py-28 lg:py-36"
    >
      <div className="editorial-container">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
          {/* Left Column: Oversized Typography + Animated Orbital Composition */}
          <div className="lg:col-span-6">
            <div className="contact-reveal flex items-center gap-3 mb-4">
              <span aria-hidden="true" className="w-6 h-[2px] bg-[#794B55]" />
              <p className="font-mono text-xs uppercase tracking-[0.14em] text-[#794B55]">
                {SITE_CONTENT.contact.sectionLabel}
              </p>
            </div>
            <h2
              id="contact-heading"
              className="contact-reveal font-serif text-[clamp(2.65rem,5vw,4.35rem)] leading-[1.03] tracking-[-0.018em] text-[#171C25] max-w-[14ch]"
            >
              {SITE_CONTENT.contact.heading}
            </h2>
            <div aria-hidden="true" className="contact-reveal w-20 h-[1.5px] bg-[#B87950] my-6" />

            <div className="contact-reveal flex flex-col sm:flex-row sm:items-center gap-6 sm:gap-8">
              <div className="contact-orbital-parallax">
                <ContactOrbital />
              </div>
              <div className="space-y-6">
                <p className="font-sans text-[15px] md:text-base leading-relaxed text-[#34475A] max-w-[34ch]">
                  {SITE_CONTENT.contact.description}
                </p>

                {primaryEmailChannel && primaryEmailChannel.href ? (
                  <a
                    href={primaryEmailChannel.href}
                    className="inline-flex items-center min-h-[44px] px-5 py-2.5 bg-[#794B55] text-[#F2EEE5] font-mono text-xs uppercase tracking-[0.12em] hover:bg-[#B87950] hover:text-[#171C25] transition-colors duration-300"
                  >
                    {SITE_CONTENT.microcopy.contactCta}
                  </a>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      setActivePlaceholderId((prev) =>
                        prev === 'email' ? null : 'email'
                      )
                    }
                    className="inline-flex items-center min-h-[44px] px-5 py-2.5 bg-[#794B55] text-[#F2EEE5] font-mono text-xs uppercase tracking-[0.12em] hover:bg-[#B87950] hover:text-[#171C25] transition-colors duration-300"
                  >
                    {SITE_CONTENT.microcopy.contactCta}
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Minimal Correspondence Panel */}
          <div className="lg:col-span-6">
            <div className="contact-reveal bg-[#E8E2D6] border border-[#C9C2B5] border-t-2 border-t-[#34475A] p-5 sm:p-8">
              <div role="status" aria-live="polite" className="sr-only">
                {copiedId ? 'Email address copied to clipboard.' : ''}
              </div>

              <ul className="divide-y divide-[#C9C2B5]">
                {SITE_CONTENT.contact.channels.map((item) => {
                  const isEmail = item.actionType === 'email';
                  const isConfigured = Boolean(item.href);
                  const isCopied = copiedId === item.id;
                  const isShowingNote = activePlaceholderId === item.id;
                  const labelColor = CHANNEL_ACCENT[item.id] ?? 'text-[#794B55]';

                  return (
                    <li key={item.id} className="py-5 first:pt-1 last:pb-1 group">
                      <div className="flex items-center justify-between gap-3 sm:gap-4">
                        <div className="min-w-0">
                          <p className={`font-mono text-[11px] uppercase tracking-[0.12em] mb-1 flex items-center gap-2 ${labelColor}`}>
                            <span>{item.label}</span>
                            {!isEmail && isConfigured && (
                              <span className="text-[#34475A]/75 text-[10px] tracking-[0.08em]">
                                · EXTERNAL
                              </span>
                            )}
                          </p>

                          {isConfigured ? (
                            <a
                              href={item.href}
                              target={isEmail ? undefined : '_blank'}
                              rel={isEmail ? undefined : 'noopener noreferrer'}
                              aria-label={
                                isEmail
                                  ? `Send email to ${item.displayValue}`
                                  : `${item.displayValue} (${item.label}, opens in a new tab)`
                              }
                              className="inline-flex items-center gap-2 font-serif text-xl sm:text-2xl md:text-[1.75rem] text-[#171C25] hover:text-[#B87950] transition-colors duration-200 break-all py-0.5"
                            >
                              <span>{item.displayValue}</span>
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleChannelClick(item)}
                              className="text-left font-serif italic text-xl sm:text-2xl md:text-[1.75rem] text-[#171C25]/75 hover:text-[#B87950] transition-colors duration-200"
                            >
                              {item.displayValue}
                            </button>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          {isEmail && isConfigured && (
                            <button
                              type="button"
                              onClick={() => handleCopy(item.id, item.displayValue)}
                              aria-label={
                                isCopied
                                  ? `${item.displayValue} copied to clipboard`
                                  : `Copy email address ${item.displayValue}`
                              }
                              className="inline-flex items-center gap-1.5 min-h-[44px] px-3 border border-[#C9C2B5] bg-[#F2EEE5]/70 font-mono text-xs text-[#171C25] hover:border-[#794B55] hover:text-[#794B55] transition-colors duration-200 touch-manipulation cursor-pointer"
                            >
                              {isCopied ? (
                                <>
                                  <Check size={14} strokeWidth={1.75} className="text-[#4B5335]" aria-hidden="true" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy size={14} strokeWidth={1.5} aria-hidden="true" />
                                  <span className="hidden sm:inline">Copy</span>
                                </>
                              )}
                            </button>
                          )}

                          {isConfigured ? (
                            <a
                              href={item.href}
                              target={isEmail ? undefined : '_blank'}
                              rel={isEmail ? undefined : 'noopener noreferrer'}
                              aria-label={
                                isEmail
                                  ? `Compose email to ${item.displayValue}`
                                  : `Open ${item.label} in a new tab`
                              }
                              className="inline-flex items-center justify-center w-11 h-11 border border-[#C9C2B5] bg-[#F2EEE5]/70 text-[#171C25] hover:border-[#B87950] hover:bg-[#B87950] hover:text-[#171C25] group-hover:border-[#B87950] group-hover:bg-[#B87950] group-hover:text-[#171C25] transition-colors duration-200 touch-manipulation"
                            >
                              {isEmail ? (
                                <Mail size={16} strokeWidth={1.5} aria-hidden="true" />
                              ) : (
                                <ArrowUpRight
                                  size={16}
                                  strokeWidth={1.5}
                                  aria-hidden="true"
                                  className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                                />
                              )}
                            </a>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleChannelClick(item)}
                              aria-label={`Configure ${item.label}`}
                              aria-expanded={isShowingNote}
                              className="inline-flex items-center justify-center w-11 h-11 border border-[#C9C2B5] text-[#34475A] hover:border-[#794B55] hover:text-[#794B55] transition-colors touch-manipulation"
                            >
                              {isEmail ? (
                                <Mail size={16} strokeWidth={1.5} aria-hidden="true" />
                              ) : (
                                <ArrowUpRight size={16} strokeWidth={1.5} aria-hidden="true" />
                              )}
                            </button>
                          )}
                        </div>
                      </div>

                      {!isConfigured && isShowingNote && (
                        <p className="mt-2 font-mono text-xs text-[#794B55]">
                          {item.placeholderNote}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
