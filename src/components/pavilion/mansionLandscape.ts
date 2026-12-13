import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { PavilionTextureSet } from './pavilionTextures';

export interface MansionLandscapeResult {
  group: THREE.Group;
  lods: THREE.LOD[];
  gardenHitTargets: THREE.Object3D[];
  motorCourtHitTargets: THREE.Object3D[];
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

function hash2d(x: number, z: number): number {
  const s = Math.sin(x * 127.1 + z * 311.7) * 43758.5453123;
  return s - Math.floor(s);
}

/**
 * Estate datum:
 * - Villa & courtyard deck sit flat at y = 0.0
 * - Swimming pool recess (X: -3.7..+3.7, Z: -1.9..+11.3) drops cleanly to y = -1.38 so lawn never clips water
 * - Arrival motor court (X: -12.5..+12.5, Z: -27..-11.5) sits flat at y = 0.0
 * - Surrounding Mediterranean hillside rises gently beyond the walled estate terrace
 */
export function groundHeightAt(x: number, z: number): number {
  // Swimming pool recess cutout
  if (x >= -3.8 && x <= 3.8 && z >= -2.0 && z <= 11.4) {
    return -1.42;
  }

  // Entry reflecting pools recess
  if (z >= -17.2 && z <= -12.2 && ((x >= -7.5 && x <= -2.9) || (x >= 2.9 && x <= 7.5))) {
    return -0.35;
  }

  // Flat estate terrace core covering villa, courtyard, motor court, and main garden parterres
  const coreX = Math.max(0, Math.abs(x) - 21);
  const coreZ = Math.max(0, Math.abs(z - 1) - 24);
  const distFromCore = Math.hypot(coreX, coreZ);
  if (distFromCore <= 0.01) {
    return -0.02;
  }

  // Smooth transition outside driveway corridor (north-west curved arrival)
  const drivewayClearance = Math.abs(x - (-0.004 * Math.pow(Math.min(0, z + 24), 2)));
  const drivewayMask = z < -22 && drivewayClearance < 5.5 ? 0.18 : 1.0;

  const t = Math.min(1, distFromCore / 28);
  const hill =
    (t * t * 3.4 +
      Math.sin(x * 0.045) * Math.cos(z * 0.04) * 1.45 * t +
      Math.cos((x + z) * 0.03) * 0.9 * t) *
    drivewayMask;

  return -0.02 + hill;
}

function isInsideBlockedZone(x: number, z: number): boolean {
  // Main villa & courtyard paved deck footprint
  if (x >= -17.5 && x <= 17.5 && z >= -13.0 && z <= 13.8) return true;
  // North motor court
  if (x >= -13.5 && x <= 13.5 && z >= -28.0 && z <= -12.0) return true;
  // Winding arrival driveway corridor
  if (z < -25 && z > -76) {
    const roadCenter = -0.008 * Math.pow(z + 25, 2) * 0.25;
    if (Math.abs(x - roadCenter) < 4.4) return true;
  }
  // Keep camera sightlines crystal clear for Ground Level, Courtyard & Upper Terrace presets
  if (Math.hypot(x - -19.5, z - 22.5) < 4.5) return true;
  if (Math.hypot(x - 6.8, z - 12.8) < 3.5) return true;
  if (x >= -20 && x <= 2 && z >= 10 && z <= 23 && Math.abs((z - 22.5) - ((x + 19.5) * -1.15)) < 3.2) {
    return true;
  }
  return false;
}

export function buildMansionLandscape(textures: PavilionTextureSet): MansionLandscapeResult {
  const group = new THREE.Group();
  group.name = 'mansion-landscape';

  const lods: THREE.LOD[] = [];
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const gardenHitTargets: THREE.Object3D[] = [];
  const motorCourtHitTargets: THREE.Object3D[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };

  // 1. Estate Terrain Mesh (160m x 160m)
  const terrainGeo = trackGeo(new THREE.PlaneGeometry(160, 160, 112, 112));
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.getAttribute('position');
  const colors = new Float32Array(posAttr.count * 3);
  const cLawn = new THREE.Color('#6F894D');
  const cOliveHill = new THREE.Color('#7B8958');
  const cDryRim = new THREE.Color('#979468');
  const tempColor = new THREE.Color();

  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    const z = posAttr.getZ(i);
    const y = groundHeightAt(x, z);
    posAttr.setY(i, y);

    const dist = Math.hypot(x, z);
    if (dist < 28) {
      tempColor.copy(cLawn);
    } else if (dist < 52) {
      tempColor.lerpColors(cLawn, cOliveHill, (dist - 28) / 24);
    } else {
      tempColor.lerpColors(cOliveHill, cDryRim, Math.min(1, (dist - 52) / 35));
    }
    const jitter = (hash2d(x * 0.5, z * 0.5) - 0.5) * 0.04;
    colors[i * 3] = Math.min(1, Math.max(0, tempColor.r + jitter));
    colors[i * 3 + 1] = Math.min(1, Math.max(0, tempColor.g + jitter));
    colors[i * 3 + 2] = Math.min(1, Math.max(0, tempColor.b + jitter));
  }
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  terrainGeo.computeVertexNormals();

