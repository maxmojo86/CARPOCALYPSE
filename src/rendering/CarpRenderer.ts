import { CarpAgent } from '../types/game';
import { SPECIES_MAP } from '../data/species';
import {
  carpAtlasManager,
  ResolvedCarpLayeredRig,
  ResolvedCarpSprite,
} from './CarpAtlasManager';
import {
  CarpRenderPath,
  CarpRenderPathPreference,
  CarpVisualProfile,
  getCarpVisualProfile,
  hexWithAlpha,
} from './CarpVisualProfile';
import { drawLayeredRigLocal } from './CarpLayeredRigRenderer';
import { drawProceduralCarpLocal } from './CarpProceduralRenderer';

export type { CarpRenderPath, CarpRenderPathPreference };

export interface CarpDrawOptions {
  selected?: boolean;
  silhouette?: boolean;
  lodLow?: boolean;
  timeSec: number;
  /** Prefer high-res hero portrait frame when idle (used by static portraits) */
  preferPortraitPose?: boolean;
  /** Legacy flag forcing Path 3 procedural rendering */
  forceProcedural?: boolean;
  /** Explicit rendering path preference ('auto' selects best validated path) */
  renderPath?: CarpRenderPathPreference;
}

export interface CarpPortraitDrawOptions {
  facing?: 1 | -1;
  feeding?: boolean;
  staticPose?: boolean;
  forceProcedural?: boolean;
  renderPath?: CarpRenderPathPreference;
  selected?: boolean;
  lodLow?: boolean;
  inflateScale?: number;
}

type CarpAnimFrameKind = 'portrait' | 'swim0' | 'swim1' | 'swim2' | 'feed';

interface ResolvedRenderSelection {
  path: CarpRenderPath;
  layeredRig: ResolvedCarpLayeredRig | null;
  completeSprite: ResolvedCarpSprite | null;
}

function selectSpriteFrameKind(carp: CarpAgent, opts: CarpDrawOptions): CarpAnimFrameKind {
  if (opts.lodLow) {
    return 'swim1';
  }
  if (carp.state === 'feeding' || carp.mouthOpen > 0.35) {
    return 'feed';
  }
  if (opts.preferPortraitPose) {
    return 'portrait';
  }
  // Smooth 4-step ping-pong tail stroke cycle: 0 -> 1 -> 2 -> 1
  const twoPi = Math.PI * 2;
  const phaseNorm = (((carp.swimPhase % twoPi) + twoPi) % twoPi) / twoPi;
  const step = Math.floor(phaseNorm * 4) % 4;
  if (step === 0) return 'swim0';
  if (step === 2) return 'swim2';
  return 'swim1';
}

/**
 * Selects the active rendering path for a species from asset availability,
 * layered-rig validation, LOD constraints, and optional diagnostic preferences.
 *
 * Fallback chain: layered_rig -> complete_sprite -> procedural
 */
function resolveRenderSelection(
  speciesId: number,
  frameKind: CarpAnimFrameKind,
  opts: {
    lodLow?: boolean;
    preferPortraitPose?: boolean;
    forceProcedural?: boolean;
    renderPath?: CarpRenderPathPreference;
  }
): ResolvedRenderSelection {
  const pref: CarpRenderPathPreference = opts.forceProcedural
    ? 'procedural'
    : opts.renderPath ?? 'auto';

  if (pref === 'procedural') {
    return { path: 'procedural', layeredRig: null, completeSprite: null };
  }

  // Low LOD and static hero portrait pose prefer single complete frames for crispness & speed,
  // unless the caller explicitly requested 'layered_rig'.
  const allowLayeredRig =
    pref === 'layered_rig' ||
    (pref === 'auto' && !opts.lodLow && !opts.preferPortraitPose);

  if (allowLayeredRig) {
    const layeredRig = carpAtlasManager.resolveLayeredRig(speciesId);
    if (layeredRig) {
      return { path: 'layered_rig', layeredRig, completeSprite: null };
    }
  }

  // Path 2: Complete animated sprite frame (fallback when rig unavailable/invalid or requested)
  const completeSprite = carpAtlasManager.resolveSpeciesFrame(speciesId, frameKind);
  if (completeSprite) {
    return { path: 'complete_sprite', layeredRig: null, completeSprite };
  }

  // Path 3: Species-specific procedural renderer
  return { path: 'procedural', layeredRig: null, completeSprite: null };
}

