import {
  AQUARIUM_ATLAS_SHEETS,
  AQUARIUM_ENV_SPRITES,
  AQUARIUM_ITEM_SPRITES,
  AQUARIUM_RESOURCE_SPRITES,
  AQUARIUM_SPRITE_BY_ID,
  AQUARIUM_TIER_SPRITES,
  AquariumAtlasSheetKey,
  AquariumEnvironmentSpriteId,
  AquariumSpriteEntry,
} from '../data/aquariumAtlasManifest';

export type AquariumAtlasLoadState = 'idle' | 'loading' | 'loaded' | 'error';

export interface ResolvedAquariumSprite {
  image: CanvasImageSource;
  entry: AquariumSpriteEntry;
  sheetKey: AquariumAtlasSheetKey;
}

interface SheetRecord {
  status: AquariumAtlasLoadState;
  image: HTMLImageElement | null;
  listeners: Set<() => void>;
}

const ALL_SHEET_KEYS = Object.keys(AQUARIUM_ATLAS_SHEETS) as AquariumAtlasSheetKey[];

const CORE_STARTUP_SHEETS: AquariumAtlasSheetKey[] = [
  'E01_Aquarium_Environment',
  'S04_Substrates',
  'R01_Resource_Nodes',
  'S01_Filtration',
  'S02_Aeration_and_Climate',
  'S03_Lighting',
  'S05_Decorations_and_Inspection_Awards',
];

/**
 * Shared singleton loader & decode cache for all 15 Aquarium PNG atlases (148 sprites).
 * Loads and decodes each sheet once and shares decoded bitmaps across UI thumbnails,
 * AquariumRenderer, and the dev atlas preview without per-frame allocations.
 */
class AquariumAtlasManager {
  private sheets: Map<AquariumAtlasSheetKey, SheetRecord> = new Map();
  private substrateTileCache: Map<string, HTMLCanvasElement> = new Map();
  private testOverrides: Map<AquariumAtlasSheetKey, CanvasImageSource | null> = new Map();

  constructor() {
    for (const key of ALL_SHEET_KEYS) {
      this.sheets.set(key, {
        status: 'idle',
        image: null,
        listeners: new Set(),
      });
    }
  }

  public getSheetStatus(key: AquariumAtlasSheetKey): AquariumAtlasLoadState {
    if (this.testOverrides.has(key)) {
      return this.testOverrides.get(key) ? 'loaded' : 'error';
    }
    return this.sheets.get(key)?.status ?? 'error';
  }

  public getAtlasLoadSummary(): Record<AquariumAtlasSheetKey, AquariumAtlasLoadState> {
    const out = {} as Record<AquariumAtlasSheetKey, AquariumAtlasLoadState>;
    for (const key of ALL_SHEET_KEYS) {
      out[key] = this.getSheetStatus(key);
    }
    return out;
  }

  public ensureSheetLoaded(key: AquariumAtlasSheetKey): void {
    if (typeof window === 'undefined' || typeof Image === 'undefined') return;
    const rec = this.sheets.get(key);
    if (!rec || rec.status === 'loading' || rec.status === 'loaded') return;

    const meta = AQUARIUM_ATLAS_SHEETS[key];
    if (!meta) return;

    rec.status = 'loading';
    const img = new Image();
    img.decoding = 'async';

    const finalizeLoaded = () => {
      if (rec.status === 'loaded') return;
      rec.image = img;
      rec.status = 'loaded';
      this.notifySheetListeners(rec);
    };

    img.onload = () => {
      if (typeof img.decode === 'function') {
        img.decode().then(finalizeLoaded).catch(finalizeLoaded);
      } else {
        finalizeLoaded();
      }
    };

    img.onerror = () => {
      rec.image = null;
      rec.status = 'error';
      this.notifySheetListeners(rec);
    };

    img.src = meta.src;
  }

  public preloadCoreSheets(): void {
    for (const key of CORE_STARTUP_SHEETS) {
      this.ensureSheetLoaded(key);
    }
  }

  public preloadAllSheets(): void {
    for (const key of ALL_SHEET_KEYS) {
      this.ensureSheetLoaded(key);
    }
  }

  public subscribeSheet(key: AquariumAtlasSheetKey, listener: () => void): () => void {
    const rec = this.sheets.get(key);
    if (!rec) return () => {};
    this.ensureSheetLoaded(key);
    rec.listeners.add(listener);
    return () => {
      rec.listeners.delete(listener);
    };
  }

