import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PavilionLayerId } from '../../data/pavilion';
import { buildMansionInterior } from './mansionInterior';
import { buildMansionLandscape, groundHeightAt } from './mansionLandscape';
import type { PavilionTextureSet } from './pavilionTextures';

export interface ExplodePart {
  obj: THREE.Object3D;
  basePos: THREE.Vector3;
  explodeOffset: THREE.Vector3;
}

export interface MansionLightHandles {
  interiorPointLights: THREE.PointLight[];
  exteriorArchLights: THREE.PointLight[];
  gardenPathLights: THREE.PointLight[];
  poolPointLights: THREE.PointLight[];
  fireLoungeLights: THREE.PointLight[];
  interiorGlowMat: THREE.MeshStandardMaterial;
  interiorLampGlowMat: THREE.MeshStandardMaterial;
  soffitLightMat: THREE.MeshStandardMaterial;
  archSconceGlowMat: THREE.MeshStandardMaterial;
  poolGlowMat: THREE.MeshStandardMaterial;
  bollardGlowMat: THREE.MeshStandardMaterial;
  gardenUplightMat: THREE.MeshStandardMaterial;
  fireEmberMat: THREE.MeshStandardMaterial;
}

export interface MansionModelResult {
  root: THREE.Group;
  hitGroups: Record<PavilionLayerId, THREE.Object3D[]>;
  hitProxyMap: Map<THREE.Object3D, PavilionLayerId>;
  lods: THREE.LOD[];
  waterSurface: THREE.Mesh;
  waterSurfaceMat: THREE.MeshPhysicalMaterial;
  waterNormalMap: THREE.CanvasTexture;
  lights: MansionLightHandles;
  setExplodeFactor: (factor: number) => void;
  dispose: () => void;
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

function createMoroccanArcadeGeometry(
  bayCount: number,
  bayWidth: number,
  wallHeight: number,
  wallDepth: number,
  archWidth: number,
  archSpringY: number,
  archApexY: number
): THREE.BufferGeometry {
  const totalWidth = bayCount * bayWidth;
  const halfW = totalWidth / 2;

  const shape = new THREE.Shape();
  shape.moveTo(-halfW, 0);
  shape.lineTo(halfW, 0);
  shape.lineTo(halfW, wallHeight);
  shape.lineTo(-halfW, wallHeight);
  shape.closePath();

  for (let i = 0; i < bayCount; i++) {
    const cx = -halfW + (i + 0.5) * bayWidth;
    const hw = archWidth / 2;
    const hole = new THREE.Path();
    hole.moveTo(cx - hw, 0);
    hole.lineTo(cx - hw, archSpringY);
    hole.quadraticCurveTo(cx - hw * 0.82, archApexY - 0.18, cx, archApexY);
    hole.quadraticCurveTo(cx + hw * 0.82, archApexY - 0.18, cx + hw, archSpringY);
    hole.lineTo(cx + hw, 0);
    hole.closePath();
    shape.holes.push(hole);
  }

  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: wallDepth,
    bevelEnabled: false,
    curveSegments: 14,
  });
  geo.translate(0, 0, -wallDepth / 2);
  return geo;
}

function makeBox(w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) {
  const b = new THREE.BoxGeometry(w, h, d);
  if (ry !== 0) b.rotateY(ry);
  b.translate(x, y, z);
  return b;
}

/**
 * Helper to generate a hollow exterior wall segment along X with a deeply recessed glazed opening,
 * full charcoal-bronze reveal casing, transom bar, and projecting limestone exterior sill.
 */
function addWindowWallX(
  solidParts: THREE.BufferGeometry[],
  mullions: THREE.BufferGeometry[],
  panes: THREE.BufferGeometry[],
  x1: number,
  x2: number,
  zCenter: number,
  yBottom: number,
  height: number,
  thickness: number,
  winX1: number,
  winX2: number,
  sillH: number,
  headH: number,
  recessDir: -1 | 1 = 1,
  sills?: THREE.BufferGeometry[]
) {
  const safeSill = Math.max(0, Math.min(height - 0.15, sillH));
  const safeHead = Math.max(safeSill + 0.15, Math.min(height, headH));
  const yTop = yBottom + height;
  if (winX1 > x1) {
    solidParts.push(
      makeBox(winX1 - x1, height, thickness, (x1 + winX1) / 2, yBottom + height / 2, zCenter)
    );
  }
  if (x2 > winX2) {
    solidParts.push(
      makeBox(x2 - winX2, height, thickness, (winX2 + x2) / 2, yBottom + height / 2, zCenter)
    );
  }
  if (safeSill > 0.02) {
    solidParts.push(
      makeBox(winX2 - winX1, safeSill, thickness, (winX1 + winX2) / 2, yBottom + safeSill / 2, zCenter)
    );
  }
  const lintelH = height - safeHead;
  if (lintelH > 0.02) {
    solidParts.push(
      makeBox(winX2 - winX1, lintelH, thickness, (winX1 + winX2) / 2, yTop - lintelH / 2, zCenter)
    );
  }
  const glassH = safeHead - safeSill;
  const glassW = winX2 - winX1;
  const glassCX = (winX1 + winX2) / 2;
  const glassCenterY = yBottom + safeSill + glassH / 2;
  // Recess glazing toward interior side to create authentic exterior shadow reveals
  const paneZ = zCenter - recessDir * 0.08;
  const frameDepth = thickness + 0.04;
  panes.push(makeBox(glassW - 0.06, glassH - 0.06, 0.04, glassCX, glassCenterY, paneZ));
  // 4-sided deep bronze perimeter reveal casing
  mullions.push(makeBox(glassW, 0.075, frameDepth, glassCX, yBottom + safeSill + 0.037, zCenter));
  mullions.push(makeBox(glassW, 0.075, frameDepth, glassCX, yBottom + safeHead - 0.037, zCenter));
  mullions.push(makeBox(0.075, glassH, frameDepth, winX1 + 0.037, glassCenterY, zCenter));
  mullions.push(makeBox(0.075, glassH, frameDepth, winX2 - 0.037, glassCenterY, zCenter));
  // Recessed intermediate mullion + transom for tall architectural windows
  mullions.push(makeBox(0.065, glassH, 0.12, glassCX, glassCenterY, paneZ));
  if (glassH > 2.2) {
    mullions.push(makeBox(glassW, 0.06, 0.12, glassCX, yBottom + safeHead - 0.65, paneZ));
  }
  if (sills && safeSill > 0.35) {
    sills.push(
      makeBox(
        glassW + 0.14,
        0.075,
        thickness + 0.14,
        glassCX,
        yBottom + safeSill - 0.015,
        zCenter + recessDir * 0.05
      )
    );
  }
}

/**
 * Helper to generate a hollow exterior wall segment along Z with a deeply recessed glazed opening,
 * full charcoal-bronze reveal casing, transom bar, and projecting limestone exterior sill.
 */
