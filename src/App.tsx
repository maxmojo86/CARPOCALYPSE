import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SimulationEngine } from './engine/SimulationEngine';
import { AquariumRenderer, PlacementPreview } from './rendering/AquariumRenderer';
import { ParticleSystem } from './rendering/ParticleSystem';
import { AudioEngine } from './audio/AudioEngine';
import { SaveManager, SaveSlotId, SaveSlotSummary } from './save/SaveManager';
import {
  EraId,
  GameMode,
  SimulationSettings,
  SimulationSnapshot,
} from './types/game';
import { SPECIES_MAP } from './data/species';
import { AQUARIUM_TIER_MAP, STORE_ITEM_MAP } from './data/store';

import { TitleScreen } from './components/TitleScreen';
import { TopHud } from './components/TopHud';
import { ActivePanel, BottomToolbar } from './components/BottomToolbar';
import { EnvironmentalDashboard } from './components/EnvironmentalDashboard';
import { CarpInspector } from './components/CarpInspector';
import { IntroduceCarpPanel } from './components/IntroduceCarpPanel';
import { StorePanel } from './components/StorePanel';
import { EvolutionLabPanel } from './components/EvolutionLabPanel';
import { CarpediaPanel } from './components/CarpediaPanel';
import { EcosystemWebPanel } from './components/EcosystemWebPanel';
import { EventsPanel } from './components/EventsPanel';
import { StatisticsPanel } from './components/StatisticsPanel';
import { SettingsPanel } from './components/SettingsPanel';
import { SandboxBar } from './components/SandboxBar';
import { TutorialOverlay } from './components/TutorialOverlay';
import { PrestigeCinematic } from './components/PrestigeCinematic';
import { NotificationToasts } from './components/NotificationToasts';
import { SpritePreviewPanel } from './components/SpritePreviewPanel';
import { AquariumTierThumbnail } from './components/ItemThumbnail';