  const terrainMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.lawnGrassMap,
      vertexColors: true,
      roughness: 0.92,
      metalness: 0.0,
    })
  );
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.name = 'estate-lawns';
  group.add(terrainMesh);
  gardenHitTargets.push(terrainMesh);

  // 2. Curved North Arrival Driveway + Motor Court Apron
  const drivewayShape = new THREE.Shape();
  drivewayShape.moveTo(-11.5, -12.0);
  drivewayShape.lineTo(11.5, -12.0);
  drivewayShape.lineTo(11.5, -24.5);
  drivewayShape.bezierCurveTo(11.5, -27.5, 4.2, -28.0, 3.3, -36.0);
  drivewayShape.bezierCurveTo(2.4, -46.0, -2.6, -56.0, -5.8, -74.0);
  drivewayShape.lineTo(-11.4, -74.0);
  drivewayShape.bezierCurveTo(-8.2, -56.0, -3.2, -46.0, -3.3, -36.0);
  drivewayShape.bezierCurveTo(-3.4, -28.0, -11.5, -27.5, -11.5, -24.5);
  drivewayShape.closePath();

  const drivewayGeo = trackGeo(new THREE.ShapeGeometry(drivewayShape, 24));
  drivewayGeo.rotateX(Math.PI / 2);
  const dPos = drivewayGeo.getAttribute('position');
  for (let i = 0; i < dPos.count; i++) {
    const dx = dPos.getX(i);
    const dz = dPos.getZ(i);
    dPos.setY(i, Math.max(0.015, groundHeightAt(dx, dz) + 0.03));
  }
  drivewayGeo.computeVertexNormals();

  const drivewayMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.drivewayPaverMap,
      roughness: 0.78,
      metalness: 0.04,
      side: THREE.DoubleSide,
    })
  );
  const drivewayMesh = new THREE.Mesh(drivewayGeo, drivewayMat);
  drivewayMesh.receiveShadow = true;
  drivewayMesh.name = 'arrival-driveway';
  group.add(drivewayMesh);
  motorCourtHitTargets.push(drivewayMesh);

  // 3. Limestone Perimeter Estate Walls, Terraced Planters & Stepping-Stone Garden Paths
  const limestoneMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: textures.limestoneMap,
      roughness: 0.76,
      metalness: 0.03,
    })
  );

  const stoneParts: THREE.BufferGeometry[] = [];
  const pushBox = (w: number, h: number, d: number, x: number, y: number, z: number, ry = 0) => {
    const b = new THREE.BoxGeometry(w, h, d);
    if (ry !== 0) b.rotateY(ry);
    b.translate(x, y, z);
    stoneParts.push(b);
  };

  // Low Mediterranean perimeter walls enclosing the private estate compound
  pushBox(56, 1.35, 0.55, 0, 0.65, 29.0); // South garden boundary
  pushBox(0.55, 1.35, 58, -28.0, 0.65, 0.0); // West boundary
  pushBox(0.55, 1.35, 58, 28.0, 0.65, 0.0); // East boundary
  pushBox(20, 1.35, 0.55, -18.0, 0.65, -28.5); // North-west wall
  pushBox(20, 1.35, 0.55, 18.0, 0.65, -28.5); // North-east wall
  // Entry gate piers
  pushBox(1.3, 2.5, 1.3, -8.2, 1.25, -28.5);
  pushBox(1.3, 2.5, 1.3, 8.2, 1.25, -28.5);

  // Garden terraced planter curbs around the south courtyard lawn
  pushBox(7.2, 0.42, 0.35, -11.8, 0.21, 14.2);
  pushBox(7.2, 0.42, 0.35, 11.8, 0.21, 14.2);
  pushBox(0.35, 0.42, 7.6, -15.2, 0.21, 18.0);
  pushBox(0.35, 0.42, 7.6, 15.2, 0.21, 18.0);

  // Limestone stepping-stone garden walkways extending south & east
  for (let i = 0; i < 8; i++) {
    pushBox(1.45, 0.08, 0.85, 0, 0.03, 14.2 + i * 1.45);
  }
  for (let i = 0; i < 6; i++) {
    pushBox(0.95, 0.08, 1.25, 16.5 + i * 1.45, 0.03, 4.5);
    pushBox(0.95, 0.08, 1.25, -16.5 - i * 1.45, 0.03, 4.5);
  }

  const gardenStoneGeo = trackGeo(mergeSafe(stoneParts));
  stoneParts.forEach((p) => p.dispose());
  const gardenStoneMesh = new THREE.Mesh(gardenStoneGeo, limestoneMat);
  gardenStoneMesh.castShadow = true;
  gardenStoneMesh.receiveShadow = true;
  group.add(gardenStoneMesh);
  gardenHitTargets.push(gardenStoneMesh);

  // 4. Shared Materials for Instanced Vegetation & LOD Specimens
  const trunkMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#5C4A3A',
      roughness: 0.94,
      metalness: 0.0,
    })
  );
  const oliveLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#73855E', // Silvery-sage Mediterranean olive foliage
      roughness: 0.82,
      metalness: 0.02,
    })
  );
  const cypressLeafMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#354F32', // Deep Tuscan Italian cypress green
      roughness: 0.84,
      metalness: 0.0,
    })
  );
  const shrubMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: '#FFFFFF', // Tinted per instance (olive rosemary, lavender, bougainvillea)
      roughness: 0.86,
      metalness: 0.0,
    })
  );

  // 5. Level-of-Detail (THREE.LOD) Hero Specimen Olive & Cypress Trees Around Courtyard & Motor Court
  // High (0-32m): Sculpted trunk + multi-branch crown; Medium (32-62m): Simplified crown; Low (>62m): Billboard silhouette
  const oliveTrunkHi = trackGeo(
    mergeSafe([
      (() => {
        const g = new THREE.CylinderGeometry(0.18, 0.34, 2.2, 8);
        g.translate(0, 1.1, 0);
        return g;
      })(),
      (() => {
        const g = new THREE.CylinderGeometry(0.1, 0.16, 1.4, 6);
        g.rotateZ(0.45);
        g.translate(-0.42, 2.25, 0.15);
        return g;
      })(),
      (() => {
        const g = new THREE.CylinderGeometry(0.1, 0.16, 1.35, 6);
        g.rotateZ(-0.42);
        g.translate(0.4, 2.2, -0.15);
        return g;
      })(),
    ])
  );
  const oliveCanopyHi = trackGeo(
    mergeSafe([
      (() => {
        const g = new THREE.IcosahedronGeometry(1.45, 1);
        g.scale(1.25, 0.72, 1.15);
        g.translate(0, 3.25, 0);
        return g;
      })(),
      (() => {
        const g = new THREE.IcosahedronGeometry(1.05, 1);
        g.scale(1.1, 0.75, 1.0);
        g.translate(-1.05, 2.95, 0.45);
        return g;
      })(),
      (() => {
        const g = new THREE.IcosahedronGeometry(1.0, 1);
        g.scale(1.1, 0.72, 1.0);
        g.translate(1.05, 2.9, -0.4);
        return g;
      })(),
    ])
  );
  const oliveCanopyMed = trackGeo(
    (() => {
      const g = new THREE.IcosahedronGeometry(1.85, 0);
      g.scale(1.2, 0.7, 1.15);
      g.translate(0, 3.05, 0);
      return g;
    })()
  );
  const oliveLowGeo = trackGeo(
    (() => {
      const g = new THREE.ConeGeometry(1.8, 3.6, 5);
      g.translate(0, 2.0, 0);
      return g;
    })()
  );

  const cypressHiGeo = trackGeo(
    mergeSafe([
      (() => {
        const g = new THREE.ConeGeometry(0.92, 6.2, 8);
        g.translate(0, 4.2, 0);
        return g;
      })(),
      (() => {
        const g = new THREE.CylinderGeometry(0.55, 0.88, 2.0, 8);
        g.translate(0, 1.7, 0);
        return g;
      })(),
    ])
  );
  const cypressMedGeo = trackGeo(
    (() => {
      const g = new THREE.ConeGeometry(0.9, 6.8, 6);
      g.translate(0, 3.8, 0);
      return g;
    })()
  );
  const cypressLowGeo = trackGeo(
    (() => {
      const g = new THREE.ConeGeometry(0.9, 6.6, 4);
      g.translate(0, 3.6, 0);
      return g;
    })()
  );

  const heroOliveCoords: [number, number, number][] = [
    [-19.8, 8.5, 1.05],
    [-19.2, -3.5, 1.12],
    [19.6, 9.2, 1.08],
    [19.2, -4.5, 0.98],
    [-11.8, -17.5, 1.02],
    [11.8, -17.5, 1.04],
    [-9.8, 17.5, 1.15],
    [10.8, 18.2, 1.1],
  ];

  heroOliveCoords.forEach(([x, z, scale], idx) => {
    const lod = new THREE.LOD();
    const y = groundHeightAt(x, z);
    lod.position.set(x, y, z);
    lod.rotation.y = idx * 1.1;
    lod.scale.setScalar(scale);

    const hiGroup = new THREE.Group();
    const tMesh = new THREE.Mesh(oliveTrunkHi, trunkMat);
    tMesh.castShadow = true;
    const cMesh = new THREE.Mesh(oliveCanopyHi, oliveLeafMat);
    cMesh.castShadow = true;
    cMesh.receiveShadow = true;
    hiGroup.add(tMesh, cMesh);

    const medGroup = new THREE.Group();
    const mTrunk = new THREE.Mesh(oliveTrunkHi, trunkMat);
    const mCanopy = new THREE.Mesh(oliveCanopyMed, oliveLeafMat);
    mCanopy.castShadow = true;
    medGroup.add(mTrunk, mCanopy);

    const lowMesh = new THREE.Mesh(oliveLowGeo, oliveLeafMat);

    lod.addLevel(hiGroup, 0);
    lod.addLevel(medGroup, 34);
    lod.addLevel(lowMesh, 68);
    group.add(lod);
    lods.push(lod);
    gardenHitTargets.push(lod);
  });

  const heroCypressCoords: [number, number, number][] = [
    [-22.5, -12.0, 1.05],
    [-22.5, -18.5, 1.12],
    [-22.5, 2.0, 0.98],
    [22.5, -12.0, 1.08],
    [22.5, -18.5, 1.02],
    [22.5, 2.0, 1.1],
    [-10.8, -28.0, 1.15],
    [10.8, -28.0, 1.12],
    [17.8, 17.5, 1.0],
    [-17.8, 22.0, 1.08],
  ];

  heroCypressCoords.forEach(([x, z, scale], idx) => {
    const lod = new THREE.LOD();
    lod.position.set(x, groundHeightAt(x, z), z);
    lod.rotation.y = idx * 0.7;
    lod.scale.setScalar(scale);

    const hi = new THREE.Mesh(cypressHiGeo, cypressLeafMat);
    hi.castShadow = true;
    hi.receiveShadow = true;

    const med = new THREE.Mesh(cypressMedGeo, cypressLeafMat);
    med.castShadow = true;

    const low = new THREE.Mesh(cypressLowGeo, cypressLeafMat);

    lod.addLevel(hi, 0);
    lod.addLevel(med, 38);
    lod.addLevel(low, 76);
    group.add(lod);
    lods.push(lod);
    gardenHitTargets.push(lod);
  });

  // 6. Instanced Estate Grove & Perimeter Cypress/Olive Trees (Single Draw Calls + Frustum Culling)
  const treePositions: { x: number; z: number; scale: number; rot: number; isCypress: boolean }[] = [];
  for (let i = 0; i < 86; i++) {
    const angle = (i * 2.399963) % (Math.PI * 2);
    const radius = 26 + Math.sqrt(i / 86) * 44;
    const x = Math.cos(angle) * radius * 1.06;
    const z = Math.sin(angle) * radius * 0.98;
    if (isInsideBlockedZone(x, z)) continue;

    // Avoid overlapping hero LOD specimens
    const tooClose =
      heroOliveCoords.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 4.5) ||
      heroCypressCoords.some(([hx, hz]) => Math.hypot(x - hx, z - hz) < 4.0);
    if (tooClose) continue;

    treePositions.push({
      x,
      z,
      scale: 0.82 + hash2d(x, z) * 0.45,
      rot: hash2d(z, x) * Math.PI * 2,
      isCypress: i % 3 === 0,
    });
  }

  const instOlive = treePositions.filter((t) => !t.isCypress);
  const instCypress = treePositions.filter((t) => t.isCypress);

  const dummy = new THREE.Object3D();

  if (instOlive.length > 0) {
    const trunkMesh = new THREE.InstancedMesh(oliveTrunkHi, trunkMat, instOlive.length);
    const crownMesh = new THREE.InstancedMesh(oliveCanopyMed, oliveLeafMat, instOlive.length);
    trunkMesh.castShadow = true;
    crownMesh.castShadow = true;
    crownMesh.receiveShadow = true;

    instOlive.forEach((t, i) => {
      dummy.position.set(t.x, groundHeightAt(t.x, t.z), t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      trunkMesh.setMatrixAt(i, dummy.matrix);
      crownMesh.setMatrixAt(i, dummy.matrix);
    });
    trunkMesh.instanceMatrix.needsUpdate = true;
    crownMesh.instanceMatrix.needsUpdate = true;
    trunkMesh.computeBoundingSphere();
    crownMesh.computeBoundingSphere();
    group.add(trunkMesh, crownMesh);
    gardenHitTargets.push(crownMesh);
  }

  if (instCypress.length > 0) {
    const cypInst = new THREE.InstancedMesh(cypressMedGeo, cypressLeafMat, instCypress.length);
    cypInst.castShadow = true;
    cypInst.receiveShadow = true;
    instCypress.forEach((t, i) => {
      dummy.position.set(t.x, groundHeightAt(t.x, t.z), t.z);
      dummy.rotation.set(0, t.rot, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      cypInst.setMatrixAt(i, dummy.matrix);
    });
    cypInst.instanceMatrix.needsUpdate = true;
    cypInst.computeBoundingSphere();
    group.add(cypInst);
    gardenHitTargets.push(cypInst);
  }

  // 7. Instanced Courtyard & Terrace Shrubs (Flowering Bougainvillea, Lavender & Rosemary)
  const shrubGeo = trackGeo(new THREE.IcosahedronGeometry(0.55, 1));
  const shrubPoints: { x: number; y: number; z: number; sx: number; sy: number; sz: number; hex: string }[] = [
    // Courtyard planter accents flanking pool & loggias
    { x: -7.8, y: 0.35, z: -2.8, sx: 1.1, sy: 0.8, sz: 1.1, hex: '#9D4D68' }, // Bougainvillea
    { x: -7.8, y: 0.35, z: 4.0, sx: 0.9, sy: 0.7, sz: 0.9, hex: '#5D7247' },
    { x: -7.8, y: 0.35, z: 8.6, sx: 1.05, sy: 0.8, sz: 1.0, hex: '#7A6B98' }, // Lavender
    { x: 7.8, y: 0.35, z: -2.8, sx: 1.05, sy: 0.8, sz: 1.05, hex: '#9D4D68' },
    { x: 7.8, y: 0.35, z: 3.8, sx: 0.9, sy: 0.72, sz: 0.9, hex: '#687C50' },
    { x: 7.8, y: 0.35, z: 8.4, sx: 1.0, sy: 0.78, sz: 1.0, hex: '#7A6B98' },
  ];

  // Planter beds south-west and south-east of pool deck
  for (let i = 0; i < 14; i++) {
    const bx = (i < 7 ? -13.8 : 9.2) + (i % 7) * 0.95;
    shrubPoints.push({
      x: bx,
      y: 0.42,
      z: 14.8 + (i % 2) * 0.9,
      sx: 0.9 + (i % 3) * 0.16,
      sy: 0.7 + (i % 2) * 0.18,
      sz: 0.9 + (i % 3) * 0.15,
      hex: i % 4 === 0 ? '#A14E6B' : i % 3 === 0 ? '#7E6F9A' : '#657C4B',
    });
  }
  // Entry driveway border lavender & olive shrubs
  for (let i = 0; i < 10; i++) {
    const side = i % 2 === 0 ? -10.5 : 10.5;
    const zPos = -14.0 - Math.floor(i / 2) * 2.6;
    shrubPoints.push({
      x: side,
      y: 0.35,
      z: zPos,
      sx: 1.05,
      sy: 0.75,
      sz: 1.05,
      hex: i % 3 === 0 ? '#7D6E96' : '#5F7749',
    });
  }

  const shrubInst = new THREE.InstancedMesh(shrubGeo, shrubMat, shrubPoints.length);
  shrubInst.castShadow = true;
  shrubInst.receiveShadow = true;
  const sColor = new THREE.Color();
  shrubPoints.forEach((s, i) => {
    dummy.position.set(s.x, s.y, s.z);
    dummy.rotation.set(0, i * 0.8, 0);
    dummy.scale.set(s.sx, s.sy, s.sz);
    dummy.updateMatrix();
    shrubInst.setMatrixAt(i, dummy.matrix);
    sColor.set(s.hex);
    shrubInst.setColorAt(i, sColor);
  });
  shrubInst.instanceMatrix.needsUpdate = true;
  if (shrubInst.instanceColor) shrubInst.instanceColor.needsUpdate = true;
  shrubInst.computeBoundingSphere();
  group.add(shrubInst);
  gardenHitTargets.push(shrubInst);

  return {
    group,
    lods,
    gardenHitTargets,
    motorCourtHitTargets,
    disposables: {
      geometries,
      materials,
    },
  };
}
