import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const ContactOrbital: React.FC = () => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.to('.contact-ring-cw', {
        rotation: 360,
        transformOrigin: '50% 50%',
        duration: 42,
        repeat: -1,
        ease: 'none',
      });

      gsap.to('.contact-ring-ccw', {
        rotation: -360,
        transformOrigin: '50% 50%',
        duration: 58,
        repeat: -1,
        ease: 'none',
      });

      const draws = gsap.utils.toArray<SVGGeometryElement>('.contact-draw');
      draws.forEach((el, idx) => {
        const len = el.getTotalLength ? el.getTotalLength() : 280;
        gsap.set(el, { strokeDasharray: len, strokeDashoffset: len });
        gsap.to(el, {
          strokeDashoffset: 0,
          duration: 1.2,
          delay: idx * 0.1,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: ref.current,
            start: 'top 86%',
            once: true,
          },
        });
      });
    }, ref);

    return () => ctx.revert();
  }, []);

  return (
    <div ref={ref} aria-hidden="true" className="w-44 h-44 sm:w-52 sm:h-52 select-none">
      <svg viewBox="0 0 240 240" fill="none" className="w-full h-full">
        <circle
          cx="120"
          cy="120"
          r="102"
          stroke="#C9C2B5"
          strokeWidth="1"
          strokeDasharray="4 7"
          className="contact-ring-cw"
        />
        <g className="contact-ring-ccw">
          <circle
            cx="120"
            cy="120"
            r="78"
            stroke="#794B55"
            strokeOpacity="0.7"
            strokeWidth="1.25"
            strokeDasharray="130 60 35 60"
          />
          <circle cx="198" cy="120" r="3.5" fill="#B87950" />
        </g>
        <ellipse
          cx="120"
          cy="120"
          rx="56"
          ry="28"
          transform="rotate(-28 120 120)"
          stroke="#34475A"
          strokeOpacity="0.75"
          strokeWidth="1.15"
          className="contact-draw"
        />
        <ellipse
          cx="120"
          cy="120"
          rx="56"
          ry="28"
          transform="rotate(28 120 120)"
          stroke="#85866A"
          strokeOpacity="0.75"
          strokeWidth="1.15"
          className="contact-draw"
        />
        <circle cx="120" cy="120" r="4.5" fill="#171C25" />
      </svg>
    </div>
  );
};
