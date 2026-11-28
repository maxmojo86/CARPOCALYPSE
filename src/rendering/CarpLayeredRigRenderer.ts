import { CarpAgent } from '../types/game';
import { CarpRigAccessoryPart, CarpRigAnchor, SpriteFrameRect } from '../data/carpAtlasManifest';
import { carpAtlasManager, ResolvedCarpLayeredRig } from './CarpAtlasManager';
import { CarpVisualProfile, hexWithAlpha } from './CarpVisualProfile';

export interface LayeredRigRenderContext {
  carp: CarpAgent;
  profile: CarpVisualProfile;
  resolvedRig: ResolvedCarpLayeredRig;
  timeSec: number;
  silhouette: boolean;
  lodLow: boolean;
  tintOverride?: string;
}

const RIG_SCRATCH_SIZE = 224;
const RIG_SCRATCH_SCALE = 2.5;

function drawRigPart(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  rect: SpriteFrameRect,
  pixelsPerUnit: number,
  anchorX: number,
  anchorY: number,
  partScale: number = 1,
  rotation: number = 0,
  scaleX: number = 1,
  scaleY: number = 1
): void {
  const destW = (rect.w / pixelsPerUnit) * partScale;
  const destH = (rect.h / pixelsPerUnit) * partScale;
  const destX = -destW * rect.pivotX;
  const destY = -destH * rect.pivotY;

  ctx.save();
  ctx.translate(anchorX, anchorY);
  if (rotation !== 0) {
    ctx.rotate(rotation);
  }
  if (scaleX !== 1 || scaleY !== 1) {
    ctx.scale(scaleX, scaleY);
  }
  ctx.drawImage(image, rect.x, rect.y, rect.w, rect.h, destX, destY, destW, destH);
  ctx.restore();
}

/**
 * Computes safe attachment anchor position as torso expands under inflateScale,
 * keeping fins, face parts, and accessories cleanly seated on the torso perimeter.
 */
function resolveInflatedAnchor(
  anchor: CarpRigAnchor,
  inflateX: number,
  inflateY: number
): { x: number; y: number } {
  return {
    x: anchor.x * inflateX,
    y: anchor.y * inflateY,
  };
}

/**
 * Draws the layered sprite rig in local carp space around the stable torso pivot (0, 0).
 * World transform (translate, facing flip, sizeMultiplier, angle, dying rotation) is already
 * applied by CarpRenderer so draw order is strictly identical when facing left (-1) or right (+1).
 *
 * Draw Order:
 *  1. Rear effects & rear accessories (layer === 'behind')
 *  2. Rear fins: caudal tail (swimPhase sweep) + dorsal fin (swimPhase flex)
 *  3. Torso (centered at (0, 0) with safe inflateScale expansion)
 *  4. Front fins: pectoral fin (swimPhase flutter)
 *  5. Face: optional gill, expressive eye, animated jaw/mouth (mouthOpen / feeding)
 *  6. Front accessories (layer === 'front')
 *  7. Foreground effects (hurt flash)
 */