function addWindowWallZ(
  solidParts: THREE.BufferGeometry[],
  mullions: THREE.BufferGeometry[],
  panes: THREE.BufferGeometry[],
  z1: number,
  z2: number,
  xCenter: number,
  yBottom: number,
  height: number,
  thickness: number,
  winZ1: number,
  winZ2: number,
  sillH: number,
  headH: number,
  recessDir: -1 | 1 = 1,
  sills?: THREE.BufferGeometry[]
) {
  const safeSill = Math.max(0, Math.min(height - 0.15, sillH));
  const safeHead = Math.max(safeSill + 0.15, Math.min(height, headH));
  const yTop = yBottom + height;
  if (winZ1 > z1) {
    solidParts.push(
      makeBox(thickness, height, winZ1 - z1, xCenter, yBottom + height / 2, (z1 + winZ1) / 2)
    );
  }
  if (z2 > winZ2) {
    solidParts.push(
      makeBox(thickness, height, z2 - winZ2, xCenter, yBottom + height / 2, (winZ2 + z2) / 2)
    );
  }
  if (safeSill > 0.02) {
    solidParts.push(
      makeBox(thickness, safeSill, winZ2 - winZ1, xCenter, yBottom + safeSill / 2, (winZ1 + winZ2) / 2)
    );
  }
  const lintelH = height - safeHead;
  if (lintelH > 0.02) {
    solidParts.push(
      makeBox(thickness, lintelH, winZ2 - winZ1, xCenter, yTop - lintelH / 2, (winZ1 + winZ2) / 2)
    );
  }
  const glassH = safeHead - safeSill;
  const glassD = winZ2 - winZ1;
  const glassCZ = (winZ1 + winZ2) / 2;
  const glassCenterY = yBottom + safeSill + glassH / 2;
  const paneX = xCenter - recessDir * 0.08;
  const frameDepth = thickness + 0.04;
  panes.push(makeBox(0.04, glassH - 0.06, glassD - 0.06, paneX, glassCenterY, glassCZ));
  mullions.push(makeBox(frameDepth, 0.075, glassD, xCenter, yBottom + safeSill + 0.037, glassCZ));
  mullions.push(makeBox(frameDepth, 0.075, glassD, xCenter, yBottom + safeHead - 0.037, glassCZ));
  mullions.push(makeBox(frameDepth, glassH, 0.075, xCenter, glassCenterY, winZ1 + 0.037));
  mullions.push(makeBox(frameDepth, glassH, 0.075, xCenter, glassCenterY, winZ2 - 0.037));
  mullions.push(makeBox(0.12, glassH, 0.065, paneX, glassCenterY, glassCZ));
  if (glassH > 2.2) {
    mullions.push(makeBox(0.12, 0.06, glassD, paneX, yBottom + safeHead - 0.65, glassCZ));
  }
  if (sills && safeSill > 0.35) {
    sills.push(
      makeBox(
        thickness + 0.14,
        0.075,
        glassD + 0.14,
        xCenter + recessDir * 0.05,
        yBottom + safeSill - 0.015,
        glassCZ
      )
    );
  }
}

