import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ERA_INFO, EraId } from '../types/game';
import { SPECIES } from '../data/species';
import {
  CARP_ATLAS_SHEETS,
  CARP_SPRITE_MANIFEST,
  CarpAtlasSheetKey,
  validateCarpSpriteManifest,
} from '../data/carpAtlasManifest';
import {
  ALL_AQUARIUM_SPRITES,
  AQUARIUM_ATLAS_SHEETS,
  AquariumAtlasSheetKey,
  AquariumSpriteCategory,
  validateAquariumAtlasManifest,
} from '../data/aquariumAtlasManifest';
import {
  ALL_VIEWPORT_UI_SPRITES,
  AnyViewportUiSpriteEntry,
  VIEWPORT_UI_SHEETS,
  ViewportUiCategory,
  ViewportUiSheetKey,
  validateViewportUiManifest,
} from '../data/viewportUiManifest';
import { carpAtlasManager } from '../rendering/CarpAtlasManager';
import { aquariumAtlasManager } from '../rendering/AquariumAtlasManager';
import { viewportUiAtlasManager } from '../rendering/ViewportUiAtlasManager';
import { AquariumSpriteCanvas } from './ItemThumbnail';
import {
  CarpRenderPathPreference,
  drawCarpPortrait,
  resolveCarpRenderPath,
} from '../rendering/CarpRenderer';
import {
  X,
  FlipHorizontal2,
  Utensils,
  EyeOff,
  Play,
  Pause,
  Layers,
  Sparkles,
  Gauge,
  Search,
  Package,
  Fish,
  LayoutTemplate,
} from 'lucide-react';

interface SpritePreviewPanelProps {
  onClose: () => void;
  initialMode?: 'carps' | 'aquarium' | 'viewport_ui';
}

type PreviewPoseMode = 'swimming' | 'feeding' | 'portrait';
type PreviewTab = 'carps' | 'aquarium' | 'viewport_ui';
type AquariumCategoryFilter = 'all' | AquariumSpriteCategory;
type ViewportUiCategoryFilter = 'all' | ViewportUiCategory;

const RENDER_PATH_OPTIONS: Array<{ value: CarpRenderPathPreference; label: string }> = [
  { value: 'auto', label: 'Auto' },
  { value: 'layered_rig', label: 'Layered Rig' },
  { value: 'complete_sprite', label: 'Complete Sprite' },
  { value: 'procedural', label: 'Procedural' },
];

const AQUARIUM_CATEGORY_OPTIONS: Array<{ value: AquariumCategoryFilter; label: string }> = [
  { value: 'all', label: 'All (148)' },
  { value: 'item', label: 'Store & Rewards (73)' },
  { value: 'tier', label: 'Tank Tiers (12)' },
  { value: 'resource', label: 'Resources (51)' },
  { value: 'environment', label: 'Environment (12)' },
];

const VIEWPORT_UI_CATEGORY_OPTIONS: Array<{ value: ViewportUiCategoryFilter; label: string }> = [
  { value: 'all', label: 'All (52)' },
  { value: 'frame', label: 'Tier Frames (12)' },
  { value: 'backdrop', label: 'Backdrops (4)' },
  { value: 'chrome', label: 'HUD Chrome (16)' },
  { value: 'icon', label: 'Icons (20)' },
];

const ViewportUiSpriteCanvas: React.FC<{
  entry: AnyViewportUiSpriteEntry;
  useInteriorBackdrop?: boolean;
  width?: number;
  height?: number;
}> = ({ entry, useInteriorBackdrop = false, width = 160, height = 96 }) => {
  const ref = useRef<HTMLCanvasElement | null>(null);
  const [, setTick] = useState(0);

  useEffect(() => {
    const unsub = viewportUiAtlasManager.subscribeSheet(entry.sheet, () =>
      setTick((t) => t + 1)
    );
    return unsub;
  }, [entry.sheet]);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, width, height);
    const img = viewportUiAtlasManager.getSheetImage(entry.sheet);
    if (!img) return;
    const rect =
      entry.category === 'backdrop' && useInteriorBackdrop ? entry.interiorRect : entry.rect;
    const pad = 4;
    const availW = width - pad * 2;
    const availH = height - pad * 2;
    const scale = Math.min(availW / rect.w, availH / rect.h);
    const dw = rect.w * scale;
    const dh = rect.h * scale;
    ctx.drawImage(
      img,
      rect.x,
      rect.y,
      rect.w,
      rect.h,
      (width - dw) * 0.5,
      (height - dh) * 0.5,
      dw,
      dh
    );
  });

  return (
    <canvas
      ref={ref}
      width={width}
      height={height}
      className="w-full h-full object-contain"
    />
  );
};