function drawRigPartsInLocalSpace(
  ctx: CanvasRenderingContext2D,
  rc: LayeredRigRenderContext,
  includeAmbientEffects: boolean
): void {
  const { carp, profile, resolvedRig, timeSec } = rc;
  const { image, rig } = resolvedRig;
  const ppu = rig.pixelsPerUnit;
  const v = profile.visual;

  // Preserve Inflation Carp's inflateScale signal with safe radial expansion & anchor alignment
  const rawInflate = Math.max(0.75, Math.min(2.2, carp.inflateScale || 1));
  // Torso expands slightly plumper vertically than horizontally when inflated
  const inflateX = 1 + (rawInflate - 1) * 0.85;
  const inflateY = 1 + (rawInflate - 1) * 1.15;

  const isPursuing = carp.state === 'pursuing';
  const swimSin = Math.sin(carp.swimPhase);
  const tailWagAmp = (rig.tail.wagAmp ?? 0.24) * (isPursuing ? 1.38 : 1.0);
  const tailAngle = swimSin * tailWagAmp + (rig.tail.anchor.rotation ?? 0);
  const dorsalFlex = Math.sin(carp.swimPhase - 0.65) * (rig.dorsalFin.flexAmp ?? 0.08);
  const pecFlutter =
    Math.sin(carp.swimPhase * 1.3 + 0.6) * (rig.pectoralFin.flutterAmp ?? 0.25);
  const bodyBobY = Math.sin(carp.swimPhase - 0.4) * 0.7;

  // 1. REAR AMBIENT GLOW / AURA (driven by glowPulse & timeSec)
  if (includeAmbientEffects && !rc.lodLow && (v.glowColor || carp.glowPulse > 0.08)) {
    const glow = v.glowColor ?? v.accentColor;
    const pulseWave = Math.sin(timeSec * 3.2 + carp.id) * 0.06;
    const gRad = (31 + carp.glowPulse * 14) * rawInflate;
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, gRad);
    grad.addColorStop(0, hexWithAlpha(glow, Math.max(0.1, 0.28 + carp.glowPulse * 0.24 + pulseWave)));
    grad.addColorStop(1, hexWithAlpha(glow, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, gRad, 0, Math.PI * 2);
    ctx.fill();
  }

  // 1b. REAR ACCESSORIES (layer === 'behind')
  if (rig.accessories) {
    for (const acc of rig.accessories) {
      if (acc.layer === 'behind') {
        drawRigAccessory(ctx, image, acc, ppu, inflateX, inflateY, carp, timeSec);
      }
    }
  }

  // 2. REAR FINS — CAUDAL TAIL & DORSAL FIN (behind torso)
  const tailPos = resolveInflatedAnchor(rig.tail.anchor, inflateX, inflateY);
  // Subtle perspective foreshortening as the tail sweeps side to side
  const tailSweepScaleX = 1 - Math.abs(swimSin) * 0.14;
  drawRigPart(
    ctx,
    image,
    rig.tail.rect,
    ppu,
    tailPos.x,
    tailPos.y + bodyBobY * 0.55,
    rig.tail.anchor.scale ?? 1,
    tailAngle,
    tailSweepScaleX,
    1
  );

  const dorsalPos = resolveInflatedAnchor(rig.dorsalFin.anchor, inflateX, inflateY);
  drawRigPart(
    ctx,
    image,
    rig.dorsalFin.rect,
    ppu,
    dorsalPos.x,
    dorsalPos.y + bodyBobY * 0.35,
    rig.dorsalFin.anchor.scale ?? 1,
    (rig.dorsalFin.anchor.rotation ?? 0) + dorsalFlex,
    1,
    1
  );

  // 3. TORSO (stable pivot at local (0, 0))
  drawRigPart(
    ctx,
    image,
    rig.torso,
    ppu,
    0,
    bodyBobY * 0.2,
    1,
    0,
    inflateX,
    inflateY
  );

  // 4. FRONT FINS — PECTORAL FIN (in front of torso)
  const pecPos = resolveInflatedAnchor(rig.pectoralFin.anchor, inflateX, inflateY);
  drawRigPart(
    ctx,
    image,
    rig.pectoralFin.rect,
    ppu,
    pecPos.x,
    pecPos.y + bodyBobY * 0.25,
    rig.pectoralFin.anchor.scale ?? 1,
    (rig.pectoralFin.anchor.rotation ?? 0) + pecFlutter,
    1,
    1
  );

  // 5. FACE — GILL, EYE, AND ANIMATED JAW / MOUTH
  if (rig.gill) {
    const gillPos = resolveInflatedAnchor(rig.gill.anchor, inflateX, inflateY);
    const gillBreath = 1 + Math.sin(timeSec * 3.8 + carp.id) * 0.04;
    drawRigPart(
      ctx,
      image,
      rig.gill.rect,
      ppu,
      gillPos.x,
      gillPos.y + bodyBobY * 0.15,
      rig.gill.anchor.scale ?? 1,
      rig.gill.anchor.rotation ?? 0,
      gillBreath,
      1
    );
  }

  const eyePos = resolveInflatedAnchor(rig.eye.anchor, inflateX, inflateY);
  const lookShiftX = Math.max(-0.9, Math.min(0.9, carp.vx * 0.012 * carp.facing));
  const lookShiftY = Math.max(-0.7, Math.min(0.7, carp.vy * 0.012));
  drawRigPart(
    ctx,
    image,
    rig.eye.rect,
    ppu,
    eyePos.x + lookShiftX,
    eyePos.y + lookShiftY + bodyBobY * 0.12,
    rig.eye.anchor.scale ?? 1,
    rig.eye.anchor.rotation ?? 0,
    1,
    1
  );

  // Jaw / mouth driven continuously by mouthOpen & feeding state
  const mouthOpenAmount = Math.max(
    0,
    Math.min(1, carp.state === 'feeding' ? Math.max(0.72, carp.mouthOpen) : carp.mouthOpen)
  );
  const useOpenMouth = mouthOpenAmount > 0.32;
  const mouthPart = useOpenMouth ? rig.mouthOpen : rig.mouthClosed;
  const mouthPos = resolveInflatedAnchor(mouthPart.anchor, inflateX, inflateY);
  const jawStretchY = useOpenMouth
    ? 0.88 + mouthOpenAmount * 0.28
    : 1 + mouthOpenAmount * 0.24;
  const jawTilt = useOpenMouth ? mouthOpenAmount * 0.08 : 0;
  drawRigPart(
    ctx,
    image,
    mouthPart.rect,
    ppu,
    mouthPos.x,
    mouthPos.y + bodyBobY * 0.1,
    mouthPart.anchor.scale ?? 1,
    (mouthPart.anchor.rotation ?? 0) + jawTilt,
    1,
    jawStretchY
  );

  // 6. FRONT ACCESSORIES (layer === 'front')
  if (rig.accessories) {
    for (const acc of rig.accessories) {
      if (acc.layer === 'front') {
        drawRigAccessory(ctx, image, acc, ppu, inflateX, inflateY, carp, timeSec);
      }
    }
  }
}

