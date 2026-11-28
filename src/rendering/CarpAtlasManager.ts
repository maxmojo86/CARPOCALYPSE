import {
  CARP_ATLAS_SHEETS,
  CARP_SPRITE_MANIFEST,
  CarpAtlasSheetKey,
  CarpLayeredRigSpec,
  CarpSpeciesSpriteEntry,
  SpriteFrameRect,
  isValidLayeredRig,
  isValidSpriteFrame,
} from '../data/carpAtlasManifest';
import { SPECIES_MAP } from '../data/species';

export type AtlasLoadStatus = 'idle' | 'loading' | 'loaded' | 'error';

interface SheetLoadRecord {
  status: AtlasLoadStatus;
  image: HTMLImageElement | null;
  naturalWidth: number;
  naturalHeight: number;
}

export interface ResolvedCarpSprite {
  image: HTMLImageElement;
  sheetKey: CarpAtlasSheetKey;
  entry: CarpSpeciesSpriteEntry;
  frame: SpriteFrameRect;
  pixelsPerUnit: number;
}

export interface ResolvedCarpLayeredRig {
  image: HTMLImageElement;
  sheetKey: CarpAtlasSheetKey;
  entry: CarpSpeciesSpriteEntry;
  rig: CarpLayeredRigSpec;
}

type AtlasListener = () => void;

const MAX_TINT_CACHE = 450;

class CarpAtlasManagerImpl {
  private sheets = new Map<CarpAtlasSheetKey, SheetLoadRecord>();
  private listeners = new Map<CarpAtlasSheetKey, Set<AtlasListener>>();
  private tintCache = new Map<string, HTMLCanvasElement>();
  private scratchCanvas: HTMLCanvasElement | null = null;
  private simulatedMissingSheets = new Set<CarpAtlasSheetKey>();
  private simulatedInvalidRigSpecies = new Set<number>();
  private forceProceduralFallback = false;

  /**
   * Starts loading and decoding a sprite sheet once. Safe to call repeatedly.
   */
  public ensureSheetLoaded(sheetKey: CarpAtlasSheetKey): AtlasLoadStatus {
    if (this.simulatedMissingSheets.has(sheetKey)) {
      return 'error';
    }
    const existing = this.sheets.get(sheetKey);
    if (existing) {
      return existing.status;
    }

    const def = CARP_ATLAS_SHEETS[sheetKey];
    if (!def || typeof Image === 'undefined') {
      const rec: SheetLoadRecord = {
        status: 'error',
        image: null,
        naturalWidth: 0,
        naturalHeight: 0,
      };
      this.sheets.set(sheetKey, rec);
      return 'error';
    }

    const rec: SheetLoadRecord = {
      status: 'loading',
      image: null,
      naturalWidth: 0,
      naturalHeight: 0,
    };
    this.sheets.set(sheetKey, rec);

    const img = new Image();
    img.decoding = 'async';

    const markLoaded = () => {
      if (this.simulatedMissingSheets.has(sheetKey)) return;
      if (img.naturalWidth > 0 && img.naturalHeight > 0) {
        rec.status = 'loaded';
        rec.image = img;
        rec.naturalWidth = img.naturalWidth;
        rec.naturalHeight = img.naturalHeight;
      } else {
        rec.status = 'error';
        rec.image = null;
      }
      this.notifyListeners(sheetKey);
    };

    const markError = () => {
      rec.status = 'error';
      rec.image = null;
      this.notifyListeners(sheetKey);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(markLoaded).catch(markLoaded);
      } else {
        markLoaded();
      }
    };
    img.onerror = markError;
    img.src = def.path;

