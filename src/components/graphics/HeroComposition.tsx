import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';

export const HeroComposition: React.FC = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let ambientTl: gsap.core.Timeline | null = null;

    const ctx = gsap.context(() => {
      // SVG line-drawing entrance
      const drawPaths = gsap.utils.toArray<SVGGeometryElement>('.hero-draw');
      drawPaths.forEach((path, index) => {
        const length = path.getTotalLength ? path.getTotalLength() : 420;
        gsap.set(path, { strokeDasharray: length, strokeDashoffset: length });
        gsap.to(path, {
          strokeDashoffset: 0,
          duration: 1.4,
          delay: 0.15 + index * 0.08,
          ease: 'power2.out',
        });
      });

      ambientTl = gsap.timeline();

      // Slow continuous orbital rotation
      ambientTl.to(
        '.hero-orbit-cw',
        {
          rotation: 360,
          transformOrigin: '50% 50%',
          duration: 48,
          repeat: -1,
          ease: 'none',
        },
        0
      );

      ambientTl.to(
        '.hero-orbit-ccw',
        {
          rotation: -360,
          transformOrigin: '50% 50%',
          duration: 64,
          repeat: -1,
          ease: 'none',
        },
        0
      );

      // Subtle floating geometric forms
      ambientTl.to(
        '.hero-float-a',
        {
          y: -10,
          duration: 4.5,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        },
        0
      );

      ambientTl.to(
        '.hero-float-b',
        {
          y: 8,
          x: -6,
          duration: 5.5,
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        },
        0
      );

      // Restrained breathing pulse on geometric particle nodes
      ambientTl.to(
        '.hero-node',
        {
          opacity: 0.35,
          scale: 0.86,
          transformOrigin: '50% 50%',
          duration: 3.2,
          stagger: { each: 0.55, from: 'random' },
          repeat: -1,
          yoyo: true,
          ease: 'sine.inOut',
        },
        0
      );
    }, containerRef);

    const observer = new IntersectionObserver(
      (entries) => {
        if (!ambientTl) return;
        if (entries[0]?.isIntersecting) {
          ambientTl.play();
        } else {
          ambientTl.pause();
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
    <div
      ref={containerRef}
      aria-hidden="true"
      className="relative w-full h-full select-none pointer-events-none overflow-hidden"
    >
      {/* Subtle Swiss Architectural Grid Backdrop */}
      <svg
        viewBox="0 0 1200 760"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
        shapeRendering="geometricPrecision"
        className="w-full h-full"
      >
        <defs>
          <pattern id="hero-swiss-grid" width="80" height="80" patternUnits="userSpaceOnUse">
            <path
              d="M 80 0 L 0 0 0 80"
              fill="none"
              stroke="#34475A"
              strokeWidth="0.7"
              strokeOpacity="0.28"
            />
          </pattern>
          <radialGradient id="hero-navy-glow" cx="68%" cy="42%" r="55%">
            <stop offset="0%" stopColor="#34475A" stopOpacity="0.32" />
            <stop offset="55%" stopColor="#794B55" stopOpacity="0.1" />
            <stop offset="100%" stopColor="#171C25" stopOpacity="0" />
          </radialGradient>
        </defs>

        <rect width="1200" height="760" fill="url(#hero-swiss-grid)" />
        <rect width="1200" height="760" fill="url(#hero-navy-glow)" />

        {/* Architectural Construction Axes */}
        <line
          x1="0"
          y1="520"
          x2="1200"
          y2="240"
          stroke="#C9C2B5"
          strokeOpacity="0.14"
          strokeWidth="0.9"
          className="hero-draw"
        />
        <line
          x1="780"
          y1="0"
          x2="780"
          y2="760"
          stroke="#C9C2B5"
          strokeOpacity="0.12"
          strokeWidth="0.9"
          className="hero-draw"
        />
        <line
          x1="360"
          y1="0"
          x2="1080"
          y2="760"
          stroke="#85866A"
          strokeOpacity="0.18"
          strokeWidth="0.9"
          className="hero-draw"
        />

        {/* Right-Hand Primary Abstract Geometric Sculpture */}
        <g transform="translate(820, 340)">
          <g className="hero-pointer-deep">
            {/* Outer Rotating Dashed Ring */}
            <circle
              cx="0"
              cy="0"
              r="265"
              stroke="#C9C2B5"
              strokeOpacity="0.2"
              strokeWidth="1"
              strokeDasharray="6 10"
              className="hero-orbit-cw"
            />

            {/* Secondary Counter-Rotating Copper Arc Ring */}
            <g className="hero-orbit-ccw">
              <circle
                cx="0"
                cy="0"
                r="210"
                stroke="#B87950"
                strokeOpacity="0.48"
                strokeWidth="1.25"
                strokeDasharray="190 95 45 95"
              />
              <circle cx="210" cy="0" r="4" fill="#B87950" />
              <circle cx="-210" cy="0" r="3" fill="#C9C2B5" fillOpacity="0.65" />
            </g>
          </g>

          <g className="hero-pointer-layer">
            {/* Inner Burgundy Structural Circle */}
            <circle
              cx="0"
              cy="0"
              r="148"
              stroke="#794B55"
              strokeOpacity="0.72"
              strokeWidth="1.4"
              className="hero-draw"
            />

            {/* Abstract Isometric Wireframe Prism */}
            <g className="hero-float-a">
              <polygon
                points="0,-106 92,-53 92,53 0,106 -92,53 -92,-53"
                stroke="#F2EEE5"
                strokeOpacity="0.55"
                strokeWidth="1.2"
                fill="#34475A"
                fillOpacity="0.14"
                className="hero-draw"
              />
              <line
                x1="0"
                y1="-106"
                x2="0"
                y2="106"
                stroke="#B87950"
                strokeOpacity="0.75"
                strokeWidth="1.1"
                className="hero-draw"
              />
              <line
                x1="-92"
                y1="-53"
                x2="92"
                y2="53"
                stroke="#C9C2B5"
                strokeOpacity="0.35"
                strokeWidth="0.9"
                className="hero-draw"
              />
              <line
                x1="92"
                y1="-53"
                x2="-92"
                y2="53"
                stroke="#C9C2B5"
                strokeOpacity="0.35"
                strokeWidth="0.9"
                className="hero-draw"
              />
            </g>

            {/* Floating Offset Geometric Frame */}
            <g className="hero-float-b">
              <rect
                x="-178"
                y="-178"
                width="124"
                height="124"
                stroke="#85866A"
                strokeOpacity="0.55"
                strokeWidth="1.1"
                className="hero-draw"
              />
              <circle cx="-116" cy="-116" r="18" stroke="#B87950" strokeOpacity="0.7" strokeWidth="1" />
            </g>

            {/* Minimalist Geometric Particle Nodes */}
            <circle cx="-240" cy="115" r="2.5" fill="#85866A" fillOpacity="0.85" className="hero-node" />
            <circle cx="170" cy="-185" r="2.5" fill="#B87950" fillOpacity="0.9" className="hero-node" />
            <rect x="148" y="136" width="6" height="6" stroke="#C9C2B5" strokeOpacity="0.7" strokeWidth="1" className="hero-node" />
            <circle cx="-68" cy="232" r="2" fill="#F2EEE5" fillOpacity="0.65" className="hero-node" />
          </g>
        </g>

        {/* Left Counter-Balance Geometric Hairlines */}
        <g transform="translate(150, 210)" opacity="0.65" className="hero-pointer-deep">
          <circle cx="0" cy="0" r="68" stroke="#34475A" strokeWidth="1" className="hero-draw" />
          <line x1="-90" y1="0" x2="90" y2="0" stroke="#794B55" strokeOpacity="0.6" strokeWidth="0.9" />
          <line x1="0" y1="-90" x2="0" y2="90" stroke="#34475A" strokeWidth="0.9" />
        </g>
      </svg>
    </div>
  );
};