  public subscribeSprite(spriteId: string, listener: () => void): () => void {
    const entry = AQUARIUM_SPRITE_BY_ID[spriteId];
    if (!entry) return () => {};
    return this.subscribeSheet(entry.sheet, listener);
  }

  public resolveItemSprite(itemId: string): ResolvedAquariumSprite | null {
    return this.resolveEntry(AQUARIUM_ITEM_SPRITES[itemId]);
  }

  public resolveTierSprite(tierId: string): ResolvedAquariumSprite | null {
    return this.resolveEntry(AQUARIUM_TIER_SPRITES[tierId]);
  }

  public resolveResourceSprite(resourceId: string): ResolvedAquariumSprite | null {
    return this.resolveEntry(AQUARIUM_RESOURCE_SPRITES[resourceId]);
  }

  public resolveEnvSprite(envId: AquariumEnvironmentSpriteId): ResolvedAquariumSprite | null {
    return this.resolveEntry(AQUARIUM_ENV_SPRITES[envId]);
  }

  public resolveSpriteById(id: string): ResolvedAquariumSprite | null {
    return this.resolveEntry(AQUARIUM_SPRITE_BY_ID[id]);
  }

  /**
   * Builds and caches a seamless horizontal tile canvas from a substrate's solid interior band
   * (S04_Substrates.png) by mirroring a second half so repeating across any tank width has
   * zero hard seams and zero per-frame allocations.
   */
  public getSubstrateTileCanvas(substrateId: string): HTMLCanvasElement | null {
    const cached = this.substrateTileCache.get(substrateId);
    if (cached) return cached;

    if (typeof document === 'undefined') return null;
    const entry = AQUARIUM_ITEM_SPRITES[substrateId];
    if (!entry?.substrateTileRect) return null;

    const resolved = this.resolveEntry(entry);
    if (!resolved) return null;

    const { x, y, w, h } = entry.substrateTileRect;
    // Target logical height ~74px keeps pebbles/sand crisp across all tiers
    const tileH = 74;
    const halfW = Math.max(96, Math.round((w / h) * tileH));
    const tileW = halfW * 2;

    const canvas = document.createElement('canvas');
    canvas.width = tileW;
    canvas.height = tileH;
    const tctx = canvas.getContext('2d');
    if (!tctx) return null;

    // Left half: original interior material
    tctx.drawImage(resolved.image, x, y, w, h, 0, 0, halfW, tileH);

    // Right half: horizontally mirrored for guaranteed C0 continuity at both 0 and tileW
    tctx.save();
    tctx.translate(tileW, 0);
    tctx.scale(-1, 1);
    tctx.drawImage(resolved.image, x, y, w, h, 0, 0, halfW, tileH);
    tctx.restore();

    // Subtle soft cross-blend over the center seam (halfW +- 10px) so mirroring looks organic
    const seamBlend = 12;
    tctx.save();
    tctx.globalAlpha = 0.45;
    tctx.drawImage(
      resolved.image,
      x + Math.round(w * 0.35),
      y,
      Math.round(w * 0.18),
      h,
      halfW - seamBlend,
      0,
      seamBlend * 2,
      tileH
    );
    tctx.restore();

    this.substrateTileCache.set(substrateId, canvas);
    return canvas;
  }

  public setSheetOverrideForTest(key: AquariumAtlasSheetKey, image: CanvasImageSource | null): void {
    this.testOverrides.set(key, image);
    this.substrateTileCache.clear();
  }

  public clearOverridesForTest(): void {
    this.testOverrides.clear();
    this.substrateTileCache.clear();
  }

  private resolveEntry(entry: AquariumSpriteEntry | undefined): ResolvedAquariumSprite | null {
    if (!entry) return null;

    if (this.testOverrides.has(entry.sheet)) {
      const override = this.testOverrides.get(entry.sheet) ?? null;
      if (!override) return null;
      return { image: override, entry, sheetKey: entry.sheet };
    }

    const rec = this.sheets.get(entry.sheet);
    if (!rec) return null;

    if (rec.status === 'idle') {
      this.ensureSheetLoaded(entry.sheet);
      return null;
    }

    if (rec.status === 'loaded' && rec.image && rec.image.naturalWidth > 0) {
      return { image: rec.image, entry, sheetKey: entry.sheet };
    }

    return null;
  }

  private notifySheetListeners(rec: SheetRecord): void {
    for (const fn of rec.listeners) {
      try {
        fn();
      } catch {
        // Ignore subscriber errors during unmount
      }
    }
  }
}

export const aquariumAtlasManager = new AquariumAtlasManager();
