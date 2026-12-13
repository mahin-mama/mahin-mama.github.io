export type PavilionLayerId =
  | 'residence'
  | 'courtyard_pool'
  | 'loggia_arches'
  | 'upper_terraces'
  | 'gardens'
  | 'motor_court';

export type MansionCameraPresetId = 'aerial' | 'ground' | 'courtyard' | 'balcony' | 'interior';
export type MansionLightingPresetId = 'afternoon' | 'day' | 'evening';

export type InteriorRoomId =
  | 'foyer'
  | 'living'
  | 'kitchen_dining'
  | 'master_suite'
  | 'upper_gallery';

export interface MansionCameraPreset {
  id: MansionCameraPresetId;
  label: string;
  caption: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface InteriorRoomPreset {
  id: InteriorRoomId;
  label: string;
  floor: string;
  description: string;
  position: [number, number, number];
  target: [number, number, number];
}

export interface MansionZoneSpec {
  id: PavilionLayerId;
  order: string;
  name: string;
  shortLabel: string;
  materialSummary: string;
  description: string;
  architecturalNote: string;
  anchorWorld: [number, number, number];
  cameraView: {
    position: [number, number, number];
    target: [number, number, number];
  };
  accentHex: string;
}

export const MANSION_CAMERA_PRESETS: MansionCameraPreset[] = [
  {
    id: 'aerial',
    label: 'Aerial',
    caption: 'Elevated three-quarter view across the villa, courtyard pool, gardens, and motor court',
    position: [29.5, 19.5, 31.0],
    target: [0.0, 2.2, 1.5],
  },
  {
    id: 'ground',
    label: 'Ground Level',
    caption: 'Eye-level garden approach showcasing limestone arches, glass walls, and roof overhangs',
    position: [-19.5, 2.15, 22.5],
    target: [0.5, 3.2, -1.5],
  },
  {
    id: 'courtyard',
    label: 'Courtyard & Pool',
    caption: 'Poolside terrace looking toward the double-height living pavilion and Moroccan arcade',
    position: [6.8, 2.05, 12.8],
    target: [-2.2, 2.5, -3.5],
  },
  {
    id: 'balcony',
    label: 'Upper Terrace',
    caption: 'Recessed upper-storey gallery framing the courtyard water axis and olive grove',
    position: [-12.2, 6.2, -3.8],
    target: [3.2, 1.4, 7.5],
  },
  {
    id: 'interior',
    label: 'Interior',
    caption: 'Inside the double-height foyer and living pavilion looking across the staircase and courtyard pool',
    position: [-1.4, 2.1, -10.1],
    target: [2.2, 1.65, -2.5],
  },
];

export const INTERIOR_ROOM_PRESETS: InteriorRoomPreset[] = [
  {
    id: 'foyer',
    label: 'Foyer & Stairs',
    floor: 'GROUND · DOUBLE HEIGHT',
    description: 'Double-height travertine entrance atrium with floating cedar staircase and brass pendant.',
    position: [1.6, 2.15, -10.3],
    target: [-4.8, 2.35, -8.5],
  },
  {
    id: 'living',
    label: 'Living Salon',
    floor: 'GROUND · COURTYARD AXIS',
    description: 'Minimalist lounge seating and travertine hearth opening directly onto the pool deck.',
    position: [-1.2, 1.85, -8.8],
    target: [3.6, 1.4, -3.8],
  },
  {
    id: 'kitchen_dining',
    label: 'Kitchen & Dining',
    floor: 'WEST WING',
    description: 'Waterfall stone island kitchen flowing into the formal dining room overlooking the loggia arches.',
    position: [-10.4, 1.95, -9.8],
    target: [-13.4, 1.5, 1.2],
  },
  {
    id: 'master_suite',
    label: 'Master Suite & Bath',
    floor: 'UPPER WEST WING',
    description: 'Upper master bedroom opening onto the recessed balcony, paired with an oval-tub stone spa bath.',
    position: [-13.4, 5.65, -3.2],
    target: [-12.2, 5.15, 4.8],
  },
  {
    id: 'upper_gallery',
    label: 'Upper Gallery',
    floor: 'FIRST FLOOR',
    description: 'Mezzanine bridge overlooking the entrance foyer and leading to the upper courtyard terrace.',
    position: [4.2, 5.65, -9.8],
    target: [-3.8, 5.05, -7.8],
  },
];

export const MANSION_ZONES: MansionZoneSpec[] = [
  {
    id: 'residence',
    order: '01',
    name: 'Main Residence & Interior',
    shortLabel: 'MAIN VILLA',
    materialSummary: 'Smooth white lime plaster · Honed limestone · European oak & glass',
    description:
      'A two-storey Mediterranean-modern villa with a double-height entrance foyer, floating cedar staircase, salon living room, waterfall-island kitchen, formal dining wing, and upper en-suite bedrooms.',
    architecturalNote: 'Select Interior view or Explode to examine internal rooms and structural layering.',
    anchorWorld: [0.0, 5.8, -6.5],
    cameraView: {
      position: [14.5, 4.6, 15.0],
      target: [0.0, 2.8, -5.5],
    },
    accentHex: '#F2EEE5',
  },
  {
    id: 'courtyard_pool',
    order: '02',
    name: 'Courtyard Swimming Pool',
    shortLabel: 'POOL & DECK',
    materialSummary: 'Mineral-teal tiled basin · Honed travertine coping · Underwater LEDs',
    description:
      'A 12.6-metre architectural swimming pool set into a honed travertine courtyard deck, complete with a shallow Baja tanning ledge, cantilevered water weir, sun loungers, and illuminated fire lounge.',
    architecturalNote: 'Click the pool in 3D or toggle Water to animate surface reflections.',
    anchorWorld: [0.0, 1.35, 4.8],
    cameraView: {
      position: [6.8, 2.05, 12.8],
      target: [-1.2, 1.2, 2.2],
    },
    accentHex: '#34475A',
  },
  {
    id: 'loggia_arches',
    order: '03',
    name: 'Arched Loggia & Mashrabiya',
    shortLabel: 'LOGGIA ARCHES',
    materialSummary: 'Carved limestone arches · Moroccan geometric screens · Cedar pergola',
    description:
      'Pointed Moroccan-inspired limestone arcade arches shelter the west dining terrace and east garden lounge, paired with dark bronze geometric mashrabiya privacy screens and warm architectural sconces.',
    architecturalNote: 'Restrained Moroccan geometry integrated into clean contemporary massing.',
    anchorWorld: [-10.8, 2.8, 2.2],
    cameraView: {
      position: [4.5, 2.1, 8.8],
      target: [-11.5, 2.2, 1.5],
    },
    accentHex: '#B87950',
  },
  {
    id: 'upper_terraces',
    order: '04',
    name: 'Recessed Balconies & Roofs',
    shortLabel: 'UPPER BALCONY',
    materialSummary: 'Cantilevered plaster overhangs · Cedar soffit coves · Glass balustrades',
    description:
      'Deeply recessed upper-level bedroom terraces shielded beneath cantilevered roof slabs with warm cedar soffits and linear evening cove lighting overlooking the pool courtyard.',
    architecturalNote: 'Deep overhangs provide passive solar shading and crisp architectural shadow lines.',
    anchorWorld: [-11.5, 6.2, 4.5],
    cameraView: {
      position: [9.5, 7.8, 16.5],
      target: [-8.5, 4.8, 2.5],
    },
    accentHex: '#C9C2B5',
  },
  {
    id: 'gardens',
    order: '05',
    name: 'Mediterranean Gardens & Paths',
    shortLabel: 'GARDENS',
    materialSummary: 'Olive trees · Italian cypress · Garden uplights · Stepping-stone paths',
    description:
      'Maintained lawn parterres, gnarled olive groves, tall cypress sentinels, and flowering bougainvillea beds linked by limestone stepping-stone walkways and warm landscape bollard lighting.',
    architecturalNote: 'Instanced multi-tier vegetation with distance LOD and balanced evening uplighting.',
    anchorWorld: [14.2, 2.4, 13.5],
    cameraView: {
      position: [-19.5, 2.15, 22.5],
      target: [2.0, 2.2, 6.5],
    },
    accentHex: '#85866A',
  },
  {
    id: 'motor_court',
    order: '06',
    name: 'Arrival Court & Porte-Cochère',
    shortLabel: 'ARRIVAL COURT',
    materialSummary: 'Limestone pavers · Illuminated canopy · Twin reflecting basins',
    description:
      'A sweeping illuminated estate driveway entering a walled limestone motor court, anchored by a cantilevered cedar porte-cochère canopy and tranquil reflecting water basins.',
    architecturalNote: 'Pathway bollards and architectural soffit lighting guide the evening arrival sequence.',
    anchorWorld: [0.0, 2.6, -18.5],
    cameraView: {
      position: [-15.5, 4.8, -28.5],
      target: [0.0, 2.4, -12.5],
    },
    accentHex: '#794B55',
  },
];

export const PAVILION_COPY = {
  kicker: 'PRIVATE ESTATE VISUALISATION · MEDITERRANEAN MODERNISM',
  title: 'Villa Al-Andalus — Contemporary Courtyard Residence',
  subtitle:
    'Explore the exterior architecture, step inside the double-height foyer and furnished living spaces, switch between Afternoon, Day, and Evening lighting, or trigger the exploded structural view.',
  instruction:
    'Drag to orbit · Scroll to zoom · Right-drag or WASD to roam · Explore Interior or Explode View below',
  instructionTouch:
    'Drag to orbit · Pinch to zoom · Switch viewpoints, lighting, Interior, or Explode View below',
  modelBadge: 'CONTEMPORARY MEDITERRANEAN VILLA · ARCHITECTURAL VISUALISATION',
  controls: {
    reset: 'RESET VIEW',
    hideHud: 'Hide controls',
    showHud: 'Show controls',
  },
  fallbackTitle: 'Villa Courtyard Architectural Plan',
  fallbackNote:
    'Interactive 3D view requires WebGL. Displaying the static courtyard architectural plan.',
} as const;