function drawRigAccessory(
  ctx: CanvasRenderingContext2D,
  image: HTMLImageElement,
  acc: CarpRigAccessoryPart,
  ppu: number,
  inflateX: number,
  inflateY: number,
  carp: CarpAgent,
  timeSec: number
): void {
  const pos = resolveInflatedAnchor(acc.anchor, inflateX, inflateY);
  const amp = acc.swayAmp ?? 0;
  let rot = acc.anchor.rotation ?? 0;
  let bobY = 0;

  if (amp > 0) {
    if (acc.swayMode === 'bob') {
      bobY = Math.sin(timeSec * 3.2 + carp.id) * amp;
    } else {
      rot += Math.sin(carp.swimPhase + 0.4) * amp;
    }
  }

  drawRigPart(
    ctx,
    image,
    acc.rect,
    ppu,
    pos.x,
    pos.y + bobY,
    acc.anchor.scale ?? 1,
    rot,
    1,
    1
  );
}

/**
 * Renders Path 1 (Layered Sprite Rig) in local carp coordinates.
 * Handles normal rendering, hurt flash overlay, and seamless single-pass compositing
 * for silhouette and echo tint modes so overlapping parts never show internal alpha seams.
 */
export function drawLayeredRigLocal(
  ctx: CanvasRenderingContext2D,
  rc: LayeredRigRenderContext
): void {
  const { carp, silhouette, tintOverride, lodLow } = rc;
  const needsCompositeMask = silhouette || Boolean(tintOverride) || (carp.hurtFlash > 0.05 && !lodLow);

  if (!needsCompositeMask) {
    drawRigPartsInLocalSpace(ctx, rc, true);
    return;
  }

  // If compositing offscreen is available (browser DOM), assemble the rig onto a scratch
  // canvas so silhouette / echo / hurt tints apply seamlessly across all overlapping parts.
  const scratch = carpAtlasManager.getScratchCanvas(RIG_SCRATCH_SIZE, RIG_SCRATCH_SIZE);
  const sCtx = scratch?.getContext('2d') ?? null;

  if (!scratch || !sCtx) {
    // Headless test fallback: draw directly without DOM scratch canvas
    drawRigPartsInLocalSpace(ctx, rc, !silhouette && !tintOverride);
    return;
  }

  const halfWorld = RIG_SCRATCH_SIZE / (2 * RIG_SCRATCH_SCALE);

  if (silhouette || tintOverride) {
    sCtx.setTransform(1, 0, 0, 1, 0, 0);
    sCtx.clearRect(0, 0, RIG_SCRATCH_SIZE, RIG_SCRATCH_SIZE);
    sCtx.save();
    sCtx.translate(RIG_SCRATCH_SIZE * 0.5, RIG_SCRATCH_SIZE * 0.5);
    sCtx.scale(RIG_SCRATCH_SCALE, RIG_SCRATCH_SCALE);
    drawRigPartsInLocalSpace(sCtx, rc, false);
    sCtx.restore();

    sCtx.save();
    sCtx.setTransform(1, 0, 0, 1, 0, 0);
    if (silhouette) {
      sCtx.globalCompositeOperation = 'source-in';
      sCtx.fillStyle = '#183647';
      sCtx.fillRect(0, 0, RIG_SCRATCH_SIZE, RIG_SCRATCH_SIZE);
    } else if (tintOverride) {
      sCtx.globalCompositeOperation = 'source-atop';
      sCtx.globalAlpha = 0.62;
      sCtx.fillStyle = tintOverride;
      sCtx.fillRect(0, 0, RIG_SCRATCH_SIZE, RIG_SCRATCH_SIZE);
    }
    sCtx.restore();

    ctx.drawImage(scratch, -halfWorld, -halfWorld, halfWorld * 2, halfWorld * 2);
    return;
  }

  // Normal layered rig + foreground hurt flash overlay
  drawRigPartsInLocalSpace(ctx, rc, true);

  if (carp.hurtFlash > 0.05 && !lodLow) {
    sCtx.setTransform(1, 0, 0, 1, 0, 0);
    sCtx.clearRect(0, 0, RIG_SCRATCH_SIZE, RIG_SCRATCH_SIZE);
    sCtx.save();
    sCtx.translate(RIG_SCRATCH_SIZE * 0.5, RIG_SCRATCH_SIZE * 0.5);
    sCtx.scale(RIG_SCRATCH_SCALE, RIG_SCRATCH_SCALE);
    drawRigPartsInLocalSpace(sCtx, rc, false);
    sCtx.restore();

    sCtx.save();
    sCtx.setTransform(1, 0, 0, 1, 0, 0);
    sCtx.globalCompositeOperation = 'source-in';
    sCtx.fillStyle = '#f87171';
    sCtx.fillRect(0, 0, RIG_SCRATCH_SIZE, RIG_SCRATCH_SIZE);
    sCtx.restore();

    ctx.save();
    ctx.globalAlpha = ctx.globalAlpha * Math.min(0.55, carp.hurtFlash * 0.6);
    ctx.drawImage(scratch, -halfWorld, -halfWorld, halfWorld * 2, halfWorld * 2);
    ctx.restore();
  }
}
