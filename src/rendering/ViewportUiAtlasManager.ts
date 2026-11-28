import {
  BackdropId,
  HUD_CHROME_SPRITES,
  HUD_ICON_SPRITES,
  HudChromeId,
  HudChromeSpriteEntry,
  HudIconId,
  HudIconSpriteEntry,
  PixelRect,
  TIER_ID_TO_BACKDROP_ID,
  VIEWPORT_BACKDROP_SPRITES,
  VIEWPORT_FRAME_SPRITES,
  VIEWPORT_UI_SHEETS,
  ViewportBackdropSpriteEntry,
  ViewportFrameSpriteEntry,
  ViewportUiSheetKey,
} from '../data/viewportUiManifest';

export type ViewportUiSheetStatus = 'idle' | 'loading' | 'loaded' | 'error';

export interface ResolvedViewportSprite<T> {
  image: CanvasImageSource;
  entry: T;
}

interface SheetRecord {
  status: ViewportUiSheetStatus;
  image: CanvasImageSource | null;
  listeners: Set<() => void>;
}

/**
 * Single-load cache and slice manager for the 6 Viewport & UI PNG atlases.
 * - Loads and decodes each sheet at most once.
 * - Extracts per-sprite cropped Data URLs lazily once per sprite so CSS 9-slice
 *   (`border-image`) panels and React `<img>` icons render crisply with zero neighbor bleed
 *   and zero per-frame offscreen allocations.
 * - Supports safe procedural / CSS fallbacks whenever a sheet is still loading or unavailable.
 */
class ViewportUiAtlasManager {
  private sheets = new Map<ViewportUiSheetKey, SheetRecord>();
  private sliceUrlCache = new Map<string, string>();
  private globalListeners = new Set<() => void>();

  private getRecord(key: ViewportUiSheetKey): SheetRecord {
    let rec = this.sheets.get(key);
    if (!rec) {
      rec = { status: 'idle', image: null, listeners: new Set() };
      this.sheets.set(key, rec);
    }
    return rec;
  }

  public getSheetStatus(key: ViewportUiSheetKey): ViewportUiSheetStatus {
    return this.getRecord(key).status;
  }

  public getAtlasLoadSummary(): Record<ViewportUiSheetKey, ViewportUiSheetStatus> {
    const out = {} as Record<ViewportUiSheetKey, ViewportUiSheetStatus>;
    for (const key of Object.keys(VIEWPORT_UI_SHEETS) as ViewportUiSheetKey[]) {
      out[key] = this.getSheetStatus(key);
    }
    return out;
  }

  public ensureSheetLoaded(key: ViewportUiSheetKey): void {
    const rec = this.getRecord(key);
    if (rec.status === 'loaded' || rec.status === 'loading' || rec.status === 'error') {
      return;
    }
    if (typeof Image === 'undefined') {
      // Headless / Node test environment without DOM Image
      return;
    }

    const def = VIEWPORT_UI_SHEETS[key];
    if (!def) return;

    rec.status = 'loading';
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => {
      rec.image = img;
      rec.status = 'loaded';
      this.notifySheet(key);
    };
    img.onerror = () => {
      rec.image = null;
      rec.status = 'error';
      this.notifySheet(key);
    };
    img.src = def.path;
  }

  public preloadCoreUiSheets(): void {
    this.ensureSheetLoaded('hud_panels_and_controls');
    this.ensureSheetLoaded('toolbar_and_hud_icons');
    this.ensureSheetLoaded('viewport_backdrops');
    this.ensureSheetLoaded('viewport_frames_01');
  }

  public preloadAllSheets(): void {
    for (const key of Object.keys(VIEWPORT_UI_SHEETS) as ViewportUiSheetKey[]) {
      this.ensureSheetLoaded(key);
    }
  }

  public subscribeSheet(key: ViewportUiSheetKey, listener: () => void): () => void {
    const rec = this.getRecord(key);
    rec.listeners.add(listener);
    this.ensureSheetLoaded(key);
    return () => {
      rec.listeners.delete(listener);
    };
  }

  public subscribeAny(listener: () => void): () => void {
    this.globalListeners.add(listener);
    return () => {
      this.globalListeners.delete(listener);
    };
  }

  private notifySheet(key: ViewportUiSheetKey): void {
    const rec = this.sheets.get(key);
    if (rec) {
      for (const fn of rec.listeners) fn();
    }
    for (const fn of this.globalListeners) fn();
  }

  public getSheetImage(key: ViewportUiSheetKey): CanvasImageSource | null {
    this.ensureSheetLoaded(key);
    const rec = this.getRecord(key);
    return rec.status === 'loaded' ? rec.image : null;
  }

  public resolveFrameSprite(
    tierId: string
  ): ResolvedViewportSprite<ViewportFrameSpriteEntry> | null {
    const entry = VIEWPORT_FRAME_SPRITES[tierId];
    if (!entry) return null;
    const image = this.getSheetImage(entry.sheet);
    if (!image) return null;
    return { image, entry };
  }

