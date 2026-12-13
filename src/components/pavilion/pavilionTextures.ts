import * as THREE from 'three';

export interface PavilionTextureSet {
  skyAfternoonMap: THREE.CanvasTexture;
  skyDayMap: THREE.CanvasTexture;
  skyEveningMap: THREE.CanvasTexture;
  limestoneMap: THREE.CanvasTexture;
  travertineMap: THREE.CanvasTexture;
  plasterMap: THREE.CanvasTexture;
  cedarWoodMap: THREE.CanvasTexture;
  mashrabiyaAlphaMap: THREE.CanvasTexture;
  poolTileMap: THREE.CanvasTexture;
  lawnGrassMap: THREE.CanvasTexture;
  drivewayPaverMap: THREE.CanvasTexture;
  waterRippleNormalMap: THREE.CanvasTexture;
  oakFloorMap: THREE.CanvasTexture;
  darkMarbleMap: THREE.CanvasTexture;
  rugWeaveMap: THREE.CanvasTexture;
  dispose: () => void;
}

function createCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('2D canvas context unavailable for procedural textures.');
  }
  return [canvas, ctx];
}

function makeColorTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  rx = 1,
  ry = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(rx, ry);
  tex.anisotropy = anisotropy;
  return tex;
}

function createSkyTexture(
  zenith: string,
  midSky: string,
  horizon: string,
  ground: string,
  sunX: number,
  sunY: number,
  sunGlowColor: string
): THREE.CanvasTexture {
  const [canvas, ctx] = createCanvas(512, 256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, zenith);
  grad.addColorStop(0.32, midSky);
  grad.addColorStop(0.5, horizon);
  grad.addColorStop(0.54, ground);
  grad.addColorStop(1.0, '#3C4634');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, sunGlowColor);
  glow.addColorStop(0.45, 'rgba(255, 222, 175, 0.22)');
  glow.addColorStop(1, 'rgba(255, 222, 175, 0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, 512, 256);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.mapping = THREE.EquirectangularReflectionMapping;
  return tex;
}