    return rec.status;
  }

  /**
   * Preload all 11 sheets (useful for the dev sprite sheet preview or warm startup).
   */
  public preloadAllSheets(): void {
    for (const key of Object.keys(CARP_ATLAS_SHEETS) as CarpAtlasSheetKey[]) {
      this.ensureSheetLoaded(key);
    }
  }

  /**
   * Subscribe to load/error completion of a species' atlas sheet.
   * Returns a cleanup function that removes the listener on unmount.
   */
  public subscribeSpeciesAtlas(speciesId: number, listener: AtlasListener): () => void {
    const entry = CARP_SPRITE_MANIFEST[speciesId];
    if (!entry) return () => {};
    const sheetKey = entry.sheet;
    this.ensureSheetLoaded(sheetKey);

    let set = this.listeners.get(sheetKey);
    if (!set) {
      set = new Set();
      this.listeners.set(sheetKey, set);
    }
    set.add(listener);

    return () => {
      const current = this.listeners.get(sheetKey);
      if (current) {
        current.delete(listener);
        if (current.size === 0) {
          this.listeners.delete(sheetKey);
        }
      }
    };
  }

  private notifyListeners(sheetKey: CarpAtlasSheetKey): void {
    const set = this.listeners.get(sheetKey);
    if (!set) return;
    for (const fn of Array.from(set)) {
      fn();
    }
  }

  /**
   * Resolves a validated layered sprite rig for a species if its sheet is decoded
   * and every required part (bare torso, fins, compatible face parts, optional accessories)
   * passes validation. Returns null when the species should use complete frames or procedural fallback.
   */
  public resolveLayeredRig(speciesId: number): ResolvedCarpLayeredRig | null {
    if (this.forceProceduralFallback) return null;
    if (this.simulatedInvalidRigSpecies.has(speciesId)) return null;

    const spec = SPECIES_MAP[speciesId];
    const entry = CARP_SPRITE_MANIFEST[speciesId];
    if (!spec || !entry || !entry.layeredRig) return null;
    if (entry.speciesId !== speciesId || entry.slug !== spec.slug) return null;
    if (this.simulatedMissingSheets.has(entry.sheet)) return null;

    const status = this.ensureSheetLoaded(entry.sheet);
    if (status !== 'loaded') return null;

    const rec = this.sheets.get(entry.sheet);
    if (!rec?.image || rec.naturalWidth <= 0 || rec.naturalHeight <= 0) return null;

    if (!isValidLayeredRig(entry.layeredRig, rec.naturalWidth, rec.naturalHeight)) {
      return null;
    }

    return {
      image: rec.image,
      sheetKey: entry.sheet,
      entry,
      rig: entry.layeredRig,
    };
  }

  /**
   * Resolves a validated complete sprite frame for a species if its sheet is decoded
   * and the crop is valid. Returns null while loading, if missing, or if validation fails.
   */
  public resolveSpeciesFrame(
    speciesId: number,
    frameKind: 'portrait' | 'swim0' | 'swim1' | 'swim2' | 'feed'
  ): ResolvedCarpSprite | null {
    if (this.forceProceduralFallback) return null;

    const spec = SPECIES_MAP[speciesId];
    const entry = CARP_SPRITE_MANIFEST[speciesId];
    if (!spec || !entry) return null;
    if (entry.speciesId !== speciesId || entry.slug !== spec.slug) return null;
    if (this.simulatedMissingSheets.has(entry.sheet)) return null;

    const status = this.ensureSheetLoaded(entry.sheet);
    if (status !== 'loaded') return null;

    const rec = this.sheets.get(entry.sheet);
    if (!rec?.image || rec.naturalWidth <= 0 || rec.naturalHeight <= 0) return null;

    let frame: SpriteFrameRect;
    let pixelsPerUnit: number;

    if (frameKind === 'portrait') {
      frame = entry.portrait;
      pixelsPerUnit = entry.fitBounds.portraitPixelsPerUnit;
    } else if (frameKind === 'feed') {
      frame = entry.feed;
      pixelsPerUnit = entry.fitBounds.pixelsPerUnit;
    } else if (frameKind === 'swim0') {
      frame = entry.swim[0];
      pixelsPerUnit = entry.fitBounds.pixelsPerUnit;
    } else if (frameKind === 'swim1') {
      frame = entry.swim[1];
      pixelsPerUnit = entry.fitBounds.pixelsPerUnit;
    } else {
      frame = entry.swim[2];
      pixelsPerUnit = entry.fitBounds.pixelsPerUnit;
    }

    if (!isValidSpriteFrame(frame, rec.naturalWidth, rec.naturalHeight)) {
      return null;
    }
    if (!Number.isFinite(pixelsPerUnit) || pixelsPerUnit <= 0) {
      return null;
    }

    return {
      image: rec.image,
      sheetKey: entry.sheet,
      entry,
      frame,
      pixelsPerUnit,
    };
  }

  /**
   * Returns a cached offscreen canvas for silhouette, Time/Multiverse echo tint, or hurt flash.
   */
  public getTintedSpriteCanvas(
    sheetKey: CarpAtlasSheetKey,
    image: HTMLImageElement,
    frame: SpriteFrameRect,
    mode: 'silhouette' | 'echo' | 'hurt',
    color: string
  ): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;

    const cacheKey = `${sheetKey}:${frame.x},${frame.y},${frame.w},${frame.h}:${mode}:${color}`;
    const cached = this.tintCache.get(cacheKey);
    if (cached) return cached;

    if (this.tintCache.size >= MAX_TINT_CACHE) {
      this.tintCache.clear();
    }

    const canvas = document.createElement('canvas');
    canvas.width = frame.w;
    canvas.height = frame.h;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, frame.w, frame.h);
    ctx.drawImage(image, frame.x, frame.y, frame.w, frame.h, 0, 0, frame.w, frame.h);

    if (mode === 'silhouette') {
      // Mask entire sprite shape into crisp dark aquatic silhouette
      ctx.globalCompositeOperation = 'source-in';
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, frame.w, frame.h);
    } else if (mode === 'echo') {
      // Preserve internal sprite detail while tinting strongly with echo color
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = 0.62;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, frame.w, frame.h);
    } else if (mode === 'hurt') {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = color;
      ctx.fillRect(0, 0, frame.w, frame.h);
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;

    this.tintCache.set(cacheKey, canvas);
    return canvas;
  }

  /**
   * Returns a reusable scratch canvas for compositing multi-part layered rigs cleanly
   * into silhouettes, echoes, or hurt overlays without internal overlap seams.
   */
  public getScratchCanvas(width: number, height: number): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    if (!this.scratchCanvas) {
      this.scratchCanvas = document.createElement('canvas');
    }
    if (this.scratchCanvas.width !== width) {
      this.scratchCanvas.width = width;
    }
    if (this.scratchCanvas.height !== height) {
      this.scratchCanvas.height = height;
    }
    return this.scratchCanvas;
  }

  public getSheetStatus(sheetKey: CarpAtlasSheetKey): AtlasLoadStatus {
    if (this.simulatedMissingSheets.has(sheetKey)) return 'error';
    return this.sheets.get(sheetKey)?.status ?? 'idle';
  }

  public getAtlasLoadSummary(): Record<CarpAtlasSheetKey, AtlasLoadStatus> {
    const out = {} as Record<CarpAtlasSheetKey, AtlasLoadStatus>;
    for (const key of Object.keys(CARP_ATLAS_SHEETS) as CarpAtlasSheetKey[]) {
      out[key] = this.getSheetStatus(key);
    }
    return out;
  }

  /**
   * Diagnostic / test controls for verifying render path fallbacks.
   */
  public setForceProceduralFallback(force: boolean): void {
    this.forceProceduralFallback = force;
  }

  public isForceProceduralFallback(): boolean {
    return this.forceProceduralFallback;
  }

  public setSimulatedMissingSheet(sheetKey: CarpAtlasSheetKey, missing: boolean): void {
    if (missing) {
      this.simulatedMissingSheets.add(sheetKey);
    } else {
      this.simulatedMissingSheets.delete(sheetKey);
    }
    this.notifyListeners(sheetKey);
  }

  public setSimulatedInvalidRigSpecies(speciesId: number, invalid: boolean): void {
    if (invalid) {
      this.simulatedInvalidRigSpecies.add(speciesId);
    } else {
      this.simulatedInvalidRigSpecies.delete(speciesId);
    }
    const entry = CARP_SPRITE_MANIFEST[speciesId];
    if (entry) {
      this.notifyListeners(entry.sheet);
    }
  }

  public isSimulatedInvalidRigSpecies(speciesId: number): boolean {
    return this.simulatedInvalidRigSpecies.has(speciesId);
  }

  /**
   * Test-only helper allowing headless Node unit tests to exercise loaded atlas paths
   * (`layered_rig` and `complete_sprite`) and fallback transitions deterministically.
   */
  public registerMockSheetForTesting(
    sheetKey: CarpAtlasSheetKey,
    mockImage: HTMLImageElement,
    width: number,
    height: number
  ): void {
    this.sheets.set(sheetKey, {
      status: 'loaded',
      image: mockImage,
      naturalWidth: width,
      naturalHeight: height,
    });
  }

  public clearMockSheetsForTesting(): void {
    this.sheets.clear();
    this.simulatedMissingSheets.clear();
    this.simulatedInvalidRigSpecies.clear();
    this.forceProceduralFallback = false;
  }
}

export const carpAtlasManager = new CarpAtlasManagerImpl();
