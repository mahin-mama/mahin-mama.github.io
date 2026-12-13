import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(ScrollTrigger);

export const AboutMonogram: React.FC = () => {
  const wrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let orbitalTween: gsap.core.Tween | null = null;

    const ctx = gsap.context(() => {
      const paths = gsap.utils.toArray<SVGGeometryElement>('.about-svg-draw');
      if (paths.length > 0) {
        paths.forEach((p) => {
          const length = p.getTotalLength ? p.getTotalLength() : 320;
          gsap.set(p, { strokeDasharray: length, strokeDashoffset: length });
        });
        gsap.to(paths, {
          strokeDashoffset: 0,
          duration: 1.15,
          stagger: 0.08,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 82%',
            once: true,
          },
        });
      }

      orbitalTween = gsap.to('.about-orbital', {
        rotation: 360,
        transformOrigin: '50% 50%',
        duration: 50,
        repeat: -1,
        ease: 'none',
        paused: true,
      });
    }, wrapRef);

    const observer = new IntersectionObserver(
      (entries) => {
        if (!orbitalTween) return;
        if (entries[0]?.isIntersecting) {
          orbitalTween.play();
        } else {
          orbitalTween.pause();
        }
      },
      { rootMargin: '80px 0px' }
    );
    observer.observe(el);

    return () => {
      observer.disconnect();
      ctx.revert();
    };
  }, []);

  return (
    <div ref={wrapRef} className="relative w-full aspect-[4/3] bg-[#F2EEE5] border border-[#C9C2B5] overflow-hidden">
      <svg
        viewBox="0 0 560 420"
        fill="none"
        role="img"
        aria-label="Abstract geometric monogram composition representing Md. Ibtisum Mahin"
        className="w-full h-full"
      >
        <defs>
          <pattern id="about-grid" width="40" height="40" patternUnits="userSpaceOnUse">
            <path
              d="M 40 0 L 0 0 0 40"
              fill="none"
              stroke="#C9C2B5"
              strokeWidth="0.6"
              strokeOpacity="0.55"
            />
          </pattern>
        </defs>

        <rect width="560" height="420" fill="url(#about-grid)" />

        {/* Architectural Connecting Lines */}
        <line
          x1="40"
          y1="340"
          x2="520"
          y2="80"
          stroke="#85866A"
          strokeWidth="1"
          strokeOpacity="0.65"
          className="about-svg-draw"
        />
        <line
          x1="40"
          y1="210"
          x2="520"
          y2="210"
          stroke="#34475A"
          strokeWidth="0.8"
          strokeOpacity="0.35"
          className="about-svg-draw"
        />
        <line
          x1="280"
          y1="30"
          x2="280"
          y2="390"
          stroke="#34475A"
          strokeWidth="0.8"
          strokeOpacity="0.35"
          className="about-svg-draw"
        />

        {/* Concentric Construction Circles */}
        <circle
          cx="280"
          cy="210"
          r="144"
          stroke="#C9C2B5"
          strokeWidth="1.2"
          strokeDasharray="5 7"
          className="about-orbital"
        />
        <circle
          cx="280"
          cy="210"
          r="112"
          stroke="#794B55"
          strokeWidth="1.2"
          strokeOpacity="0.7"
          className="about-svg-draw"
        />
        <circle
          cx="188"
          cy="148"
          r="56"
          stroke="#B87950"
          strokeWidth="1.1"
          strokeOpacity="0.65"
          className="about-svg-draw"
        />

        {/* Geometric Editorial Monogram ("M / I / M" Abstract Construction) */}
        <path
          d="M156 300V122L280 238L404 122V300"
          stroke="#171C25"
          strokeWidth="3.2"
          strokeLinecap="square"
          strokeLinejoin="miter"
          className="about-svg-draw"
        />
        {/* Vertical Axis Stem for "I" */}
        <line
          x1="280"
          y1="96"
          x2="280"
          y2="324"
          stroke="#794B55"
          strokeWidth="2.2"
          className="about-svg-draw"
        />

        {/* Corner & Intersection Nodes */}
        <rect x="151" y="117" width="10" height="10" fill="#B87950" />
        <rect x="399" y="117" width="10" height="10" fill="#85866A" />
        <circle cx="280" cy="238" r="5" fill="#171C25" />
        <circle cx="280" cy="96" r="4" fill="#794B55" />

        {/* Swiss Typographic Coordinates */}
        <text
          x="36"
          y="46"
          fill="#34475A"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="10"
          letterSpacing="2.2"
        >
          MONOGRAM · M.I.M.
        </text>
        <text
          x="412"
          y="386"
          fill="#794B55"
          fontFamily="IBM Plex Mono, monospace"
          fontSize="10"
          letterSpacing="2"
        >
          SYSTEMS &amp; FORM
        </text>
      </svg>
    </div>
  );
};
