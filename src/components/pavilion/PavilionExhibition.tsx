import React, { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Layers,
  RotateCcw,
  Sun,
  Tag,
  Waves,
  X,
} from 'lucide-react';
import {
  INTERIOR_ROOM_PRESETS,
  MANSION_CAMERA_PRESETS,
  MANSION_ZONES,
  PAVILION_COPY,
  type InteriorRoomId,
  type MansionCameraPresetId,
  type MansionLightingPresetId,
  type PavilionLayerId,
} from '../../data/pavilion';
import { GSAP_EASE, MOTION_DURATION, MOTION_EASE } from '../../data/motion';
import { PavilionFallback } from './PavilionFallback';
import type { CameraTargetRequest } from './PavilionCanvas';

gsap.registerPlugin(ScrollTrigger);

const LazyPavilionCanvas = lazy(() =>
  import('./PavilionCanvas').then((mod) => ({ default: mod.PavilionCanvas }))
);

const LIGHTING_LABELS: { id: MansionLightingPresetId; label: string }[] = [
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'day', label: 'Day' },
  { id: 'evening', label: 'Evening' },
];

export const PavilionExhibition: React.FC = () => {
  const sectionRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const [shouldLoad3D, setShouldLoad3D] = useState(false);
  const [isCanvasVisible, setIsCanvasVisible] = useState(true);
  const [webglUnavailable, setWebglUnavailable] = useState(false);

  const [activeView, setActiveView] = useState<MansionCameraPresetId>('aerial');
  const [activeRoom, setActiveRoom] = useState<InteriorRoomId>('foyer');
  const [lightingPreset, setLightingPreset] = useState<MansionLightingPresetId>('afternoon');
  const [poolRipplesActive, setPoolRipplesActive] = useState(true);
  const [explodeTarget, setExplodeTarget] = useState<number>(0);
  const [rotationDeg, setRotationDeg] = useState<number>(0);
  const [selectedZoneId, setSelectedZoneId] = useState<PavilionLayerId | null>(null);
  const [showLabels, setShowLabels] = useState(false);
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [isTouchDevice, setIsTouchDevice] = useState(false);

  const [cameraRequest, setCameraRequest] = useState<CameraTargetRequest>({
    position: MANSION_CAMERA_PRESETS[0].position,
    target: MANSION_CAMERA_PRESETS[0].target,
    seq: 0,
  });

  useEffect(() => {
    setIsTouchDevice(window.matchMedia('(pointer: coarse)').matches);
  }, []);

  useEffect(() => {
    const el = stageRef.current ?? sectionRef.current;
    if (!el) return;

    let idleHandle: number | null = null;
    let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

    const loadObserver = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) {
          loadObserver.disconnect();
          const triggerLoad = () => setShouldLoad3D(true);
          if (typeof window.requestIdleCallback === 'function') {
            idleHandle = window.requestIdleCallback(triggerLoad, { timeout: 140 });
          } else {
            timeoutHandle = setTimeout(triggerLoad, 0);
          }
        }
      },
      { rootMargin: '80px 0px' }
    );

    const visObserver = new IntersectionObserver(
      (entries) => {
        const entry = entries[0];
        if (entry) {
          setIsCanvasVisible(entry.isIntersecting);
        }
      },
      { rootMargin: '140px 0px' }
    );

    loadObserver.observe(el);
    visObserver.observe(el);

    return () => {
      loadObserver.disconnect();
      visObserver.disconnect();
      if (idleHandle !== null && typeof window.cancelIdleCallback === 'function') {
        window.cancelIdleCallback(idleHandle);
      }
      if (timeoutHandle !== null) {
        clearTimeout(timeoutHandle);
      }
    };
  }, []);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.pavilion-reveal', {
        y: 22,
        opacity: 0,
        duration: MOTION_DURATION.reveal,
        stagger: 0.08,
        ease: GSAP_EASE.reveal,
        clearProps: 'transform,opacity',
        scrollTrigger: {
          trigger: sectionRef.current,
          start: 'top 84%',
          once: true,
        },
      });
    }, sectionRef);

    return () => ctx.revert();
  }, []);

  const currentPreset = useMemo(
    () =>
      MANSION_CAMERA_PRESETS.find((preset) => preset.id === activeView) ??
      MANSION_CAMERA_PRESETS[0],
    [activeView]
  );

  const currentLightingLabel = useMemo(
    () =>
      LIGHTING_LABELS.find((item) => item.id === lightingPreset)?.label ?? 'Afternoon',
    [lightingPreset]
  );

  const selectedZone = useMemo(
    () => MANSION_ZONES.find((z) => z.id === selectedZoneId) ?? null,
    [selectedZoneId]
  );

  const isExploded = explodeTarget > 0.05;

  const rotatePointY = useCallback(
    (point: [number, number, number], deg: number): [number, number, number] => {
      if (deg === 0) return point;
      const rad = (deg * Math.PI) / 180;
      const cos = Math.cos(rad);
      const sin = Math.sin(rad);
      const [x, y, z] = point;
      return [x * cos + z * sin, y, -x * sin + z * cos];
    },
    []
  );

  const handleSelectView = useCallback(
    (viewId: MansionCameraPresetId) => {
      const preset = MANSION_CAMERA_PRESETS.find((p) => p.id === viewId);
      if (!preset) return;
      setActiveView(viewId);
      if (viewId === 'interior') {
        setActiveRoom('foyer');
        setExplodeTarget(0);
        setRotationDeg(0);
        setCameraRequest((prev) => ({
          position: preset.position,
          target: preset.target,
          seq: prev.seq + 1,
        }));
        return;
      }
      setCameraRequest((prev) => ({
        position: rotatePointY(preset.position, rotationDeg),
        target: rotatePointY(preset.target, rotationDeg),
        seq: prev.seq + 1,
      }));
    },
    [rotatePointY, rotationDeg]
  );

  const handleSelectInteriorRoom = useCallback((roomId: InteriorRoomId) => {
    const room = INTERIOR_ROOM_PRESETS.find((r) => r.id === roomId);
    if (!room) return;
    setActiveView('interior');
    setActiveRoom(roomId);
    setExplodeTarget(0);
    setRotationDeg(0);
    setCameraRequest((prev) => ({
      position: room.position,
      target: room.target,
      seq: prev.seq + 1,
    }));
  }, []);

  const handleToggleExplode = useCallback(() => {
    const next = explodeTarget > 0.5 ? 0 : 1;
    setExplodeTarget(next);

    if (next === 1 && (activeView === 'interior' || activeView === 'aerial')) {
      if (activeView === 'interior') {
        setActiveView('aerial');
      }
      setCameraRequest((camPrev) => ({
        position: rotatePointY([33.5, 24.5, 36.5], rotationDeg),
        target: rotatePointY([0.0, 6.5, -1.5], rotationDeg),
        seq: camPrev.seq + 1,
      }));
    } else if (next === 0 && activeView === 'aerial') {
      setCameraRequest((camPrev) => ({
        position: rotatePointY(MANSION_CAMERA_PRESETS[0].position, rotationDeg),
        target: rotatePointY(MANSION_CAMERA_PRESETS[0].target, rotationDeg),
        seq: camPrev.seq + 1,
      }));
    }
  }, [activeView, explodeTarget, rotatePointY, rotationDeg]);

  const handleResetView = useCallback(() => {
    setExplodeTarget(0);
    setRotationDeg(0);
    setCameraRequest((prev) => ({
      position: currentPreset.position,
      target: currentPreset.target,
      seq: prev.seq + 1,
    }));
  }, [currentPreset]);

  const handleFocusZoneCamera = useCallback(
    (zoneId: PavilionLayerId) => {
      const zone = MANSION_ZONES.find((z) => z.id === zoneId);
      if (!zone) return;
      setCameraRequest((prev) => ({
        position: rotatePointY(zone.cameraView.position, rotationDeg),
        target: rotatePointY(zone.cameraView.target, rotationDeg),
        seq: prev.seq + 1,
      }));
    },
    [rotatePointY, rotationDeg]
  );

  const handleTogglePoolRipples = useCallback(() => {
    setPoolRipplesActive((prev) => !prev);
  }, []);

  const handleWebGLUnavailable = useCallback(() => {
    setWebglUnavailable(true);
  }, []);

  return (
    <div
      id="pavilion-exhibition"
      ref={sectionRef}
      className="relative bg-[#171C25] text-[#F2EEE5] border-t border-[#34475A]/60 py-16 md:py-24 lg:py-28"
    >
      <div className="editorial-container">
        {/* Introductory Exhibition Header */}
        <div className="pavilion-reveal grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-12 items-end pb-8 md:pb-10">
          <div className="lg:col-span-7">
            <div className="flex items-center gap-3 mb-4">
              <span aria-hidden="true" className="w-6 h-[2px] bg-[#B87950]" />
              <p className="font-mono text-xs uppercase tracking-[0.16em] text-[#D99F79]">
                {PAVILION_COPY.kicker}
              </p>
            </div>
            <h2 className="font-serif text-[clamp(2.15rem,4vw,3.35rem)] leading-[1.06] tracking-[-0.015em] text-[#F2EEE5]">
              {PAVILION_COPY.title}
            </h2>
          </div>

          <div className="lg:col-span-5 space-y-2.5">
            <p className="font-sans text-sm md:text-[15px] leading-relaxed text-[#C9C2B5] max-w-[46ch]">
              {PAVILION_COPY.subtitle}
            </p>
            <p className="font-mono text-[11px] uppercase tracking-[0.12em] text-[#A6A888]">
              {isTouchDevice ? PAVILION_COPY.instructionTouch : PAVILION_COPY.instruction}
            </p>
          </div>
        </div>

        {/* Dedicated 3D Architectural Stage */}
        <div ref={stageRef} className="pavilion-reveal border border-[#34475A]/80 bg-[#141922] overflow-hidden">
          <div className="relative h-[480px] sm:h-[540px] md:h-[600px] lg:h-[640px] w-full">
            {/* Minimal Top-Left Estate Spec Label */}
            <div className="pointer-events-none absolute top-4 left-4 sm:top-5 sm:left-6 z-20 flex flex-col gap-1 bg-[#171C25]/88 border border-[#F2EEE5]/15 px-3 py-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#D99F79]">
                {PAVILION_COPY.modelBadge}
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#F2EEE5]/85">
                {currentPreset.label} · {currentLightingLabel} Light
                {isExploded ? ` · Exploded ${Math.round(explodeTarget * 100)}%` : ''}
              </span>
            </div>

            {/* Subtle Top-Right Orientation & Scale Reference */}
            <div className="pointer-events-none hidden sm:flex absolute top-5 right-6 z-20 flex-col items-end gap-1 bg-[#171C25]/88 border border-[#F2EEE5]/15 px-3 py-2">
              <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#F2EEE5]/85">
                NORTH ↑ · U-COURT VILLA
              </span>
              <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#A6A888] tabular-nums">
                2 STOREYS · FULL INTERIOR · 12.6 M POOL
              </span>
            </div>

            {/* Viewport Content */}
            {webglUnavailable ? (
              <PavilionFallback
                reason="unavailable"
                selectedLayerId={selectedZoneId}
                onSelectLayer={setSelectedZoneId}
              />
            ) : shouldLoad3D ? (
              <Suspense
                fallback={
                  <PavilionFallback
                    reason="loading"
                    selectedLayerId={selectedZoneId}
                    onSelectLayer={setSelectedZoneId}
                  />
                }
              >
                <LazyPavilionCanvas
                  cameraRequest={cameraRequest}
                  lightingPreset={lightingPreset}
                  poolRipplesActive={poolRipplesActive}
                  explodeTarget={explodeTarget}
                  rotationDeg={rotationDeg}
                  selectedZoneId={selectedZoneId}
                  showLabels={showLabels}
                  isVisible={isCanvasVisible}
                  onSelectZone={setSelectedZoneId}
                  onTogglePoolRipples={handleTogglePoolRipples}
                  onWebGLUnavailable={handleWebGLUnavailable}
                />
              </Suspense>
            ) : (
              <PavilionFallback
                reason="loading"
                selectedLayerId={selectedZoneId}
                onSelectLayer={setSelectedZoneId}
              />
            )}

            {/* Collapsible Bottom Camera, Lighting & Exploded Control Dock */}
            {!webglUnavailable && (
              <div className="pointer-events-none absolute inset-x-0 bottom-3 sm:bottom-5 z-20 flex flex-col items-center px-3">
                <button
                  type="button"
                  onClick={() => setHudCollapsed((prev) => !prev)}
                  aria-expanded={!hudCollapsed}
                  className="pointer-events-auto inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 bg-[#171C25]/92 border border-[#34475A]/80 border-b-0 font-mono text-[10px] uppercase tracking-[0.14em] text-[#C9C2B5] hover:text-[#F2EEE5] transition-colors cursor-pointer touch-manipulation"
                >
                  {hudCollapsed ? (
                    <>
                      <ChevronUp size={12} aria-hidden="true" />
                      <span>{PAVILION_COPY.controls.showHud}</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown size={12} aria-hidden="true" />
                      <span>{PAVILION_COPY.controls.hideHud}</span>
                    </>
                  )}
                </button>

                <AnimatePresence initial={false}>
                  {!hudCollapsed && (
                    <motion.div
                      initial={{ opacity: 0, y: 12 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 12 }}
                      transition={{ duration: MOTION_DURATION.base, ease: MOTION_EASE }}
                      className="pointer-events-auto w-auto max-w-full bg-[#171C25]/95 border border-[#34475A] p-1.5 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2"
                    >
                      {/* Camera Viewpoint Presets (Including Explorable Interior) */}
                      <div
                        role="group"
                        aria-label="Villa camera perspectives"
                        className="inline-flex flex-wrap items-center bg-[#12161E] border border-[#34475A]/60 p-0.5"
                      >
                        {MANSION_CAMERA_PRESETS.map((preset) => {
                          const isActive = activeView === preset.id;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              onClick={() => handleSelectView(preset.id)}
                              aria-pressed={isActive}
                              title={preset.caption}
                              className={`min-h-[38px] px-2.5 sm:px-3 font-mono text-[11px] uppercase tracking-[0.1em] whitespace-nowrap transition-colors duration-200 cursor-pointer touch-manipulation ${
                                isActive
                                  ? 'bg-[#F2EEE5] text-[#171C25] font-medium'
                                  : 'text-[#C9C2B5] hover:text-[#F2EEE5]'
                              }`}
                            >
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>

                      <span aria-hidden="true" className="hidden sm:block w-px h-6 bg-[#34475A]/70" />

                      {/* Afternoon / Day / Evening Lighting Toggle */}
                      <div
                        role="group"
                        aria-label="Lighting time of day"
                        className="inline-flex items-center bg-[#12161E] border border-[#34475A]/60 p-0.5"
                      >
                        <span className="hidden md:inline-flex items-center px-2 text-[#D99F79]">
                          <Sun size={12} aria-hidden="true" />
                        </span>
                        {LIGHTING_LABELS.map((item) => {
                          const isLightActive = lightingPreset === item.id;
                          return (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => setLightingPreset(item.id)}
                              aria-pressed={isLightActive}
                              className={`min-h-[38px] px-2.5 font-mono text-[10px] uppercase tracking-[0.1em] whitespace-nowrap transition-colors duration-200 cursor-pointer touch-manipulation ${
                                isLightActive
                                  ? 'bg-[#B87950] text-[#171C25] font-medium'
                                  : 'text-[#C9C2B5] hover:text-[#F2EEE5]'
                              }`}
                            >
                              {item.label}
                            </button>
                          );
                        })}
                      </div>

                      {/* Exploded View, Pool Ripples, Pins & Reset */}
                      <div className="inline-flex flex-wrap items-center gap-1.5">
                        <button
                          type="button"
                          onClick={handleToggleExplode}
                          aria-pressed={isExploded}
                          aria-label={
                            isExploded ? 'Assemble villa layers' : 'Explode architectural layers'
                          }
                          className={`inline-flex items-center gap-1.5 min-h-[38px] px-3 border font-mono text-[11px] uppercase tracking-[0.1em] whitespace-nowrap transition-colors duration-200 cursor-pointer touch-manipulation ${
                            isExploded
                              ? 'border-[#B87950] bg-[#B87950] text-[#171C25] font-medium'
                              : 'border-[#34475A] bg-[#12161E] text-[#F2EEE5] hover:border-[#B87950]'
                          }`}
                        >
                          <Layers size={12} aria-hidden="true" />
                          <span>{isExploded ? 'Assemble' : 'Explode'}</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleTogglePoolRipples}
                          aria-pressed={poolRipplesActive}
                          aria-label={poolRipplesActive ? 'Pause pool ripples' : 'Animate pool ripples'}
                          className={`inline-flex items-center gap-1.5 min-h-[38px] px-2.5 border font-mono text-[11px] uppercase tracking-[0.1em] whitespace-nowrap transition-colors duration-200 cursor-pointer touch-manipulation ${
                            poolRipplesActive
                              ? 'border-[#34475A] bg-[#34475A]/45 text-[#F2EEE5]'
                              : 'border-[#34475A] bg-[#12161E] text-[#C9C2B5] hover:text-[#F2EEE5]'
                          }`}
                        >
                          <Waves size={12} aria-hidden="true" />
                          <span className="hidden md:inline">Water</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setShowLabels((prev) => !prev)}
                          aria-pressed={showLabels}
                          aria-label={showLabels ? 'Hide estate pins' : 'Show estate pins'}
                          className={`inline-flex items-center gap-1.5 min-h-[38px] px-2.5 border font-mono text-[11px] uppercase tracking-[0.1em] whitespace-nowrap transition-colors duration-200 cursor-pointer touch-manipulation ${
                            showLabels
                              ? 'border-[#85866A] text-[#F2EEE5] bg-[#85866A]/25'
                              : 'border-[#34475A] bg-[#12161E] text-[#C9C2B5] hover:text-[#F2EEE5]'
                          }`}
                        >
                          <Tag size={12} aria-hidden="true" />
                          <span className="hidden md:inline">Pins</span>
                        </button>

                        <button
                          type="button"
                          onClick={handleResetView}
                          aria-label="Reset camera position"
                          className="inline-flex items-center gap-1.5 min-h-[38px] px-3 border border-[#34475A] bg-[#12161E] font-mono text-[11px] uppercase tracking-[0.1em] text-[#C9C2B5] hover:border-[#B87950] hover:text-[#F2EEE5] whitespace-nowrap transition-colors duration-200 cursor-pointer touch-manipulation"
                        >
                          <RotateCcw size={12} aria-hidden="true" />
                          <span className="hidden sm:inline">{PAVILION_COPY.controls.reset}</span>
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            )}
          </div>

          {/* Interior Walkthrough Tour, 360° Rotation & Exploded Separation Strip Below Viewport */}
          {!webglUnavailable && (
            <div className="border-t border-[#34475A]/75 bg-[#171C25] px-4 sm:px-6 py-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#D99F79] mr-1">
                  Interior Tour:
                </span>
                {INTERIOR_ROOM_PRESETS.map((room) => {
                  const isRoomActive = activeView === 'interior' && activeRoom === room.id;
                  return (
                    <button
                      key={room.id}
                      type="button"
                      onClick={() => handleSelectInteriorRoom(room.id)}
                      aria-pressed={isRoomActive}
                      title={room.description}
                      className={`min-h-[34px] px-2.5 border font-mono text-[10px] uppercase tracking-[0.1em] transition-colors cursor-pointer touch-manipulation ${
                        isRoomActive
                          ? 'border-[#B87950] bg-[#B87950]/20 text-[#F2EEE5]'
                          : 'border-[#34475A]/70 bg-[#12161E] text-[#C9C2B5] hover:border-[#C9C2B5]/50 hover:text-[#F2EEE5]'
                      }`}
                    >
                      {room.label}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2.5">
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="rotation-range"
                    className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#C9C2B5] whitespace-nowrap"
                  >
                    Rotation 360°
                  </label>
                  <input
                    id="rotation-range"
                    type="range"
                    min={0}
                    max={360}
                    step={1}
                    value={rotationDeg}
                    onChange={(e) => setRotationDeg(Number(e.target.value))}
                    aria-valuetext={`${rotationDeg} degrees`}
                    className="w-36 sm:w-44 h-6 accent-[#B87950] cursor-pointer touch-pan-x"
                  />
                  <span className="font-mono text-[10px] tabular-nums text-[#D99F79] w-10 text-right">
                    {rotationDeg}°
                  </span>
                </div>

                <div className="flex items-center gap-3">
                  <label
                    htmlFor="explode-range"
                    className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#C9C2B5] whitespace-nowrap"
                  >
                    Exploded Separation
                  </label>
                  <input
                    id="explode-range"
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(explodeTarget * 100)}
                    onChange={(e) => setExplodeTarget(Number(e.target.value) / 100)}
                    aria-valuetext={`${Math.round(explodeTarget * 100)} percent`}
                    className="w-28 sm:w-36 h-6 accent-[#B87950] cursor-pointer touch-pan-x"
                  />
                  <span className="font-mono text-[10px] tabular-nums text-[#D99F79] w-9 text-right">
                    {Math.round(explodeTarget * 100)}%
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Estate Architecture Index Strip Below Viewport */}
          <div className="border-t border-[#34475A]/75 bg-[#12161E] px-4 sm:px-6 py-4">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#C9C2B5]">
                Architecture & Gardens · Select any area to examine
              </p>
              <p className="font-mono text-[11px] text-[#A6A888] hidden md:block">
                {currentPreset.caption}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {MANSION_ZONES.map((zone) => {
                const isSelected = selectedZoneId === zone.id;

                return (
                  <button
                    key={zone.id}
                    type="button"
                    onClick={() =>
                      setSelectedZoneId((prev) => (prev === zone.id ? null : zone.id))
                    }
                    aria-pressed={isSelected}
                    className={`min-h-[48px] px-3 py-2 border text-left flex flex-col justify-center transition-colors duration-200 cursor-pointer touch-manipulation ${
                      isSelected
                        ? 'border-[#B87950] bg-[#1F2733]'
                        : 'border-[#34475A]/70 bg-[#171C25] hover:border-[#C9C2B5]/50'
                    }`}
                  >
                    <span className="font-mono text-[10px] tabular-nums text-[#D99F79] flex items-center gap-1.5">
                      <span
                        aria-hidden="true"
                        className="w-1.5 h-1.5 shrink-0"
                        style={{ backgroundColor: zone.accentHex }}
                      />
                      <span>{zone.order}</span>
                    </span>
                    <span className="font-sans text-xs font-medium text-[#F2EEE5] truncate w-full">
                      {zone.name}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Selected Estate Zone Inspection Drawer */}
            <AnimatePresence mode="wait">
              {selectedZone && (
                <motion.div
                  key={selectedZone.id}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: 6 }}
                  transition={{ duration: MOTION_DURATION.base, ease: MOTION_EASE }}
                  className="mt-4 pt-4 border-t border-[#34475A]/70 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-8 items-start"
                >
                  <div className="lg:col-span-4">
                    <div className="flex items-center gap-2.5 mb-1.5">
                      <span
                        aria-hidden="true"
                        className="w-2 h-2 shrink-0"
                        style={{ backgroundColor: selectedZone.accentHex }}
                      />
                      <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#D99F79] tabular-nums">
                        Estate Zone {selectedZone.order}
                      </span>
                    </div>
                    <h3 className="font-serif text-2xl text-[#F2EEE5]">
                      {selectedZone.name}
                    </h3>
                    <p className="mt-1 font-mono text-[11px] text-[#C9C2B5]/80">
                      {selectedZone.materialSummary}
                    </p>
                  </div>

                  <div className="lg:col-span-6 space-y-1.5">
                    <p className="font-sans text-sm leading-relaxed text-[#F2EEE5]/90 max-w-[58ch]">
                      {selectedZone.description}
                    </p>
                    <p className="font-mono text-[11px] text-[#A6A888]">
                      {selectedZone.architecturalNote}
                    </p>
                  </div>

                  <div className="lg:col-span-2 flex lg:justify-end items-center gap-2">
                    {!webglUnavailable && (
                      <button
                        type="button"
                        onClick={() => handleFocusZoneCamera(selectedZone.id)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3 border border-[#34475A] font-mono text-[11px] uppercase tracking-[0.1em] text-[#C9C2B5] hover:border-[#B87950] hover:text-[#F2EEE5] whitespace-nowrap transition-colors cursor-pointer touch-manipulation"
                      >
                        <Compass size={13} strokeWidth={1.5} aria-hidden="true" />
                        <span>Focus</span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setSelectedZoneId(null)}
                      aria-label="Close estate feature details"
                      className="inline-flex items-center justify-center w-10 h-10 border border-[#34475A] text-[#C9C2B5] hover:border-[#B87950] hover:text-[#F2EEE5] transition-colors cursor-pointer touch-manipulation"
                    >
                      <X size={15} strokeWidth={1.5} aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </div>
  );
};