/**
 * Public diagnostic helper returning which of the 3 rendering paths will execute for a species.
 */
export function resolveCarpRenderPath(
  speciesId: number,
  opts: {
    lodLow?: boolean;
    preferPortraitPose?: boolean;
    forceProcedural?: boolean;
    renderPath?: CarpRenderPathPreference;
  } = {}
): CarpRenderPath {
  return resolveRenderSelection(speciesId, opts.preferPortraitPose ? 'portrait' : 'swim1', opts).path;
}

/**
 * Renders any of the 50 CARPOCALYPSE species through the unified 3-path data-driven
 * rendering pipeline (layered_rig -> complete_sprite -> procedural), strictly read-only
 * with respect to CarpAgent.
 */
export function drawCarp(
  ctx: CanvasRenderingContext2D,
  carp: CarpAgent,
  opts: CarpDrawOptions
): void {
  const profile = getCarpVisualProfile(carp.speciesId);
  if (!profile) return;

  const frameKind = selectSpriteFrameKind(carp, opts);
  const selection = resolveRenderSelection(profile.speciesId, frameKind, opts);

  // Distinct echo treatments for Time Carp (#40) vs Multiverse Carp (#41)
  if (!opts.silhouette && !opts.lodLow) {
    if (profile.echoVariant === 'time_trail') {
      // #40 Time Carp: horizontal temporal afterimages trailing behind along swim axis
      const wave = Math.sin(opts.timeSec * 3.5 + carp.id) * 1.8;
      drawCarpPass(ctx, carp, profile, selection, opts, -13 * carp.facing, -1.5 + wave, 0.28, '#c084fc');
      drawCarpPass(ctx, carp, profile, selection, opts, -25 * carp.facing, 1.5 - wave, 0.14, '#fde047');
    } else if (profile.echoVariant === 'multiverse_split') {
      // #41 Multiverse Carp: opposing diagonal quantum split clones in cyan & magenta
      const drift = Math.cos(opts.timeSec * 2.6 + carp.id) * 1.8;
      drawCarpPass(ctx, carp, profile, selection, opts, -10 * carp.facing - drift, -7, 0.34, '#22d3ee');
      drawCarpPass(ctx, carp, profile, selection, opts, 9 * carp.facing + drift, 7, 0.34, '#f472b6');
    }
  }

  drawCarpPass(ctx, carp, profile, selection, opts, 0, 0, 1.0);
}

/**
 * Shared world-transform, selection ring, dying fade, facing flip, and path dispatch
 * reused identically across all three rendering paths.
 */
