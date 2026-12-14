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

function makeCyl(rTop: number, rBot: number, h: number, segs: number, x: number, y: number, z: number) {
  const c = new THREE.CylinderGeometry(rTop, rBot, h, segs);
  c.translate(x, y, z);
  return c;
}

export interface InteriorSharedMats {
  plasterMat: THREE.Material;
  travertineMat: THREE.Material;
  cedarMat: THREE.Material;
  bronzeMat: THREE.Material;
  glassMat: THREE.Material;
  fireEmberMat: THREE.Material;
}

/**
 * Constructs physically integrated, non-intersecting interior rooms across both storeys:
 * - Ground: Double-height Entrance Foyer, Floating Staircase, Living Salon, Modern Kitchen,
 *   Formal Dining Room, Guest Bath, Guest Bedroom & Garden Study/En-suite
 * - Upper: Gallery Mezzanine, Master Bedroom, Master Spa Bathroom, Upper Guest Suite & En-suite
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
      roughness: 0.48,
      metalness: 0.04,
    })
  );

  const darkMarbleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.darkMarbleMap,
      roughness: 0.24,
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

  const walnutMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#4F3725',
      roughness: 0.52,
      metalness: 0.04,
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
  // 1. GROUND FLOOR INTERIOR FLOORS, RUGS & ROOM PARTITIONS
  // ============================================================================
  // Oak flooring across wings + Travertine Foyer & Baths
  addMerged(
    lowerInteriorGroup,
    [
      makeBox(14.0, 0.04, 5.7, 0.0, 0.07, -8.35), // Living Salon + Kitchen + Stairs oak floor
      makeBox(2.8, 0.04, 9.6, -13.6, 0.07, -0.4), // West Formal Dining oak floor
      makeBox(7.2, 0.04, 5.7, 11.2, 0.07, -8.35), // North-East Guest Bedroom oak floor
      makeBox(2.8, 0.04, 7.8, 13.6, 0.07, -0.8), // East Garden Study oak floor
    ],
    oakFloorMat,
    false,
    true
  );

  addMerged(
    lowerInteriorGroup,
    [
      makeBox(6.2, 0.05, 3.3, 0.0, 0.075, -9.65), // Grand Entrance Foyer travertine inlay
      makeBox(2.8, 0.04, 4.4, -13.6, 0.07, 6.8), // West Ground Bathroom travertine floor
      makeBox(2.8, 0.04, 4.4, 13.6, 0.07, 5.6), // East Ground En-Suite travertine floor
    ],
    shared.travertineMat,
    false,
    true
  );

  // Woven Area Rugs (Living Salon, Dining Room, Guest Bedroom)
  addMerged(
    lowerInteriorGroup,
    [
      makeBox(6.6, 0.025, 3.2, 1.5, 0.1, -7.2), // Living Salon rug
      makeBox(2.2, 0.025, 4.6, -13.5, 0.1, -0.4), // Formal Dining rug
      makeBox(3.8, 0.025, 3.4, 11.4, 0.1, -8.3), // North-East Guest Bedroom rug
    ],
    rugMat,
    false,
    true
  );

  // Interior Partition Walls with Open Archways / Doorways (Never blocking camera entry)
  addMerged(
    lowerInteriorGroup,
    [
      // Partition between Kitchen & Dining / Living (Leaves wide 3.2m open flow)
      makeBox(0.2, 3.58, 2.2, -7.2, 1.87, -10.2), // Kitchen/Stairs divider North stub
      makeBox(0.2, 3.58, 1.8, -7.2, 1.87, -6.3), // Kitchen/Salon divider South stub
      // West Dining / Guest Bath partition (doorway gap on East at x: -13.0..-12.2)
      makeBox(1.85, 3.58, 0.18, -14.1, 1.87, 4.5),
      // Living Salon / North-East Guest Bedroom partition (doorway gap at z: -7.8..-6.2)
      makeBox(0.2, 3.58, 2.6, 7.2, 1.87, -10.0),
      // East Study / En-Suite Bath partition
      makeBox(1.85, 3.58, 0.18, 14.1, 1.87, 3.4),
    ],
    shared.plasterMat
  );

  // ============================================================================
  // 2. ENTRANCE FOYER, LIVING SALON, MODERN KITCHEN & FORMAL DINING
  // ============================================================================
  const lowerWalnut: THREE.BufferGeometry[] = [];
  const lowerMarble: THREE.BufferGeometry[] = [];
  const lowerBoucle: THREE.BufferGeometry[] = [];
  const lowerTravertine: THREE.BufferGeometry[] = [];
  const lowerBrass: THREE.BufferGeometry[] = [];
  const lowerCeramic: THREE.BufferGeometry[] = [];
  const lowerTerracotta: THREE.BufferGeometry[] = [];
  const lowerLamps: THREE.BufferGeometry[] = [];
  const lowerGlass: THREE.BufferGeometry[] = [];

  // -- A. Entrance Foyer (Double-height centrepiece at X: 0, Z: -9.6) --
  lowerBrass.push(makeBox(2.8, 0.015, 0.08, 0, 0.105, -9.6));
  lowerBrass.push(makeBox(0.08, 0.015, 2.8, 0, 0.105, -9.6));
  lowerTravertine.push(makeCyl(0.58, 0.52, 0.88, 16, 0, 0.52, -9.6)); // Foyer plinth table
  lowerTerracotta.push(makeCyl(0.18, 0.24, 0.42, 12, 0, 1.16, -9.6)); // Moroccan sculptural urn
  // Suspended Foyer Atrium Chandelier (Double height y = 4.4..7.2)
  lowerBrass.push(makeCyl(0.025, 0.025, 2.6, 8, 0, 5.95, -9.6));
  lowerBrass.push(makeCyl(0.85, 0.85, 0.06, 20, 0, 4.65, -9.6));
  lowerLamps.push(makeCyl(0.76, 0.76, 0.14, 20, 0, 4.62, -9.6)); // Glowing alabaster diffuser ring

  // -- B. Living Room Salon (X: -2.4..+6.4, Z: -8.5..-5.8) --
  // L-shaped contemporary sectional sofa
  lowerWalnut.push(makeBox(4.0, 0.14, 1.05, 0.8, 0.16, -8.15)); // Main sofa plinth
  lowerWalnut.push(makeBox(1.05, 0.14, 2.2, -0.7, 0.16, -6.9)); // Chaise plinth
  lowerBoucle.push(makeBox(3.9, 0.26, 1.0, 0.8, 0.36, -8.12)); // Main seat cushion
  lowerBoucle.push(makeBox(3.9, 0.48, 0.24, 0.8, 0.65, -8.5)); // Main backrest
  lowerBoucle.push(makeBox(1.0, 0.26, 2.1, -0.7, 0.36, -6.85)); // Chaise seat
  lowerBoucle.push(makeBox(0.24, 0.48, 2.9, -1.12, 0.65, -7.25)); // Side armrest
  lowerTerracotta.push(makeBox(0.42, 0.34, 0.16, 0.1, 0.64, -8.32)); // Accent pillows
  lowerTerracotta.push(makeBox(0.42, 0.34, 0.16, 1.8, 0.64, -8.32));
  lowerTerracotta.push(makeBox(0.42, 0.34, 0.16, -0.7, 0.64, -7.5));

  // Sculptural Travertine & Dark Marble Coffee Table
  lowerMarble.push(makeCyl(0.72, 0.72, 0.07, 16, 1.25, 0.42, -6.75));
  lowerTravertine.push(makeCyl(0.32, 0.36, 0.34, 12, 1.25, 0.24, -6.75));
  // Pair of swivel boucle armchairs
  lowerBoucle.push(makeCyl(0.44, 0.44, 0.35, 14, 3.65, 0.3, -6.55));
  lowerBoucle.push(makeCyl(0.46, 0.46, 0.45, 14, 3.85, 0.56, -6.55));
  lowerBoucle.push(makeCyl(0.44, 0.44, 0.35, 14, 3.65, 0.3, -8.05));
  lowerBoucle.push(makeCyl(0.46, 0.46, 0.45, 14, 3.85, 0.56, -8.05));

  // Architectural Fireplace Hearth & Chimney Breast on East Salon Pier (X: 6.45, Z: -7.2)
  lowerTravertine.push(makeBox(0.85, 0.44, 3.0, 6.45, 0.3, -7.2));
  lowerMarble.push(makeBox(0.65, 3.1, 1.9, 6.55, 2.08, -7.2));
  addMerged(lowerInteriorGroup, [makeBox(0.42, 0.18, 1.4, 6.42, 0.56, -7.2)], shared.fireEmberMat, false, false);

  // Arc Floor Lamp next to Sectional
  lowerBrass.push(makeCyl(0.18, 0.22, 0.05, 12, -2.05, 0.11, -8.35));
  lowerBrass.push(makeCyl(0.025, 0.025, 2.05, 8, -2.05, 1.15, -8.35));
  lowerBrass.push(makeBox(0.65, 0.03, 0.03, -1.72, 2.15, -8.25, -0.3));
  lowerLamps.push(new THREE.SphereGeometry(0.16, 12, 10).translate(-1.42, 2.06, -8.14));

  // -- C. Modern Kitchen (X: -14.9..-7.6, Z: -11.3..-5.6) --
  // Tall walnut cabinetry & appliance bank along North wall (Z = -11.0)
  lowerWalnut.push(makeBox(6.8, 3.1, 0.68, -11.3, 1.62, -11.02));
  lowerMarble.push(makeBox(4.0, 0.92, 0.72, -11.3, 0.53, -10.98)); // Recessed counter niche
  lowerLamps.push(makeBox(3.8, 0.06, 0.14, -11.3, 2.15, -10.68)); // Warm under-cabinet LED wash
  // Waterfall Dark Marble Island (X: -11.3, Z: -8.2)
  lowerMarble.push(makeBox(3.8, 0.94, 1.18, -11.3, 0.54, -8.2));
  lowerWalnut.push(makeBox(3.5, 0.84, 0.85, -11.3, 0.5, -8.25));
  lowerBrass.push(makeBox(0.05, 0.34, 0.05, -10.3, 1.16, -8.35)); // Brass tap
  lowerBrass.push(makeBox(0.05, 0.05, 0.2, -10.3, 1.32, -8.25));
  // 4 Minimalist Bar Stools along south island overhang
  for (let i = 0; i < 4; i++) {
    const sx = -12.65 + i * 0.9;
    lowerWalnut.push(makeCyl(0.03, 0.03, 0.66, 8, sx, 0.4, -7.42));
    lowerBoucle.push(makeCyl(0.2, 0.18, 0.08, 12, sx, 0.74, -7.42));
  }
  // Linear Brass Kitchen Island Pendant Light
  lowerBrass.push(makeBox(2.6, 0.06, 0.08, -11.3, 2.75, -8.2));
  lowerLamps.push(makeBox(2.5, 0.04, 0.06, -11.3, 2.7, -8.2));

  // -- D. Formal Dining Area (X: -14.9..-12.2, Z: -4.8..+4.2) --
  lowerTravertine.push(makeBox(1.18, 0.07, 3.8, -13.45, 0.78, -0.4)); // Dining tabletop
  lowerWalnut.push(makeCyl(0.24, 0.28, 0.68, 12, -13.45, 0.42, -1.65)); // Pedestal 1
  lowerWalnut.push(makeCyl(0.24, 0.28, 0.68, 12, -13.45, 0.42, 0.85)); // Pedestal 2
  for (let i = 0; i < 4; i++) {
    const cz = -1.75 + i * 0.9;
    // West & East dining chairs
    lowerBoucle.push(makeBox(0.48, 0.1, 0.48, -14.28, 0.48, cz));
    lowerBoucle.push(makeBox(0.1, 0.42, 0.48, -14.48, 0.72, cz));
    lowerWalnut.push(makeBox(0.44, 0.42, 0.44, -14.28, 0.24, cz));

    lowerBoucle.push(makeBox(0.48, 0.1, 0.48, -12.62, 0.48, cz));
    lowerBoucle.push(makeBox(0.1, 0.42, 0.48, -12.42, 0.72, cz));
    lowerWalnut.push(makeBox(0.44, 0.42, 0.44, -12.62, 0.24, cz));
  }
  // Walnut Credenza & Dining Chandelier
  lowerWalnut.push(makeBox(0.55, 0.8, 2.8, -14.78, 0.47, -0.4));
  lowerLamps.push(makeCyl(0.14, 0.18, 0.26, 12, -14.78, 1.05, -1.4));
  lowerLamps.push(makeCyl(0.14, 0.18, 0.26, 12, -14.78, 1.05, 0.6));
  lowerBrass.push(makeBox(0.1, 0.05, 2.4, -13.45, 2.82, -0.4));
  lowerLamps.push(makeBox(0.08, 0.04, 2.3, -13.45, 2.78, -0.4));

  // -- E. West Ground Guest Bathroom (X: -14.9..-12.2, Z: +4.6..+9.0) --
  lowerTravertine.push(makeBox(0.65, 0.84, 1.8, -14.75, 0.49, 6.2)); // Floating vanity
  lowerCeramic.push(makeCyl(0.24, 0.2, 0.14, 14, -14.7, 0.96, 5.8));
  lowerCeramic.push(makeCyl(0.24, 0.2, 0.14, 14, -14.7, 0.96, 6.6));
  lowerLamps.push(makeBox(0.05, 1.05, 1.5, -15.05, 1.65, 6.2)); // Backlit bathroom mirror
  // Sculptural oval soaking tub
  lowerCeramic.push(new THREE.CylinderGeometry(0.55, 0.44, 0.56, 16).scale(1.0, 1.0, 1.6).translate(-13.6, 0.36, 8.1));
  lowerGlass.push(makeBox(0.04, 2.4, 1.4, -13.6, 1.28, 5.2)); // Walk-in shower glass

  // -- F. North-East Ground Guest Bedroom & East Garden Study / En-Suite --
  // King platform bed (X: +11.4, Z: -8.6)
  lowerWalnut.push(makeBox(2.2, 0.28, 2.45, 11.4, 0.22, -8.5));
  lowerBoucle.push(makeBox(1.95, 0.3, 2.15, 11.4, 0.5, -8.35));
  lowerWalnut.push(makeBox(2.8, 1.25, 0.14, 11.4, 0.72, -9.85)); // Headboard
  lowerTerracotta.push(makeBox(1.85, 0.1, 0.75, 11.4, 0.68, -7.7)); // Throw blanket
  // Bedside nightstands + warm alabaster globes
  lowerWalnut.push(makeBox(0.58, 0.48, 0.52, 9.95, 0.32, -9.55));
  lowerWalnut.push(makeBox(0.58, 0.48, 0.52, 12.85, 0.32, -9.55));
  lowerLamps.push(new THREE.SphereGeometry(0.14, 10, 10).translate(9.95, 0.72, -9.55));
  lowerLamps.push(new THREE.SphereGeometry(0.14, 10, 10).translate(12.85, 0.72, -9.55));
  lowerWalnut.push(makeBox(0.65, 3.1, 3.4, 14.72, 1.62, -8.3)); // Bedroom wardrobe
  // East Garden Study / Lounge
  lowerWalnut.push(makeBox(0.85, 0.76, 1.9, 14.35, 0.45, -1.6)); // Writing desk
  lowerBoucle.push(makeBox(1.05, 0.42, 2.2, 14.2, 0.3, 1.4)); // Lounge daybed
  lowerLamps.push(makeBox(0.16, 0.34, 0.16, 14.35, 1.0, -2.2)); // Desk lamp
  // East Ground En-Suite Bath
  lowerTravertine.push(makeBox(0.62, 0.84, 1.6, 14.65, 0.49, 5.2));
  lowerCeramic.push(makeCyl(0.22, 0.18, 0.14, 12, 14.6, 0.96, 5.2));
  lowerLamps.push(makeBox(0.05, 1.0, 1.3, 14.95, 1.65, 5.2));
  lowerGlass.push(makeBox(0.04, 2.35, 1.3, 13.7, 1.25, 6.9));

  addMerged(lowerInteriorGroup, lowerWalnut, walnutMat);
  addMerged(lowerInteriorGroup, lowerMarble, darkMarbleMat, false, true);
  addMerged(lowerInteriorGroup, lowerBoucle, boucleMat);
  addMerged(lowerInteriorGroup, lowerTravertine, shared.travertineMat);
  addMerged(lowerInteriorGroup, lowerBrass, brassMat, false, true);
  addMerged(lowerInteriorGroup, lowerCeramic, ceramicWhiteMat, false, true);
  addMerged(lowerInteriorGroup, lowerTerracotta, terracottaAccentMat, false, true);
  addMerged(lowerInteriorGroup, lowerLamps, interiorLampGlowMat, false, false);
  addMerged(lowerInteriorGroup, lowerGlass, shared.glassMat, false, false);

  // ============================================================================
  // 3. FEATURE FLOATING STAIRCASE (X: -6.8..-3.4, Z: -11.0..-8.0, Y: 0.08..4.02)
  // ============================================================================
  const stairCedar: THREE.BufferGeometry[] = [];
  const stairBronze: THREE.BufferGeometry[] = [];
  const stairGlass: THREE.BufferGeometry[] = [];

  // Flight 1: Ascending West along Z = -10.35 (7 treads)
  for (let i = 0; i < 7; i++) {
    const tx = -3.75 - i * 0.34;
    const ty = 0.28 + i * 0.26;
    stairCedar.push(makeBox(0.32, 0.09, 1.28, tx, ty, -10.35));
    stairBronze.push(makeBox(0.12, 0.18, 0.14, tx, ty - 0.11, -10.35));
  }
  // Mid-Landing (X = -6.35, Z = -9.6, y = 2.04)
  stairCedar.push(makeBox(1.15, 0.14, 2.85, -6.4, 2.04, -9.6));
  stairBronze.push(makeBox(1.18, 0.16, 2.88, -6.4, 1.94, -9.6));
  // Flight 2: Ascending East along Z = -8.75 onto Upper Gallery
  for (let i = 0; i < 7; i++) {
    const tx = -5.7 + i * 0.34;
    const ty = 2.3 + i * 0.26;
    stairCedar.push(makeBox(0.32, 0.09, 1.28, tx, ty, -8.75));
    stairBronze.push(makeBox(0.12, 0.18, 0.14, tx, ty - 0.11, -8.75));
  }
  // Frameless Glass Stair Balustrades
  stairGlass.push(makeBox(2.4, 1.05, 0.04, -4.8, 1.65, -9.68));
  stairGlass.push(makeBox(2.4, 1.05, 0.04, -4.65, 3.65, -8.12));

  addMerged(staircaseGroup, stairCedar, shared.cedarMat);
  addMerged(staircaseGroup, stairBronze, shared.bronzeMat);
  addMerged(staircaseGroup, stairGlass, shared.glassMat, false, false);

  // ============================================================================
  // 4. UPPER FLOOR INTERIOR (GALLERY, MASTER SUITE, SPA BATH & GUEST SUITE)
  // ============================================================================
  // Upper Floor Interior Flooring
  addMerged(
    upperInteriorGroup,
    [
      makeBox(6.8, 0.04, 13.6, -13.4, 4.04, 2.2), // Upper West Master Suite floor (partially under terrace)
      makeBox(8.6, 0.04, 6.2, -10.9, 4.04, -8.3), // Master Spa Bath & Walk-in Dressing
      makeBox(8.6, 0.04, 6.2, 10.9, 4.04, -8.3), // Upper East Guest Bedroom floor
      makeBox(3.7, 0.04, 8.2, 13.4, 4.04, -0.2), // Upper East En-Suite Bath
      makeBox(12.6, 0.04, 2.1, 0.0, 4.04, -8.1), // Upper Mezzanine Gallery bridge
    ],
    oakFloorMat,
    false,
    true
  );

  // Upper Floor Partition Walls (Open doorways for exploring)
  addMerged(
    upperInteriorGroup,
    [
      // Master Bedroom / Master Spa Bath divider (open doorway on East side)
      makeBox(2.4, 3.35, 0.18, -13.9, 5.7, -4.5),
      // Upper East Guest Bedroom / En-Suite divider
      makeBox(2.1, 3.35, 0.18, 13.8, 5.7, -4.4),
    ],
    shared.plasterMat
  );

  // Upper Floor Woven Rugs
  addMerged(
    upperInteriorGroup,
    [
      makeBox(3.1, 0.025, 4.2, -13.5, 4.07, 2.4), // Master Bedroom rug
      makeBox(3.8, 0.025, 3.4, 11.2, 4.07, -8.2), // Upper Guest Bedroom rug
    ],
    rugMat,
    false,
    true
  );

  const upWalnut: THREE.BufferGeometry[] = [];
  const upBoucle: THREE.BufferGeometry[] = [];
  const upTravertine: THREE.BufferGeometry[] = [];
  const upMarble: THREE.BufferGeometry[] = [];
  const upCeramic: THREE.BufferGeometry[] = [];
  const upTerracotta: THREE.BufferGeometry[] = [];
  const upBrass: THREE.BufferGeometry[] = [];
  const upLamps: THREE.BufferGeometry[] = [];
  const upGlass: THREE.BufferGeometry[] = [];

  // -- A. Upper Gallery Mezzanine Balustrade overlooking Foyer Atrium --
  upGlass.push(makeBox(5.2, 1.0, 0.04, 0.2, 4.54, -8.62));
  upBrass.push(makeBox(5.2, 0.04, 0.07, 0.2, 5.04, -8.62));

  // -- B. Upper West Master Bedroom Suite (X: -14.9..-11.8, Z: -3.5..+8.6) --
  // King canopy cedar platform bed facing East toward pool balcony
  upWalnut.push(makeBox(2.45, 0.28, 2.25, -13.65, 4.18, 2.4));
  upBoucle.push(makeBox(2.15, 0.3, 1.98, -13.55, 4.46, 2.4));
  upWalnut.push(makeBox(0.16, 1.35, 2.85, -14.88, 4.72, 2.4)); // Master Headboard
  upTerracotta.push(makeBox(0.8, 0.1, 1.9, -12.9, 4.64, 2.4)); // Bedding throw
  // Minimalist canopy posts
  upWalnut.push(makeBox(0.09, 2.45, 0.09, -14.78, 5.4, 1.28));
  upWalnut.push(makeBox(0.09, 2.45, 0.09, -14.78, 5.4, 3.52));
  upWalnut.push(makeBox(0.09, 2.45, 0.09, -12.48, 5.4, 1.28));
  upWalnut.push(makeBox(0.09, 2.45, 0.09, -12.48, 5.4, 3.52));
  upWalnut.push(makeBox(2.38, 0.08, 2.34, -13.63, 6.62, 2.4));
  // Nightstands + glowing alabaster lamps
  upWalnut.push(makeBox(0.55, 0.48, 0.58, -14.55, 4.28, 0.85));
  upWalnut.push(makeBox(0.55, 0.48, 0.58, -14.55, 4.28, 3.95));
  upLamps.push(new THREE.SphereGeometry(0.15, 10, 10).translate(-14.55, 4.7, 0.85));
  upLamps.push(new THREE.SphereGeometry(0.15, 10, 10).translate(-14.55, 4.7, 3.95));
  // Lounge chaise overlooking courtyard south-west window
  upBoucle.push(makeBox(1.1, 0.36, 1.85, -13.3, 4.24, 6.8));

  // -- C. Upper Master Spa Bathroom (X: -14.9..-6.8, Z: -11.2..-4.8) --
  upCeramic.push(new THREE.CylinderGeometry(0.6, 0.48, 0.62, 18).scale(1.5, 1.0, 0.95).translate(-13.2, 4.35, -9.6)); // Oval spa tub
  upMarble.push(makeBox(2.8, 0.85, 0.68, -9.6, 4.46, -10.95)); // Double vanity
  upCeramic.push(makeCyl(0.24, 0.2, 0.14, 14, -10.3, 4.95, -10.9));
  upCeramic.push(makeCyl(0.24, 0.2, 0.14, 14, -8.9, 4.95, -10.9));
  upLamps.push(makeBox(2.4, 1.05, 0.05, -9.6, 5.65, -11.25)); // Backlit spa mirror
  upGlass.push(makeBox(1.6, 2.45, 0.04, -13.9, 5.26, -6.5)); // Walk-in rain shower glass
  upWalnut.push(makeBox(0.65, 2.8, 3.4, -7.2, 5.44, -9.2)); // Master dressing wardrobe

  // -- D. Upper East Guest Bedroom & En-Suite Bath (X: +6.8..+14.9, Z: -11.2..+3.8) --
  upWalnut.push(makeBox(2.1, 0.28, 2.35, 11.2, 4.18, -8.3));
  upBoucle.push(makeBox(1.88, 0.3, 2.08, 11.2, 4.46, -8.15));
  upWalnut.push(makeBox(2.6, 1.2, 0.14, 11.2, 4.68, -9.6));
  upTerracotta.push(makeBox(1.75, 0.1, 0.72, 11.2, 4.64, -7.5));
  upLamps.push(new THREE.SphereGeometry(0.14, 10, 10).translate(9.9, 4.72, -9.35));
  upLamps.push(new THREE.SphereGeometry(0.14, 10, 10).translate(12.5, 4.72, -9.35));
  // Upper East En-Suite Bath
  upTravertine.push(makeBox(0.62, 0.84, 1.65, 14.65, 4.46, -1.2));
  upCeramic.push(makeCyl(0.22, 0.18, 0.14, 12, 14.6, 4.95, -1.2));
  upLamps.push(makeBox(0.05, 1.0, 1.3, 14.95, 5.65, -1.2));
  upGlass.push(makeBox(0.04, 2.4, 1.4, 13.7, 5.25, 1.6));

  addMerged(upperInteriorGroup, upWalnut, walnutMat);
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
