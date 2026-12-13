import React from 'react';
import { MANSION_ZONES, PAVILION_COPY, type PavilionLayerId } from '../../data/pavilion';

interface PavilionFallbackProps {
  reason?: 'loading' | 'unavailable';
  selectedLayerId?: PavilionLayerId | null;
  onSelectLayer?: (id: PavilionLayerId) => void;
}

export const PavilionFallback: React.FC<PavilionFallbackProps> = ({
  reason = 'loading',
  selectedLayerId = null,
  onSelectLayer,
}) => {
  return (
    <div className="relative w-full h-full min-h-[460px] md:min-h-[560px] bg-[#171C25] flex flex-col items-center justify-center p-6 sm:p-10 select-none overflow-hidden">
      <svg
        viewBox="0 0 840 520"
        fill="none"
        role="img"
        aria-label="Courtyard architectural site plan of Villa Al-Andalus showing the U-shaped two-storey residence, central swimming pool, arched loggias, arrival motor court, and Mediterranean gardens"
        shapeRendering="geometricPrecision"
        className="w-full max-w-[760px] h-auto"
      >
        <defs>
          <pattern id="villa-plan-grid" width="36" height="36" patternUnits="userSpaceOnUse">
            <path
              d="M 36 0 L 0 0 0 36"
              fill="none"
              stroke="#34475A"
              strokeOpacity="0.28"
              strokeWidth="0.7"
            />
          </pattern>
        </defs>

        <rect width="840" height="520" fill="url(#villa-plan-grid)" />

        {/* 05. Estate Perimeter Walls & Mediterranean Gardens */}
        <g
          onClick={() => onSelectLayer?.('gardens')}
          className={onSelectLayer ? 'cursor-pointer' : undefined}
        >
          <rect
            x="90"
            y="48"
            width="470"
            height="424"
            fill="#85866A"
            fillOpacity="0.1"
            stroke={selectedLayerId === 'gardens' ? '#B87950' : '#85866A'}
            strokeWidth="1.2"
          />
          {/* Olive Tree & Cypress Canopy Plan Circles */}
          {[
            [135, 165, 18],
            [135, 315, 20],
            [510, 170, 18],
            [510, 325, 20],
            [215, 420, 19],
            [435, 420, 19],
          ].map(([cx, cy, r], i) => (
            <circle
              key={i}
              cx={cx}
              cy={cy}
              r={r}
              fill="#85866A"
              fillOpacity="0.24"
              stroke="#85866A"
              strokeOpacity="0.65"
              strokeWidth="1"
            />
          ))}
        </g>

        {/* 06. North Arrival Motor Court & Porte-Cochère */}
        <g
          onClick={() => onSelectLayer?.('motor_court')}
          className={onSelectLayer ? 'cursor-pointer' : undefined}
        >
          <path
            d="M 245 140 L 245 78 Q 275 56 290 48 L 360 48 Q 375 56 405 78 L 405 140 Z"
            fill="#34475A"
            fillOpacity="0.25"
            stroke={selectedLayerId === 'motor_court' ? '#B87950' : '#794B55'}
            strokeWidth="1.2"
          />
          <rect
            x="275"
            y="112"
            width="100"
            height="32"
            fill="#232B38"
            stroke="#C9C2B5"
            strokeWidth="1"
          />
        </g>

        {/* 01 & 04. U-Shaped Two-Storey Main Residence & Overhanging Roofs */}
        <g
          onClick={() => onSelectLayer?.('residence')}
          className={onSelectLayer ? 'cursor-pointer' : undefined}
        >
          <path
            d="M 185 144 L 465 144 L 465 342 L 408 342 L 408 212 L 242 212 L 242 352 L 185 352 Z"
            fill="#F2EEE5"
            fillOpacity="0.14"
            stroke={selectedLayerId === 'residence' ? '#B87950' : '#F2EEE5'}
            strokeWidth="1.6"
          />
        </g>

        {/* 03. Arched Loggia Walkways */}
        <g
          onClick={() => onSelectLayer?.('loggia_arches')}
          className={onSelectLayer ? 'cursor-pointer' : undefined}
        >
          <rect
            x="242"
            y="212"
            width="16"
            height="136"
            fill="#B87950"
            fillOpacity="0.22"
            stroke={selectedLayerId === 'loggia_arches' ? '#F2EEE5' : '#B87950'}
            strokeWidth="1"
          />
          <rect
            x="392"
            y="212"
            width="16"
            height="126"
            fill="#B87950"
            fillOpacity="0.22"
            stroke={selectedLayerId === 'loggia_arches' ? '#F2EEE5' : '#B87950'}
            strokeWidth="1"
          />
        </g>

        {/* 02. Central Courtyard Travertine Deck & Swimming Pool */}
        <g
          onClick={() => onSelectLayer?.('courtyard_pool')}
          className={onSelectLayer ? 'cursor-pointer' : undefined}
        >
          <rect
            x="266"
            y="222"
            width="118"
            height="148"
            fill="#C9C2B5"
            fillOpacity="0.08"
            stroke="#C9C2B5"
            strokeOpacity="0.35"
            strokeWidth="0.9"
          />
          <rect
            x="294"
            y="240"
            width="62"
            height="112"
            fill="#2B6774"
            fillOpacity="0.72"
            stroke={selectedLayerId === 'courtyard_pool' ? '#F2EEE5' : '#C9C2B5'}
            strokeWidth="1.4"
          />
          {/* Baja Shelf */}
          <line x1="294" y1="262" x2="356" y2="262" stroke="#F2EEE5" strokeOpacity="0.45" strokeWidth="1" />
        </g>

        {/* Right Margin Estate Index */}
        {MANSION_ZONES.map((zone, index) => (
          <g key={zone.id} transform={`translate(596, ${102 + index * 56})`}>
            <line x1="-22" y1="-4" x2="-6" y2="-4" stroke="#85866A" strokeOpacity="0.6" strokeWidth="0.9" />
            <text fill="#B87950" fontFamily="IBM Plex Mono, monospace" fontSize="10" letterSpacing="1.5">
              {zone.order} · {zone.shortLabel}
            </text>
          </g>
        ))}
      </svg>

      <div className="mt-4 text-center max-w-md">
        <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#C9C2B5]/80">
          {reason === 'loading'
            ? 'Loading Villa Al-Andalus 3D architectural environment...'
            : PAVILION_COPY.fallbackNote}
        </p>
      </div>
    </div>
  );
};