export function createPavilionTextures(maxAnisotropy: number): PavilionTextureSet {
  const anisotropy = Math.max(1, Math.min(maxAnisotropy, 8));

  // 1. Sky Domes (Late Afternoon, Crisp Day, Warm Twilight Evening)
  const skyAfternoonMap = createSkyTexture(
    '#4A77A8',
    '#8DB4D4',
    '#F2CFB0',
    '#8B8669',
    385,
    102,
    'rgba(255, 240, 205, 0.85)'
  );
  const skyDayMap = createSkyTexture(
    '#4885C4',
    '#83B8E3',
    '#D5E7F2',
    '#7F8F6D',
    260,
    52,
    'rgba(255, 252, 238, 0.78)'
  );
  const skyEveningMap = createSkyTexture(
    '#152136',
    '#283B5C',
    '#5E5368',
    '#2C3334',
    395,
    122,
    'rgba(235, 148, 102, 0.42)'
  );

  // 2. Warm Honed Limestone (Ashlar Stone Blocks with subtle mineral variation)
  const [limeCanvas, lCtx] = createCanvas(512, 512);
  lCtx.fillStyle = '#E5DBC9';
  lCtx.fillRect(0, 0, 512, 512);

  const blockH = 64;
  const blockW = 128;
  for (let row = 0; row < 8; row++) {
    const offset = (row % 2) * (blockW / 2);
    for (let col = -1; col < 5; col++) {
      const bx = col * blockW + offset;
      const by = row * blockH;
      const tone = ((row * 17 + col * 31) % 7) - 3;
      lCtx.fillStyle = `rgb(${229 + tone * 2}, ${219 + tone * 2}, ${201 + tone * 2})`;
      lCtx.fillRect(bx + 1, by + 1, blockW - 2, blockH - 2);
    }
  }
  lCtx.strokeStyle = 'rgba(138, 124, 104, 0.22)';
  lCtx.lineWidth = 1.5;
  for (let r = 0; r <= 512; r += blockH) {
    lCtx.beginPath();
    lCtx.moveTo(0, r);
    lCtx.lineTo(512, r);
    lCtx.stroke();
  }
  const limeImg = lCtx.getImageData(0, 0, 512, 512);
  const limeData = limeImg.data;
  for (let i = 0; i < 4800; i++) {
    const x = (i * 193) % 512;
    const y = (i * 311) % 512;
    const isDark = i % 3 === 0;
    const alpha = isDark ? 0.08 : 0.09;
    const sr = isDark ? 128 : 255;
    const sg = isDark ? 114 : 252;
    const sb = isDark ? 96 : 245;
    for (let dx = 0; dx < 2 && x + dx < 512; dx++) {
      const idx = (y * 512 + (x + dx)) * 4;
      limeData[idx] = Math.round(limeData[idx] * (1 - alpha) + sr * alpha);
      limeData[idx + 1] = Math.round(limeData[idx + 1] * (1 - alpha) + sg * alpha);
      limeData[idx + 2] = Math.round(limeData[idx + 2] * (1 - alpha) + sb * alpha);
    }
  }
  lCtx.putImageData(limeImg, 0, 0);
  const limestoneMap = makeColorTex(limeCanvas, anisotropy, 2.5, 2.5);

  // 3. Travertine Stone Pavers (Warm directional mineral veins & courtyard slabs)
  const [travCanvas, tCtx] = createCanvas(512, 512);
  tCtx.fillStyle = '#DDD2BE';
  tCtx.fillRect(0, 0, 512, 512);

  const slab = 128;
  for (let gy = 0; gy < 512; gy += slab) {
    for (let gx = 0; gx < 512; gx += slab) {
      const shade = ((gx / slab) * 5 + (gy / slab) * 11) % 6;
      tCtx.fillStyle = `rgb(${220 + shade * 2}, ${209 + shade * 2}, ${189 + shade * 2})`;
      tCtx.fillRect(gx + 2, gy + 2, slab - 4, slab - 4);
      // Subtle linear travertine sedimentary streaks
      for (let s = 0; s < 5; s++) {
        tCtx.fillStyle = 'rgba(168, 152, 128, 0.14)';
        tCtx.fillRect(gx + 8, gy + 14 + s * 22, slab - 18, 2);
      }
    }
  }
  tCtx.strokeStyle = 'rgba(120, 108, 92, 0.24)';
  tCtx.lineWidth = 2;
  for (let i = 0; i <= 512; i += slab) {
    tCtx.beginPath();
    tCtx.moveTo(i, 0);
    tCtx.lineTo(i, 512);
    tCtx.stroke();
    tCtx.beginPath();
    tCtx.moveTo(0, i);
    tCtx.lineTo(512, i);
    tCtx.stroke();
  }
  const travertineMap = makeColorTex(travCanvas, anisotropy, 5, 5);

  // 4. Smooth White Architectural Lime Plaster (Subtle warm trowelled variation)
  const [plasterCanvas, pCtx] = createCanvas(512, 512);
  pCtx.fillStyle = '#F3EDE3';
  pCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 80; i++) {
    const x = (i * 157) % 512;
    const y = (i * 277) % 512;
    const r = 24 + (i % 4) * 14;
    const g = pCtx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(232, 224, 210, 0.22)' : 'rgba(255, 253, 249, 0.24)');
    g.addColorStop(1, 'rgba(243, 237, 227, 0)');
    pCtx.fillStyle = g;
    pCtx.fillRect(x - r, y - r, r * 2, r * 2);
  }
  const plasterMap = makeColorTex(plasterCanvas, anisotropy, 2, 2);

  // 5. Natural Cedar / Teak Architectural Timber Slats
  const [woodCanvas, wCtx] = createCanvas(512, 512);
  wCtx.fillStyle = '#9F744C';
  wCtx.fillRect(0, 0, 512, 512);
  for (let y = 0; y < 512; y += 32) {
    const tone = ((y / 32) % 5) * 4 - 8;
    wCtx.fillStyle = `rgb(${159 + tone}, ${116 + tone}, ${76 + Math.round(tone * 0.7)})`;
    wCtx.fillRect(0, y + 1, 512, 30);
    // Plank shadow groove
    wCtx.fillStyle = 'rgba(56, 36, 20, 0.45)';
    wCtx.fillRect(0, y, 512, 2);
    // Fine wood grain fibers
    for (let g = 0; g < 6; g++) {
      wCtx.fillStyle = 'rgba(92, 60, 32, 0.14)';
      wCtx.fillRect(0, y + 4 + g * 4, 512, 1);
    }
  }
  const cedarWoodMap = makeColorTex(woodCanvas, anisotropy, 2, 2);

  // 6. Moroccan Geometric Mashrabiya Lattice Alpha Texture (Crisp Octagonal Star Motif)
  const [mashCanvas, mCtx] = createCanvas(256, 256);
  mCtx.fillStyle = '#000000'; // Transparent cutout openings
  mCtx.fillRect(0, 0, 256, 256);
  mCtx.strokeStyle = '#FFFFFF'; // Solid dark bronze lattice bars
  mCtx.lineWidth = 7;

  const cell = 64;
  for (let gy = 0; gy < 256; gy += cell) {
    for (let gx = 0; gx < 256; gx += cell) {
      const cx = gx + cell / 2;
      const cy = gy + cell / 2;
      const r = cell * 0.38;
      // Interlocking rotated squares (classic Moroccan rub el hizb 8-point geometry)
      mCtx.strokeRect(cx - r * 0.72, cy - r * 0.72, r * 1.44, r * 1.44);
      mCtx.save();
      mCtx.translate(cx, cy);
      mCtx.rotate(Math.PI / 4);
      mCtx.strokeRect(-r * 0.72, -r * 0.72, r * 1.44, r * 1.44);
      mCtx.restore();
      // Connecting orthogonal frame bars
      mCtx.strokeRect(gx, gy, cell, cell);
    }
  }
  const mashrabiyaAlphaMap = new THREE.CanvasTexture(mashCanvas);
  mashrabiyaAlphaMap.wrapS = THREE.RepeatWrapping;
  mashrabiyaAlphaMap.wrapT = THREE.RepeatWrapping;
  mashrabiyaAlphaMap.repeat.set(2, 2);
  mashrabiyaAlphaMap.anisotropy = anisotropy;

  // 7. Pool Mineral Teal-Stone Mosaic Lining
  const [poolCanvas, plCtx] = createCanvas(256, 256);
  plCtx.fillStyle = '#2A636E';
  plCtx.fillRect(0, 0, 256, 256);
  const tSize = 32;
  for (let y = 0; y < 256; y += tSize) {
    for (let x = 0; x < 256; x += tSize) {
      const v = ((x + y) / tSize) % 4;
      plCtx.fillStyle = `rgb(${38 + v * 4}, ${96 + v * 5}, ${108 + v * 5})`;
      plCtx.fillRect(x + 1, y + 1, tSize - 2, tSize - 2);
    }
  }
  const poolTileMap = makeColorTex(poolCanvas, anisotropy, 4, 7);

  // 8. Maintained Mediterranean Lawn Turf
  const [lawnCanvas, lwCtx] = createCanvas(512, 512);
  lwCtx.fillStyle = '#5F7F44';
  lwCtx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 140; i++) {
    const x = (i * 199) % 512;
    const y = (i * 317) % 512;
    const rad = 16 + (i % 5) * 9;
    const g = lwCtx.createRadialGradient(x, y, 2, x, y, rad);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(78, 108, 54, 0.22)' : 'rgba(118, 144, 78, 0.2)');
    g.addColorStop(1, 'rgba(95, 127, 68, 0)');
    lwCtx.fillStyle = g;
    lwCtx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  const lawnGrassMap = makeColorTex(lawnCanvas, anisotropy, 14, 14);

  // 9. Estate Driveway Herringbone Stone Pavers
  const [drvCanvas, dCtx] = createCanvas(256, 256);
  dCtx.fillStyle = '#C7BDAB';
  dCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 32) {
    for (let x = 0; x < 256; x += 64) {
      const off = (y / 32) % 2 === 0 ? 0 : 32;
      const v = ((x + y) / 32) % 3;
      dCtx.fillStyle = `rgb(${194 + v * 6}, ${184 + v * 5}, ${166 + v * 5})`;
      dCtx.fillRect((x + off) % 256 + 1, y + 1, 61, 29);
    }
  }
  const drivewayPaverMap = makeColorTex(drvCanvas, anisotropy, 4, 6);

  // 10. Pool Water Ripple Normal Map
  const [normCanvas, nCtx] = createCanvas(256, 256);
  const normImg = nCtx.createImageData(256, 256);
  const normData = normImg.data;
  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const dx = Math.sin(x * 0.14 + y * 0.09) * 16 + Math.cos(x * 0.06 - y * 0.17) * 9;
      const dy = Math.cos(y * 0.15 - x * 0.08) * 16 + Math.sin(y * 0.11 + x * 0.12) * 9;
      const r = Math.max(0, Math.min(255, Math.round(128 + dx)));
      const g = Math.max(0, Math.min(255, Math.round(128 + dy)));
      for (let py = 0; py < 2; py++) {
        for (let px = 0; px < 2; px++) {
          const idx = ((y + py) * 256 + (x + px)) * 4;
          normData[idx] = r;
          normData[idx + 1] = g;
          normData[idx + 2] = 248;
          normData[idx + 3] = 255;
        }
      }
    }
  }
  nCtx.putImageData(normImg, 0, 0);
  const waterRippleNormalMap = new THREE.CanvasTexture(normCanvas);
  waterRippleNormalMap.wrapS = THREE.RepeatWrapping;
  waterRippleNormalMap.wrapT = THREE.RepeatWrapping;
  waterRippleNormalMap.repeat.set(3, 5);

  // 11. Wide-Plank European Oak Interior Flooring
  const [oakCanvas, oCtx] = createCanvas(256, 256);
  oCtx.fillStyle = '#B8956E';
  oCtx.fillRect(0, 0, 256, 256);
  for (let row = 0; row < 8; row++) {
    const y = row * 32;
    const tone = ((row * 7) % 5) * 4 - 8;
    oCtx.fillStyle = `rgb(${182 + tone}, ${146 + tone}, ${106 + Math.round(tone * 0.8)})`;
    oCtx.fillRect(0, y + 1, 256, 30);
    oCtx.fillStyle = 'rgba(72, 48, 28, 0.32)';
    oCtx.fillRect(0, y, 256, 1.5);
    const seamX = ((row * 97) % 180) + 32;
    oCtx.fillRect(seamX, y, 1.5, 32);
    for (let g = 0; g < 5; g++) {
      oCtx.fillStyle = 'rgba(105, 74, 44, 0.12)';
      oCtx.fillRect(0, y + 5 + g * 5, 256, 1);
    }
  }
  const oakFloorMap = makeColorTex(oakCanvas, anisotropy, 6, 6);

  // 12. Nero Marquina Veined Marble (Kitchen Island & Fireplace Hearth)
  const [marbleCanvas, mbCtx] = createCanvas(256, 256);
  mbCtx.fillStyle = '#252629';
  mbCtx.fillRect(0, 0, 256, 256);
  mbCtx.strokeStyle = 'rgba(232, 224, 212, 0.42)';
  mbCtx.lineWidth = 1.4;
  for (let v = 0; v < 7; v++) {
    mbCtx.beginPath();
    let vx = (v * 43) % 256;
    let vy = 0;
    mbCtx.moveTo(vx, vy);
    for (let step = 0; step < 8; step++) {
      vx += Math.sin(step * 1.3 + v) * 28;
      vy += 36;
      mbCtx.lineTo(vx, vy);
    }
    mbCtx.stroke();
  }
  const darkMarbleMap = makeColorTex(marbleCanvas, anisotropy, 1.5, 1.5);

  // 13. Woven Cream & Sand Moroccan Wool Area Rug
  const [rugCanvas, rCtx] = createCanvas(256, 256);
  rCtx.fillStyle = '#E5DDD0';
  rCtx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 6) {
    rCtx.fillStyle = y % 12 === 0 ? 'rgba(196, 184, 166, 0.25)' : 'rgba(248, 244, 236, 0.3)';
    rCtx.fillRect(0, y, 256, 3);
  }
  // Subtle geometric diamond Berber border lines
  rCtx.strokeStyle = 'rgba(116, 98, 82, 0.35)';
  rCtx.lineWidth = 2;
  for (let d = 0; d < 256; d += 64) {
    rCtx.beginPath();
    rCtx.moveTo(d + 32, 16);
    rCtx.lineTo(d + 60, 44);
    rCtx.lineTo(d + 32, 72);
    rCtx.lineTo(d + 4, 44);
    rCtx.closePath();
    rCtx.stroke();
  }
  const rugWeaveMap = makeColorTex(rugCanvas, anisotropy, 2, 2);

  return {
    skyAfternoonMap,
    skyDayMap,
    skyEveningMap,
    limestoneMap,
    travertineMap,
    plasterMap,
    cedarWoodMap,
    mashrabiyaAlphaMap,
    poolTileMap,
    lawnGrassMap,
    drivewayPaverMap,
    waterRippleNormalMap,
    oakFloorMap,
    darkMarbleMap,
    rugWeaveMap,
    dispose: () => {
      skyAfternoonMap.dispose();
      skyDayMap.dispose();
      skyEveningMap.dispose();
      limestoneMap.dispose();
      travertineMap.dispose();
      plasterMap.dispose();
      cedarWoodMap.dispose();
      mashrabiyaAlphaMap.dispose();
      poolTileMap.dispose();
      lawnGrassMap.dispose();
      drivewayPaverMap.dispose();
      waterRippleNormalMap.dispose();
      oakFloorMap.dispose();
      darkMarbleMap.dispose();
      rugWeaveMap.dispose();
    },
  };
}