function drawCarpPass(
  ctx: CanvasRenderingContext2D,
  carp: CarpAgent,
  profile: CarpVisualProfile,
  selection: ResolvedRenderSelection,
  opts: CarpDrawOptions,
  offsetX: number,
  offsetY: number,
  alphaMul: number,
  tintOverride?: string
): void {
  const v = profile.visual;
  const inflate = carp.inflateScale || 1;
  // Layered rig handles inflateScale internally on torso & anchors so attachments stay aligned;
  // complete_sprite & procedural scale uniformly around torso pivot.
  const worldScale =
    selection.path === 'layered_rig' ? v.sizeMultiplier : v.sizeMultiplier * inflate;
  const ringScale = v.sizeMultiplier * inflate;

  ctx.save();
  ctx.translate(carp.x + offsetX, carp.y + offsetY);

  // Shared selection ring in world space before horizontal facing flip
  if (opts.selected && alphaMul >= 0.99) {
    const pulse = 1 + Math.sin(opts.timeSec * 5) * 0.06;
    const ringRx = Math.max(34, profile.worldBounds.width * 0.56) * ringScale * pulse;
    const ringRy = Math.max(21, profile.worldBounds.height * 0.52) * ringScale * pulse;
    ctx.save();
    ctx.strokeStyle = 'rgba(94, 234, 212, 0.9)';
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.ellipse(0, 0, ringRx, ringRy, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Shared dying rotation & fade treatment
  let effectiveAlpha = alphaMul;
  if (carp.state === 'dying') {
    ctx.rotate(Math.PI * 0.85);
    effectiveAlpha = Math.max(0.25, carp.stateTimer / 1.6) * alphaMul;
  }
  ctx.globalAlpha = effectiveAlpha;

  // Shared facing flip, scale, and swim pitch angle
  ctx.scale(carp.facing * worldScale, worldScale);
  ctx.rotate(carp.angle);

  if (selection.path === 'layered_rig' && selection.layeredRig) {
    drawLayeredRigLocal(ctx, {
      carp,
      profile,
      resolvedRig: selection.layeredRig,
      timeSec: opts.timeSec,
      silhouette: Boolean(opts.silhouette),
      lodLow: Boolean(opts.lodLow),
      tintOverride,
    });
  } else if (selection.path === 'complete_sprite' && selection.completeSprite) {
    const drewSprite = drawCompleteSpriteLocal(
      ctx,
      carp,
      profile,
      selection.completeSprite,
      opts,
      effectiveAlpha,
      tintOverride
    );
    if (!drewSprite) {
      drawProceduralCarpLocal(ctx, {
        carp,
        profile,
        timeSec: opts.timeSec,
        silhouette: Boolean(opts.silhouette),
        lodLow: Boolean(opts.lodLow),
        tintOverride,
      });
    }
  } else {
    drawProceduralCarpLocal(ctx, {
      carp,
      profile,
      timeSec: opts.timeSec,
      silhouette: Boolean(opts.silhouette),
      lodLow: Boolean(opts.lodLow),
      tintOverride,
    });
  }

  ctx.restore();
}

/**
 * Renders Path 2 (Complete Animated Sprite Frame) in local carp coordinates.
 * Avoids duplicating ambient glows/rings already baked into complete sprite artwork.
 */
function drawCompleteSpriteLocal(
  ctx: CanvasRenderingContext2D,
  carp: CarpAgent,
  profile: CarpVisualProfile,
  resolved: ResolvedCarpSprite,
  opts: CarpDrawOptions,
  effectiveAlpha: number,
  tintOverride?: string
): boolean {
  const v = profile.visual;
  const { frame, pixelsPerUnit, sheetKey, image } = resolved;

  const destW = frame.w / pixelsPerUnit;
  const destH = frame.h / pixelsPerUnit;
  const destX = -destW * frame.pivotX;
  const destY = -destH * frame.pivotY;

  // Avoid duplicating static glows/rings already baked into complete sprite art;
  // only render an ambient glow if the sprite doesn't bake effects OR an active glowPulse fires.
  const shouldGlow =
    !opts.silhouette &&
    !opts.lodLow &&
    !tintOverride &&
    ((!profile.completeSpriteBakesEffects && Boolean(v.glowColor)) || carp.glowPulse > 0.25);

  if (shouldGlow) {
    const glow = v.glowColor ?? v.accentColor;
    const gRad = 30 + carp.glowPulse * 14;
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, gRad);
    grad.addColorStop(0, hexWithAlpha(glow, 0.22 + carp.glowPulse * 0.22));
    grad.addColorStop(1, hexWithAlpha(glow, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, gRad, 0, Math.PI * 2);
    ctx.fill();
  }

  if (opts.silhouette) {
    const silCanvas = carpAtlasManager.getTintedSpriteCanvas(
      sheetKey,
      image,
      frame,
      'silhouette',
      '#183647'
    );
    if (silCanvas) {
      ctx.drawImage(silCanvas, destX, destY, destW, destH);
      return true;
    }
    return false;
  }

  if (tintOverride) {
    const echoCanvas = carpAtlasManager.getTintedSpriteCanvas(
      sheetKey,
      image,
      frame,
      'echo',
      tintOverride
    );
    if (echoCanvas) {
      ctx.drawImage(echoCanvas, destX, destY, destW, destH);
    } else {
      ctx.drawImage(image, frame.x, frame.y, frame.w, frame.h, destX, destY, destW, destH);
    }
    return true;
  }

  ctx.drawImage(image, frame.x, frame.y, frame.w, frame.h, destX, destY, destW, destH);

  // Hurt flash overlay
  if (carp.hurtFlash > 0.05 && !opts.lodLow) {
    const hurtCanvas = carpAtlasManager.getTintedSpriteCanvas(
      sheetKey,
      image,
      frame,
      'hurt',
      '#f87171'
    );
    if (hurtCanvas) {
      ctx.save();
      ctx.globalAlpha = effectiveAlpha * Math.min(0.65, carp.hurtFlash * 0.7);
      ctx.drawImage(hurtCanvas, destX, destY, destW, destH);
      ctx.restore();
    }
  }

  return true;
}

/**
 * Renders a crisp portrait of any species onto a standalone UI canvas (Carpedia, Lab, Inspector,
 * Introduction Panel, Dev Preview). Shares the unified 3-path renderer and portrait fitting.
 */
export function drawCarpPortrait(
  canvas: HTMLCanvasElement,
  speciesId: number,
  timeSec: number,
  silhouette: boolean = false,
  options: CarpPortraitDrawOptions = {}
): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const spec = SPECIES_MAP[speciesId];
  const profile = getCarpVisualProfile(speciesId);
  if (!spec || !profile) return;

  const w = canvas.width;
  const h = canvas.height;
  ctx.clearRect(0, 0, w, h);

  // Subtle aquatic studio vignette
  const bg = ctx.createRadialGradient(
    w * 0.5,
    h * 0.45,
    4,
    w * 0.5,
    h * 0.5,
    Math.max(w, h) * 0.65
  );
  bg.addColorStop(0, silhouette ? 'rgba(20, 44, 58, 0.65)' : 'rgba(18, 62, 82, 0.55)');
  bg.addColorStop(1, 'rgba(6, 18, 26, 0.92)');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  const facing = options.facing ?? 1;
  const isStatic = options.staticPose ?? false;
  const isFeeding = options.feeding ?? false;
  const inflateScale = options.inflateScale ?? 1;

  const dummy: CarpAgent = {
    id: speciesId,
    speciesId,
    x: 0,
    y: 0,
    vx: 40 * facing,
    vy: 0,
    facing,
    angle: isStatic ? 0 : Math.sin(timeSec * 1.4) * 0.04,
    age: 2,
    health: 100,
    hunger: isFeeding ? 75 : 20,
    energy: 80,
    reproductionReadiness: 0,
    state: isFeeding ? 'feeding' : 'exploring',
    stateTimer: 2,
    targetNodeId: null,
    targetX: 0,
    targetY: 0,
    stomachBuffer: 0,
    lifetimeConsumed: 0,
    lifetimeProduced: 0,
    offspringCount: 0,
    swimPhase: isStatic ? Math.PI * 0.5 : timeSec * 4.2,
    mouthOpen: isFeeding
      ? 1.0
      : isStatic
      ? 0
      : Math.max(0, Math.sin(timeSec * 2.2) - 0.65) * 2.2,
    glowPulse: 0.2,
    inflateScale,
    hurtFlash: 0,
    quipIndex: 0,
  };

  const preferPortraitPose = isStatic && !isFeeding;
  const drawOpts: CarpDrawOptions = {
    selected: options.selected,
    silhouette,
    lodLow: options.lodLow,
    timeSec,
    preferPortraitPose,
    forceProcedural: options.forceProcedural,
    renderPath: options.renderPath,
  };

  // Shared portrait fitting across all three rendering paths using canonical worldBounds
  const scale = spec.visual.sizeMultiplier * inflateScale;
  const echoExtraW =
    !silhouette && !options.lodLow && profile.echoVariant !== 'none' ? 22 : 0;
  const maxWWorld = profile.worldBounds.width * scale + echoExtraW;
  const maxHWorld = profile.worldBounds.height * scale;
  const fitScale = Math.min((w * 0.82) / maxWWorld, (h * 0.8) / maxHWorld);

  ctx.save();
  ctx.translate(w * 0.5, h * 0.52);
  ctx.scale(fitScale, fitScale);
  drawCarp(ctx, dummy, drawOpts);
  ctx.restore();
}
