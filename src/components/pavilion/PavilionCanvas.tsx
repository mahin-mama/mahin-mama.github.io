import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  MANSION_ZONES,
  type MansionLightingPresetId,
  type PavilionLayerId,
} from '../../data/pavilion';
import { buildPavilionModel, type MansionModelResult } from './pavilionModel';
import { createPavilionTextures } from './pavilionTextures';

export interface CameraTargetRequest {
  position: [number, number, number];
  target: [number, number, number];
  seq: number;
}

interface PavilionCanvasProps {
  cameraRequest: CameraTargetRequest;
  lightingPreset: MansionLightingPresetId;
  poolRipplesActive: boolean;
  explodeTarget: number;
  rotationDeg: number;
  selectedZoneId: PavilionLayerId | null;
  showLabels: boolean;
  isVisible?: boolean;
  onSelectZone: (zoneId: PavilionLayerId | null) => void;
  onTogglePoolRipples: () => void;
  onWebGLUnavailable: () => void;
}

interface ProjectedLabel {
  id: PavilionLayerId;
  order: string;
  label: string;
  x: number;
  y: number;
  visible: boolean;
}

interface LightingConfig {
  sunPos: [number, number, number];
  sunColor: string;
  sunIntensity: number;
  hemiSky: string;
  hemiGround: string;
  hemiIntensity: number;
  fogColor: string;
  fogNear: number;
  fogFar: number;
  exposure: number;
  interiorPtInt: number;
  exteriorArchPtInt: number;
  gardenPtInt: number;
  poolPtInt: number;
  firePtInt: number;
  interiorGlow: number;
  interiorLampGlow: number;
  soffitGlow: number;
  archSconceGlow: number;
  poolGlow: number;
  bollardGlow: number;
  gardenUplightGlow: number;
  fireEmberGlow: number;
}

const LIGHTING_CONFIGS: Record<MansionLightingPresetId, LightingConfig> = {
  afternoon: {
    sunPos: [-34, 13.5, 22],
    sunColor: '#FFD59E',
    sunIntensity: 3.1,
    hemiSky: '#B8D4EB',
    hemiGround: '#7C6D52',
    hemiIntensity: 0.74,
    fogColor: '#E9D4BC',
    fogNear: 78,
    fogFar: 225,
    exposure: 1.06,
    interiorPtInt: 0.72,
    exteriorArchPtInt: 0.2,
    gardenPtInt: 0.15,
    poolPtInt: 0.25,
    firePtInt: 0.2,
    interiorGlow: 0.22,
    interiorLampGlow: 0.58,
    soffitGlow: 0.18,
    archSconceGlow: 0.25,
    poolGlow: 0.12,
    bollardGlow: 0.24,
    gardenUplightGlow: 0.18,
    fireEmberGlow: 0.28,
  },
  day: {
    sunPos: [18, 42, 16],
    sunColor: '#FFF8EB',
    sunIntensity: 2.8,
    hemiSky: '#D6EBFC',
    hemiGround: '#7B8765',
    hemiIntensity: 0.88,
    fogColor: '#DCEAF2',
    fogNear: 88,
    fogFar: 240,
    exposure: 1.0,
    interiorPtInt: 0.35,
    exteriorArchPtInt: 0.05,
    gardenPtInt: 0.0,
    poolPtInt: 0.1,
    firePtInt: 0.05,
    interiorGlow: 0.1,
    interiorLampGlow: 0.2,
    soffitGlow: 0.05,
    archSconceGlow: 0.06,
    poolGlow: 0.04,
    bollardGlow: 0.04,
    gardenUplightGlow: 0.04,
    fireEmberGlow: 0.08,
  },
  evening: {
    sunPos: [-24, 18, -20],
    sunColor: '#98B5E6',
    sunIntensity: 1.05,
    hemiSky: '#4B6392',
    hemiGround: '#272F37',
    hemiIntensity: 0.68,
    fogColor: '#253044',
    fogNear: 68,
    fogFar: 195,
    exposure: 1.16,
    interiorPtInt: 2.65,
    exteriorArchPtInt: 2.4,
    gardenPtInt: 1.85,
    poolPtInt: 2.55,
    firePtInt: 1.75,
    interiorGlow: 0.92,
    interiorLampGlow: 1.55,
    soffitGlow: 1.5,
    archSconceGlow: 1.65,
    poolGlow: 0.78,
    bollardGlow: 1.85,
    gardenUplightGlow: 1.5,
    fireEmberGlow: 1.6,
  },
};

function isContextSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export const PavilionCanvas: React.FC<PavilionCanvasProps> = React.memo(({
  cameraRequest,
  lightingPreset,
  poolRipplesActive,
  explodeTarget,
  rotationDeg,
  selectedZoneId,
  showLabels,
  isVisible = true,
  onSelectZone,
  onTogglePoolRipples,
  onWebGLUnavailable,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredZone, setHoveredZone] = useState<PavilionLayerId | null>(null);
  const [projectedLabels, setProjectedLabels] = useState<ProjectedLabel[]>([]);
  const lastLabelsRef = useRef<ProjectedLabel[]>([]);

  const selectedRef = useRef<PavilionLayerId | null>(selectedZoneId);
  selectedRef.current = selectedZoneId;

  const showLabelsRef = useRef<boolean>(showLabels);
  showLabelsRef.current = showLabels;

  const isVisibleRef = useRef<boolean>(isVisible);
  isVisibleRef.current = isVisible;

  const ripplesActiveRef = useRef<boolean>(poolRipplesActive);
  ripplesActiveRef.current = poolRipplesActive;

  const explodeTargetRef = useRef<number>(explodeTarget);
  explodeTargetRef.current = explodeTarget;

  const currentExplodeRef = useRef<number>(explodeTarget);

  const rotationTargetRadRef = useRef<number>((rotationDeg * Math.PI) / 180);
  rotationTargetRadRef.current = (rotationDeg * Math.PI) / 180;

  const currentRotationRadRef = useRef<number>((rotationDeg * Math.PI) / 180);

  const onSelectZoneRef = useRef(onSelectZone);
  onSelectZoneRef.current = onSelectZone;

  const onToggleRipplesRef = useRef(onTogglePoolRipples);
  onToggleRipplesRef.current = onTogglePoolRipples;

  const cameraGoalRef = useRef<{
    active: boolean;
    position: THREE.Vector3;
    target: THREE.Vector3;
  }>({
    active: false,
    position: new THREE.Vector3(...cameraRequest.position),
    target: new THREE.Vector3(...cameraRequest.target),
  });

  const sceneRefs = useRef<{
    requestRender: () => void;
    applyLighting: (preset: MansionLightingPresetId) => void;
    renderer?: THREE.WebGLRenderer;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    model?: MansionModelResult;
  }>({
    requestRender: () => {},
    applyLighting: () => {},
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isCoarsePointer = window.matchMedia('(pointer: coarse)').matches;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch {
      onWebGLUnavailable();
      return;
    }

    const isSoftwareGl = isContextSoftwareWebGL(renderer.getContext());
    const deviceDpr = window.devicePixelRatio || 1;
    let adaptivePixelRatio = isSoftwareGl
      ? 1
      : Math.min(deviceDpr, isCoarsePointer ? (deviceDpr > 2 ? 1.25 : 1.4) : 2);

    renderer.setPixelRatio(adaptivePixelRatio);
    renderer.setSize(container.clientWidth, container.clientHeight);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.transmissionResolutionScale = isCoarsePointer ? 0.5 : 0.75;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.touchAction = 'none';
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 1);
    const height = Math.max(container.clientHeight, 1);
    const camera = new THREE.PerspectiveCamera(44, width / height, 0.25, 360);
    camera.position.set(...cameraRequest.position);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...cameraRequest.target);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.065;
    controls.enablePan = true;
    controls.screenSpacePanning = false;
    controls.minDistance = 1.4;
    controls.maxDistance = 115;
    controls.minPolarAngle = 0.1;
    controls.maxPolarAngle = Math.PI * 0.49;
    controls.rotateSpeed = 0.72;
    controls.zoomSpeed = 0.85;
    controls.panSpeed = 0.8;
    controls.update();

    // Procedural Textures & Lazy Equirectangular Sky PMREM Environment Maps
    const maxAnisotropy = Math.min(
      renderer.capabilities.getMaxAnisotropy(),
      isCoarsePointer ? 4 : 8
    );
    const textures = createPavilionTextures(maxAnisotropy);
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    pmremGenerator.compileEquirectangularShader();

    const envCache: Partial<Record<MansionLightingPresetId, THREE.Texture>> = {};
    const getEnvForPreset = (preset: MansionLightingPresetId): THREE.Texture => {
      const existing = envCache[preset];
      if (existing) return existing;
      const srcMap =
        preset === 'afternoon'
          ? textures.skyAfternoonMap
          : preset === 'day'
            ? textures.skyDayMap
            : textures.skyEveningMap;
      const generated = pmremGenerator.fromEquirectangular(srcMap).texture;
      envCache[preset] = generated;
      return generated;
    };

    // 1 Primary Shadow-Casting Sun / Moon Directional Light
    const sunLight = new THREE.DirectionalLight('#FFD59E', 3.1);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.set(isCoarsePointer ? 1024 : 2048, isCoarsePointer ? 1024 : 2048);
    sunLight.shadow.camera.near = 6;
    sunLight.shadow.camera.far = 140;
    const shadowHalf = 40;
    sunLight.shadow.camera.left = -shadowHalf;
    sunLight.shadow.camera.right = shadowHalf;
    sunLight.shadow.camera.top = shadowHalf;
    sunLight.shadow.camera.bottom = -shadowHalf;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.03;
    scene.add(sunLight);

    const hemiLight = new THREE.HemisphereLight('#B8D4EB', '#7C6D52', 0.74);
    scene.add(hemiLight);

    // Build Villa Al-Andalus Architecture, Interior & Landscape
    const model = buildPavilionModel(textures, isSoftwareGl, isCoarsePointer);
    model.setExplodeFactor(currentExplodeRef.current);
    model.root.rotation.y = currentRotationRadRef.current;
    scene.add(model.root);

    const applyLighting = (preset: MansionLightingPresetId) => {
      const cfg = LIGHTING_CONFIGS[preset];
      sunLight.position.set(...cfg.sunPos);
      sunLight.color.set(cfg.sunColor);
      sunLight.intensity = cfg.sunIntensity;

      hemiLight.color.set(cfg.hemiSky);
      hemiLight.groundColor.set(cfg.hemiGround);
      hemiLight.intensity = cfg.hemiIntensity;

      renderer.toneMappingExposure = cfg.exposure;
      scene.fog = new THREE.Fog(cfg.fogColor, cfg.fogNear, cfg.fogFar);

      if (preset === 'afternoon') {
        scene.background = textures.skyAfternoonMap;
      } else if (preset === 'day') {
        scene.background = textures.skyDayMap;
      } else {
        scene.background = textures.skyEveningMap;
      }
      scene.environment = getEnvForPreset(preset);
      renderer.shadowMap.needsUpdate = true;

      const l = model.lights;
      const showExteriorPts = preset === 'evening';
      l.interiorPointLights.forEach((pt) => {
        pt.intensity = cfg.interiorPtInt;
        pt.visible = cfg.interiorPtInt > 0.05;
      });
      l.exteriorArchLights.forEach((pt) => {
        pt.intensity = showExteriorPts ? cfg.exteriorArchPtInt : 0;
        pt.visible = showExteriorPts;
      });
      l.gardenPathLights.forEach((pt) => {
        pt.intensity = showExteriorPts ? cfg.gardenPtInt : 0;
        pt.visible = showExteriorPts;
      });
      l.poolPointLights.forEach((pt) => {
        pt.intensity = showExteriorPts ? cfg.poolPtInt : 0;
        pt.visible = showExteriorPts;
      });
      l.fireLoungeLights.forEach((pt) => {
        pt.intensity = showExteriorPts ? cfg.firePtInt : 0;
        pt.visible = showExteriorPts;
      });

      l.interiorGlowMat.emissiveIntensity = cfg.interiorGlow;
      l.interiorLampGlowMat.emissiveIntensity = cfg.interiorLampGlow;
      l.soffitLightMat.emissiveIntensity = cfg.soffitGlow;
      l.archSconceGlowMat.emissiveIntensity = cfg.archSconceGlow;
      l.poolGlowMat.emissiveIntensity = cfg.poolGlow;
      l.bollardGlowMat.emissiveIntensity = cfg.bollardGlow;
      l.gardenUplightMat.emissiveIntensity = cfg.gardenUplightGlow;
      l.fireEmberMat.emissiveIntensity = cfg.fireEmberGlow;
    };

    applyLighting(lightingPreset);

    // Projected 2D Labels for Estate Pins (pre-allocated vector, skip unchanged updates)
    const tempVec = new THREE.Vector3();
    const yAxisVec = new THREE.Vector3(0, 1, 0);
    const updateProjectedLabels = () => {
      if (!showLabelsRef.current) {
        if (lastLabelsRef.current.length > 0) {
          lastLabelsRef.current = [];
          setProjectedLabels([]);
        }
        return;
      }

      const w = container.clientWidth;
      const h = container.clientHeight;
      const rotY = model.root.rotation.y;
      const next: ProjectedLabel[] = MANSION_ZONES.map((zone) => {
        tempVec.set(...zone.anchorWorld);
        if (rotY !== 0) {
          tempVec.applyAxisAngle(yAxisVec, rotY);
        }
        tempVec.project(camera);
        const inFront = tempVec.z < 1 && tempVec.z > -1;
        const x = (tempVec.x * 0.5 + 0.5) * w;
        const y = (-tempVec.y * 0.5 + 0.5) * h;
        const inside = x > 24 && x < w - 24 && y > 24 && y < h - 24;
        return {
          id: zone.id,
          order: zone.order,
          label: zone.shortLabel,
          x,
          y,
          visible: inFront && inside,
        };
      });

      const prev = lastLabelsRef.current;
      const changed =
        prev.length !== next.length ||
        next.some((item, i) => {
          const p = prev[i];
          return (
            !p ||
            p.visible !== item.visible ||
            Math.abs(p.x - item.x) >= 0.5 ||
            Math.abs(p.y - item.y) >= 0.5
          );
        });

      if (changed) {
        lastLabelsRef.current = next;
        setProjectedLabels(next);
      }
    };

    // Keyboard WASD / Arrow Free-Roam Navigation (Works outdoors and inside rooms)
    const pressedKeys = new Set<string>();
    const moveVec = new THREE.Vector3();
    const forwardVec = new THREE.Vector3();
    const rightVec = new THREE.Vector3();

    const handleKeyDown = (e: KeyboardEvent) => {
      const targetEl = e.target as HTMLElement | null;
      if (
        targetEl &&
        (targetEl.tagName === 'INPUT' ||
          targetEl.tagName === 'TEXTAREA' ||
          targetEl.isContentEditable)
      ) {
        return;
      }
      if (
        e.code === 'KeyW' ||
        e.code === 'KeyS' ||
        e.code === 'KeyA' ||
        e.code === 'KeyD' ||
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight'
      ) {
        pressedKeys.add(e.code);
        cameraGoalRef.current.active = false;
        requestRender();
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      pressedKeys.delete(e.code);
    };

    const handleWindowBlur = () => {
      pressedKeys.clear();
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);

    // Paced Render Loop (On-demand when static, paced with afterDraw on software WebGL)
    let rafId = 0;
    let timerId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    let lastTime = performance.now();
    let wasAnimating = false;
    let slowFrameCount = 0;
    let qualityReduced = false;

    function afterDraw(cb: () => void) {
      if (disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === 'function') {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            timerId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            timerId = window.setTimeout(cb, 80);
          }
        };
        timerId = window.setTimeout(poll, 5);
      } else {
        timerId = window.setTimeout(cb, 80);
      }
    }

    const runFrame = (now: number) => {
      if (disposed) return;
      const rawDeltaMs = now - lastTime;
      const dt = Math.min(0.05, Math.max(0.001, rawDeltaMs / 1000));
      lastTime = now;

      // Dynamic Adaptive Quality: step down DPR & water transmission if active rendering drops below ~35fps
      if (!qualityReduced && !isSoftwareGl && wasAnimating && rawDeltaMs < 200) {
        if (rawDeltaMs > 28) {
          slowFrameCount += 1;
          if (slowFrameCount >= 14) {
            qualityReduced = true;
            adaptivePixelRatio = 1;
            renderer.setPixelRatio(1);
            renderer.transmissionResolutionScale = 0.45;
            if (model.waterSurfaceMat.transmission > 0) {
              model.waterSurfaceMat.transmission = 0;
              model.waterSurfaceMat.opacity = 0.78;
              model.waterSurfaceMat.clearcoat = 0.9;
              model.waterSurfaceMat.needsUpdate = true;
            }
          }
        } else if (slowFrameCount > 0) {
          slowFrameCount -= 1;
        }
      }

      let keepAnimating = false;

      // 1. Smooth Exploded View Layer Interpolation
      const targetExplode = explodeTargetRef.current;
      const prevExplode = currentExplodeRef.current;
      if (Math.abs(targetExplode - prevExplode) > 0.0008) {
        const nextExplode = prefersReducedMotion
          ? targetExplode
          : THREE.MathUtils.damp(prevExplode, targetExplode, 5.2, dt);
        currentExplodeRef.current =
          Math.abs(targetExplode - nextExplode) < 0.001 ? targetExplode : nextExplode;
        model.setExplodeFactor(currentExplodeRef.current);
        renderer.shadowMap.needsUpdate = true;
        if (currentExplodeRef.current !== targetExplode) {
          keepAnimating = true;
        }
      }

      // 1b. Smooth 360-Degree Horizontal Scene Rotation Interpolation
      const targetRot = rotationTargetRadRef.current;
      const prevRot = currentRotationRadRef.current;
      if (Math.abs(targetRot - prevRot) > 0.0004) {
        const nextRot = prefersReducedMotion
          ? targetRot
          : THREE.MathUtils.damp(prevRot, targetRot, 14, dt);
        currentRotationRadRef.current =
          Math.abs(targetRot - nextRot) < 0.0005 ? targetRot : nextRot;
        model.root.rotation.y = currentRotationRadRef.current;
        renderer.shadowMap.needsUpdate = true;
        if (currentRotationRadRef.current !== targetRot) {
          keepAnimating = true;
        }
      }

      // 2. Smooth Camera Preset / Room Transition
      const goal = cameraGoalRef.current;
      if (goal.active) {
        const lambda = prefersReducedMotion ? 100 : 6.0;
        camera.position.x = THREE.MathUtils.damp(camera.position.x, goal.position.x, lambda, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, goal.position.y, lambda, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, goal.position.z, lambda, dt);

        controls.target.x = THREE.MathUtils.damp(controls.target.x, goal.target.x, lambda, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, goal.target.y, lambda, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, goal.target.z, lambda, dt);

        if (
          camera.position.distanceTo(goal.position) < 0.04 &&
          controls.target.distanceTo(goal.target) < 0.04
        ) {
          camera.position.copy(goal.position);
          controls.target.copy(goal.target);
          goal.active = false;
        } else {
          keepAnimating = true;
        }
      }

      // 3. Keyboard WASD / Arrow Navigation (adaptive speed for close interior vs estate scale)
      if (pressedKeys.size > 0) {
        camera.getWorldDirection(forwardVec);
        forwardVec.y = 0;
        if (forwardVec.lengthSq() > 0.0001) forwardVec.normalize();
        rightVec.crossVectors(forwardVec, camera.up).normalize();

        moveVec.set(0, 0, 0);
        if (pressedKeys.has('KeyW') || pressedKeys.has('ArrowUp')) moveVec.add(forwardVec);
        if (pressedKeys.has('KeyS') || pressedKeys.has('ArrowDown')) moveVec.sub(forwardVec);
        if (pressedKeys.has('KeyD') || pressedKeys.has('ArrowRight')) moveVec.add(rightVec);
        if (pressedKeys.has('KeyA') || pressedKeys.has('ArrowLeft')) moveVec.sub(rightVec);

        if (moveVec.lengthSq() > 0) {
          const dist = camera.position.distanceTo(controls.target);
          const speed = dist < 8 ? 6.5 : 14.0;
          moveVec.normalize().multiplyScalar(dt * speed);
          camera.position.add(moveVec);
          controls.target.add(moveVec);
          keepAnimating = true;
        }
      }

      // 4. Interactive Pool Water Ripple Drift
      if (ripplesActiveRef.current && !prefersReducedMotion) {
        model.waterNormalMap.offset.x = (model.waterNormalMap.offset.x + dt * 0.032) % 1;
        model.waterNormalMap.offset.y = (model.waterNormalMap.offset.y + dt * 0.022) % 1;
        keepAnimating = true;
      }

      if (controls.update()) {
        keepAnimating = true;
      }

      // Safe bounds allowing indoor walkthroughs AND high exploded view inspection
      if (camera.position.y < 0.85) camera.position.y = 0.85;
      controls.target.x = THREE.MathUtils.clamp(controls.target.x, -45, 45);
      controls.target.z = THREE.MathUtils.clamp(controls.target.z, -48, 45);
      controls.target.y = THREE.MathUtils.clamp(controls.target.y, -1.5, 22);

      for (let i = 0; i < model.lods.length; i++) {
        model.lods[i].update(camera);
      }

      renderer.render(scene, camera);
      updateProjectedLabels();

      const finish = () => {
        renderBusy = false;
        const canContinue = isVisibleRef.current && !document.hidden;
        wasAnimating = canContinue && (renderDirty || keepAnimating);
        if (wasAnimating) {
          renderDirty = false;
          requestRender();
        } else {
          renderDirty = false;
        }
      };

      if (isSoftwareGl) {
        afterDraw(finish);
      } else {
        finish();
      }
    };

    const requestRender = () => {
      if (disposed) return;
      if (!isVisibleRef.current || document.hidden) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      rafId = requestAnimationFrame(runFrame);
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        pressedKeys.clear();
      } else if (isVisibleRef.current) {
        lastTime = performance.now();
        requestRender();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    sceneRefs.current = {
      requestRender,
      applyLighting,
      renderer,
      camera,
      controls,
      model,
    };

    const handleControlStart = () => {
      cameraGoalRef.current.active = false;
      requestRender();
    };
    const handleControlChange = () => {
      requestRender();
    };
    controls.addEventListener('start', handleControlStart);
    controls.addEventListener('change', handleControlChange);

    // Raycasting for Interactive Pool Water & Estate Zones
    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverCheck = 0;

    const allPickables = Object.values(model.hitGroups).flat();

    const hitZoneAtPointer = (
      clientX: number,
      clientY: number
    ): { zone: PavilionLayerId | null; hitWater: boolean } => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return { zone: null, hitWater: false };
      pointerNdc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointerNdc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(allPickables, true);
      if (hits.length === 0) return { zone: null, hitWater: false };
      const topObj = hits[0].object;
      const hitWater = topObj === model.waterSurface || topObj.name === 'swimming-pool-water';
      return {
        zone: model.hitProxyMap.get(topObj) ?? null,
        hitWater,
      };
    };

    const handlePointerDown = (e: PointerEvent) => {
      downX = e.clientX;
      downY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse' || e.buttons !== 0 || cameraGoalRef.current.active) return;
      const now = performance.now();
      if (now - lastHoverCheck < 50) return;
      lastHoverCheck = now;
      const { zone } = hitZoneAtPointer(e.clientX, e.clientY);
      setHoveredZone((prev) => (prev === zone ? prev : zone));
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return;
      const { zone, hitWater } = hitZoneAtPointer(e.clientX, e.clientY);
      if (hitWater) {
        onToggleRipplesRef.current();
        onSelectZoneRef.current('courtyard_pool');
      } else if (zone) {
        onSelectZoneRef.current(selectedRef.current === zone ? null : zone);
      }
      requestRender();
    };

    renderer.domElement.addEventListener('pointerdown', handlePointerDown);
    renderer.domElement.addEventListener('pointermove', handlePointerMove);
    renderer.domElement.addEventListener('pointerup', handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 1);
      const h = Math.max(entry.contentRect.height, 1);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(adaptivePixelRatio);
      renderer.setSize(w, h);
      requestRender();
    });
    resizeObserver.observe(container);

    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(rafId);
      clearTimeout(timerId);
      resizeObserver.disconnect();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
      controls.removeEventListener('start', handleControlStart);
      controls.removeEventListener('change', handleControlChange);
      renderer.domElement.removeEventListener('pointerdown', handlePointerDown);
      renderer.domElement.removeEventListener('pointermove', handlePointerMove);
      renderer.domElement.removeEventListener('pointerup', handlePointerUp);
      controls.dispose();
      sunLight.shadow.map?.dispose();
      model.dispose();
      Object.values(envCache).forEach((tex) => tex?.dispose());
      pmremGenerator.dispose();
      textures.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Respond to Camera Presets, Interior Rooms & Zone Focus Requests
  useEffect(() => {
    if (cameraRequest.seq === 0) return;
    cameraGoalRef.current = {
      active: true,
      position: new THREE.Vector3(...cameraRequest.position),
      target: new THREE.Vector3(...cameraRequest.target),
    };
    sceneRefs.current.requestRender();
  }, [cameraRequest]);

  // Respond to Afternoon / Day / Evening Lighting Changes
  useEffect(() => {
    sceneRefs.current.applyLighting(lightingPreset);
    sceneRefs.current.requestRender();
  }, [lightingPreset]);

  // Trigger Smooth Render on Explode Target, Rotation, Ripples, Pins, Selection, or Viewport Re-Entry
  useEffect(() => {
    if (isVisible) {
      sceneRefs.current.requestRender();
    }
  }, [explodeTarget, rotationDeg, poolRipplesActive, showLabels, selectedZoneId, isVisible]);

  return (
    <div
      ref={containerRef}
      className={`relative w-full h-full select-none ${
        hoveredZone ? 'cursor-pointer' : 'cursor-grab active:cursor-grabbing'
      }`}
    >
      {/* Projected Estate Zone Pin Markers */}
      {showLabels &&
        projectedLabels.map((lbl) => {
          if (!lbl.visible) return null;
          const isSelected = selectedZoneId === lbl.id;
          return (
            <button
              key={lbl.id}
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onSelectZone(isSelected ? null : lbl.id);
              }}
              style={{
                left: `${lbl.x}px`,
                top: `${lbl.y}px`,
                transform: 'translate(-50%, -50%)',
              }}
              className={`absolute z-10 inline-flex items-center gap-1.5 px-2.5 py-1 border font-mono text-[10px] uppercase tracking-[0.12em] transition-colors cursor-pointer touch-manipulation ${
                isSelected
                  ? 'bg-[#B87950] border-[#F2EEE5] text-[#171C25] font-semibold'
                  : 'bg-[#171C25]/88 border-[#F2EEE5]/35 text-[#F2EEE5] hover:border-[#B87950]'
              }`}
            >
              <span className="tabular-nums opacity-80">{lbl.order}</span>
              <span>{lbl.label}</span>
            </button>
          );
        })}
    </div>
  );
});
PavilionCanvas.displayName = 'PavilionCanvas';