  public resolveBackdropSprite(
    backdropId: BackdropId
  ): ResolvedViewportSprite<ViewportBackdropSpriteEntry> | null {
    const entry = VIEWPORT_BACKDROP_SPRITES[backdropId];
    if (!entry) return null;
    const image = this.getSheetImage(entry.sheet);
    if (!image) return null;
    return { image, entry };
  }

  public resolveBackdropForTier(
    tierId: string
  ): ResolvedViewportSprite<ViewportBackdropSpriteEntry> | null {
    const backdropId = TIER_ID_TO_BACKDROP_ID[tierId] ?? 'freshwater';
    return this.resolveBackdropSprite(backdropId);
  }

  public resolveChromeSprite(
    chromeId: HudChromeId
  ): ResolvedViewportSprite<HudChromeSpriteEntry> | null {
    const entry = HUD_CHROME_SPRITES[chromeId];
    if (!entry) return null;
    const image = this.getSheetImage(entry.sheet);
    if (!image) return null;
    return { image, entry };
  }

  public resolveIconSprite(
    iconId: HudIconId
  ): ResolvedViewportSprite<HudIconSpriteEntry> | null {
    const entry = HUD_ICON_SPRITES[iconId];
    if (!entry) return null;
    const image = this.getSheetImage(entry.sheet);
    if (!image) return null;
    return { image, entry };
  }

  /**
   * Lazily extracts a single sprite crop onto an offscreen canvas ONCE and caches its PNG data URL.
   * Used by CSS `border-image` 9-slice frames and crisp `<img>` HUD icons.
   */
  private getOrCreateSliceUrl(
    cacheKey: string,
    sheetKey: ViewportUiSheetKey,
    rect: PixelRect
  ): string | null {
    const existing = this.sliceUrlCache.get(cacheKey);
    if (existing) return existing;

    const image = this.getSheetImage(sheetKey);
    if (!image || typeof document === 'undefined') return null;

    try {
      const canvas = document.createElement('canvas');
      canvas.width = rect.w;
      canvas.height = rect.h;
      const ctx = canvas.getContext('2d');
      if (!ctx) return null;
      ctx.clearRect(0, 0, rect.w, rect.h);
      ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h);
      const url = canvas.toDataURL('image/png');
      this.sliceUrlCache.set(cacheKey, url);
      return url;
    } catch {
      return null;
    }
  }

  public getChromeSliceUrl(chromeId: HudChromeId): string | null {
    const entry = HUD_CHROME_SPRITES[chromeId];
    if (!entry) return null;

    // `tab_idle` and `tab_selected` are asymmetric folder-tab art (raised on the left x=0..165,
    // stepped down on the right). Mirroring the flat raised left half (156px) produces a crisp,
    // symmetrical 312x109 beveled tab whose 9-slice stretches cleanly across any label width.
    if (chromeId === 'tab_idle' || chromeId === 'tab_selected') {
      const cacheKey = `chrome:${chromeId}:sym`;
      const existing = this.sliceUrlCache.get(cacheKey);
      if (existing) return existing;

      const image = this.getSheetImage(entry.sheet);
      if (!image || typeof document === 'undefined') return null;

      try {
        const halfW = 156;
        const h = entry.rect.h;
        const canvas = document.createElement('canvas');
        canvas.width = halfW * 2;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return null;
        ctx.clearRect(0, 0, canvas.width, h);
        // Left raised shoulder + rivets + flat crown
        ctx.drawImage(image, entry.rect.x, entry.rect.y, halfW, h, 0, 0, halfW, h);
        // Mirror cleanly across the flat crown onto the right half
        ctx.save();
        ctx.translate(halfW * 2, 0);
        ctx.scale(-1, 1);
        ctx.drawImage(image, entry.rect.x, entry.rect.y, halfW, h, 0, 0, halfW, h);
        ctx.restore();

        const url = canvas.toDataURL('image/png');
        this.sliceUrlCache.set(cacheKey, url);
        return url;
      } catch {
        return null;
      }
    }

    return this.getOrCreateSliceUrl(`chrome:${chromeId}`, entry.sheet, entry.rect);
  }

  public getIconSliceUrl(iconId: HudIconId): string | null {
    const entry = HUD_ICON_SPRITES[iconId];
    if (!entry) return null;
    return this.getOrCreateSliceUrl(`icon:${iconId}`, entry.sheet, entry.rect);
  }

  // Test helpers matching AquariumAtlasManager
  public setTestImageOverride(key: ViewportUiSheetKey, image: CanvasImageSource | null): void {
    const rec = this.getRecord(key);
    rec.image = image;
    rec.status = image ? 'loaded' : 'error';
    this.sliceUrlCache.clear();
    this.notifySheet(key);
  }

  public resetForTests(): void {
    this.sheets.clear();
    this.sliceUrlCache.clear();
    this.globalListeners.clear();
  }
}

export const viewportUiAtlasManager = new ViewportUiAtlasManager();
