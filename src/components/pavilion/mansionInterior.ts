import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PavilionTextureSet } from './pavilionTextures';

export interface MansionInteriorBuildResult {
  lowerInteriorGroup: THREE.Group;
  upperInteriorGroup: THREE.Group;
  staircaseGroup: THREE.Group;
  interiorLampGlowMat: THREE.MeshStandardMaterial;
  disposables: {
    geometries: THREE.BufferGeometry[];
    materials: THREE.Material[];
  };
}

function normalizeForMerge(geo: THREE.BufferGeometry): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  if (!g.getAttribute('normal')) {
    g.computeVertexNormals();
  }
  const posCount = g.getAttribute('position').count;
  if (!g.getAttribute('uv')) {
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(posCount * 2), 2));
  }
  for (const key of Object.keys(g.attributes)) {
    if (key !== 'position' && key !== 'normal' && key !== 'uv') {
      g.deleteAttribute(key);
    }
  }
  return g;
}

function mergeSafe(parts: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const normalized = parts.map(normalizeForMerge);
  const merged = mergeGeometries(normalized, false);
  normalized.forEach((p) => p.dispose());
  if (!merged) {
    return new THREE.BoxGeometry(0.1, 0.1, 0.1);
  }
  return merged;
}

function makeBox(w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) {
  const b = new THREE.BoxGeometry(w, h, d);
  if (ry !== 0) b.rotateY(ry);
  b.translate(x, y, z);
  return b;
}

function makeCyl(
  rTop: number,
  rBot: number,
  h: number,
  segs: number,
  x: number,
  y: number,
  z: number
) {
  const c = new THREE.CylinderGeometry(rTop, rBot, h, segs);
  c.translate(x, y, z);
  return c;
}

/**
 * Adds a framed architectural interior doorway (bronze jambs/head + ajar walnut leaf + brass handle)
 * positioned cleanly in a partition opening without obstructing room walkthroughs.
 */
function addFramedInteriorDoor(
  bronzeParts: THREE.BufferGeometry[],
  walnutParts: THREE.BufferGeometry[],
  brassParts: THREE.BufferGeometry[],
  x: number,
  yBase: number,
  z: number,
  width: number,
  height: number,
  openAngle: number,
  axis: 'x' | 'z'
) {
  const frameDepth = 0.22;
  const frameThick = 0.06;
  if (axis === 'x') {
    // Wall runs along X, doorway width along X
    bronzeParts.push(makeBox(frameThick, height, frameDepth, x - width / 2, yBase + height / 2, z));
    bronzeParts.push(makeBox(frameThick, height, frameDepth, x + width / 2, yBase + height / 2, z));
    bronzeParts.push(
      makeBox(width + frameThick, frameThick, frameDepth, x, yBase + height + frameThick / 2, z)
    );
    // Open ajar walnut door leaf pivoted at hinge side
    const leafW = width - frameThick;
    const leafGeo = makeBox(leafW, height - 0.03, 0.045, leafW / 2, yBase + height / 2, 0);
    leafGeo.rotateY(openAngle);
    leafGeo.translate(x - width / 2 + frameThick / 2, 0, z);
    walnutParts.push(leafGeo);
    const handleGeo = makeBox(0.14, 0.03, 0.09, leafW - 0.14, yBase + 1.02, 0);
    handleGeo.rotateY(openAngle);
    handleGeo.translate(x - width / 2 + frameThick / 2, 0, z);
    brassParts.push(handleGeo);
  } else {
    // Wall runs along Z, doorway width along Z
    bronzeParts.push(makeBox(frameDepth, height, frameThick, x, yBase + height / 2, z - width / 2));
    bronzeParts.push(makeBox(frameDepth, height, frameThick, x, yBase + height / 2, z + width / 2));
    bronzeParts.push(
      makeBox(frameDepth, frameThick, width + frameThick, x, yBase + height + frameThick / 2, z)
    );
    const leafW = width - frameThick;
    const leafGeo = makeBox(0.045, height - 0.03, leafW, 0, yBase + height / 2, leafW / 2);
    leafGeo.rotateY(openAngle);
    leafGeo.translate(x, 0, z - width / 2 + frameThick / 2);
    walnutParts.push(leafGeo);
    const handleGeo = makeBox(0.09, 0.03, 0.14, 0, yBase + 1.02, leafW - 0.14);
    handleGeo.rotateY(openAngle);
    handleGeo.translate(x, 0, z - width / 2 + frameThick / 2);
    brassParts.push(handleGeo);
  }
}

export interface InteriorSharedMats {
  plasterMat: THREE.Material;
  travertineMat: THREE.Material;
  featureStoneMat: THREE.Material;
  cedarMat: THREE.Material;
  walnutMat: THREE.Material;
  bronzeMat: THREE.Material;
  glassMat: THREE.Material;
  fireEmberMat: THREE.Material;
}

/**
 * Constructs physically integrated, richly detailed interior rooms across both storeys:
 * - Ground: Double-height Entrance Hall, Floating Walnut Staircase, Open-Plan Living Salon,
 *   Modern Kitchen, 10-Seat Formal Dining Room, Library & Study, Guest Bedroom & Baths
 * - Upper: Gallery Mezzanine, Master Suite, Master Spa Bath, Upper Guest Suite & En-suite
 */
