import React, { useEffect, useRef } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import type { InterestAccent } from '../../data/content';

gsap.registerPlugin(ScrollTrigger);

interface InterestGraphicProps {
  variant: InterestAccent;
  label: string;
}

export const InterestGraphic: React.FC<InterestGraphicProps> = React.memo(({ variant, label }) => {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let ambientTl: gsap.core.Timeline | null = null;

    const ctx = gsap.context(() => {
      const draws = gsap.utils.toArray<SVGGeometryElement>('.ig-draw');
      if (draws.length > 0) {
        draws.forEach((node) => {
          const len = node.getTotalLength ? node.getTotalLength() : 280;
          gsap.set(node, { strokeDasharray: len, strokeDashoffset: len });
        });

        gsap.to(draws, {
          strokeDashoffset: 0,
          duration: 1.1,
          stagger: 0.06,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: el,
            start: 'top 86%',
            once: true,
          },
        });
      }

      ambientTl = gsap.timeline({ paused: true });

      if (el.querySelector('.ig-spin-slow')) {
        ambientTl.to(
          '.ig-spin-slow',
          {
            rotation: 360,
            transformOrigin: '50% 50%',
            duration: 36,
            repeat: -1,
            ease: 'none',
          },
          0
        );
      }

      if (el.querySelector('.ig-olive-ring')) {
        ambientTl.to(
          '.ig-olive-ring',
          {
            rotation: -360,
            transformOrigin: '50% 50%',
            duration: 28,
            repeat: -1,
            ease: 'none',
          },
          0
        );
      }

      if (el.querySelector('.ig-node-pulse')) {
        ambientTl.to(
          '.ig-node-pulse',
          {
            opacity: 0.38,
            scale: 0.85,
            transformOrigin: '50% 50%',
            duration: 2.6,
            stagger: 0.45,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          },
          0
        );
      }

      if (el.querySelector('.ig-burgundy-ring')) {
        ambientTl.to(
          '.ig-burgundy-ring',
          {
            scale: 1.12,
            opacity: 0.35,
            transformOrigin: '50% 50%',
            duration: 3.2,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          },
          0
        );
      }

      if (el.querySelector('.ig-steel-core')) {
        ambientTl.to(
          '.ig-steel-core',
          {
            opacity: 0.65,
            duration: 2.4,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          },
          0
        );
      }

      if (el.querySelector('.ig-dial-needle')) {
        ambientTl.to(
          '.ig-dial-needle',
          {
            rotation: 16,
            transformOrigin: '0% 100%',
            duration: 3.8,
            repeat: -1,
            yoyo: true,
            ease: 'sine.inOut',
          },
          0
        );
      }
    }, ref);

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
      ref={ref}
      className="relative w-full aspect-[4/3] overflow-hidden bg-[#171C25] select-none"
    >
      {/* Engineering — Sage Olive (#85866A): Structural Grids, Truss Span & Technical Elevation */}
      {variant === 'olive' && (
        <svg
          viewBox="0 0 480 360"
          fill="none"
          role="img"
          aria-label={label}
          shapeRendering="geometricPrecision"
          className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        >
          <defs>
            <pattern id="eng-grid" width="32" height="32" patternUnits="userSpaceOnUse">
              <path
                d="M 32 0 L 0 0 0 32"
                fill="none"
                stroke="#85866A"
                strokeOpacity="0.22"
                strokeWidth="0.7"
              />
            </pattern>
          </defs>
          <rect width="480" height="360" fill="#181E1A" />
          <rect width="480" height="360" fill="url(#eng-grid)" />

          {/* Horizon & Structural Deck */}
          <line x1="24" y1="244" x2="456" y2="244" stroke="#F2EEE5" strokeWidth="1.8" className="ig-draw" />
          <line x1="24" y1="256" x2="456" y2="256" stroke="#85866A" strokeOpacity="0.7" strokeWidth="1" className="ig-draw" />

          {/* Monumental Pylons */}
          <path d="M148 296V86L164 66L180 86V296" stroke="#B9BB9D" strokeWidth="1.6" className="ig-draw" />
          <path d="M300 296V104L314 86L328 104V296" stroke="#B9BB9D" strokeWidth="1.6" className="ig-draw" />

          {/* Cable-Stayed Tension Array */}
          {[52, 82, 112, 206, 236, 266].map((x) => (
            <line
              key={`l-${x}`}
              x1="164"
              y1="82"
              x2={x}
              y2="244"
              stroke="#85866A"
              strokeOpacity="0.78"
              strokeWidth="0.95"
              className="ig-draw"
            />
          ))}
          {[214, 244, 274, 354, 384, 414].map((x) => (
            <line
              key={`r-${x}`}
              x1="314"
              y1="100"
              x2={x}
              y2="244"
              stroke="#C9C2B5"
              strokeOpacity="0.45"
              strokeWidth="0.85"
              className="ig-draw"
            />
          ))}

          {/* Isometric Structural Arc & Measurement Ticks */}
          <g transform="translate(164, 82)">
            <circle
              cx="0"
              cy="0"
              r="24"
              stroke="#B87950"
              strokeOpacity="0.65"
              strokeWidth="1"
              strokeDasharray="3 4"
              className="ig-olive-ring"
            />
            <circle cx="0" cy="0" r="3" fill="#B9BB9D" className="ig-node-pulse" />
          </g>
          <circle cx="314" cy="100" r="2.5" fill="#B87950" className="ig-node-pulse" />
          <rect x="44" y="42" width="64" height="44" stroke="#85866A" strokeOpacity="0.5" strokeWidth="0.9" />
          <line x1="44" y1="86" x2="108" y2="42" stroke="#85866A" strokeOpacity="0.5" strokeWidth="0.9" />
          <text x="44" y="328" fill="#B9BB9D" fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="2">
            SPAN · ELEVATION 01
          </text>
        </svg>
      )}

      {/* Economics — Muted Burgundy (#794B55): Abstract Curves, Numerical Matrix & Equilibrium */}
      {variant === 'burgundy' && (
        <svg
          viewBox="0 0 480 360"
          fill="none"
          role="img"
          aria-label={label}
          shapeRendering="geometricPrecision"
          className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        >
          <rect width="480" height="360" fill="#1F161B" />

          {/* Coordinate Axes */}
          <line x1="48" y1="48" x2="48" y2="302" stroke="#C9C2B5" strokeOpacity="0.3" strokeWidth="1" />
          <line x1="48" y1="302" x2="436" y2="302" stroke="#C9C2B5" strokeOpacity="0.3" strokeWidth="1" />

          {/* Vertical Bar Matrix */}
          {[76, 112, 148, 184, 220, 256, 292, 328, 364, 400].map((x, idx) => {
            const heights = [62, 94, 78, 134, 116, 168, 142, 198, 176, 214];
            const h = heights[idx];
            return (
              <rect
                key={x}
                x={x}
                y={302 - h}
                width="16"
                height={h}
                stroke="#794B55"
                strokeOpacity="0.65"
                fill="#794B55"
                fillOpacity={idx % 2 === 0 ? 0.18 : 0.08}
                strokeWidth="1"
              />
            );
          })}

          {/* Flowing Macro Curves */}
          <path
            d="M48 258 C120 245, 165 142, 238 158 C306 172, 342 92, 434 74"
            stroke="#F2EEE5"
            strokeWidth="2"
            className="ig-draw"
          />
          <path
            d="M48 278 C135 208, 200 226, 272 138 C332 64, 380 128, 434 96"
            stroke="#B87950"
            strokeWidth="1.4"
            strokeOpacity="0.85"
            className="ig-draw"
          />
          <path
            d="M48 205 C140 198, 220 192, 434 146"
            stroke="#D6A3AE"
            strokeWidth="1"
            strokeDasharray="4 5"
            className="ig-draw"
          />

          {/* Equilibrium Nodes & Typographic Numerals */}
          <circle cx="238" cy="158" r="5" fill="#B87950" className="ig-node-pulse" />
          <g transform="translate(332, 110)">
            <circle cx="0" cy="0" r="18" stroke="#D6A3AE" strokeOpacity="0.6" strokeWidth="1" className="ig-burgundy-ring" />
            <circle cx="0" cy="0" r="4" fill="#F2EEE5" className="ig-node-pulse" />
          </g>

          <text x="64" y="64" fill="#D6A3AE" fontFamily="Cormorant Garamond, serif" fontStyle="italic" fontSize="22">
            ∑ Equilibrium
          </text>
          <text x="310" y="334" fill="#D6A3AE" fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="2">
            FLOW · INDEX 02
          </text>
        </svg>
      )}

      {/* Technology — Steel Blue (#34475A): Circuit Bus, Silicon Lattice & Geometric Particles */}
      {variant === 'steel' && (
        <svg
          viewBox="0 0 480 360"
          fill="none"
          role="img"
          aria-label={label}
          shapeRendering="geometricPrecision"
          className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        >
          <defs>
            <pattern id="tech-dots" width="24" height="24" patternUnits="userSpaceOnUse">
              <circle cx="12" cy="12" r="1" fill="#5B7D9E" fillOpacity="0.4" />
            </pattern>
          </defs>
          <rect width="480" height="360" fill="#16202B" />
          <rect width="480" height="360" fill="url(#tech-dots)" />

          {/* Orthogonal Circuit Traces */}
          <path d="M40 96 H156 L186 126 H294" stroke="#5B7D9E" strokeWidth="1.4" className="ig-draw" />
          <path d="M40 180 H130 L160 210 H320 L350 180 H440" stroke="#F2EEE5" strokeOpacity="0.75" strokeWidth="1.5" className="ig-draw" />
          <path d="M40 264 H190 L220 234 H360" stroke="#B87950" strokeOpacity="0.75" strokeWidth="1.2" className="ig-draw" />
          <path d="M240 36 V132 M240 228 V324" stroke="#A2BFD9" strokeOpacity="0.65" strokeWidth="1.1" className="ig-draw" />

          {/* Central Nested Silicon Architecture Die */}
          <g transform="translate(240, 180)">
            <rect x="-56" y="-56" width="112" height="112" fill="#202D3B" stroke="#A2BFD9" strokeWidth="1.5" />
            <rect x="-36" y="-36" width="72" height="72" stroke="#5B7D9E" strokeWidth="1.1" />
            <rect
              x="-16"
              y="-16"
              width="32"
              height="32"
              fill="#34475A"
              stroke="#F2EEE5"
              strokeWidth="1.2"
              className="ig-steel-core"
            />
            {/* Pin Leads */}
            {[-40, -20, 0, 20, 40].map((offset) => (
              <React.Fragment key={offset}>
                <line x1={offset} y1="-56" x2={offset} y2="-70" stroke="#A2BFD9" strokeWidth="1.1" />
                <line x1={offset} y1="56" x2={offset} y2="70" stroke="#A2BFD9" strokeWidth="1.1" />
                <line x1="-56" y1={offset} x2="-70" y2={offset} stroke="#5B7D9E" strokeWidth="1.1" />
                <line x1="56" y1={offset} x2="70" y2={offset} stroke="#5B7D9E" strokeWidth="1.1" />
              </React.Fragment>
            ))}
          </g>

          {/* Circuit Nodes */}
          <circle cx="156" cy="96" r="3.5" fill="#F2EEE5" className="ig-node-pulse" />
          <circle cx="350" cy="180" r="4" fill="#B87950" className="ig-node-pulse" />
          <circle cx="360" cy="234" r="3.5" fill="#A2BFD9" className="ig-node-pulse" />
          <text x="40" y="330" fill="#A2BFD9" fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="2">
            LOGIC · ARCHITECTURE 03
          </text>
        </svg>
      )}

      {/* Automobiles — Burnished Copper (#B87950): Rotational Mechanics & Aerodynamic Vectors */}
      {variant === 'copper' && (
        <svg
          viewBox="0 0 480 360"
          fill="none"
          role="img"
          aria-label={label}
          shapeRendering="geometricPrecision"
          className="w-full h-full transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        >
          <rect width="480" height="360" fill="#211814" />

          {/* Aerodynamic Flow Lines */}
          <path
            d="M28 242 C96 240, 126 154, 218 140 C292 128, 366 154, 444 196"
            stroke="#F2EEE5"
            strokeWidth="1.8"
            className="ig-draw"
          />
          <path
            d="M28 258 C110 258, 146 184, 232 170 C306 158, 378 182, 444 214"
            stroke="#B87950"
            strokeOpacity="0.85"
            strokeWidth="1.2"
            className="ig-draw"
          />
          <path
            d="M28 274 H448"
            stroke="#C9C2B5"
            strokeOpacity="0.35"
            strokeWidth="1"
            className="ig-draw"
          />

          {/* Twin Rotational Mechanical Assemblies */}
          <g transform="translate(152, 240)">
            <circle cx="0" cy="0" r="44" stroke="#B87950" strokeWidth="1.6" />
            <g className="ig-spin-slow">
              <circle cx="0" cy="0" r="30" stroke="#E0A984" strokeOpacity="0.7" strokeWidth="1" strokeDasharray="8 6" />
              <line x1="-26" y1="0" x2="26" y2="0" stroke="#C9C2B5" strokeOpacity="0.5" strokeWidth="1" />
              <line x1="0" y1="-26" x2="0" y2="26" stroke="#C9C2B5" strokeOpacity="0.5" strokeWidth="1" />
            </g>
            <circle cx="0" cy="0" r="8" fill="#B87950" />
          </g>

          <g transform="translate(344, 240)">
            <circle cx="0" cy="0" r="44" stroke="#B87950" strokeWidth="1.6" />
            <g className="ig-spin-slow">
              <circle cx="0" cy="0" r="30" stroke="#E0A984" strokeOpacity="0.7" strokeWidth="1" strokeDasharray="8 6" />
              <line x1="-26" y1="0" x2="26" y2="0" stroke="#C9C2B5" strokeOpacity="0.5" strokeWidth="1" />
              <line x1="0" y1="-26" x2="0" y2="26" stroke="#C9C2B5" strokeOpacity="0.5" strokeWidth="1" />
            </g>
            <circle cx="0" cy="0" r="8" fill="#F2EEE5" />
          </g>

          {/* Precision Dial Arc Top-Right */}
          <path
            d="M342 96 A 56 56 0 1 1 426 116"
            stroke="#E0A984"
            strokeOpacity="0.55"
            strokeWidth="1.2"
            strokeDasharray="3 5"
          />
          <line x1="384" y1="92" x2="416" y2="64" stroke="#B87950" strokeWidth="1.5" className="ig-dial-needle" />

          <text x="36" y="54" fill="#E0A984" fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="2">
            KINETIC · FORM 04
          </text>
        </svg>
      )}
    </div>
  );
});