export default function App() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<SimulationEngine | null>(null);
  const rendererRef = useRef<AquariumRenderer | null>(null);
  const particlesRef = useRef<ParticleSystem | null>(null);
  const audioRef = useRef<AudioEngine | null>(null);

  if (!engineRef.current) {
    engineRef.current = new SimulationEngine(20261128);
  }
  if (!rendererRef.current) {
    rendererRef.current = new AquariumRenderer();
  }
  if (!particlesRef.current) {
    particlesRef.current = new ParticleSystem(260);
  }
  if (!audioRef.current) {
    audioRef.current = new AudioEngine();
  }

  const [inTitle, setInTitle] = useState<boolean>(true);
  const [activePanel, setActivePanel] = useState<ActivePanel>('aquarium');
  const [webResourceId, setWebResourceId] = useState<string | null>(null);
  const [relocating, setRelocating] = useState<boolean>(false);
  const [placingItemId, setPlacingItemId] = useState<string | null>(null);
  const placementPreviewRef = useRef<PlacementPreview | null>(null);
  const [following, setFollowing] = useState<boolean>(false);
  const [sandboxOpen, setSandboxOpen] = useState<boolean>(false);
  const [spritePreviewOpen, setSpritePreviewOpen] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const param = new URLSearchParams(window.location.search).get('spritePreview');
    return param === '1' || param === 'aquarium' || param === 'carps';
  });
  const [spritePreviewTab] = useState<'carps' | 'aquarium'>(() => {
    if (typeof window === 'undefined') return 'carps';
    return new URLSearchParams(window.location.search).get('spritePreview') === 'aquarium'
      ? 'aquarium'
      : 'carps';
  });
  const [placingRotation, setPlacingRotation] = useState<0 | 180>(0);
  const [prestigeOpen, setPrestigeOpen] = useState<boolean>(false);
  const [dismissedToasts, setDismissedToasts] = useState<Set<number>>(() => new Set());
  const [saveSlots, setSaveSlots] = useState<SaveSlotSummary[]>(() => SaveManager.listSlots());
  const [settings, setSettings] = useState<SimulationSettings>(() => ({
    ...engineRef.current!.settings,
  }));
  const [snapshot, setSnapshot] = useState<SimulationSnapshot>(() =>
    engineRef.current!.getSnapshot()
  );

  // Pointer pan / pinch state
  const pointerState = useRef<{
    dragging: boolean;
    moved: boolean;
    startX: number;
    startY: number;
    camStartX: number;
    camStartY: number;
    pointers: Map<number, { x: number; y: number }>;
    pinchDist: number | null;
  }>({
    dragging: false,
    moved: false,
    startX: 0,
    startY: 0,
    camStartX: 0,
    camStartY: 0,
    pointers: new Map(),
    pinchDist: null,
  });

  const refreshSnapshot = useCallback(() => {
    const engine = engineRef.current;
    if (!engine) return;
    setSnapshot(engine.getSnapshot());
  }, []);

  // Wire sound & particle callbacks + main 60 FPS requestAnimationFrame loop
  useEffect(() => {
    const engine = engineRef.current!;
    const renderer = rendererRef.current!;
    const particles = particlesRef.current!;
    const audio = audioRef.current!;

    // Seed decorative preview carp while on title screen
    if (engine.carps.length === 0) {
      engine.spawnCarp(1, true);
      engine.spawnCarp(2, true);
      engine.spawnCarp(4, true);
    }

    engine.onSound = (ev) => {
      audio.playSound(ev);
    };
    engine.onParticle = (ev) => {
      const count = ev.type === 'dig' ? 6 : ev.type === 'reproduce' ? 10 : ev.type === 'bubble' ? 1 : 4;
      particles.spawnBurst(ev.type, ev.x, ev.y, ev.color, count);
    };
    engine.onRequestUniverseReset = () => {
      setActivePanel('aquarium');
      setPrestigeOpen(true);
    };

    const handleResize = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      canvas.width = Math.floor(w * dpr);
      canvas.height = Math.floor(h * dpr);
      canvas.style.width = `${w}px`;
      canvas.style.height = `${h}px`;
      renderer.resetCamera(w, h, engine.getTankBounds(), engine.getCurrentTier().id);
    };

    handleResize();
    window.addEventListener('resize', handleResize);

    let rafId = 0;
    let lastNow = performance.now();
    let uiTimer = 0;
    let bubbleTimer = 0;
    let fpsAccum = 0;
    let fpsFrames = 0;
    let measuredFps = 60;

    const frame = (now: number) => {
      const dt = Math.min(0.08, Math.max(0.001, (now - lastNow) / 1000));
      lastNow = now;

      fpsAccum += dt;
      fpsFrames++;
      if (fpsAccum >= 0.5) {
        measuredFps = fpsFrames / fpsAccum;
        fpsAccum = 0;
        fpsFrames = 0;
      }

      // Advance fixed-timestep ecosystem simulation
      engine.advanceWallTime(dt);
      audio.setEra(engine.era);

      // Gentle ambient aquarium air-stone bubbles within current dynamic tank bounds
      const bounds = engine.getTankBounds();
      bubbleTimer += dt;
      if (bubbleTimer >= 0.22) {
        bubbleTimer = 0;
        const bx = bounds.marginX + 70 + Math.random() * Math.max(80, bounds.width - bounds.marginX * 2 - 140);
        particles.spawnOne('ambient_bubble', bx, bounds.substrateY - 6, '#e0f2fe');
      }
      particles.update(dt * Math.max(0.5, engine.paused ? 0.2 : Math.min(3, engine.speed)), bounds.waterTop);
      engine.setTelemetry(measuredFps, particles.getActiveCount());

      // Render Canvas
      const canvas = canvasRef.current;
      if (canvas) {
        const ctx = canvas.getContext('2d');
        if (ctx) {
          const dpr = Math.min(window.devicePixelRatio || 1, 2);
          ctx.save();
          ctx.scale(dpr, dpr);
          renderer.render(
            ctx,
            window.innerWidth,
            window.innerHeight,
            engine,
            particles,
            now / 1000,
            placementPreviewRef.current
          );
          ctx.restore();
        }
      }

      // Throttle React HUD updates (~5.5 Hz) to eliminate unnecessary re-renders
      uiTimer += dt;
      if (uiTimer >= 0.18) {
        uiTimer = 0;
        setSnapshot(engine.getSnapshot());
      }

      rafId = requestAnimationFrame(frame);
    };

    rafId = requestAnimationFrame(frame);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  // Periodic Auto-Save while playing
  useEffect(() => {
    if (inTitle) return;
    const id = window.setInterval(() => {
      const engine = engineRef.current;
      if (!engine) return;
      SaveManager.saveToSlot('autosave', engine.serialize('autosave'));
      setSaveSlots(SaveManager.listSlots());
    }, 20000);
    return () => clearInterval(id);
  }, [inTitle]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'p') {
        e.preventDefault();
        setSpritePreviewOpen((prev) => !prev);
        return;
      }

      if (inTitle) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'SELECT' || tag === 'TEXTAREA') return;

      const engine = engineRef.current!;
      const renderer = rendererRef.current!;

      if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'd') {
        e.preventDefault();
        const next = !engine.settings.showDebugPanel;
        engine.settings.showDebugPanel = next;
        setSettings({ ...engine.settings });
        setSandboxOpen(next);
        return;
      }

      if (e.code === 'Space') {
        e.preventDefault();
        engine.togglePause();
        refreshSnapshot();
      } else if (e.key === '1') {
        engine.setSpeed(1);
        refreshSnapshot();
      } else if (e.key === '2') {
        engine.setSpeed(2);
        refreshSnapshot();
      } else if (e.key === '3') {
        engine.setSpeed(5);
        refreshSnapshot();
      } else if (e.key === '4') {
        engine.setSpeed(10);
        refreshSnapshot();
      } else if (e.key.toLowerCase() === 'r') {
        renderer.resetCamera(
          window.innerWidth,
          window.innerHeight,
          engine.getTankBounds(),
          engine.getCurrentTier().id
        );
        setFollowing(false);
      } else if (e.key === 'Escape') {
        setActivePanel('aquarium');
        setRelocating(false);
        setPlacingItemId(null);
        placementPreviewRef.current = null;
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [inTitle, refreshSnapshot]);

  // Pointer & touch handlers on aquarium canvas
  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    audioRef.current?.unlock();
    const ps = pointerState.current;
    const renderer = rendererRef.current!;

    ps.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    (e.currentTarget as HTMLCanvasElement).setPointerCapture(e.pointerId);

    if (ps.pointers.size === 1) {
      ps.dragging = true;
      ps.moved = false;
      ps.startX = e.clientX;
      ps.startY = e.clientY;
      ps.camStartX = renderer.camera.x;
      ps.camStartY = renderer.camera.y;
    } else if (ps.pointers.size === 2) {
      const pts = Array.from(ps.pointers.values());
      ps.pinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ps = pointerState.current;
    const renderer = rendererRef.current!;

    if (placingItemId) {
      const world = renderer.screenToWorld(
        e.clientX,
        e.clientY,
        window.innerWidth,
        window.innerHeight
      );
      placementPreviewRef.current = {
        itemId: placingItemId,
        worldX: world.x,
        worldY: world.y,
        rotation: placingRotation,
      };
    }

    if (!ps.pointers.has(e.pointerId)) return;
    ps.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });

    if (ps.pointers.size === 2) {
      const pts = Array.from(ps.pointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (ps.pinchDist && ps.pinchDist > 10) {
        const ratio = dist / ps.pinchDist;
        renderer.camera.targetZoom = Math.max(
          0.14,
          Math.min(2.4, renderer.camera.targetZoom * ratio)
        );
      }
      ps.pinchDist = dist;
      ps.moved = true;
      return;
    }

    if (ps.dragging) {
      const dx = e.clientX - ps.startX;
      const dy = e.clientY - ps.startY;
      if (Math.hypot(dx, dy) > 6) {
        ps.moved = true;
        renderer.camera.followCarpId = null;
        setFollowing(false);
        renderer.camera.x = ps.camStartX - dx / renderer.camera.zoom;
        renderer.camera.y = ps.camStartY - dy / renderer.camera.zoom;
      }
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const ps = pointerState.current;
    const engine = engineRef.current!;
    const renderer = rendererRef.current!;

    ps.pointers.delete(e.pointerId);
    if (ps.pointers.size < 2) ps.pinchDist = null;

    if (ps.dragging && !ps.moved && !inTitle) {
      const world = renderer.screenToWorld(
        e.clientX,
        e.clientY,
        window.innerWidth,
        window.innerHeight
      );

      if (placingItemId) {
        const bounds = engine.getTankBounds();
        const innerW = Math.max(1, bounds.width - bounds.marginX * 2);
        const innerH = Math.max(1, bounds.substrateY - bounds.waterTop);
        const normX = (world.x - bounds.marginX) / innerW;
        const normY = (world.y - bounds.waterTop) / innerH;
        const res = engine.installEquipment(placingItemId, normX, normY);
        if (res.ok && res.uid !== undefined && placingRotation === 180) {
          engine.rotateEquipment(res.uid);
        } else if (!res.ok && res.reason) {
          engine.pushNotification('Placement Blocked', res.reason, 'warning');
        }
        setPlacingItemId(null);
        setPlacingRotation(0);
        placementPreviewRef.current = null;
        refreshSnapshot();
      } else if (relocating && engine.selectedCarpId !== null) {
        engine.relocateCarp(engine.selectedCarpId, world.x, world.y);
        setRelocating(false);
        refreshSnapshot();
      } else {
        // Pick closest carp under pointer
        let hitId: number | null = null;
        let bestDist = 42;
        for (const carp of engine.carps) {
          const spec = SPECIES_MAP[carp.speciesId];
          const hitRadius = Math.max(28, 28 * (spec?.visual.sizeMultiplier ?? 1));
          const d = Math.hypot(carp.x - world.x, carp.y - world.y);
          if (d <= hitRadius && d < bestDist) {
            bestDist = d;
            hitId = carp.id;
          }
        }
        engine.selectedCarpId = hitId;
        if (hitId === null) {
          renderer.camera.followCarpId = null;
          setFollowing(false);
        }
        refreshSnapshot();
      }
    }

    if (ps.pointers.size === 0) {
      ps.dragging = false;
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLCanvasElement>) => {
    if (inTitle) return;
    const renderer = rendererRef.current!;
    const factor = e.deltaY < 0 ? 1.12 : 0.89;
    renderer.camera.targetZoom = Math.max(
      0.14,
      Math.min(2.4, renderer.camera.targetZoom * factor)
    );
  };

  // Game actions
  const handleStartNew = (mode: GameMode) => {
    audioRef.current?.unlock();
    const engine = engineRef.current!;
    engine.startNewGame(mode, false);
    rendererRef.current!.resetCamera(
      window.innerWidth,
      window.innerHeight,
      engine.getTankBounds(),
      engine.getCurrentTier().id
    );
    setInTitle(false);
    setActivePanel('aquarium');
    setPlacingItemId(null);
    placementPreviewRef.current = null;
    setSandboxOpen(false);
    refreshSnapshot();
  };

  const handleContinueAutosave = () => {
    audioRef.current?.unlock();
    const data = SaveManager.loadFromSlot('autosave');
    if (data && engineRef.current!.loadFromSave(data, true)) {
      setSettings({ ...engineRef.current!.settings });
      audioRef.current?.updateSettings(engineRef.current!.settings);
      particlesRef.current?.setLimit(engineRef.current!.settings.particleLimit);
      rendererRef.current!.resetCamera(
        window.innerWidth,
        window.innerHeight,
        engineRef.current!.getTankBounds(),
        engineRef.current!.getCurrentTier().id
      );
      setInTitle(false);
      setSandboxOpen(false);
      refreshSnapshot();
    }
  };

  const handleUpdateSettings = (partial: Partial<SimulationSettings>) => {
    const engine = engineRef.current!;
    engine.settings = { ...engine.settings, ...partial };
    setSettings({ ...engine.settings });
    audioRef.current?.updateSettings(engine.settings);
    particlesRef.current?.setLimit(engine.settings.particleLimit);
    if (partial.showDebugPanel !== undefined) {
      setSandboxOpen(partial.showDebugPanel);
    }
  };

  const handleSaveSlot = (slotId: SaveSlotId) => {
    const engine = engineRef.current!;
    SaveManager.saveToSlot(slotId, engine.serialize(slotId));
    setSaveSlots(SaveManager.listSlots());
    engine.pushNotification('Aquarium Saved', `Saved successfully to ${slotId}.`, 'success');
    refreshSnapshot();
  };

  const handleLoadSlot = (slotId: SaveSlotId) => {
    const data = SaveManager.loadFromSlot(slotId);
    if (data && engineRef.current!.loadFromSave(data, false)) {
      setSettings({ ...engineRef.current!.settings });
      audioRef.current?.updateSettings(engineRef.current!.settings);
      particlesRef.current?.setLimit(engineRef.current!.settings.particleLimit);
      setActivePanel('aquarium');
      refreshSnapshot();
    }
  };

  const handleDeleteSlot = (slotId: SaveSlotId) => {
    SaveManager.deleteSlot(slotId);
    setSaveSlots(SaveManager.listSlots());
  };

  const handleExportSave = () => {
    const json = SaveManager.exportJSON(engineRef.current!.serialize('export'));
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `carpocalypse-day-${snapshot.day}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportSave = (jsonStr: string) => {
    const parsed = SaveManager.parseImportJSON(jsonStr);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    const loaded = engineRef.current!.loadFromSave(parsed.data, false);
    if (!loaded) return { ok: false, error: 'Failed to load save data into engine.' };
    setSettings({ ...engineRef.current!.settings });
    audioRef.current?.updateSettings(engineRef.current!.settings);
    refreshSnapshot();
    return { ok: true };
  };

  const autosaveSummary = saveSlots.find((s) => s.slotId === 'autosave') ?? null;

  return (
    <div className="relative w-full h-full overflow-hidden select-none bg-[#07151d]">
      {/* Primary Full-Viewport 2.5D Aquarium Canvas */}
      <canvas
        ref={canvasRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onWheel={handleWheel}
        className={`block w-full h-full ${
          relocating || placingItemId ? 'cursor-crosshair' : 'cursor-grab active:cursor-grabbing'
        }`}
      />

      {inTitle ? (
        <TitleScreen
          autosave={autosaveSummary}
          onStartNew={handleStartNew}
          onContinue={handleContinueAutosave}
        />
      ) : (
        <>
          <TopHud
            snapshot={snapshot}
            muted={settings.muted}
            onTogglePause={() => {
              engineRef.current!.togglePause();
              refreshSnapshot();
            }}
            onSetSpeed={(spd) => {
              engineRef.current!.setSpeed(spd);
              refreshSnapshot();
            }}
            onToggleMute={() => handleUpdateSettings({ muted: !settings.muted })}
            onZoomIn={() => {
              const r = rendererRef.current;
              if (!r) return;
              r.camera.targetZoom = Math.min(2.4, r.camera.targetZoom * 1.18);
            }}
            onZoomOut={() => {
              const r = rendererRef.current;
              if (!r) return;
              r.camera.targetZoom = Math.max(0.14, r.camera.targetZoom * 0.85);
            }}
            onResetCamera={() => {
              rendererRef.current!.resetCamera(
                window.innerWidth,
                window.innerHeight,
                engineRef.current!.getTankBounds(),
                engineRef.current!.getCurrentTier().id
              );
              setFollowing(false);
            }}
          />

          {/* Equipment Placement Banner */}
          {placingItemId && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-30 flex items-center gap-2.5 px-4 py-2 rounded-xl bg-slate-950/92 border border-cyan-400/50 text-xs sm:text-sm text-cyan-100 shadow-xl">
              <span>
                Click inside the aquarium to place{' '}
                <strong>{STORE_ITEM_MAP[placingItemId]?.name ?? 'equipment'}</strong>
              </span>
              <button
                type="button"
                onClick={() => {
                  const nextRot: 0 | 180 = placingRotation === 0 ? 180 : 0;
                  setPlacingRotation(nextRot);
                  if (placementPreviewRef.current) {
                    placementPreviewRef.current = {
                      ...placementPreviewRef.current,
                      rotation: nextRot,
                    };
                  }
                }}
                className="px-2.5 py-1 rounded-lg bg-cyan-500/20 hover:bg-cyan-500/30 border border-cyan-400/40 text-cyan-200 text-xs cursor-pointer"
              >
                Flip
              </button>
              <button
                type="button"
                onClick={() => {
                  setPlacingItemId(null);
                  setPlacingRotation(0);
                  placementPreviewRef.current = null;
                }}
                className="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs cursor-pointer"
              >
                Cancel
              </button>
            </div>
          )}

          {/* Animated Expansion Banner */}
          {snapshot.expansionBannerTier !== null && !placingItemId && (
            <div className="fixed top-16 left-1/2 -translate-x-1/2 z-25 pointer-events-none px-4 py-2.5 rounded-xl bg-slate-950/92 border border-emerald-400/45 shadow-2xl flex items-center gap-3">
              {AQUARIUM_TIER_MAP[snapshot.expansionBannerTier] && (
                <AquariumTierThumbnail
                  tier={AQUARIUM_TIER_MAP[snapshot.expansionBannerTier]}
                  size={44}
                />
              )}
              <div className="text-left">
                <div className="text-[11px] uppercase tracking-wider text-emerald-300 font-semibold">
                  Aquarium Expanded
                </div>
                <div className="text-sm sm:text-base font-bold text-slate-50">
                  Tier {snapshot.expansionBannerTier}: {AQUARIUM_TIER_MAP[snapshot.expansionBannerTier]?.name}
                </div>
              </div>
            </div>
          )}

          <EnvironmentalDashboard
            snapshot={snapshot}
            onSelectResourceInWeb={(resId) => {
              setWebResourceId(resId);
              setActivePanel('ecosystem');
            }}
            onEmergencyRecovery={() => {
              engineRef.current!.triggerEmergencyRecovery();
              refreshSnapshot();
            }}
          />

          <TutorialOverlay
            snapshot={snapshot}
            onFreeGrassCarp={() => {
              engineRef.current!.spawnCarp(1, true);
              refreshSnapshot();
            }}
            onSpawnSpecies={(spId) => {
              const ok = engineRef.current!.spawnCarp(spId, false);
              if (!ok) {
                engineRef.current!.spawnCarp(spId, true);
              }
              refreshSnapshot();
            }}
            onOpenLab={() => setActivePanel('lab')}
            onDismiss={() => {
              engineRef.current!.dismissTutorial();
              refreshSnapshot();
            }}
          />

          <NotificationToasts
            notifications={snapshot.notifications}
            dismissedIds={dismissedToasts}
            shiftLeft={Boolean(snapshot.selectedCarp)}
            onDismiss={(id) =>
              setDismissedToasts((prev) => {
                const next = new Set(prev);
                next.add(id);
                return next;
              })
            }
          />

          {snapshot.selectedCarp && activePanel === 'aquarium' && (
            <CarpInspector
              carp={snapshot.selectedCarp}
              sellPriceCC={engineRef.current!.getCarpSellPrice(snapshot.selectedCarp.id)}
              following={following}
              relocating={relocating}
              onClose={() => {
                engineRef.current!.selectedCarpId = null;
                rendererRef.current!.camera.followCarpId = null;
                setFollowing(false);
                setRelocating(false);
                refreshSnapshot();
              }}
              onToggleFollow={() => {
                const next = !following;
                setFollowing(next);
                rendererRef.current!.camera.followCarpId = next
                  ? snapshot.selectedCarp!.id
                  : null;
              }}
              onToggleRelocate={() => setRelocating((r) => !r)}
              onToggleProtect={() => {
                engineRef.current!.toggleCarpProtected(snapshot.selectedCarp!.id);
                refreshSnapshot();
              }}
              onSell={() => {
                const res = engineRef.current!.sellCarp(snapshot.selectedCarp!.id);
                if (res.ok) {
                  setFollowing(false);
                  setRelocating(false);
                }
                refreshSnapshot();
              }}
              onRemove={() => {
                engineRef.current!.removeCarp(snapshot.selectedCarp!.id);
                setFollowing(false);
                setRelocating(false);
                refreshSnapshot();
              }}
            />
          )}

          {activePanel === 'introduce' && (
            <IntroduceCarpPanel
              snapshot={snapshot}
              onSpawnCarp={(spId) => {
                engineRef.current!.spawnCarp(spId, false);
                refreshSnapshot();
              }}
              onClose={() => setActivePanel('aquarium')}
            />
          )}

          {activePanel === 'store' && (
            <StorePanel
              engine={engineRef.current!}
              snapshot={snapshot}
              onStartPlacement={(itemId) => {
                setPlacingItemId(itemId);
                setPlacingRotation(0);
                setRelocating(false);
                const bounds = engineRef.current!.getTankBounds();
                placementPreviewRef.current = {
                  itemId,
                  worldX: bounds.width * 0.5,
                  worldY: bounds.height * 0.55,
                  rotation: 0,
                };
              }}
              onRefresh={refreshSnapshot}
              onClose={() => setActivePanel('aquarium')}
            />
          )}

          {activePanel === 'lab' && (
            <EvolutionLabPanel
              snapshot={snapshot}
              onStartResearch={(spId) => {
                engineRef.current!.startResearch(spId);
                refreshSnapshot();
              }}
              onClose={() => setActivePanel('aquarium')}
            />
          )}

          {activePanel === 'carpedia' && (
            <CarpediaPanel snapshot={snapshot} onClose={() => setActivePanel('aquarium')} />
          )}

          {activePanel === 'ecosystem' && (
            <EcosystemWebPanel
              snapshot={snapshot}
              initialResourceId={webResourceId}
              onSpawnCarp={(spId) => {
                engineRef.current!.spawnCarp(spId, false);
                refreshSnapshot();
              }}
              onClose={() => setActivePanel('aquarium')}
            />
          )}

          {activePanel === 'events' && (
            <EventsPanel snapshot={snapshot} onClose={() => setActivePanel('aquarium')} />
          )}

          {activePanel === 'stats' && (
            <StatisticsPanel snapshot={snapshot} onClose={() => setActivePanel('aquarium')} />
          )}

          {activePanel === 'settings' && (
            <SettingsPanel
              snapshot={snapshot}
              settings={settings}
              saveSlots={saveSlots}
              onUpdateSettings={handleUpdateSettings}
              onSaveSlot={handleSaveSlot}
              onLoadSlot={handleLoadSlot}
              onDeleteSlot={handleDeleteSlot}
              onExportSave={handleExportSave}
              onImportSave={handleImportSave}
              onStartNewMode={handleStartNew}
              onOpenSpritePreview={() => setSpritePreviewOpen(true)}
              onClose={() => setActivePanel('aquarium')}
            />
          )}

          {sandboxOpen && (snapshot.mode === 'sandbox' || settings.showDebugPanel) && (
            <SandboxBar
              snapshot={snapshot}
              settings={settings}
              onSpawnResource={(resId, amt) => {
                engineRef.current!.spawnResource(resId, amt);
                refreshSnapshot();
              }}
              onSpawnCarpFree={(spId) => {
                engineRef.current!.spawnCarp(spId, true);
                refreshSnapshot();
              }}
              onUnlockEra={(era: EraId) => {
                engineRef.current!.unlockEraDebug(era);
                refreshSnapshot();
              }}
              onTriggerEvent={(evId) => {
                engineRef.current!.triggerEventDebug(evId);
                refreshSnapshot();
              }}
              onAddCarpCoins={(amt) => {
                engineRef.current!.addCarpCoinsDebug(amt);
                refreshSnapshot();
              }}
              onJumpTier={(tier) => {
                const eng = engineRef.current!;
                const prevMode = eng.mode;
                eng.mode = 'sandbox';
                if (tier > eng.aquariumTier) {
                  eng.upgradeAquariumTier(tier);
                } else {
                  eng.aquariumTier = tier;
                }
                eng.mode = prevMode;
                rendererRef.current!.resetCamera(
                  window.innerWidth,
                  window.innerHeight,
                  eng.getTankBounds(),
                  eng.getCurrentTier().id
                );
                refreshSnapshot();
              }}
              onToggleImmortal={() =>
                handleUpdateSettings({ sandboxImmortal: !settings.sandboxImmortal })
              }
              onOpenSpritePreview={() => setSpritePreviewOpen(true)}
              onClose={() => setSandboxOpen(false)}
            />
          )}

          {prestigeOpen && (
            <PrestigeCinematic
              prestige={snapshot.prestige}
              onConfirmReset={(bonuses) => {
                engineRef.current!.executeUniverseReset(bonuses);
                setPrestigeOpen(false);
                setActivePanel('aquarium');
                refreshSnapshot();
              }}
              onCancel={() => setPrestigeOpen(false)}
            />
          )}

          <BottomToolbar
            activePanel={activePanel}
            onSelectPanel={(panel) => {
              setActivePanel(panel);
              setRelocating(false);
              setPlacingItemId(null);
              placementPreviewRef.current = null;
            }}
            availableResearchCount={snapshot.speciesAvailableToResearch.length}
            activeEventsCount={snapshot.activeEvents.length}
            storeAttention={
              snapshot.overcrowded || snapshot.energyConsumed > snapshot.energyProduced
            }
            canResetUniverse={snapshot.canResetUniverse}
            onOpenPrestige={() => setPrestigeOpen(true)}
            showSandboxButton={snapshot.mode === 'sandbox' || settings.showDebugPanel}
            sandboxOpen={sandboxOpen}
            onToggleSandbox={() => setSandboxOpen((o) => !o)}
          />
        </>
      )}

      {spritePreviewOpen && (
        <SpritePreviewPanel
          initialMode={spritePreviewTab}
          onClose={() => setSpritePreviewOpen(false)}
        />
      )}
    </div>
  );
}