export function buildPavilionModel(
  textures: PavilionTextureSet,
  isSoftwareGl = false,
  lowPowerMode = false
): MansionModelResult {
  const root = new THREE.Group();
  root.name = 'villa-al-andalus-estate';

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

  const hitGroups: Record<PavilionLayerId, THREE.Object3D[]> = {
    residence: [],
    courtyard_pool: [],
    loggia_arches: [],
    upper_terraces: [],
    gardens: [],
    motor_court: [],
  };
  const hitProxyMap = new Map<THREE.Object3D, PavilionLayerId>();

  const registerHit = (zone: PavilionLayerId, obj: THREE.Object3D) => {
    hitGroups[zone].push(obj);
    obj.traverse((child) => {
      hitProxyMap.set(child, zone);
    });
  };

  // --- Shared Architectural PBR Materials ---
  const plasterMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.plasterMap,
      roughnessMap: textures.stoneRoughnessMap,
      roughness: 0.84,
      metalness: 0.02,
    })
  );

  const limestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.limestoneMap,
      roughnessMap: textures.stoneRoughnessMap,
      roughness: 0.78,
      metalness: 0.04,
    })
  );

  const featureStoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.featureStoneMap,
      roughnessMap: textures.stoneRoughnessMap,
      roughness: 0.9,
      metalness: 0.03,
    })
  );

  const travertineMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.travertineMap,
      roughnessMap: textures.stoneRoughnessMap,
      roughness: 0.64,
      metalness: 0.04,
    })
  );

  const cedarMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.cedarWoodMap,
      roughness: 0.62,
      metalness: 0.05,
    })
  );

  const walnutMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.walnutWoodMap,
      roughness: 0.5,
      metalness: 0.05,
    })
  );

  const bronzeMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#221E1A',
      roughness: 0.28,
      metalness: 0.84,
    })
  );

  const mashrabiyaMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3A2E25',
      alphaMap: textures.mashrabiyaAlphaMap,
      alphaTest: 0.45,
      roughness: 0.45,
      metalness: 0.65,
      side: THREE.DoubleSide,
    })
  );

  // Reflective architectural glazing without full-scene transmission overhead so interiors stay crisp and readable
  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#D5E5EC',
      roughness: 0.05,
      metalness: 0.06,
      reflectivity: 0.9,
      ior: 1.5,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
      envMapIntensity: 1.55,
    })
  );

  const balconyGlassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#DCE7EC',
      roughness: 0.06,
      metalness: 0.05,
      reflectivity: 0.88,
      ior: 1.5,
      transparent: true,
      opacity: 0.3,
      depthWrite: false,
      envMapIntensity: 1.45,
    })
  );

  const poolTileMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.poolTileMap,
      roughness: 0.32,
      metalness: 0.08,
    })
  );

  const poolGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.poolTileMap,
      color: '#347A84',
      emissive: new THREE.Color('#1B8B99'),
      emissiveIntensity: 0.08,
      roughness: 0.28,
    })
  );

  const useWaterTransmission = !isSoftwareGl && !lowPowerMode;
  const waterSurfaceMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: '#378E9A',
      roughness: 0.07,
      metalness: 0.06,
      reflectivity: 0.95,
      clearcoat: useWaterTransmission ? 0 : 0.9,
      clearcoatRoughness: 0.08,
      transmission: useWaterTransmission ? 0.62 : 0,
      ior: 1.333,
      thickness: 0.75,
      transparent: true,
      opacity: useWaterTransmission ? 0.84 : 0.78,
      normalMap: textures.waterRippleNormalMap,
      normalScale: new THREE.Vector2(0.32, 0.32),
      envMapIntensity: 1.75,
    })
  );

  const interiorGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#F3ECE2',
      emissive: new THREE.Color('#FFBE76'),
      emissiveIntensity: 0.14,
      roughness: 0.82,
    })
  );

  const soffitLightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFF1D9',
      emissive: new THREE.Color('#FFB869'),
      emissiveIntensity: 0.15,
      roughness: 0.3,
    })
  );

  const archSconceGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFE9C8',
      emissive: new THREE.Color('#FFAA54'),
      emissiveIntensity: 0.2,
      roughness: 0.25,
    })
  );

  const linenCushionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#ECE5D8',
      roughness: 0.9,
      metalness: 0.0,
    })
  );

  const accentPillowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#8E5346',
      roughness: 0.88,
    })
  );

  const bollardGlowMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFE5B4',
      emissive: new THREE.Color('#FFA94D'),
      emissiveIntensity: 0.2,
      roughness: 0.35,
    })
  );

  const gardenUplightMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFE7BD',
      emissive: new THREE.Color('#FFB45E'),
      emissiveIntensity: 0.18,
      roughness: 0.3,
    })
  );

  const fireEmberMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#3A231C',
      emissive: new THREE.Color('#FF6A21'),
      emissiveIntensity: 0.2,
      roughness: 0.88,
    })
  );

  const addStaticMesh = (
    parent: THREE.Object3D,
    parts: THREE.BufferGeometry[],
    mat: THREE.Material,
    castShadow = true,
    receiveShadow = true
  ): THREE.Mesh => {
    const merged = trackGeo(mergeSafe(parts));
    parts.forEach((p) => p.dispose());
    const mesh = new THREE.Mesh(merged, mat);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = receiveShadow;
    parent.add(mesh);
    return mesh;
  };

  // --- Exploded View Assembly Groups ---
  const explodeParts: ExplodePart[] = [];
  const registerExplode = (obj: THREE.Object3D, offset: [number, number, number]) => {
    explodeParts.push({
      obj,
      basePos: obj.position.clone(),
      explodeOffset: new THREE.Vector3(...offset),
    });
  };

  // ============================================================================
  // 1. LANDSCAPE GROUP (Terrain, Olive/Cypress Groves, Driveway, Walls)
  // ============================================================================
  const landscape = buildMansionLandscape(textures, limestoneMat);
  root.add(landscape.group);
  landscape.gardenHitTargets.forEach((obj) => registerHit('gardens', obj));
  landscape.motorCourtHitTargets.forEach((obj) => registerHit('motor_court', obj));
  registerExplode(landscape.group, [0, -2.8, 0]);

  // Garden Tree Uplights & Driveway Pathway Bollards (placed cleanly on landscape terrain)
  const gardenFixturesGroup = new THREE.Group();
  gardenFixturesGroup.name = 'landscape-lighting-fixtures';

  const treeUplightRingBodies: THREE.BufferGeometry[] = [];
  const treeUplightLenses: THREE.BufferGeometry[] = [];
  const treeUplightCoords: [number, number][] = [
    [-19.8, 8.5],
    [-19.2, -3.5],
    [19.6, 9.2],
    [19.2, -4.5],
    [-11.8, -17.5],
    [11.8, -17.5],
    [-9.8, 17.5],
    [10.8, 18.2],
    [-22.5, -12.0],
    [22.5, -12.0],
  ];
  treeUplightCoords.forEach(([tx, tz]) => {
    const ty = groundHeightAt(tx, tz);
    treeUplightRingBodies.push(makeBox(0.32, 0.08, 0.32, tx + 0.65, ty + 0.04, tz + 0.45));
    treeUplightLenses.push(makeBox(0.22, 0.04, 0.22, tx + 0.65, ty + 0.09, tz + 0.45));
  });
  addStaticMesh(gardenFixturesGroup, treeUplightRingBodies, bronzeMat, false, true);
  addStaticMesh(gardenFixturesGroup, treeUplightLenses, gardenUplightMat, false, false);

  // Expanded Driveway, Entry, Courtyard & Garden Path Bollards (20 fixtures)
  const bollardBodies: THREE.BufferGeometry[] = [];
  const bollardTips: THREE.BufferGeometry[] = [];
  const bollardLocations: [number, number][] = [
    [-4.1, -18.2],
    [4.1, -18.2],
    [-9.2, -16.5],
    [9.2, -16.5],
    [-8.2, -23.5],
    [8.2, -23.5],
    [-4.4, -31.5],
    [2.6, -31.5],
    [-4.2, -40.0],
    [1.8, -40.0],
    [-4.4, 12.8],
    [4.4, 12.8],
    [-1.4, 15.2],
    [1.4, 15.2],
    [-1.4, 19.6],
    [1.4, 19.6],
    [-1.4, 24.0],
    [1.4, 24.0],
    [-8.6, 4.5],
    [8.6, 4.5],
  ];
  bollardLocations.forEach(([bx, bz]) => {
    const by = Math.max(0, groundHeightAt(bx, bz));
    bollardBodies.push(makeBox(0.14, 0.62, 0.14, bx, by + 0.31, bz));
    bollardTips.push(makeBox(0.12, 0.14, 0.12, bx, by + 0.68, bz));
  });
  addStaticMesh(gardenFixturesGroup, bollardBodies, bronzeMat);
  addStaticMesh(gardenFixturesGroup, bollardTips, bollardGlowMat, false, false);

  landscape.group.add(gardenFixturesGroup);
  registerHit('gardens', gardenFixturesGroup);

  // ============================================================================
  // 2. FOUNDATION, COURTYARD DECK, POOL & LOUNGES (Foundation Assembly)
  // ============================================================================
  const foundationGroup = new THREE.Group();
  foundationGroup.name = 'foundation-and-courtyard-pool';

  // Non-overlapping Travertine Courtyard Slabs framing the recessed pool cutout
  const deckParts: THREE.BufferGeometry[] = [
    makeBox(31.6, 0.14, 10.4, 0.0, -0.02, -6.8),
    makeBox(12.4, 0.14, 15.1, -9.6, -0.02, 5.95),
    makeBox(12.4, 0.14, 15.1, 9.6, -0.02, 5.95),
    makeBox(6.8, 0.14, 2.5, 0.0, -0.02, 12.25),
    // Pool travertine coping
    makeBox(7.6, 0.1, 0.44, 0.0, 0.05, -1.82),
    makeBox(7.6, 0.1, 0.44, 0.0, 0.05, 11.22),
    makeBox(0.44, 0.1, 12.6, -3.62, 0.05, 4.7),
    makeBox(0.44, 0.1, 12.6, 3.62, 0.05, 4.7),
    // Cantilevered travertine water weir blade & Moroccan rill curbing
    makeBox(2.2, 0.12, 0.65, 0.0, 0.44, -1.72),
    makeBox(0.18, 0.22, 2.8, -0.44, 0.09, -3.3),
    makeBox(0.18, 0.22, 2.8, 0.44, 0.09, -3.3),
    // Sunken fire-pit conversation lounge surround
    makeBox(4.8, 0.34, 0.85, -6.4, 0.19, 11.9),
    makeBox(0.85, 0.34, 3.9, -8.38, 0.19, 9.95),
    makeBox(1.5, 0.32, 1.5, -5.9, 0.18, 9.7),
  ];
  addStaticMesh(foundationGroup, deckParts, travertineMat);

  // Recessed Tiled Pool Basin, Baja Tanning Shelf & Underwater LED Niches
  const poolBasinParts: THREE.BufferGeometry[] = [
    makeBox(6.8, 0.14, 12.6, 0.0, -1.28, 4.7),
    makeBox(0.16, 1.32, 12.6, -3.4, -0.62, 4.7),
    makeBox(0.16, 1.32, 12.6, 3.4, -0.62, 4.7),
    makeBox(6.8, 1.32, 0.16, 0.0, -0.62, -1.6),
    makeBox(6.8, 1.32, 0.16, 0.0, -0.62, 11.0),
    makeBox(6.64, 0.96, 2.1, 0.0, -0.74, -0.52),
    makeBox(3.4, 0.64, 0.48, -1.6, -0.9, 0.76),
    makeBox(3.4, 0.34, 0.48, -1.6, -1.05, 1.24),
  ];
  addStaticMesh(foundationGroup, poolBasinParts, poolGlowMat, false, true);

  // Underwater Pool Niche LED Light Bars (6 lights along West/East pool walls + Weir LED)
  const poolLedStrips: THREE.BufferGeometry[] = [
    makeBox(0.06, 0.1, 0.7, -3.28, -0.45, 1.6),
    makeBox(0.06, 0.1, 0.7, -3.28, -0.45, 5.2),
    makeBox(0.06, 0.1, 0.7, -3.28, -0.45, 8.8),
    makeBox(0.06, 0.1, 0.7, 3.28, -0.45, 1.6),
    makeBox(0.06, 0.1, 0.7, 3.28, -0.45, 5.2),
    makeBox(0.06, 0.1, 0.7, 3.28, -0.45, 8.8),
    makeBox(1.9, 0.06, 0.06, 0.0, 0.35, -1.44), // Weir accent bar
  ];
  addStaticMesh(foundationGroup, poolLedStrips, poolGlowMat, false, false);

  const rillBase = addStaticMesh(
    foundationGroup,
    [makeBox(0.7, 0.08, 2.8, 0.0, 0.03, -3.3)],
    poolTileMat,
    false,
    true
  );
  rillBase.name = 'moroccan-water-rill';

  // Reflective Swimming Pool Water Surface
  const waterGeo = trackGeo(new THREE.PlaneGeometry(6.66, 12.46, 1, 1));
  waterGeo.rotateX(-Math.PI / 2);
  waterGeo.translate(0.0, -0.05, 4.7);
  const waterSurface = new THREE.Mesh(waterGeo, waterSurfaceMat);
  waterSurface.receiveShadow = true;
  waterSurface.name = 'swimming-pool-water';
  foundationGroup.add(waterSurface);

  addStaticMesh(
    foundationGroup,
    [
      makeBox(1.85, 0.46, 0.04, 0.0, 0.19, -1.42),
      makeBox(0.68, 0.04, 2.75, 0.0, 0.11, -3.3),
    ],
    waterSurfaceMat,
    false,
    false
  );

  // Teak Sun Loungers & Sunken Fire Lounge Furniture
  const teakFurnitureParts: THREE.BufferGeometry[] = [];
  const cushionParts: THREE.BufferGeometry[] = [];
  const accentPillows: THREE.BufferGeometry[] = [];

  const loungerCoords: [number, number, number][] = [
    [-5.35, 1.5, Math.PI / 2],
    [-5.35, 4.3, Math.PI / 2],
    [5.35, 1.5, -Math.PI / 2],
    [5.35, 4.3, -Math.PI / 2],
  ];
  loungerCoords.forEach(([lx, lz, rotY]) => {
    const dir = Math.sin(rotY);
    teakFurnitureParts.push(makeBox(2.05, 0.12, 0.78, lx, 0.22, lz));
    teakFurnitureParts.push(makeBox(0.08, 0.22, 0.72, lx - 0.85 * dir, 0.11, lz));
    teakFurnitureParts.push(makeBox(0.08, 0.22, 0.72, lx + 0.85 * dir, 0.11, lz));
    cushionParts.push(makeBox(1.32, 0.08, 0.7, lx + 0.28 * dir, 0.32, lz));
    const back = new THREE.BoxGeometry(0.65, 0.08, 0.7);
    back.rotateZ(0.45 * -dir);
    back.translate(lx - 0.62 * dir, 0.48, lz);
    cushionParts.push(back);
    accentPillows.push(makeBox(0.22, 0.12, 0.46, lx - 0.72 * dir, 0.56, lz));
  });
  teakFurnitureParts.push(makeBox(0.48, 0.38, 0.48, -5.35, 0.19, 2.9));
  teakFurnitureParts.push(makeBox(0.48, 0.38, 0.48, 5.35, 0.19, 2.9));
  teakFurnitureParts.push(makeBox(1.2, 0.74, 2.8, -10.9, 0.37, 2.4));

  cushionParts.push(makeBox(4.4, 0.16, 0.78, -6.4, 0.44, 11.9));
  cushionParts.push(makeBox(0.78, 0.16, 3.6, -8.38, 0.44, 9.95));
  accentPillows.push(makeBox(0.45, 0.32, 0.18, -7.8, 0.62, 11.65));
  accentPillows.push(makeBox(0.45, 0.32, 0.18, -5.1, 0.62, 11.65));
  accentPillows.push(makeBox(0.18, 0.32, 0.45, -8.1, 0.62, 9.1));

  addStaticMesh(foundationGroup, teakFurnitureParts, cedarMat);
  addStaticMesh(foundationGroup, cushionParts, linenCushionMat);
  addStaticMesh(foundationGroup, accentPillows, accentPillowMat);

  addStaticMesh(
    foundationGroup,
    [makeBox(0.78, 0.08, 0.78, -5.9, 0.35, 9.7)],
    fireEmberMat,
    false,
    false
  );

  // Arrival Motor Court Entry Basins & Bridge Plinth (Grounded with Foundation)
  addStaticMesh(
    foundationGroup,
    [
      makeBox(4.4, 0.32, 4.8, -5.2, 0.16, -14.7),
      makeBox(4.4, 0.32, 4.8, 5.2, 0.16, -14.7),
      makeBox(4.6, 0.1, 5.6, 0.0, 0.05, -14.7),
    ],
    limestoneMat
  );
  addStaticMesh(
    foundationGroup,
    [
      makeBox(3.9, 0.04, 4.3, -5.2, 0.28, -14.7),
      makeBox(3.9, 0.04, 4.3, 5.2, 0.28, -14.7),
    ],
    waterSurfaceMat,
    false,
    false
  );

  root.add(foundationGroup);
  registerHit('courtyard_pool', foundationGroup);
  registerExplode(foundationGroup, [0, 0, 0]);

  // ============================================================================
  // 3. LOWER FLOOR STRUCTURE (Hollow Limestone Walls + Deep Recessed Windows)
  // ============================================================================
  const lowerFloorGroup = new THREE.Group();
  lowerFloorGroup.name = 'lower-floor-structure';

  const lowerLimestoneWalls: THREE.BufferGeometry[] = [];
  const lowerFeatureStones: THREE.BufferGeometry[] = [];
  const lowerWallMullions: THREE.BufferGeometry[] = [];
  const lowerWallPanes: THREE.BufferGeometry[] = [];

  // North Wing: West Kitchen & East Guest Bedroom North Exterior Walls (Z = -11.62)
  addWindowWallX(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    -15.5,
    -7.2,
    -11.62,
    0,
    3.85,
    0.36,
    -13.5,
    -8.8,
    0.95,
    3.35,
    -1,
    lowerLimestoneWalls
  );
  addWindowWallX(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    7.2,
    15.5,
    -11.62,
    0,
    3.85,
    0.36,
    8.8,
    13.5,
    0.75,
    3.35,
    -1,
    lowerLimestoneWalls
  );

  // North Wing Courtyard-Facing Walls (Z = -5.4) — floor-to-ceiling glazing for Kitchen & Guest Bed
  addWindowWallX(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    -15.5,
    -7.2,
    -5.4,
    0,
    3.85,
    0.36,
    -14.2,
    -8.2,
    0.1,
    3.55,
    1
  );
  addWindowWallX(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    7.2,
    15.5,
    -5.4,
    0,
    3.85,
    0.36,
    8.2,
    14.2,
    0.1,
    3.55,
    1
  );

  // Salon Framing Piers flanking Central Glass Wall (Split-Face Natural Feature Stone Cladding!)
  lowerFeatureStones.push(makeBox(1.16, 3.85, 1.36, -7.0, 1.925, -5.4));
  lowerFeatureStones.push(makeBox(1.16, 3.85, 1.36, 7.0, 1.925, -5.4));
  lowerFeatureStones.push(makeBox(1.16, 3.85, 1.16, -7.0, 1.925, -11.2));
  lowerFeatureStones.push(makeBox(1.16, 3.85, 1.16, 7.0, 1.925, -11.2));

  // West Outer Limestone Wall (X = -15.32, Z: -11.8..+9.5) — Kitchen, Dining & Bath Windows
  addWindowWallZ(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    -11.8,
    -5.0,
    -15.32,
    0,
    3.85,
    0.36,
    -10.2,
    -6.8,
    1.15,
    3.25,
    -1,
    lowerLimestoneWalls
  );
  addWindowWallZ(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    -5.0,
    4.5,
    -15.32,
    0,
    3.85,
    0.36,
    -3.2,
    2.6,
    0.75,
    3.35,
    -1,
    lowerLimestoneWalls
  );
  addWindowWallZ(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    4.5,
    9.5,
    -15.32,
    0,
    3.85,
    0.36,
    6.4,
    8.4,
    1.35,
    3.25,
    -1,
    lowerLimestoneWalls
  );

  // East Outer Limestone Wall (X = +15.32, Z: -11.8..+8.5) — Guest Bedroom, Library & Bath Windows
  addWindowWallZ(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    -11.8,
    -5.0,
    15.32,
    0,
    3.85,
    0.36,
    -10.0,
    -6.6,
    0.85,
    3.25,
    1,
    lowerLimestoneWalls
  );
  addWindowWallZ(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    -5.0,
    3.5,
    15.32,
    0,
    3.85,
    0.36,
    -2.6,
    1.8,
    0.75,
    3.35,
    1,
    lowerLimestoneWalls
  );
  addWindowWallZ(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    3.5,
    8.5,
    15.32,
    0,
    3.85,
    0.36,
    5.4,
    7.2,
    1.35,
    3.25,
    1,
    lowerLimestoneWalls
  );

  // South End Walls (West Bath South Wall & East Bath South Wall with Garden Windows)
  addWindowWallX(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    -15.5,
    -12.0,
    9.32,
    0,
    3.85,
    0.36,
    -14.5,
    -12.7,
    1.0,
    3.3,
    1,
    lowerLimestoneWalls
  );
  addWindowWallX(
    lowerLimestoneWalls,
    lowerWallMullions,
    lowerWallPanes,
    12.0,
    15.5,
    8.32,
    0,
    3.85,
    0.36,
    12.7,
    14.5,
    1.0,
    3.3,
    1,
    lowerLimestoneWalls
  );

  // Architectural Base Plinth & Chimney Exterior Stack (Textured Split-Face Feature Stone)
  lowerFeatureStones.push(makeBox(1.5, 3.85, 1.5, -14.8, 1.925, -5.6));
  lowerLimestoneWalls.push(makeBox(31.2, 0.16, 0.44, 0.0, 0.08, -11.65)); // North base plinth
  lowerLimestoneWalls.push(makeBox(0.44, 0.16, 21.4, -15.36, 0.08, -1.1)); // West base plinth
  lowerLimestoneWalls.push(makeBox(0.44, 0.16, 20.4, 15.36, 0.08, -1.6)); // East base plinth

  addStaticMesh(lowerFloorGroup, lowerLimestoneWalls, limestoneMat);
  addStaticMesh(lowerFloorGroup, lowerFeatureStones, featureStoneMat);
  addStaticMesh(lowerFloorGroup, lowerWallMullions, bronzeMat);
  addStaticMesh(lowerFloorGroup, lowerWallPanes, glassMat, false, false);

  // Ground-Level Loggia Arcade Sconces
  const lowerSconces: THREE.BufferGeometry[] = [];
  for (let z = -3.8; z <= 8.0; z += 3.3) {
    lowerSconces.push(makeBox(0.1, 0.28, 0.14, -9.85, 2.35, z));
  }
  for (let z = -3.6; z <= 5.5; z += 3.6) {
    lowerSconces.push(makeBox(0.1, 0.28, 0.14, 9.85, 2.35, z));
  }
  lowerSconces.push(makeBox(0.14, 0.3, 0.1, -6.9, 2.35, -11.8));
  lowerSconces.push(makeBox(0.14, 0.3, 0.1, 6.9, 2.35, -11.8));
  addStaticMesh(lowerFloorGroup, lowerSconces, archSconceGlowMat, false, false);

  root.add(lowerFloorGroup);
  registerHit('residence', lowerFloorGroup);
  registerExplode(lowerFloorGroup, [0, 3.8, 0]);

  // ============================================================================
  // 4. INTERIOR ARCHITECTURE & FURNISHINGS (Stairs, Lower Rooms, Upper Rooms)
  // ============================================================================
  const interior = buildMansionInterior(textures, {
    plasterMat,
    travertineMat,
    featureStoneMat,
    cedarMat,
    walnutMat,
    bronzeMat,
    glassMat,
    fireEmberMat,
  });

  root.add(interior.staircaseGroup);
  root.add(interior.lowerInteriorGroup);
  root.add(interior.upperInteriorGroup);

  registerHit('residence', interior.staircaseGroup);
  registerHit('residence', interior.lowerInteriorGroup);
  registerHit('residence', interior.upperInteriorGroup);

  registerExplode(interior.staircaseGroup, [0, 5.6, 0]);
  registerExplode(interior.lowerInteriorGroup, [0, 6.6, 0]);
  registerExplode(interior.upperInteriorGroup, [0, 13.4, 0]);

  // ============================================================================
  // 5. UPPER FLOOR STRUCTURE (Slab, Travertine Terraces, Feature Stone & Recessed Windows)
  // ============================================================================
  const upperFloorGroup = new THREE.Group();
  upperFloorGroup.name = 'upper-floor-structure';

  // Intermediate Structural Floor Slabs + Horizontal Limestone Datum Band
  const slabLimestone: THREE.BufferGeometry[] = [
    makeBox(8.6, 0.34, 7.0, -11.2, 3.85, -8.3), // North-West plate
    makeBox(12.9, 0.34, 7.0, 9.05, 3.85, -8.3), // North-East plate
    makeBox(9.5, 0.34, 3.1, -2.15, 3.85, -6.35), // Central South Gallery bridge
    makeBox(9.5, 0.34, 0.6, -2.15, 3.85, -11.5), // North facade edge beam
    makeBox(6.0, 0.34, 14.3, -12.5, 3.85, 2.35), // West Wing upper floor + balcony slab
    makeBox(6.0, 0.34, 13.3, 12.5, 3.85, 1.85), // East Wing upper floor + balcony slab
    // Crisp Limestone Horizontal Cornice Band separating Ground Stone from Upper Plaster
    makeBox(31.5, 0.14, 0.18, 0.0, 3.92, -11.74),
    makeBox(0.18, 0.14, 21.4, -15.54, 3.92, -1.2),
    makeBox(0.18, 0.14, 16.5, 15.54, 3.92, -3.6),
  ];
  addStaticMesh(upperFloorGroup, slabLimestone, limestoneMat);

  // Recessed Upper Balcony & Terrace Travertine Paver Surfaces
  addStaticMesh(
    upperFloorGroup,
    [
      makeBox(12.4, 0.05, 2.7, 0.0, 4.04, -6.08), // North Gallery Terrace
      makeBox(1.9, 0.05, 13.6, -10.45, 4.04, 2.2), // West Recessed Balcony
      makeBox(1.8, 0.05, 8.2, 10.4, 4.04, 0.0), // East Recessed Balcony
      makeBox(5.9, 0.05, 4.1, 12.45, 4.04, 6.2), // South-East Pergola Sun Terrace
    ],
    travertineMat,
    false,
    true
  );

  // Ground Loggia Walnut Ceiling Soffits (Deep warm walnut beneath upper slabs)
  addStaticMesh(
    upperFloorGroup,
    [
      makeBox(2.4, 0.06, 13.9, -10.8, 3.66, 2.35),
      makeBox(2.4, 0.06, 12.9, 10.8, 3.66, 1.85),
      makeBox(12.8, 0.06, 2.2, 0.0, 3.66, -6.2),
    ],
    walnutMat,
    false,
    true
  );

  // Upper Terrace Pergola Lounge Seating (South-East Sun Terrace under timber pergola)
  addStaticMesh(
    upperFloorGroup,
    [
      makeBox(0.85, 0.18, 1.9, 11.2, 4.18, 6.3),
      makeBox(0.85, 0.18, 1.9, 13.4, 4.18, 6.3),
      makeBox(0.45, 0.34, 0.45, 12.3, 4.24, 6.1),
    ],
    cedarMat
  );
  addStaticMesh(
    upperFloorGroup,
    [
      makeBox(0.78, 0.14, 1.75, 11.2, 4.34, 6.3),
      makeBox(0.78, 0.14, 1.75, 13.4, 4.34, 6.3),
    ],
    linenCushionMat
  );

  // Upper Floor Hollow Exterior Warm Ivory Plaster Walls with Recessed Windows
  const upperPlasterWalls: THREE.BufferGeometry[] = [];
  const upperFeatureStones: THREE.BufferGeometry[] = [];
  const upperWallMullions: THREE.BufferGeometry[] = [];
  const upperWallPanes: THREE.BufferGeometry[] = [];

  // North Facade Upper Plaster (Z = -11.58)
  addWindowWallX(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    -15.5,
    -6.3,
    -11.58,
    4.02,
    3.42,
    0.34,
    -14.2,
    -8.4,
    0.93,
    3.03,
    -1,
    upperPlasterWalls
  );
  // Central Foyer Double-Height Atrium Clerestory Window (X: -6.3..+6.3, Z = -11.58)
  addWindowWallX(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    -6.3,
    6.3,
    -11.58,
    4.02,
    3.42,
    0.34,
    -2.8,
    2.8,
    0.23,
    3.13,
    -1
  );
  // Upper East Guest Suite North Window
  addWindowWallX(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    6.3,
    15.5,
    -11.58,
    4.02,
    3.42,
    0.34,
    8.4,
    13.8,
    0.73,
    3.03,
    -1,
    upperPlasterWalls
  );

  // Architectural Facade Depth: Projecting Feature Stone Atrium Blades flanking Central Window
  upperFeatureStones.push(makeBox(0.68, 3.44, 0.56, -6.3, 5.73, -11.72));
  upperFeatureStones.push(makeBox(0.68, 3.44, 0.56, 6.3, 5.73, -11.72));
  // Architectural Stone Frame Blades at Courtyard Wings
  upperFeatureStones.push(makeBox(0.54, 3.44, 0.62, -9.6, 5.73, -5.0));
  upperFeatureStones.push(makeBox(0.54, 3.44, 0.62, 9.6, 5.73, -5.0));

  // North-West & North-East Courtyard-Facing Upper Walls (Z = -5.0)
  addWindowWallX(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    -15.5,
    -6.3,
    -5.0,
    4.02,
    3.42,
    0.34,
    -11.2,
    -7.0,
    0.08,
    3.13,
    1
  );
  addWindowWallX(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    6.3,
    15.5,
    -5.0,
    4.02,
    3.42,
    0.34,
    7.0,
    11.2,
    0.08,
    3.13,
    1
  );

  // West Wing Upper Outer Plaster Wall (X = -15.32, Z: -11.7..+9.2)
  addWindowWallZ(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    -11.7,
    -4.5,
    -15.32,
    4.02,
    3.42,
    0.34,
    -10.2,
    -7.2,
    1.13,
    2.93,
    -1,
    upperPlasterWalls
  );
  addWindowWallZ(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    -4.5,
    9.2,
    -15.32,
    4.02,
    3.42,
    0.34,
    -0.5,
    5.2,
    0.88,
    2.98,
    -1,
    upperPlasterWalls
  );
  // West Wing Upper South Wall (Z = +9.02, X: -15.5..-11.5)
  addWindowWallX(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    -15.5,
    -11.5,
    9.02,
    4.02,
    3.42,
    0.34,
    -14.4,
    -12.2,
    0.18,
    3.08,
    1
  );

  // East Wing Upper Outer Plaster Wall (X = +15.32, Z: -11.7..+4.2)
  addWindowWallZ(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    -11.7,
    -4.4,
    15.32,
    4.02,
    3.3,
    0.34,
    -10.2,
    -6.8,
    0.83,
    2.88,
    1,
    upperPlasterWalls
  );
  addWindowWallZ(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    -4.4,
    4.2,
    15.32,
    4.02,
    3.3,
    0.34,
    -2.2,
    1.8,
    1.13,
    2.83,
    1,
    upperPlasterWalls
  );
  // East Upper Suite South Terrace Glazed Wall (Z = +4.05, X: +11.4..+15.5)
  addWindowWallX(
    upperPlasterWalls,
    upperWallMullions,
    upperWallPanes,
    11.4,
    15.5,
    4.05,
    4.02,
    3.3,
    0.34,
    11.9,
    14.7,
    0.08,
    2.98,
    1
  );

  // Upper Chimney Stack continuation in Split-Face Natural Stone + Bronze Flue Cap
  upperFeatureStones.push(makeBox(1.5, 4.5, 1.5, -14.8, 6.25, -5.6));
  upperWallMullions.push(makeBox(1.62, 0.14, 1.62, -14.8, 8.55, -5.6));

  addStaticMesh(upperFloorGroup, upperPlasterWalls, plasterMat);
  addStaticMesh(upperFloorGroup, upperFeatureStones, featureStoneMat);
  addStaticMesh(upperFloorGroup, upperWallMullions, bronzeMat);
  addStaticMesh(upperFloorGroup, upperWallPanes, glassMat, false, false);

  // Balcony Recessed Warm Wall Sconces
  addStaticMesh(
    upperFloorGroup,
    [
      makeBox(0.08, 0.26, 0.12, -11.35, 5.85, 0.0),
      makeBox(0.08, 0.26, 0.12, -11.35, 5.85, 5.0),
      makeBox(0.08, 0.26, 0.12, 11.15, 5.85, 0.0),
      makeBox(0.12, 0.26, 0.08, -3.5, 5.85, -7.35),
      makeBox(0.12, 0.26, 0.08, 3.5, 5.85, -7.35),
    ],
    archSconceGlowMat,
    false,
    false
  );

  root.add(upperFloorGroup);
  registerHit('residence', upperFloorGroup);
  registerExplode(upperFloorGroup, [0, 10.6, 0]);

  // ============================================================================
  // 6. ROOF SECTIONS (Stepped Fascia Overhangs, Walnut Soffits & Outrigger Ribs)
  // ============================================================================
  const roofNorthGroup = new THREE.Group();
  roofNorthGroup.name = 'roof-north-section';
  addStaticMesh(
    roofNorthGroup,
    [
      makeBox(33.2, 0.34, 9.9, 0.0, 7.63, -8.3),
      makeBox(33.2, 0.28, 0.3, 0.0, 7.92, -3.5),
      makeBox(33.2, 0.28, 0.3, 0.0, 7.92, -13.1),
    ],
    plasterMat
  );
  addStaticMesh(
    roofNorthGroup,
    [makeBox(32.6, 0.06, 9.3, 0.0, 7.43, -8.3)],
    walnutMat,
    false,
    true
  );
  const northRoofBronze: THREE.BufferGeometry[] = [
    makeBox(33.3, 0.14, 9.98, 0.0, 7.79, -8.3),
  ];
  for (let x = -14.0; x <= 14.1; x += 4.0) {
    northRoofBronze.push(makeBox(0.1, 0.08, 1.3, x, 7.41, -4.15));
    northRoofBronze.push(makeBox(0.1, 0.08, 1.3, x, 7.41, -12.45));
  }
  addStaticMesh(roofNorthGroup, northRoofBronze, bronzeMat);
  addStaticMesh(
    roofNorthGroup,
    [
      makeBox(31.6, 0.04, 0.1, 0.0, 7.39, -4.05),
      makeBox(31.6, 0.04, 0.1, 0.0, 7.39, -12.55),
    ],
    soffitLightMat,
    false,
    false
  );
  root.add(roofNorthGroup);
  registerHit('upper_terraces', roofNorthGroup);
  registerExplode(roofNorthGroup, [0, 17.8, -2.2]);

  const roofWestGroup = new THREE.Group();
  roofWestGroup.name = 'roof-west-section';
  addStaticMesh(
    roofWestGroup,
    [
      makeBox(7.5, 0.34, 16.0, -12.6, 7.63, 2.2),
      makeBox(0.3, 0.28, 16.0, -16.2, 7.92, 2.2),
    ],
    plasterMat
  );
  addStaticMesh(
    roofWestGroup,
    [makeBox(6.9, 0.06, 15.4, -12.6, 7.43, 2.2)],
    walnutMat,
    false,
    true
  );
  const westRoofBronze: THREE.BufferGeometry[] = [
    makeBox(7.58, 0.14, 16.08, -12.6, 7.79, 2.2),
  ];
  for (let z = -3.0; z <= 8.5; z += 3.8) {
    westRoofBronze.push(makeBox(1.3, 0.08, 0.1, -9.45, 7.41, z));
  }
  addStaticMesh(roofWestGroup, westRoofBronze, bronzeMat);
  addStaticMesh(
    roofWestGroup,
    [makeBox(0.1, 0.04, 14.6, -9.35, 7.39, 2.2)],
    soffitLightMat,
    false,
    false
  );
  root.add(roofWestGroup);
  registerHit('upper_terraces', roofWestGroup);
  registerExplode(roofWestGroup, [-2.8, 17.4, 1.4]);

  const roofEastGroup = new THREE.Group();
  roofEastGroup.name = 'roof-east-section';
  addStaticMesh(
    roofEastGroup,
    [
      makeBox(7.1, 0.34, 10.6, 12.5, 7.45, -0.3),
      makeBox(0.3, 0.28, 10.6, 15.9, 7.72, -0.3),
    ],
    plasterMat
  );
  addStaticMesh(
    roofEastGroup,
    [makeBox(6.5, 0.06, 10.0, 12.5, 7.25, -0.3)],
    walnutMat,
    false,
    true
  );
  addStaticMesh(
    roofEastGroup,
    [makeBox(7.18, 0.14, 10.68, 12.5, 7.6, -0.3)],
    bronzeMat
  );
  // East Pergola Timber Louvers + Evening Pergola Cove
  const pergolaCedar: THREE.BufferGeometry[] = [];
  for (let z = 4.5; z <= 8.2; z += 0.58) {
    pergolaCedar.push(makeBox(5.2, 0.18, 0.1, 12.1, 7.12, z));
  }
  pergolaCedar.push(makeBox(0.24, 0.24, 4.4, 9.65, 6.95, 6.3));
  addStaticMesh(roofEastGroup, pergolaCedar, cedarMat);
  addStaticMesh(
    roofEastGroup,
    [
      makeBox(0.1, 0.04, 9.4, 9.35, 7.22, -0.3),
      makeBox(0.08, 0.04, 4.0, 9.65, 6.82, 6.3),
    ],
    soffitLightMat,
    false,
    false
  );
  root.add(roofEastGroup);
  registerHit('upper_terraces', roofEastGroup);
  registerExplode(roofEastGroup, [2.8, 17.0, 1.0]);

  // ============================================================================
  // 7. EXTERIOR FACADE ELEMENTS (Depth, Pivot Door, Stone Piers & Balustrades)
  // ============================================================================

  // -- A. North Arrival Facade: Entry Glass, Porte-Cochère Canopy, Pivot Door & Stone Piers --
  const facadeNorthGroup = new THREE.Group();
  facadeNorthGroup.name = 'facade-north-entry';

  const northEntryArcade = createMoroccanArcadeGeometry(3, 4.1, 3.85, 0.52, 2.9, 2.25, 3.4);
  northEntryArcade.translate(0, 0, -11.9);
  addStaticMesh(
    facadeNorthGroup,
    [
      northEntryArcade,
      makeBox(5.2, 0.12, 1.4, 0.0, 0.06, -12.0), // Welcoming entry threshold step
    ],
    limestoneMat
  );
  // Split-Face Natural Stone Porte-Cochère Piers
  addStaticMesh(
    facadeNorthGroup,
    [
      makeBox(0.92, 3.85, 0.92, -4.9, 1.925, -16.1),
      makeBox(0.92, 3.85, 0.92, 4.9, 1.925, -16.1),
    ],
    featureStoneMat
  );
  addStaticMesh(facadeNorthGroup, [makeBox(11.8, 0.34, 5.4, 0.0, 3.86, -14.5)], plasterMat);
  addStaticMesh(
    facadeNorthGroup,
    [makeBox(11.1, 0.06, 4.9, 0.0, 3.67, -14.5)],
    walnutMat,
    false,
    true
  );
  addStaticMesh(
    facadeNorthGroup,
    [
      makeBox(10.2, 0.04, 0.1, 0.0, 3.63, -16.65),
      makeBox(10.2, 0.04, 0.1, 0.0, 3.63, -12.35),
    ],
    soffitLightMat,
    false,
    false
  );

  // Grand Walnut Pivot Front Entrance Door + Tall Bronze Portal Frame
  const northGlazingMullions: THREE.BufferGeometry[] = [
    makeBox(11.86, 0.12, 5.46, 0.0, 4.02, -14.5), // Canopy dark bronze coping trim
    makeBox(1.0, 0.12, 1.0, -4.9, 0.06, -16.1), // Pier base bronze collar
    makeBox(1.0, 0.12, 1.0, 4.9, 0.06, -16.1),
    makeBox(0.14, 3.8, 0.22, -1.0, 1.9, -11.2), // Pivot portal left jamb
    makeBox(0.14, 3.8, 0.22, 1.0, 1.9, -11.2), // Pivot portal right jamb
    makeBox(2.14, 0.14, 0.22, 0.0, 3.74, -11.2), // Pivot portal transom header
    makeBox(0.05, 1.8, 0.16, 0.62, 1.55, -11.2), // Vertical architectural door handle
  ];
  for (let x = -6.4; x <= 6.45; x += 2.13) {
    if (Math.abs(x) > 0.8) {
      northGlazingMullions.push(makeBox(0.09, 3.8, 0.14, x, 1.9, -11.2));
    }
  }
  addStaticMesh(facadeNorthGroup, northGlazingMullions, bronzeMat);
  // Pivot Walnut Door Leaf at center (x: -0.92..+0.92) + flanking sidelight glass
  addStaticMesh(facadeNorthGroup, [makeBox(1.86, 3.62, 0.09, 0.0, 1.85, -11.2)], walnutMat);
  addStaticMesh(
    facadeNorthGroup,
    [
      makeBox(5.35, 3.68, 0.04, -3.72, 1.9, -11.2),
      makeBox(5.35, 3.68, 0.04, 3.72, 1.9, -11.2),
    ],
    glassMat,
    false,
    false
  );

  root.add(facadeNorthGroup);
  registerHit('motor_court', facadeNorthGroup);
  registerExplode(facadeNorthGroup, [0, 3.8, -8.5]);

  // -- B. South Courtyard Salon Glazing Wall --
  const facadeSouthGroup = new THREE.Group();
  facadeSouthGroup.name = 'facade-south-salon-glass';
  const southMullions: THREE.BufferGeometry[] = [];
  for (let x = -6.4; x <= 6.45; x += 2.13) {
    southMullions.push(makeBox(0.1, 3.8, 0.16, x, 1.9, -5.4));
  }
  southMullions.push(makeBox(12.9, 0.12, 0.18, 0, 3.74, -5.4));
  southMullions.push(makeBox(12.9, 0.08, 0.18, 0, 0.06, -5.4));
  addStaticMesh(facadeSouthGroup, southMullions, bronzeMat);
  addStaticMesh(
    facadeSouthGroup,
    [makeBox(12.7, 3.68, 0.04, 0, 1.9, -5.4)],
    glassMat,
    false,
    false
  );
  root.add(facadeSouthGroup);
  registerHit('residence', facadeSouthGroup);
  registerExplode(facadeSouthGroup, [0, 3.8, 6.2]);

  // -- C. West Arched Loggia, Wing Sliding Glass & Mashrabiya Screens --
  const facadeWestGroup = new THREE.Group();
  facadeWestGroup.name = 'facade-west-arcade';
  const westArcadeGeo = createMoroccanArcadeGeometry(4, 3.3, 3.85, 0.56, 2.45, 2.15, 3.35);
  westArcadeGeo.rotateY(Math.PI / 2);
  westArcadeGeo.translate(-9.55, 0, 2.6);
  addStaticMesh(
    facadeWestGroup,
    [westArcadeGeo, makeBox(0.72, 0.1, 13.4, -9.55, 0.05, 2.6)],
    limestoneMat
  );

  const westMullions: THREE.BufferGeometry[] = [];
  for (let z = -3.8; z <= 8.2; z += 2.4) {
    westMullions.push(makeBox(0.14, 3.75, 0.1, -12.05, 1.88, z));
    westMullions.push(makeBox(0.14, 3.55, 0.1, -11.55, 5.62, z));
  }
  addStaticMesh(facadeWestGroup, westMullions, bronzeMat);
  addStaticMesh(
    facadeWestGroup,
    [
      makeBox(0.04, 3.68, 12.4, -12.05, 1.88, 2.2),
      makeBox(0.04, 3.45, 12.2, -11.55, 5.62, 2.2),
    ],
    glassMat,
    false,
    false
  );
  addStaticMesh(
    facadeWestGroup,
    [
      makeBox(0.05, 3.35, 3.2, -9.6, 5.65, 6.2),
      makeBox(0.05, 3.35, 2.9, -9.6, 5.65, -1.8),
    ],
    mashrabiyaMat,
    true,
    true
  );
  addStaticMesh(
    facadeWestGroup,
    [makeBox(0.08, 0.04, 13.0, -9.85, 3.64, 2.4)],
    soffitLightMat,
    false,
    false
  );

  root.add(facadeWestGroup);
  registerHit('loggia_arches', facadeWestGroup);
  registerExplode(facadeWestGroup, [-8.2, 4.4, 0]);

  // -- D. East Arched Loggia, Wing Sliding Glass & Mashrabiya Screen --
  const facadeEastGroup = new THREE.Group();
  facadeEastGroup.name = 'facade-east-arcade';
  const eastArcadeGeo = createMoroccanArcadeGeometry(3, 3.6, 3.85, 0.56, 2.65, 2.15, 3.35);
  eastArcadeGeo.rotateY(Math.PI / 2);
  eastArcadeGeo.translate(9.55, 0, 1.4);
  addStaticMesh(
    facadeEastGroup,
    [eastArcadeGeo, makeBox(0.72, 0.1, 11.0, 9.55, 0.05, 1.4)],
    limestoneMat
  );

  const eastMullions: THREE.BufferGeometry[] = [];
  for (let z = -3.8; z <= 7.0; z += 2.7) {
    eastMullions.push(makeBox(0.14, 3.75, 0.1, 12.05, 1.88, z));
  }
  for (let z = -3.8; z <= 3.8; z += 2.5) {
    eastMullions.push(makeBox(0.14, 3.4, 0.1, 11.35, 5.55, z));
  }
  addStaticMesh(facadeEastGroup, eastMullions, bronzeMat);
  addStaticMesh(
    facadeEastGroup,
    [
      makeBox(0.04, 3.68, 11.4, 12.05, 1.88, 1.8),
      makeBox(0.04, 3.35, 8.0, 11.35, 5.55, 0.0),
    ],
    glassMat,
    false,
    false
  );
  addStaticMesh(
    facadeEastGroup,
    [makeBox(0.05, 3.35, 3.1, 9.6, 5.65, -2.0)],
    mashrabiyaMat,
    true,
    true
  );
  addStaticMesh(
    facadeEastGroup,
    [makeBox(0.08, 0.04, 11.2, 9.85, 3.64, 1.5)],
    soffitLightMat,
    false,
    false
  );

  root.add(facadeEastGroup);
  registerHit('loggia_arches', facadeEastGroup);
  registerExplode(facadeEastGroup, [8.2, 4.4, 0]);

  // -- E. Central Upper Gallery Glass & Architectural Balcony Balustrades --
  const facadeBalconyGroup = new THREE.Group();
  facadeBalconyGroup.name = 'facade-upper-balustrades';
  const balMullions: THREE.BufferGeometry[] = [];
  for (let x = -6.0; x <= 6.05; x += 2.0) {
    balMullions.push(makeBox(0.09, 3.4, 0.14, x, 5.72, -7.45));
  }
  // Top bronze handrails & bottom structural base shoe channels
  balMullions.push(makeBox(12.4, 0.055, 0.08, 0.0, 5.03, -4.72));
  balMullions.push(makeBox(12.4, 0.08, 0.09, 0.0, 4.06, -4.72));
  balMullions.push(makeBox(0.08, 0.055, 13.8, -9.45, 5.03, 2.2));
  balMullions.push(makeBox(0.09, 0.08, 13.8, -9.45, 4.06, 2.2));
  balMullions.push(makeBox(0.08, 0.055, 12.8, 9.45, 5.03, 1.8));
  balMullions.push(makeBox(0.09, 0.08, 12.8, 9.45, 4.06, 1.8));
  balMullions.push(makeBox(6.2, 0.055, 0.08, 12.4, 5.03, 8.2));
  balMullions.push(makeBox(6.2, 0.08, 0.09, 12.4, 4.06, 8.2));
  // Intermediate bronze balustrade stanchions
  for (let x = -6.0; x <= 6.05; x += 2.0) {
    balMullions.push(makeBox(0.045, 0.98, 0.06, x, 4.54, -4.72));
  }
  for (let z = -4.2; z <= 8.6; z += 2.56) {
    balMullions.push(makeBox(0.06, 0.98, 0.045, -9.45, 4.54, z));
  }
  for (let z = -4.2; z <= 8.0; z += 2.44) {
    balMullions.push(makeBox(0.06, 0.98, 0.045, 9.45, 4.54, z));
  }
  for (let x = 9.5; x <= 15.5; x += 2.0) {
    balMullions.push(makeBox(0.045, 0.98, 0.06, x, 4.54, 8.2));
  }
  addStaticMesh(facadeBalconyGroup, balMullions, bronzeMat);
  addStaticMesh(
    facadeBalconyGroup,
    [
      makeBox(12.0, 3.4, 0.04, 0, 5.72, -7.45),
      makeBox(12.4, 0.96, 0.04, 0.0, 4.54, -4.72),
      makeBox(0.04, 0.96, 13.8, -9.45, 4.54, 2.2),
      makeBox(0.04, 0.96, 12.8, 9.45, 4.54, 1.8),
      makeBox(6.2, 0.96, 0.04, 12.4, 4.54, 8.2),
    ],
    balconyGlassMat,
    false,
    false
  );
  addStaticMesh(
    facadeBalconyGroup,
    [
      makeBox(2.4, 3.45, 0.05, -7.8, 5.65, -7.1),
      makeBox(2.4, 3.45, 0.05, 7.8, 5.65, -7.1),
    ],
    mashrabiyaMat,
    true,
    true
  );

  root.add(facadeBalconyGroup);
  registerHit('upper_terraces', facadeBalconyGroup);
  registerExplode(facadeBalconyGroup, [0, 10.6, 5.2]);

  // ============================================================================
  // 8. COORDINATED NON-SHADOW-CASTING POINT LIGHTS (Synchronized With Groups!)
  // ============================================================================
  const makePt = (
    parent: THREE.Object3D,
    color: string,
    x: number,
    y: number,
    z: number,
    distance: number,
    decay = 1.5
  ) => {
    const pt = new THREE.PointLight(color, 0, distance, decay);
    pt.position.set(x, y, z);
    parent.add(pt);
    return pt;
  };

  // Warm Interior Lighting across all rooms & floors (moves cleanly with floors in Exploded View)
  const interiorPointLights = [
    makePt(lowerFloorGroup, '#FFBD73', 0.0, 4.0, -8.5, 25, 1.4), // Double-height Foyer + Living Salon
    makePt(lowerFloorGroup, '#FFB86A', -11.8, 2.9, -2.5, 22, 1.45), // Kitchen + Formal Dining
    makePt(lowerFloorGroup, '#FFB86A', 11.8, 2.9, -2.5, 22, 1.45), // Ground Guest Bed + Library/Study
    makePt(upperFloorGroup, '#FFC27E', -11.5, 6.2, -1.8, 22, 1.45), // Master Suite + Master Spa Bath
    makePt(upperFloorGroup, '#FFC27E', 9.2, 6.1, -5.5, 22, 1.45), // Upper Gallery + East Guest Suite
  ];

  // Exterior Architectural & Balcony Lighting
  const exteriorArchLights = [
    makePt(facadeNorthGroup, '#FFB362', 0.0, 3.4, -15.2, 26, 1.45), // Porte-Cochère & North Entry
  ];

  // Garden, Arcade & Pathway Lighting
  const gardenPathLights = [
    makePt(foundationGroup, '#FFA95A', -14.8, 2.6, 5.5, 26, 1.4), // West Arcade & Garden Olive Grove
    makePt(foundationGroup, '#FFA95A', 14.8, 2.6, 4.5, 26, 1.4), // East Arcade & Garden Olive Grove
  ];

  // Swimming Pool Underwater Lighting
  const poolPointLights = [
    makePt(foundationGroup, '#33D4E4', 0.0, -0.35, 4.7, 22, 1.45), // Pool Underwater Aqua Illumination
  ];

  // Sunken Fire Lounge & South Stepping-Stone Pathway Lighting
  const fireLoungeLights = [
    makePt(foundationGroup, '#FF8F45', -5.9, 1.1, 9.7, 18, 1.45), // Fire Lounge & South Path
  ];

  const setExplodeFactor = (factor: number) => {
    const t = Math.max(0, Math.min(1, factor));
    for (let i = 0; i < explodeParts.length; i++) {
      const p = explodeParts[i];
      p.obj.position.copy(p.basePos).addScaledVector(p.explodeOffset, t);
    }
  };

  return {
    root,
    hitGroups,
    hitProxyMap,
    lods: landscape.lods,
    waterSurface,
    waterSurfaceMat,
    waterNormalMap: textures.waterRippleNormalMap,
    lights: {
      interiorPointLights,
      exteriorArchLights,
      gardenPathLights,
      poolPointLights,
      fireLoungeLights,
      interiorGlowMat,
      interiorLampGlowMat: interior.interiorLampGlowMat,
      soffitLightMat,
      archSconceGlowMat,
      poolGlowMat,
      bollardGlowMat,
      gardenUplightMat,
      fireEmberMat,
    },
    setExplodeFactor,
    dispose: () => {
      hitProxyMap.clear();
      explodeParts.length = 0;
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      interior.disposables.geometries.forEach((g) => g.dispose());
      interior.disposables.materials.forEach((m) => m.dispose());
      landscape.disposables.geometries.forEach((g) => g.dispose());
      landscape.disposables.materials.forEach((m) => m.dispose());
    },
  };
}