export const SpritePreviewPanel: React.FC<SpritePreviewPanelProps> = ({
  onClose,
  initialMode = 'carps',
}) => {
  const [activeTab, setActiveTab] = useState<PreviewTab>(initialMode);

  // Carp Atlas preview state
  const [eraFilter, setEraFilter] = useState<'all' | EraId>('all');
  const [facing, setFacing] = useState<1 | -1>(1);
  const [poseMode, setPoseMode] = useState<PreviewPoseMode>('swimming');
  const [silhouette, setSilhouette] = useState(false);
  const [selectedRing, setSelectedRing] = useState(false);
  const [lodLow, setLodLow] = useState(false);
  const [renderPath, setRenderPath] = useState<CarpRenderPathPreference>('auto');
  const [paused, setPaused] = useState(false);
  const [sheetStatuses, setSheetStatuses] = useState(() => carpAtlasManager.getAtlasLoadSummary());

  // Aquarium Atlas (148 sprites) preview state
  const [aqCategory, setAqCategory] = useState<AquariumCategoryFilter>('all');
  const [aqSearch, setAqSearch] = useState('');
  const [aqSheetStatuses, setAqSheetStatuses] = useState(() =>
    aquariumAtlasManager.getAtlasLoadSummary()
  );

  // Viewport & UI Atlas (52 sprites) preview state
  const [vpCategory, setVpCategory] = useState<ViewportUiCategoryFilter>('all');
  const [vpSearch, setVpSearch] = useState('');
  const [vpShowInterior, setVpShowInterior] = useState(true);
  const [vpSheetStatuses, setVpSheetStatuses] = useState(() =>
    viewportUiAtlasManager.getAtlasLoadSummary()
  );

  const canvasMapRef = useRef<Map<number, HTMLCanvasElement>>(new Map());
  const validation = useMemo(() => validateCarpSpriteManifest(), []);
  const aqValidation = useMemo(() => validateAquariumAtlasManifest(), []);
  const vpValidation = useMemo(() => validateViewportUiManifest(), []);

  useEffect(() => {
    carpAtlasManager.preloadAllSheets();
    const unsubs: Array<() => void> = [];
    const refreshStatus = () => setSheetStatuses(carpAtlasManager.getAtlasLoadSummary());
    for (const s of SPECIES) {
      unsubs.push(carpAtlasManager.subscribeSpeciesAtlas(s.id, refreshStatus));
    }
    refreshStatus();
    return () => {
      for (const fn of unsubs) fn();
    };
  }, []);

  useEffect(() => {
    if (activeTab !== 'aquarium') return;
    aquariumAtlasManager.preloadAllSheets();
    const unsubs: Array<() => void> = [];
    const refreshAq = () => setAqSheetStatuses(aquariumAtlasManager.getAtlasLoadSummary());
    for (const key of Object.keys(AQUARIUM_ATLAS_SHEETS) as AquariumAtlasSheetKey[]) {
      unsubs.push(aquariumAtlasManager.subscribeSheet(key, refreshAq));
    }
    refreshAq();
    return () => {
      for (const fn of unsubs) fn();
    };
  }, [activeTab]);

  useEffect(() => {
    if (activeTab !== 'viewport_ui') return;
    viewportUiAtlasManager.preloadAllSheets();
    const unsubs: Array<() => void> = [];
    const refreshVp = () => setVpSheetStatuses(viewportUiAtlasManager.getAtlasLoadSummary());
    for (const key of Object.keys(VIEWPORT_UI_SHEETS) as ViewportUiSheetKey[]) {
      unsubs.push(viewportUiAtlasManager.subscribeSheet(key, refreshVp));
    }
    refreshVp();
    return () => {
      for (const fn of unsubs) fn();
    };
  }, [activeTab]);

  const erasToDisplay: EraId[] = useMemo(
    () => (eraFilter === 'all' ? [1, 2, 3, 4, 5, 6] : [eraFilter]),
    [eraFilter]
  );

  const filteredAquariumSprites = useMemo(() => {
    const q = aqSearch.trim().toLowerCase();
    return ALL_AQUARIUM_SPRITES.filter((entry) => {
      if (aqCategory !== 'all' && entry.category !== aqCategory) return false;
      if (!q) return true;
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.name.toLowerCase().includes(q) ||
        entry.sheet.toLowerCase().includes(q)
      );
    });
  }, [aqCategory, aqSearch]);

  const filteredViewportSprites = useMemo(() => {
    const q = vpSearch.trim().toLowerCase();
    return ALL_VIEWPORT_UI_SPRITES.filter((entry) => {
      if (vpCategory !== 'all' && entry.category !== vpCategory) return false;
      if (!q) return true;
      return (
        entry.id.toLowerCase().includes(q) ||
        entry.name.toLowerCase().includes(q) ||
        entry.sheet.toLowerCase().includes(q)
      );
    });
  }, [vpCategory, vpSearch]);

  // Single shared requestAnimationFrame loop driving all visible species canvases smoothly
  useEffect(() => {
    if (activeTab !== 'carps') return;
    let rafId = 0;
    const start = performance.now();

    const drawAll = (timeSec: number) => {
      const feeding = poseMode === 'feeding';
      const staticPose = poseMode === 'portrait';
      for (const [speciesId, canvas] of canvasMapRef.current.entries()) {
        drawCarpPortrait(canvas, speciesId, timeSec, silhouette, {
          facing,
          feeding,
          staticPose,
          renderPath,
          selected: selectedRing,
          lodLow,
        });
      }
    };

    if (paused || poseMode === 'portrait') {
      drawAll(1.2);
      return;
    }

    const loop = (now: number) => {
      const t = (now - start) / 1000;
      drawAll(t);
      rafId = requestAnimationFrame(loop);
    };
    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [
    activeTab,
    facing,
    poseMode,
    silhouette,
    renderPath,
    selectedRing,
    lodLow,
    paused,
    eraFilter,
    sheetStatuses,
  ]);

  const loadedCount = (Object.values(sheetStatuses) as string[]).filter((s) => s === 'loaded').length;
  const totalSheets = Object.keys(CARP_ATLAS_SHEETS).length;
  const aqLoadedCount = (Object.values(aqSheetStatuses) as string[]).filter((s) => s === 'loaded').length;
  const aqTotalSheets = Object.keys(AQUARIUM_ATLAS_SHEETS).length;
  const vpLoadedCount = (Object.values(vpSheetStatuses) as string[]).filter((s) => s === 'loaded').length;
  const vpTotalSheets = Object.keys(VIEWPORT_UI_SHEETS).length;

  return (
    <div className="fixed inset-3 sm:inset-6 z-50 flex flex-col rounded-2xl bg-[#071822]/98 backdrop-blur-xl border border-teal-300/30 shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5 border-b border-teal-200/15 bg-[#09202e]">
        <div className="flex flex-wrap items-center gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-slate-50">
              CARPOCALYPSE Dev Sprite Atlas Preview
            </h2>
            {activeTab === 'carps' ? (
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                <span>
                  Manifest:{' '}
                  <strong className={validation.valid ? 'text-emerald-300' : 'text-rose-400'}>
                    {validation.valid ? '50/50 Valid' : `${validation.errors.length} Errors`}
                  </strong>
                </span>
                <span>
                  Layered Rigs:{' '}
                  <strong className="font-mono-num text-amber-300">
                    {validation.layeredRigCount}
                  </strong>
                </span>
                <span>
                  Atlases Loaded:{' '}
                  <strong className="font-mono-num text-teal-200">
                    {loadedCount}/{totalSheets}
                  </strong>
                </span>
              </div>
            ) : activeTab === 'aquarium' ? (
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                <span>
                  Manifest:{' '}
                  <strong className={aqValidation.valid ? 'text-emerald-300' : 'text-rose-400'}>
                    {aqValidation.valid
                      ? `${aqValidation.totalSprites}/148 Valid`
                      : `${aqValidation.errors.length} Errors`}
                  </strong>
                </span>
                <span>
                  Coverage:{' '}
                  <strong className="font-mono-num text-cyan-200">
                    {aqValidation.itemCount} items · {aqValidation.tierCount} tiers ·{' '}
                    {aqValidation.resourceCount} resources · {aqValidation.envCount} env
                  </strong>
                </span>
                <span>
                  Atlases Loaded:{' '}
                  <strong className="font-mono-num text-teal-200">
                    {aqLoadedCount}/{aqTotalSheets}
                  </strong>
                </span>
              </div>
            ) : (
              <div className="text-xs text-slate-400 flex flex-wrap items-center gap-x-3 gap-y-0.5 mt-0.5">
                <span>
                  Manifest:{' '}
                  <strong className={vpValidation.valid ? 'text-emerald-300' : 'text-rose-400'}>
                    {vpValidation.valid
                      ? `${vpValidation.totalSprites}/52 Valid`
                      : `${vpValidation.errors.length} Errors`}
                  </strong>
                </span>
                <span>
                  Coverage:{' '}
                  <strong className="font-mono-num text-cyan-200">
                    {vpValidation.frameCount} frames · {vpValidation.backdropCount} backdrops ·{' '}
                    {vpValidation.chromeCount} chrome · {vpValidation.iconCount} icons
                  </strong>
                </span>
                <span>
                  Atlases Loaded:{' '}
                  <strong className="font-mono-num text-teal-200">
                    {vpLoadedCount}/{vpTotalSheets}
                  </strong>
                </span>
              </div>
            )}
          </div>

          {/* Atlas Mode Tabs */}
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl bg-[#05121a] border border-teal-200/20 text-xs">
            <button
              type="button"
              onClick={() => setActiveTab('carps')}
              className={`px-3 py-1.5 rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'carps'
                  ? 'bg-teal-500 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Fish className="w-3.5 h-3.5" />
              <span>Carp Atlas (50)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('aquarium')}
              className={`px-3 py-1.5 rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'aquarium'
                  ? 'bg-cyan-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <Package className="w-3.5 h-3.5" />
              <span>Aquarium Sprites (148)</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('viewport_ui')}
              className={`px-3 py-1.5 rounded-lg font-medium inline-flex items-center gap-1.5 cursor-pointer ${
                activeTab === 'viewport_ui'
                  ? 'bg-amber-400 text-slate-950 font-semibold'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              <LayoutTemplate className="w-3.5 h-3.5" />
              <span>Viewport &amp; UI (52)</span>
            </button>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Close sprite preview"
          className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-[#133245] cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {activeTab === 'carps' ? (
        <>
          {/* Carp Controls Bar */}
          <div className="flex flex-wrap items-center gap-2 px-5 py-3 border-b border-teal-200/12 bg-[#081b27] text-xs">
            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#05121a] border border-teal-200/15">
              <button
                type="button"
                onClick={() => setEraFilter('all')}
                className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                  eraFilter === 'all'
                    ? 'bg-teal-500 text-slate-950 font-semibold'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                All 50
              </button>
              {([1, 2, 3, 4, 5, 6] as EraId[]).map((e) => (
                <button
                  key={e}
                  type="button"
                  onClick={() => setEraFilter(e)}
                  className={`px-2 py-1 rounded-md font-mono-num font-medium cursor-pointer ${
                    eraFilter === e
                      ? 'bg-teal-500 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  Era {ERA_INFO[e].roman}
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#05121a] border border-teal-200/15">
              {(['swimming', 'feeding', 'portrait'] as PreviewPoseMode[]).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPoseMode(m)}
                  className={`px-2.5 py-1 rounded-md capitalize font-medium cursor-pointer inline-flex items-center gap-1 ${
                    poseMode === m
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {m === 'feeding' && <Utensils className="w-3 h-3" />}
                  <span>{m}</span>
                </button>
              ))}
            </div>

            <div className="inline-flex items-center gap-1 p-1 rounded-lg bg-[#05121a] border border-teal-200/15">
              <Layers className="w-3.5 h-3.5 text-teal-300 mx-1" />
              {RENDER_PATH_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setRenderPath(opt.value)}
                  className={`px-2 py-1 rounded-md font-medium cursor-pointer ${
                    renderPath === opt.value
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setFacing((f) => (f === 1 ? -1 : 1))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#102b3a] hover:bg-[#173d52] border border-teal-200/20 text-slate-100 font-medium cursor-pointer"
            >
              <FlipHorizontal2 className="w-3.5 h-3.5 text-teal-300" />
              <span>{facing === 1 ? 'Right' : 'Left'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSilhouette((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                silhouette
                  ? 'bg-cyan-500/25 border-cyan-300/60 text-cyan-100'
                  : 'bg-[#102b3a] hover:bg-[#173d52] border-teal-200/20 text-slate-200'
              }`}
            >
              <EyeOff className="w-3.5 h-3.5" />
              <span>Silhouette</span>
            </button>

            <button
              type="button"
              onClick={() => setSelectedRing((s) => !s)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                selectedRing
                  ? 'bg-teal-500/25 border-teal-300/60 text-teal-100'
                  : 'bg-[#102b3a] hover:bg-[#173d52] border-teal-200/20 text-slate-200'
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>Selected</span>
            </button>

            <button
              type="button"
              onClick={() => setLodLow((v) => !v)}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                lodLow
                  ? 'bg-amber-500/25 border-amber-300/60 text-amber-100'
                  : 'bg-[#102b3a] hover:bg-[#173d52] border-teal-200/20 text-slate-200'
              }`}
            >
              <Gauge className="w-3.5 h-3.5" />
              <span>Low LOD</span>
            </button>

            <button
              type="button"
              onClick={() => setPaused((p) => !p)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#102b3a] hover:bg-[#173d52] border border-teal-200/20 text-slate-200 font-medium cursor-pointer ml-auto"
            >
              {paused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
              <span>{paused ? 'Resume' : 'Pause'}</span>
            </button>
          </div>

          {/* Carp Sheet Status Ribbon */}
          <div className="flex flex-wrap items-center gap-1.5 px-5 py-2 border-b border-teal-200/10 bg-[#06141d] text-[11px] font-mono-num">
            {(Object.keys(CARP_ATLAS_SHEETS) as CarpAtlasSheetKey[]).map((key) => {
              const st = sheetStatuses[key];
              const color =
                st === 'loaded'
                  ? 'text-emerald-300 border-emerald-400/30 bg-emerald-950/30'
                  : st === 'error'
                  ? 'text-rose-300 border-rose-400/35 bg-rose-950/30'
                  : 'text-amber-300 border-amber-400/30 bg-amber-950/30';
              return (
                <span key={key} className={`px-2 py-0.5 rounded border ${color}`}>
                  {key.replace('carps_', '')}:{st}
                </span>
              );
            })}
          </div>

          {/* Scrollable Era-Grouped Carp Grid */}
          <div className="flex-1 overflow-y-auto p-5 space-y-6">
            {erasToDisplay.map((era) => {
              const eraSpecies = SPECIES.filter((s) => s.era === era);
              const info = ERA_INFO[era];
              return (
                <section key={era} className="space-y-3">
                  <div className="flex items-baseline justify-between border-b border-teal-200/15 pb-1.5">
                    <h3 className="font-display text-sm font-semibold text-teal-200">
                      Era {info.roman}: {info.name}
                    </h3>
                    <span className="text-[11px] font-mono-num text-slate-400">
                      {eraSpecies.length} species
                    </span>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
                    {eraSpecies.map((spec) => {
                      const entry = CARP_SPRITE_MANIFEST[spec.id];
                      const activePath = resolveCarpRenderPath(spec.id, {
                        lodLow,
                        preferPortraitPose: poseMode === 'portrait',
                        renderPath,
                      });
                      const pathBadgeClass =
                        activePath === 'layered_rig'
                          ? 'text-amber-200 bg-amber-500/20 border-amber-300/40'
                          : activePath === 'complete_sprite'
                          ? 'text-emerald-200 bg-emerald-500/20 border-emerald-300/40'
                          : 'text-sky-200 bg-sky-500/20 border-sky-300/40';
                      const pathLabel =
                        activePath === 'layered_rig'
                          ? 'rig'
                          : activePath === 'complete_sprite'
                          ? 'sprite'
                          : 'proc';
                      return (
                        <div
                          key={spec.id}
                          className="rounded-xl bg-[#0b212e]/90 border border-teal-200/15 p-2.5 flex flex-col items-center gap-1.5"
                        >
                          <canvas
                            width={144}
                            height={92}
                            ref={(el) => {
                              if (el) canvasMapRef.current.set(spec.id, el);
                              else canvasMapRef.current.delete(spec.id);
                            }}
                            className="w-full h-auto rounded-lg border border-teal-200/15 bg-[#06141d]"
                          />
                          <div className="w-full text-left">
                            <div className="text-xs font-semibold text-slate-100 truncate">
                              <span className="font-mono-num text-teal-300 mr-1">
                                #{String(spec.id).padStart(2, '0')}
                              </span>
                              {spec.name}
                            </div>
                            <div className="text-[10px] font-mono-num text-slate-400 truncate">
                              {spec.visual.bodyShape} · {spec.visual.accessory}
                            </div>
                            {entry && (
                              <div className="text-[10px] font-mono-num text-slate-500 flex items-center justify-between mt-1">
                                <span>{entry.sheet.replace('carps_', '')}</span>
                                <span
                                  className={`px-1.5 py-0.5 rounded border text-[9px] uppercase ${pathBadgeClass}`}
                                >
                                  {pathLabel}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </>
      ) : activeTab === 'aquarium' ? (
        <>
          {/* Aquarium Sprites (148) Controls Bar */}
          <div className="flex flex-wrap items-center gap-2 px-5 py-3 border-b border-teal-200/12 bg-[#081b27] text-xs">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#05121a] border border-teal-200/15">
              {AQUARIUM_CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setAqCategory(opt.value)}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    aqCategory === opt.value
                      ? 'bg-cyan-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="relative flex-1 min-w-[200px] max-w-xs ml-auto">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={aqSearch}
                onChange={(e) => setAqSearch(e.target.value)}
                placeholder="Filter by exact ID, name, or sheet..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#05121a] border border-teal-200/20 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
              />
            </div>

            <span className="text-[11px] font-mono-num text-slate-400">
              Showing {filteredAquariumSprites.length} / {ALL_AQUARIUM_SPRITES.length}
            </span>
          </div>

          {/* 15 Aquarium Sheets Status Ribbon */}
          <div className="flex flex-wrap items-center gap-1.5 px-5 py-2 border-b border-teal-200/10 bg-[#06141d] text-[11px] font-mono-num">
            {(Object.keys(AQUARIUM_ATLAS_SHEETS) as AquariumAtlasSheetKey[]).map((key) => {
              const st = aqSheetStatuses[key];
              const color =
                st === 'loaded'
                  ? 'text-emerald-300 border-emerald-400/30 bg-emerald-950/30'
                  : st === 'error'
                  ? 'text-rose-300 border-rose-400/35 bg-rose-950/30'
                  : 'text-amber-300 border-amber-400/30 bg-amber-950/30';
              return (
                <span key={key} className={`px-2 py-0.5 rounded border ${color}`}>
                  {key.split('_')[0]}:{st}
                </span>
              );
            })}
          </div>

          {/* All 148 Measured Sprites Grid */}
          <div className="flex-1 overflow-y-auto p-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3">
              {filteredAquariumSprites.map((entry) => (
                <div
                  key={entry.id}
                  data-sprite-id={entry.id}
                  className="rounded-xl bg-[#0b212e]/90 border border-teal-200/15 p-2.5 flex flex-col items-center gap-1.5"
                >
                  <div
                    className="w-full h-24 rounded-lg border border-teal-200/15 flex items-center justify-center overflow-hidden"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #0b1e29 25%, #07151e 25%, #07151e 50%, #0b1e29 50%, #0b1e29 75%, #07151e 75%)',
                      backgroundSize: '14px 14px',
                    }}
                  >
                    <AquariumSpriteCanvas
                      spriteId={entry.id}
                      width={132}
                      height={88}
                      padding={4}
                      title={entry.id}
                      fallback={
                        <span className="text-[10px] font-mono-num text-slate-500">
                          Loading...
                        </span>
                      }
                    />
                  </div>
                  <div className="w-full text-left space-y-0.5">
                    <div
                      className="text-[11px] font-mono-num font-semibold text-cyan-200 truncate"
                      title={entry.id}
                    >
                      {entry.id}
                    </div>
                    <div className="text-[11px] text-slate-200 truncate" title={entry.name}>
                      {entry.name}
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-400 flex items-center justify-between">
                      <span>
                        {entry.sheet.split('_')[0]} r{entry.row}c{entry.column}
                      </span>
                      <span>
                        {entry.rect.w}×{entry.rect.h}
                      </span>
                    </div>
                    <div className="text-[9px] font-mono-num text-slate-500 flex items-center justify-between">
                      <span className="uppercase">{entry.category}</span>
                      <span>anchor:{entry.anchor.kind}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      ) : (
        <>
          {/* Viewport & UI (52) Controls Bar */}
          <div className="flex flex-wrap items-center gap-2 px-5 py-3 border-b border-teal-200/12 bg-[#081b27] text-xs">
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-lg bg-[#05121a] border border-teal-200/15">
              {VIEWPORT_UI_CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setVpCategory(opt.value)}
                  className={`px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                    vpCategory === opt.value
                      ? 'bg-amber-400 text-slate-950 font-semibold'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setVpShowInterior((v) => !v)}
              className={`px-2.5 py-1.5 rounded-lg border font-medium cursor-pointer ${
                vpShowInterior
                  ? 'bg-cyan-500/20 border-cyan-400/40 text-cyan-200'
                  : 'bg-[#05121a] border-teal-200/15 text-slate-300'
              }`}
            >
              Backdrops: {vpShowInterior ? 'Interior Crop' : 'Full Tile'}
            </button>

            <div className="relative flex-1 min-w-[200px] max-w-xs ml-auto">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={vpSearch}
                onChange={(e) => setVpSearch(e.target.value)}
                placeholder="Filter by ID, name, or sheet..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[#05121a] border border-teal-200/20 text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-amber-400/60"
              />
            </div>

            <span className="text-[11px] font-mono-num text-slate-400">
              Showing {filteredViewportSprites.length} / {ALL_VIEWPORT_UI_SPRITES.length}
            </span>
          </div>

          {/* 6 Viewport & UI Sheets Status Ribbon */}
          <div className="flex flex-wrap items-center gap-1.5 px-5 py-2 border-b border-teal-200/10 bg-[#06141d] text-[11px] font-mono-num">
            {(Object.keys(VIEWPORT_UI_SHEETS) as ViewportUiSheetKey[]).map((key) => {
              const st = vpSheetStatuses[key];
              const color =
                st === 'loaded'
                  ? 'text-emerald-300 border-emerald-400/30 bg-emerald-950/30'
                  : st === 'error'
                  ? 'text-rose-300 border-rose-400/35 bg-rose-950/30'
                  : 'text-amber-300 border-amber-400/30 bg-amber-950/30';
              return (
                <span key={key} className={`px-2 py-0.5 rounded border ${color}`}>
                  {key}:{st}
                </span>
              );
            })}
          </div>

          {/* All 52 Viewport & UI Sprites Grid */}
          <div className="flex-1 overflow-y-auto p-5">
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
              {filteredViewportSprites.map((entry) => (
                <div
                  key={`${entry.category}:${entry.id}`}
                  data-viewport-sprite-id={entry.id}
                  className="rounded-xl bg-[#0b212e]/90 border border-teal-200/15 p-2.5 flex flex-col items-center gap-1.5"
                >
                  <div
                    className="w-full h-24 rounded-lg border border-teal-200/15 flex items-center justify-center overflow-hidden"
                    style={{
                      backgroundImage:
                        'linear-gradient(45deg, #163040 25%, #0a1b26 25%, #0a1b26 50%, #163040 50%, #163040 75%, #0a1b26 75%)',
                      backgroundSize: '14px 14px',
                    }}
                  >
                    <ViewportUiSpriteCanvas
                      entry={entry}
                      useInteriorBackdrop={vpShowInterior}
                      width={168}
                      height={92}
                    />
                  </div>
                  <div className="w-full text-left space-y-0.5">
                    <div
                      className="text-[11px] font-mono-num font-semibold text-amber-200 truncate"
                      title={entry.id}
                    >
                      {entry.id}
                    </div>
                    <div className="text-[11px] text-slate-200 truncate" title={entry.name}>
                      {entry.name}
                    </div>
                    <div className="text-[10px] font-mono-num text-slate-400 flex items-center justify-between">
                      <span>
                        r{entry.row}c{entry.column}
                      </span>
                      <span>
                        {entry.rect.w}×{entry.rect.h}
                      </span>
                    </div>
                    <div className="text-[9px] font-mono-num text-slate-500 flex items-center justify-between">
                      <span className="uppercase">{entry.category}</span>
                      <span>{entry.sheet.replace('viewport_', '')}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
};