export function buildMansionInterior(
  textures: PavilionTextureSet,
  shared: InteriorSharedMats
): MansionInteriorBuildResult {
  const lowerInteriorGroup = new THREE.Group();
  lowerInteriorGroup.name = 'interior-ground-rooms';

  const upperInteriorGroup = new THREE.Group();
  upperInteriorGroup.name = 'interior-upper-rooms';

  const staircaseGroup = new THREE.Group();
  staircaseGroup.name = 'interior-staircase';

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // Dedicated Interior PBR Materials
  const oakFloorMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.oakFloorMap,
      roughness: 0.46,
      metalness: 0.04,
    })
  );

  const darkMarbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.darkMarbleMap,
      roughness: 0.22,
      metalness: 0.08,
    })
  );

  const rugMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.rugWeaveMap,
      roughness: 0.94,
      metalness: 0.0,
    })
  );

  const boucleMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#EAE3D6',
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const ceramicWhiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F5F2EC',
      roughness: 0.18,
      metalness: 0.05,
    })
  );

  const terracottaAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#915447',
      roughness: 0.85,
      metalness: 0.02,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#B88A52',
      roughness: 0.28,
      metalness: 0.85,
    })
  );

  const interiorLampGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF4DF',
      emissive: new THREE.Color('#FFBE6B'),
      emissiveIntensity: 0.28,
      roughness: 0.3,
    })
  );

  const addMerged = (
    parent: THREE.Object3D,
    parts: THREE.BufferGeometry[],
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ) => {
    if (parts.length === 0) return;
    const geo = trackGeo(mergeSafe(parts));
    parts.forEach((p) => p.dispose());
    const mesh = new THREE.Mesh(geo, mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
  };

  // ============================================================================
  // 1. GROUND FLOOR INTERIOR FLOORS, RUGS, CEILINGS & PARTITIONS
  // ============================================================================
  addMerged(
    lowerInteriorGroup,
    [
      makeBox(14.0, 0.04, 5.7, 0.0, 0.07, -8.35), // Living Salon + Kitchen + Stairs oak floor
      makeBox(2.8, 0.04, 9.6, -13.6, 0.07, -0.4), // West Formal Dining oak floor
      makeBox(7.2, 0.04, 5.7, 11.2, 0.07, -8.35), // North-East Guest Bedroom oak floor
      makeBox(2.8, 0.04, 7.8, 13.6, 0.07, -0.8), // East Library / Study oak floor
    ],
    oakFloorMat,
    false,
    true
  );

  addMerged(
    lowerInteriorGroup,
    [
      makeBox(6.4, 0.05, 3.6, 0.0, 0.076, -9.55), // Grand Entrance Hall travertine stone floor
      makeBox(2.8, 0.04, 4.4, -13.6, 0.07, 6.8), // West Ground Bathroom travertine floor
      makeBox(2.8, 0.04, 4.4, 13.6, 0.07, 5.6), // East Ground En-Suite travertine floor
    ],
    shared.travertineMat,
    false,
    true
  );

  // Woven Area Rugs (Living Salon, Formal Dining, Library, Guest Bedroom)
  addMerged(
    lowerInteriorGroup,
    [
      makeBox(6.6, 0.025, 3.2, 1.5, 0.1, -7.2), // Living Salon rug
      makeBox(2.3, 0.025, 5.1, -13.5, 0.1, -0.4), // Formal Dining rug
      makeBox(2.1, 0.025, 4.4, 13.5, 0.1, -0.4), // Library & Study rug
      makeBox(3.8, 0.025, 3.4, 11.4, 0.1, -8.3), // North-East Guest Bedroom rug
    ],
    rugMat,
    false,
    true
  );

  // Interior Partition Walls with Framed Doorways (Camera walkthroughs preserved)
  addMerged(
    lowerInteriorGroup,
    [
      // Partition between Kitchen & Dining / Living (Leaves wide 3.2m open flow)
      makeBox(0.2, 3.58, 2.2, -7.2, 1.87, -10.2),
      makeBox(0.2, 3.58, 1.8, -7.2, 1.87, -6.3),
      // West Dining / Guest Bath partition (framed doorway at x: -13.0..-12.2)
      makeBox(1.85, 3.58, 0.18, -14.1, 1.87, 4.5),
      makeBox(0.95, 1.15, 0.18, -12.6, 3.08, 4.5), // Door lintel above bath door
      // Living Salon / North-East Guest Bedroom partition (doorway gap at z: -7.8..-6.2)
      makeBox(0.2, 3.58, 2.6, 7.2, 1.87, -10.0),
      // East Study / En-Suite Bath partition (framed doorway at x: +12.2..+13.0)
      makeBox(1.85, 3.58, 0.18, 14.1, 1.87, 3.4),
      makeBox(0.95, 1.15, 0.18, 12.6, 3.08, 3.4), // Door lintel above en-suite door
    ],
    shared.plasterMat
  );

  // ============================================================================
  // 2. ENTRANCE HALL, LIVING SALON, KITCHEN, DINING & LIBRARY/STUDY
  // ============================================================================
  const lowerWalnut: THREE.BufferGeometry[] = [];
  const lowerFeatureStone: THREE.BufferGeometry[] = [];
  const lowerBronze: THREE.BufferGeometry[] = [];
  const lowerMarble: THREE.BufferGeometry[] = [];
  const lowerBoucle: THREE.BufferGeometry[] = [];
  const lowerTravertine: THREE.BufferGeometry[] = [];
  const lowerBrass: THREE.BufferGeometry[] = [];
  const lowerCeramic: THREE.BufferGeometry[] = [];
  const lowerTerracotta: THREE.BufferGeometry[] = [];
  const lowerLamps: THREE.BufferGeometry[] = [];
  const lowerGlass: THREE.BufferGeometry[] = [];

  // -- A. Double-Height Entrance Hall (X: -2.8..+6.4, Z: -11.1..-7.8) --
  // Travertine border medallion & brushed brass geometry
  lowerBronze.push(makeBox(6.4, 0.015, 0.08, 0.0, 0.105, -11.3));
  lowerBronze.push(makeBox(6.4, 0.015, 0.08, 0.0, 0.105, -7.85));
  lowerBrass.push(makeBox(2.9, 0.016, 0.08, 0, 0.107, -9.6));
  lowerBrass.push(makeBox(0.08, 0.016, 2.9, 0, 0.107, -9.6));
  lowerTravertine.push(makeCyl(0.58, 0.52, 0.88, 16, 0, 0.52, -9.6)); // Foyer plinth table
  lowerTerracotta.push(makeCyl(0.18, 0.24, 0.42, 12, 0, 1.16, -9.6)); // Moroccan sculptural urn

  // Double-height feature stone wall & fluted walnut slats along East Foyer wall (y: 0.1..7.3)
  lowerFeatureStone.push(makeBox(0.24, 7.25, 2.5, 6.22, 3.72, -9.75));
  for (let i = 0; i < 6; i++) {
    lowerWalnut.push(makeBox(0.08, 7.25, 0.12, 6.08, 3.72, -10.8 + i * 0.42));
  }
  // Foyer console table + warm sconce pair
  lowerWalnut.push(makeBox(0.46, 0.82, 1.85, 5.75, 0.49, -9.75));
  lowerLamps.push(makeCyl(0.08, 0.1, 0.34, 10, 5.78, 1.08, -10.35));
  lowerLamps.push(makeCyl(0.08, 0.1, 0.34, 10, 5.78, 1.08, -9.15));

  // Multi-Tier Double-Height Atrium Chandelier (y = 4.25..7.38)
  lowerBrass.push(makeCyl(0.028, 0.028, 3.05, 8, 0, 5.88, -9.6));
  lowerBrass.push(makeCyl(0.95, 0.95, 0.06, 20, 0, 4.48, -9.6));
  lowerLamps.push(makeCyl(0.86, 0.86, 0.14, 20, 0, 4.45, -9.6)); // Lower glowing alabaster ring
  lowerBrass.push(makeCyl(0.62, 0.62, 0.05, 18, 0, 5.15, -9.6));
  lowerLamps.push(makeCyl(0.54, 0.54, 0.11, 18, 0, 5.12, -9.6)); // Upper glowing ring

  // -- B. Open-Plan Living Salon (X: -2.4..+6.4, Z: -8.5..-5.8) --
  // Coffered walnut ceiling inlay above salon + warm perimeter cove glow (y = 3.63)
  lowerWalnut.push(makeBox(8.6, 0.07, 2.9, 2.0, 3.63, -7.1));
  lowerLamps.push(makeBox(8.2, 0.03, 0.08, 2.0, 3.58, -8.45));
  lowerLamps.push(makeBox(8.2, 0.03, 0.08, 2.0, 3.58, -5.75));

  // L-shaped contemporary sectional sofa
  lowerWalnut.push(makeBox(4.0, 0.14, 1.05, 0.8, 0.16, -8.15));
  lowerWalnut.push(makeBox(1.05, 0.14, 2.2, -0.7, 0.16, -6.9));
  lowerBoucle.push(makeBox(3.9, 0.26, 1.0, 0.8, 0.36, -8.12));
  lowerBoucle.push(makeBox(3.9, 0.48, 0.24, 0.8, 0.65, -8.5));
  lowerBoucle.push(makeBox(1.0, 0.26, 2.1, -0.7, 0.36, -6.85));
  lowerBoucle.push(makeBox(0.24, 0.48, 2.9, -1.12, 0.65, -7.25));
  lowerTerracotta.push(makeBox(0.42, 0.34, 0.16, 0.1, 0.64, -8.32));
  lowerTerracotta.push(makeBox(0.42, 0.34, 0.16, 1.8, 0.64, -8.32));
  lowerTerracotta.push(makeBox(0.42, 0.34, 0.16, -0.7, 0.64, -7.5));

  // Sculptural Travertine & Dark Marble Coffee Table + art book & ceramic vessel
  lowerMarble.push(makeCyl(0.72, 0.72, 0.07, 16, 1.25, 0.42, -6.75));
  lowerTravertine.push(makeCyl(0.32, 0.36, 0.34, 12, 1.25, 0.24, -6.75));
  lowerCeramic.push(makeCyl(0.11, 0.14, 0.18, 10, 1.02, 0.55, -6.65));
  lowerTerracotta.push(makeBox(0.32, 0.06, 0.24, 1.48, 0.49, -6.88));
  // Pair of swivel boucle armchairs
  lowerBoucle.push(makeCyl(0.44, 0.44, 0.35, 14, 3.65, 0.3, -6.55));
  lowerBoucle.push(makeCyl(0.46, 0.46, 0.45, 14, 3.85, 0.56, -6.55));
  lowerBoucle.push(makeCyl(0.44, 0.44, 0.35, 14, 3.65, 0.3, -8.05));
  lowerBoucle.push(makeCyl(0.46, 0.46, 0.45, 14, 3.85, 0.56, -8.05));

  // Full-Height Feature Stone Fireplace Breast, Dark Marble Mantel & Walnut Shelving Niches
  lowerTravertine.push(makeBox(0.88, 0.44, 3.2, 6.45, 0.3, -7.2));
  lowerFeatureStone.push(makeBox(0.68, 3.16, 1.95, 6.55, 2.08, -7.2));
  lowerMarble.push(makeBox(0.72, 0.14, 2.05, 6.52, 0.92, -7.2));
  // Walnut side shelving alcoves flanking fireplace with warm niche strips
  for (let sy = 1.05; sy <= 2.85; sy += 0.6) {
    lowerWalnut.push(makeBox(0.36, 0.05, 0.72, 6.62, sy, -8.58));
    lowerWalnut.push(makeBox(0.36, 0.05, 0.72, 6.62, sy, -5.82));
  }
  lowerLamps.push(makeBox(0.05, 2.1, 0.06, 6.76, 2.05, -8.58));
  lowerLamps.push(makeBox(0.05, 2.1, 0.06, 6.76, 2.05, -5.82));
  addMerged(
    lowerInteriorGroup,
    [makeBox(0.42, 0.18, 1.4, 6.42, 0.56, -7.2)],
    shared.fireEmberMat,
    false,
    false
  );

  // Arc Floor Lamp next to Sectional
  lowerBrass.push(makeCyl(0.18, 0.22, 0.05, 12, -2.05, 0.11, -8.35));
  lowerBrass.push(makeCyl(0.025, 0.025, 2.05, 8, -2.05, 1.15, -8.35));
  lowerBrass.push(makeBox(0.65, 0.03, 0.03, -1.72, 2.15, -8.25, -0.3));
  lowerLamps.push(new THREE.SphereGeometry(0.16, 12, 10).translate(-1.42, 2.06, -8.14));

  // -- C. Modern Kitchen (X: -14.9..-7.6, Z: -11.3..-5.6) --
  lowerWalnut.push(makeBox(6.8, 0.06, 5.1, -11.3, 3.63, -8.35)); // Walnut kitchen ceiling panel
  lowerWalnut.push(makeBox(6.8, 3.1, 0.68, -11.3, 1.62, -11.02));
  lowerMarble.push(makeBox(4.0, 0.92, 0.72, -11.3, 0.53, -10.98));
  lowerLamps.push(makeBox(3.8, 0.06, 0.14, -11.3, 2.15, -10.68));
  // Waterfall Dark Marble Island
  lowerMarble.push(makeBox(3.8, 0.94, 1.18, -11.3, 0.54, -8.2));
  lowerWalnut.push(makeBox(3.5, 0.84, 0.85, -11.3, 0.5, -8.25));
  lowerBrass.push(makeBox(0.05, 0.34, 0.05, -10.3, 1.16, -8.35));
  lowerBrass.push(makeBox(0.05, 0.05, 0.2, -10.3, 1.32, -8.25));
  for (let i = 0; i < 4; i++) {
    const sx = -12.65 + i * 0.9;
    lowerWalnut.push(makeCyl(0.03, 0.03, 0.66, 8, sx, 0.4, -7.42));
    lowerBoucle.push(makeCyl(0.2, 0.18, 0.08, 12, sx, 0.74, -7.42));
  }
  lowerBrass.push(makeBox(2.6, 0.06, 0.08, -11.3, 2.75, -8.2));
  lowerLamps.push(makeBox(2.5, 0.04, 0.06, -11.3, 2.7, -8.2));

  // -- D. Large Formal Dining Area (X: -14.9..-12.2, Z: -4.8..+4.2) --
  lowerWalnut.push(makeBox(2.8, 0.06, 8.6, -13.55, 3.63, -0.3)); // Coffered walnut ceiling
  lowerLamps.push(makeBox(0.06, 0.03, 7.6, -14.8, 3.58, -0.3)); // Warm perimeter dining cove
  lowerTravertine.push(makeBox(1.24, 0.08, 4.3, -13.45, 0.78, -0.4)); // Extended 10-seat tabletop
  lowerWalnut.push(makeCyl(0.24, 0.28, 0.68, 12, -13.45, 0.42, -1.85));
  lowerWalnut.push(makeCyl(0.24, 0.28, 0.68, 12, -13.45, 0.42, 1.05));
  lowerBrass.push(makeCyl(0.22, 0.16, 0.08, 12, -13.45, 0.86, -0.4)); // Sculptural centerpiece bowl
  for (let i = 0; i < 4; i++) {
    const cz = -1.78 + i * 0.92;
    lowerBoucle.push(makeBox(0.48, 0.1, 0.48, -14.28, 0.48, cz));
    lowerBoucle.push(makeBox(0.1, 0.42, 0.48, -14.48, 0.72, cz));
    lowerWalnut.push(makeBox(0.44, 0.42, 0.44, -14.28, 0.24, cz));

    lowerBoucle.push(makeBox(0.48, 0.1, 0.48, -12.62, 0.48, cz));
    lowerBoucle.push(makeBox(0.1, 0.42, 0.48, -12.42, 0.72, cz));
    lowerWalnut.push(makeBox(0.44, 0.42, 0.44, -12.62, 0.24, cz));
  }
  // Head dining chairs (North & South ends)
  lowerBoucle.push(makeBox(0.48, 0.1, 0.48, -13.45, 0.48, -2.85));
  lowerBoucle.push(makeBox(0.48, 0.42, 0.1, -13.45, 0.72, -3.05));
  lowerWalnut.push(makeBox(0.44, 0.42, 0.44, -13.45, 0.24, -2.85));
  lowerBoucle.push(makeBox(0.48, 0.1, 0.48, -13.45, 0.48, 2.05));
  lowerBoucle.push(makeBox(0.48, 0.42, 0.1, -13.45, 0.72, 2.25));
  lowerWalnut.push(makeBox(0.44, 0.42, 0.44, -13.45, 0.24, 2.05));

  // Walnut Credenza, Brass Linear Multi-Globe Chandelier & Framed Bath Door
  lowerWalnut.push(makeBox(0.55, 0.8, 3.0, -14.78, 0.47, -0.4));
  lowerLamps.push(makeCyl(0.14, 0.18, 0.26, 12, -14.78, 1.05, -1.5));
  lowerLamps.push(makeCyl(0.14, 0.18, 0.26, 12, -14.78, 1.05, 0.7));
  lowerBrass.push(makeBox(0.1, 0.05, 2.8, -13.45, 2.84, -0.4));
  for (let gz = -1.5; gz <= 0.75; gz += 0.75) {
    lowerLamps.push(new THREE.SphereGeometry(0.11, 10, 8).translate(-13.45, 2.7, gz));
  }
  addFramedInteriorDoor(
    lowerBronze,
    lowerWalnut,
    lowerBrass,
    -12.6,
    0.09,
    4.5,
    0.92,
    2.45,
    0.55,
    'x'
  );

  // -- E. West Ground Guest Bathroom (X: -14.9..-12.2, Z: +4.6..+9.0) --
  lowerTravertine.push(makeBox(0.65, 0.84, 1.8, -14.75, 0.49, 6.2));
  lowerCeramic.push(makeCyl(0.24, 0.2, 0.14, 14, -14.7, 0.96, 5.8));
  lowerCeramic.push(makeCyl(0.24, 0.2, 0.14, 14, -14.7, 0.96, 6.6));
  lowerLamps.push(makeBox(0.05, 1.05, 1.5, -15.05, 1.65, 6.2));
  lowerCeramic.push(
    new THREE.CylinderGeometry(0.55, 0.44, 0.56, 16)
      .scale(1.0, 1.0, 1.6)
      .translate(-13.6, 0.36, 8.1)
  );
  lowerGlass.push(makeBox(0.04, 2.4, 1.4, -13.6, 1.28, 5.2));

  // -- F. North-East Ground Guest Bedroom & Architectural Library / Study --
  lowerWalnut.push(makeBox(2.2, 0.28, 2.45, 11.4, 0.22, -8.5));
  lowerBoucle.push(makeBox(1.95, 0.3, 2.15, 11.4, 0.5, -8.35));
  lowerWalnut.push(makeBox(2.8, 1.25, 0.14, 11.4, 0.72, -9.85));
  lowerTerracotta.push(makeBox(1.85, 0.1, 0.75, 11.4, 0.68, -7.7));
  lowerWalnut.push(makeBox(0.58, 0.48, 0.52, 9.95, 0.32, -9.55));
  lowerWalnut.push(makeBox(0.58, 0.48, 0.52, 12.85, 0.32, -9.55));
  lowerLamps.push(new THREE.SphereGeometry(0.14, 10, 10).translate(9.95, 0.72, -9.55));
  lowerLamps.push(new THREE.SphereGeometry(0.14, 10, 10).translate(12.85, 0.72, -9.55));
  lowerWalnut.push(makeBox(0.65, 3.1, 3.4, 14.72, 1.62, -8.3));

  // East Library & Study (X: +12.2..+14.9, Z: -4.5..+3.3)
  lowerWalnut.push(makeBox(2.8, 0.06, 7.6, 13.55, 3.63, -0.6)); // Coffered walnut library ceiling
  lowerLamps.push(makeBox(0.06, 0.03, 6.8, 12.35, 3.58, -0.6)); // Library perimeter ceiling cove
  // Built-in Floor-to-Ceiling Walnut Bookcase Wall along West glass arcade return / North pier
  lowerWalnut.push(makeBox(0.48, 3.25, 4.4, 12.35, 1.72, -2.0)); // Bookcase backing & verticals
  for (let sy = 0.45; sy <= 3.1; sy += 0.62) {
    lowerWalnut.push(makeBox(0.5, 0.05, 4.35, 12.42, sy, -2.0));
  }
  // Curated book stacks & warm shelf accent lighting
  for (let bz = -3.8; bz <= -0.2; bz += 0.9) {
    lowerTerracotta.push(makeBox(0.24, 0.34, 0.55, 12.5, 1.28, bz));
    lowerCeramic.push(makeBox(0.22, 0.28, 0.42, 12.5, 1.88, bz + 0.25));
    lowerLamps.push(makeBox(0.04, 0.03, 0.72, 12.56, 2.28, bz));
  }
  // Executive Walnut & Marble-Inlay Study Desk + Chair
  lowerWalnut.push(makeBox(0.9, 0.76, 2.0, 14.25, 0.45, -1.6));
  lowerMarble.push(makeBox(0.84, 0.03, 1.92, 14.25, 0.84, -1.6));
  lowerBoucle.push(makeBox(0.54, 0.42, 0.54, 13.45, 0.48, -1.6));
  lowerLamps.push(makeBox(0.16, 0.34, 0.16, 14.3, 1.02, -2.25));
  // Library Reading Armchair, Side Table & Brass Reading Lamp
  lowerBoucle.push(makeBox(0.92, 0.4, 0.92, 14.1, 0.3, 1.55));
  lowerBoucle.push(makeBox(0.22, 0.46, 0.92, 14.45, 0.66, 1.55));
  lowerTravertine.push(makeCyl(0.28, 0.26, 0.52, 12, 13.95, 0.34, 0.6));
  lowerBrass.push(makeCyl(0.025, 0.025, 1.55, 8, 14.55, 0.86, 2.35));
  lowerLamps.push(makeCyl(0.16, 0.2, 0.22, 10, 14.55, 1.68, 2.35));
  addFramedInteriorDoor(
    lowerBronze,
    lowerWalnut,
    lowerBrass,
    12.6,
    0.09,
    3.4,
    0.92,
    2.45,
    -0.55,
    'x'
  );

  // East Ground En-Suite Bath
  lowerTravertine.push(makeBox(0.62, 0.84, 1.6, 14.65, 0.49, 5.2));
  lowerCeramic.push(makeCyl(0.22, 0.18, 0.14, 12, 14.6, 0.96, 5.2));
  lowerLamps.push(makeBox(0.05, 1.0, 1.3, 14.95, 1.65, 5.2));
  lowerGlass.push(makeBox(0.04, 2.35, 1.3, 13.7, 1.25, 6.9));

  addMerged(lowerInteriorGroup, lowerWalnut, shared.walnutMat);
  addMerged(lowerInteriorGroup, lowerFeatureStone, shared.featureStoneMat);
  addMerged(lowerInteriorGroup, lowerBronze, shared.bronzeMat, false, true);
  addMerged(lowerInteriorGroup, lowerMarble, darkMarbleMat, false, true);
  addMerged(lowerInteriorGroup, lowerBoucle, boucleMat);
  addMerged(lowerInteriorGroup, lowerTravertine, shared.travertineMat);
  addMerged(lowerInteriorGroup, lowerBrass, brassMat, false, true);
  addMerged(lowerInteriorGroup, lowerCeramic, ceramicWhiteMat, false, true);
  addMerged(lowerInteriorGroup, lowerTerracotta, terracottaAccentMat, false, true);
  addMerged(lowerInteriorGroup, lowerLamps, interiorLampGlowMat, false, false);
  addMerged(lowerInteriorGroup, lowerGlass, shared.glassMat, false, false);

  // ============================================================================
  // 3. GRAND FLOATING WALNUT STAIRCASE & ATRIUM BRONZE SCREEN
  // ============================================================================
  const stairWalnut: THREE.BufferGeometry[] = [];
  const stairBronze: THREE.BufferGeometry[] = [];
  const stairGlass: THREE.BufferGeometry[] = [];
  const stairLamps: THREE.BufferGeometry[] = [];

  // Flight 1: Ascending West along Z = -10.35 (7 treads)
  for (let i = 0; i < 7; i++) {
    const tx = -3.75 - i * 0.34;
    const ty = 0.28 + i * 0.26;
    stairWalnut.push(makeBox(0.34, 0.09, 1.3, tx, ty, -10.35));
    stairBronze.push(makeBox(0.14, 0.18, 0.16, tx, ty - 0.11, -10.35));
    stairLamps.push(makeBox(0.24, 0.02, 1.16, tx, ty - 0.048, -10.35)); // Warm step under-glow
  }
  // Mid-Landing (X = -6.4, Z = -9.6, y = 2.04)
  stairWalnut.push(makeBox(1.15, 0.14, 2.85, -6.4, 2.04, -9.6));
  stairBronze.push(makeBox(1.18, 0.16, 2.88, -6.4, 1.94, -9.6));
  // Flight 2: Ascending East along Z = -8.75 onto Upper Gallery
  for (let i = 0; i < 7; i++) {
    const tx = -5.7 + i * 0.34;
    const ty = 2.3 + i * 0.26;
    stairWalnut.push(makeBox(0.34, 0.09, 1.3, tx, ty, -8.75));
    stairBronze.push(makeBox(0.14, 0.18, 0.16, tx, ty - 0.11, -8.75));
    stairLamps.push(makeBox(0.24, 0.02, 1.16, tx, ty - 0.048, -8.75));
  }
  // Double-height vertical bronze architectural screen rods framing the stairwell void (X = -6.92)
  for (let rz = -10.9; rz <= -8.15; rz += 0.45) {
    stairBronze.push(makeBox(0.04, 7.1, 0.04, -6.92, 3.65, rz));
  }
  // Glass Balustrades with Top Bronze Handrails
  stairGlass.push(makeBox(2.4, 1.05, 0.04, -4.8, 1.65, -9.68));
  stairBronze.push(makeBox(2.45, 0.04, 0.07, -4.8, 2.18, -9.68));
  stairGlass.push(makeBox(2.4, 1.05, 0.04, -4.65, 3.65, -8.12));
  stairBronze.push(makeBox(2.45, 0.04, 0.07, -4.65, 4.18, -8.12));

  addMerged(staircaseGroup, stairWalnut, shared.walnutMat);
  addMerged(staircaseGroup, stairBronze, shared.bronzeMat);
  addMerged(staircaseGroup, stairGlass, shared.glassMat, false, false);
  addMerged(staircaseGroup, stairLamps, interiorLampGlowMat, false, false);

  // ============================================================================
  // 4. UPPER FLOOR INTERIOR (GALLERY, MASTER SUITE, SPA BATH & GUEST SUITE)
  // ============================================================================
  addMerged(
    upperInteriorGroup,
    [
      makeBox(6.8, 0.04, 13.6, -13.4, 4.04, 2.2),
      makeBox(8.6, 0.04, 6.2, -10.9, 4.04, -8.3),
      makeBox(8.6, 0.04, 6.2, 10.9, 4.04, -8.3),
      makeBox(3.7, 0.04, 8.2, 13.4, 4.04, -0.2),
      makeBox(12.6, 0.04, 2.1, 0.0, 4.04, -8.1),
    ],
    oakFloorMat,
    false,
    true
  );

  addMerged(
    upperInteriorGroup,
    [
      makeBox(2.4, 3.35, 0.18, -13.9, 5.7, -4.5),
      makeBox(1.1, 0.95, 0.18, -12.2, 6.9, -4.5), // Door lintel
      makeBox(2.1, 3.35, 0.18, 13.8, 5.7, -4.4),
      makeBox(1.1, 0.95, 0.18, 12.2, 6.9, -4.4),
    ],
    shared.plasterMat
  );

  addMerged(
    upperInteriorGroup,
    [
      makeBox(3.1, 0.025, 4.2, -13.5, 4.07, 2.4),
      makeBox(3.8, 0.025, 3.4, 11.2, 4.07, -8.2),
    ],
    rugMat,
    false,
    true
  );

  const upWalnut: THREE.BufferGeometry[] = [];
  const upFeatureStone: THREE.BufferGeometry[] = [];
  const upBronze: THREE.BufferGeometry[] = [];
  const upBoucle: THREE.BufferGeometry[] = [];
  const upTravertine: THREE.BufferGeometry[] = [];
  const upMarble: THREE.BufferGeometry[] = [];
  const upCeramic: THREE.BufferGeometry[] = [];
  const upTerracotta: THREE.BufferGeometry[] = [];
  const upBrass: THREE.BufferGeometry[] = [];
  const upLamps: THREE.BufferGeometry[] = [];
  const upGlass: THREE.BufferGeometry[] = [];

  // -- A. Upper Gallery Mezzanine Balustrade & Walnut Ceiling Coffer --
  upGlass.push(makeBox(5.2, 1.0, 0.04, 0.2, 4.54, -8.62));
  upBrass.push(makeBox(5.2, 0.04, 0.07, 0.2, 5.04, -8.62));
  upWalnut.push(makeBox(12.2, 0.06, 2.0, 0.0, 7.36, -8.0));
  upLamps.push(makeBox(11.8, 0.03, 0.07, 0.0, 7.31, -8.92));

  // -- B. Upper West Master Bedroom Suite (X: -14.9..-11.8, Z: -3.5..+8.6) --
  upWalnut.push(makeBox(3.2, 0.06, 12.2, -13.3, 7.36, 2.4)); // Coffered walnut ceiling
  upLamps.push(makeBox(0.07, 0.03, 11.4, -14.7, 7.31, 2.4));
  upFeatureStone.push(makeBox(0.18, 3.2, 3.2, -15.05, 5.65, 2.4)); // Split-face stone headboard feature wall
  upWalnut.push(makeBox(2.45, 0.28, 2.25, -13.65, 4.18, 2.4));
  upBoucle.push(makeBox(2.15, 0.3, 1.98, -13.55, 4.46, 2.4));
  upWalnut.push(makeBox(0.16, 1.35, 2.85, -14.88, 4.72, 2.4));
  upTerracotta.push(makeBox(0.8, 0.1, 1.9, -12.9, 4.64, 2.4));
  upWalnut.push(makeBox(0.09, 2.45, 0.09, -14.78, 5.4, 1.28));
  upWalnut.push(makeBox(0.09, 2.45, 0.09, -14.78, 5.4, 3.52));
  upWalnut.push(makeBox(0.09, 2.45, 0.09, -12.48, 5.4, 1.28));
  upWalnut.push(makeBox(0.09, 2.45, 0.09, -12.48, 5.4, 3.52));
  upWalnut.push(makeBox(2.38, 0.08, 2.34, -13.63, 6.62, 2.4));
  upWalnut.push(makeBox(0.55, 0.48, 0.58, -14.55, 4.28, 0.85));
  upWalnut.push(makeBox(0.55, 0.48, 0.58, -14.55, 4.28, 3.95));
  upLamps.push(new THREE.SphereGeometry(0.15, 10, 10).translate(-14.55, 4.7, 0.85));
  upLamps.push(new THREE.SphereGeometry(0.15, 10, 10).translate(-14.55, 4.7, 3.95));
  upBoucle.push(makeBox(1.1, 0.36, 1.85, -13.3, 4.24, 6.8));
  addFramedInteriorDoor(
    upBronze,
    upWalnut,
    upBrass,
    -12.2,
    4.06,
    -4.5,
    0.92,
    2.38,
    0.55,
    'x'
  );

  // -- C. Upper Master Spa Bathroom --
  upCeramic.push(
    new THREE.CylinderGeometry(0.6, 0.48, 0.62, 18)
      .scale(1.5, 1.0, 0.95)
      .translate(-13.2, 4.35, -9.6)
  );
  upMarble.push(makeBox(2.8, 0.85, 0.68, -9.6, 4.46, -10.95));
  upCeramic.push(makeCyl(0.24, 0.2, 0.14, 14, -10.3, 4.95, -10.9));
  upCeramic.push(makeCyl(0.24, 0.2, 0.14, 14, -8.9, 4.95, -10.9));
  upLamps.push(makeBox(2.4, 1.05, 0.05, -9.6, 5.65, -11.25));
  upGlass.push(makeBox(1.6, 2.45, 0.04, -13.9, 5.26, -6.5));
  upWalnut.push(makeBox(0.65, 2.8, 3.4, -7.2, 5.44, -9.2));

  // -- D. Upper East Guest Bedroom & En-Suite Bath --
  upWalnut.push(makeBox(2.1, 0.28, 2.35, 11.2, 4.18, -8.3));
  upBoucle.push(makeBox(1.88, 0.3, 2.08, 11.2, 4.46, -8.15));
  upWalnut.push(makeBox(2.6, 1.2, 0.14, 11.2, 4.68, -9.6));
  upTerracotta.push(makeBox(1.75, 0.1, 0.72, 11.2, 4.64, -7.5));
  upLamps.push(new THREE.SphereGeometry(0.14, 10, 10).translate(9.9, 4.72, -9.35));
  upLamps.push(new THREE.SphereGeometry(0.14, 10, 10).translate(12.5, 4.72, -9.35));
  addFramedInteriorDoor(
    upBronze,
    upWalnut,
    upBrass,
    12.2,
    4.06,
    -4.4,
    0.92,
    2.38,
    -0.55,
    'x'
  );
  upTravertine.push(makeBox(0.62, 0.84, 1.65, 14.65, 4.46, -1.2));
  upCeramic.push(makeCyl(0.22, 0.18, 0.14, 12, 14.6, 4.95, -1.2));
  upLamps.push(makeBox(0.05, 1.0, 1.3, 14.95, 5.65, -1.2));
  upGlass.push(makeBox(0.04, 2.4, 1.4, 13.7, 5.25, 1.6));

  addMerged(upperInteriorGroup, upWalnut, shared.walnutMat);
  addMerged(upperInteriorGroup, upFeatureStone, shared.featureStoneMat);
  addMerged(upperInteriorGroup, upBronze, shared.bronzeMat, false, true);
  addMerged(upperInteriorGroup, upBoucle, boucleMat);
  addMerged(upperInteriorGroup, upTravertine, shared.travertineMat);
  addMerged(upperInteriorGroup, upMarble, darkMarbleMat, false, true);
  addMerged(upperInteriorGroup, upCeramic, ceramicWhiteMat, false, true);
  addMerged(upperInteriorGroup, upTerracotta, terracottaAccentMat, false, true);
  addMerged(upperInteriorGroup, upBrass, brassMat, false, true);
  addMerged(upperInteriorGroup, upLamps, interiorLampGlowMat, false, false);
  addMerged(upperInteriorGroup, upGlass, shared.glassMat, false, false);

  return {
    lowerInteriorGroup,
    upperInteriorGroup,
    staircaseGroup,
    interiorLampGlowMat,
    disposables: {
      geometries,
      materials,
    },
  };
}
