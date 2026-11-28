import { CarpAgent, SpeciesVisualSpec } from '../types/game';
import { CarpVisualProfile, hexWithAlpha } from './CarpVisualProfile';

export interface ProceduralCarpRenderContext {
  carp: CarpAgent;
  profile: CarpVisualProfile;
  timeSec: number;
  silhouette: boolean;
  lodLow: boolean;
  tintOverride?: string;
}

/**
 * Authoritative coverage registries exported for automated visual-builder verification
 * against every SpeciesVisualSpec declared in src/data/species.ts.
 */
export const SUPPORTED_PROCEDURAL_BODY_SHAPES = [
  'classic',
  'sleek',
  'chubby',
  'wide_head',
  'armored',
  'angular',
  'spiky',
  'colossal',
  'crystalline',
  'void',
  'ethereal',
  'glitch',
] as const;

export const SUPPORTED_PROCEDURAL_TAIL_STYLES = [
  'forked',
  'flowing',
  'spiky',
  'mechanical',
  'crystalline',
  'rift',
] as const;

export const SUPPORTED_PROCEDURAL_SCALE_PATTERNS = [
  'standard',
  'spots',
  'stripes',
  'bricks',
  'bills',
  'crystalline',
  'radiation',
  'circuit',
  'cosmic',
  'checker',
] as const;

export const SUPPORTED_PROCEDURAL_ACCESSORIES = [
  'barbels',
  'none',
  'vacuum_nozzle',
  'trowel_hat',
  'mandibles',
  'fungal_caps',
  'mushroom_crown',
  'prism_aura',
  'glasses_notepad',
  'banknote_fins',
  'currency_balloon',
  'briefcase_tie',
  'red_star_cap',
  'stamp_stack',
  'monocle_tophat',
  'bottle_ring',
  'micro_sparkles',
  'three_eyes',
  'dorsal_spikes',
  'kaiju_plates',
  'helmet_radar',
  'mecha_joints',
  'neural_halo',
  'magnifying_glass',
  'podium_tie',
  'hazard_fins',
  'reactor_core',
  'lightning_arcs',
  'thermometer_crest',
  'ice_shards',
  'wave_mane',
  'sand_crown',
  'cloud_gills',
  'o2_tank',
  'planetary_rings',
  'orbiting_moons',
  'accretion_disc',
  'clock_gears',
  'echo_clones',
  'tentacle_fins',
  'divine_halo',
  'headset_code',
  'debug_visor',
  'wireframe_patch',
  'fps_wing',
  'copyright_mark',
  'starfield_cape',
  'primordial_glow',
] as const;

const PROCEDURAL_BODY_SHAPE_SET = new Set<string>(SUPPORTED_PROCEDURAL_BODY_SHAPES);
const PROCEDURAL_TAIL_STYLE_SET = new Set<string>(SUPPORTED_PROCEDURAL_TAIL_STYLES);
const PROCEDURAL_SCALE_PATTERN_SET = new Set<string>(SUPPORTED_PROCEDURAL_SCALE_PATTERNS);
const PROCEDURAL_ACCESSORY_SET = new Set<string>(SUPPORTED_PROCEDURAL_ACCESSORIES);

export function hasProceduralCoverageForVisual(visual: SpeciesVisualSpec): {
  bodyShape: boolean;
  tailStyle: boolean;
  scalePattern: boolean;
  accessory: boolean;
} {
  return {
    bodyShape: PROCEDURAL_BODY_SHAPE_SET.has(visual.bodyShape),
    tailStyle: PROCEDURAL_TAIL_STYLE_SET.has(visual.tailStyle),
    scalePattern: PROCEDURAL_SCALE_PATTERN_SET.has(visual.scalePattern),
    accessory: PROCEDURAL_ACCESSORY_SET.has(visual.accessory),
  };
}

/**
 * Renders Path 3 (Species-Specific Procedural Renderer) in local carp coordinates.
 * Shared world transforms, selection ring, dying rotation/fade, facing flip, and
 * sizeMultiplier scaling are applied by CarpRenderer before calling this function.
 */
export function drawProceduralCarpLocal(
  ctx: CanvasRenderingContext2D,
  rc: ProceduralCarpRenderContext
): void {
  const { carp, profile, timeSec, silhouette, lodLow, tintOverride } = rc;
  const v = profile.visual;
  const { bodyLen, bodyH } = profile.proceduralDimensions;

  const tailWag = Math.sin(carp.swimPhase) * (carp.state === 'pursuing' ? 0.34 : 0.22);
  const finFlutter = Math.sin(carp.swimPhase * 1.3 + 0.6) * 0.28;
  const bodyFlex = Math.sin(carp.swimPhase - 0.5) * 2.0;

  const primary = silhouette ? '#132734' : tintOverride ?? v.primaryColor;
  const secondary = silhouette ? '#0c1a24' : tintOverride ?? v.secondaryColor;
  const accent = silhouette ? '#1e3a4c' : v.accentColor;
  const belly = silhouette ? '#162d3b' : v.bellyColor;

  // 0. OPTIONAL AMBIENT AURA / GLOW BEHIND BODY
  if (!silhouette && !lodLow && !tintOverride && (v.glowColor || carp.glowPulse > 0.08)) {
    const glow = v.glowColor ?? v.accentColor;
    const gRad = 32 + carp.glowPulse * 14;
    const grad = ctx.createRadialGradient(0, 0, 4, 0, 0, gRad);
    grad.addColorStop(0, hexWithAlpha(glow, 0.34 + carp.glowPulse * 0.24));
    grad.addColorStop(1, hexWithAlpha(glow, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(0, 0, gRad, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rear half of orbiting rings / accretion disc / starfield cape
  if (!silhouette && !lodLow) {
    if (v.accessory === 'accretion_disc') {
      drawAccretionDisc(ctx, timeSec, false);
    } else if (v.accessory === 'planetary_rings') {
      drawPlanetaryRing(ctx, timeSec, false);
    } else if (v.accessory === 'starfield_cape') {
      drawStarfieldCape(ctx, bodyLen, bodyH, accent, timeSec, false);
    }
  }

  // 1. CAUDAL TAIL (all 6 styles preserved)
  ctx.save();
  ctx.translate(-bodyLen * 0.84, bodyFlex * 0.42);
  ctx.rotate(tailWag);
  drawTailFin(ctx, v.tailStyle, secondary, accent, bodyH, silhouette);
  ctx.restore();

  // 2. DORSAL FIN (shape-aware & accessory-aware)
  drawDorsalFin(ctx, v, bodyLen, bodyH, bodyFlex, secondary, accent, silhouette);

  // 3. PELVIC / ANAL FINS
  drawVentralFins(ctx, v.bodyShape, bodyLen, bodyH, secondary, accent, silhouette);

  // 4. MAIN BODY SILHOUETTE (12 distinct readable contours)
  ctx.save();
  traceBodyContour(ctx, v.bodyShape, bodyLen, bodyH, bodyFlex, timeSec);

  if (!silhouette) {
    const bodyGrad = ctx.createLinearGradient(0, -bodyH, 0, bodyH);
    bodyGrad.addColorStop(0, secondary);
    bodyGrad.addColorStop(0.45, primary);
    bodyGrad.addColorStop(0.88, belly);
    ctx.fillStyle = bodyGrad;
  } else {
    ctx.fillStyle = primary;
  }
  ctx.fill();

  // Clip inside body for scale patterns & silhouette-specific interior structure
  if (!silhouette && !lodLow) {
    ctx.save();
    ctx.clip();
    drawScalePattern(ctx, v.scalePattern, bodyLen, bodyH, secondary, accent, timeSec);
    drawShapeInteriorAccents(ctx, v.bodyShape, bodyLen, bodyH, secondary, accent, timeSec);
    ctx.restore();
  }

  // Crisp silhouette outline
  ctx.strokeStyle = silhouette ? 'rgba(94, 234, 212, 0.3)' : 'rgba(8, 22, 32, 0.58)';
  ctx.lineWidth = v.bodyShape === 'armored' || v.bodyShape === 'colossal' ? 1.7 : 1.35;
  ctx.stroke();

  // Hurt flash tint
  if (carp.hurtFlash > 0.05 && !silhouette) {
    ctx.fillStyle = `rgba(248, 113, 113, ${carp.hurtFlash * 0.45})`;
    ctx.fill();
  }
  ctx.restore();

  // 5. GILL COVER LINE
  if (!silhouette) {
    ctx.save();
    ctx.strokeStyle = v.bodyShape === 'void' ? hexWithAlpha(accent, 0.45) : 'rgba(0,0,0,0.3)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.arc(bodyLen * 0.36, 0, bodyH * 0.58, Math.PI * 0.65, Math.PI * 1.35);
    ctx.stroke();
    ctx.restore();
  }

  // 6. EXPRESSIVE CARP MOUTH & OPTIONAL BARBELS
  drawCarpMouth(ctx, v, bodyLen, carp, secondary, silhouette, lodLow);

  // 7. EXPRESSIVE EYE
  if (!silhouette) {
    const eyeX = v.bodyShape === 'wide_head' ? bodyLen * 0.56 : bodyLen * 0.62;
    const eyeY = -bodyH * 0.26;
    drawCarpEye(ctx, eyeX, eyeY, profile, carp);
  }

  // 8. ANIMATED PECTORAL FIN
  ctx.save();
  ctx.translate(bodyLen * 0.16, bodyH * 0.44);
  ctx.rotate(-0.2 + finFlutter);
  ctx.fillStyle = silhouette ? secondary : hexWithAlpha(accent, 0.84);
  ctx.strokeStyle = 'rgba(0,0,0,0.32)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  if (v.bodyShape === 'crystalline' || v.bodyShape === 'angular') {
    ctx.moveTo(0, 0);
    ctx.lineTo(-9, 8);
    ctx.lineTo(-13, 2);
    ctx.lineTo(-4, -2);
    ctx.closePath();
  } else if (v.bodyShape === 'ethereal') {
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-6, 9, -15, 7, -17, 1);
    ctx.bezierCurveTo(-11, -1, -5, -2, 0, 0);
  } else {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-8, 7, -12, 2);
    ctx.quadraticCurveTo(-6, -2, 0, 0);
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // 9. SPECIES-SPECIFIC SIGNATURE ACCESSORY (all 48 declared accessories handled)
  if (!silhouette && !lodLow) {
    drawAccessory(ctx, v.accessory, bodyLen, bodyH, accent, primary, secondary, timeSec, carp);
    if (v.accessory === 'accretion_disc') {
      drawAccretionDisc(ctx, timeSec, true);
    } else if (v.accessory === 'planetary_rings') {
      drawPlanetaryRing(ctx, timeSec, true);
    } else if (v.accessory === 'starfield_cape') {
      drawStarfieldCape(ctx, bodyLen, bodyH, accent, timeSec, true);
    }
  }
}

/**
 * Traces distinct, readable base body silhouettes for all 12 declared bodyShape values.
 */
function traceBodyContour(
  ctx: CanvasRenderingContext2D,
  shape: SpeciesVisualSpec['bodyShape'],
  bodyLen: number,
  bodyH: number,
  bodyFlex: number,
  timeSec: number
): void {
  ctx.beginPath();
  switch (shape) {
    case 'armored': {
      // Heavy segmented trapezoidal hull carapace with beveled brow and reinforced ventral keel
      ctx.moveTo(bodyLen, -1);
      ctx.lineTo(bodyLen * 0.72, -bodyH * 0.92);
      ctx.lineTo(bodyLen * 0.12, -bodyH * 1.12);
      ctx.lineTo(-bodyLen * 0.42, -bodyH * 0.95);
      ctx.lineTo(-bodyLen * 0.88, -bodyH * 0.25 + bodyFlex * 0.25);
      ctx.lineTo(-bodyLen * 0.94, bodyFlex * 0.3);
      ctx.lineTo(-bodyLen * 0.88, bodyH * 0.25 + bodyFlex * 0.25);
      ctx.lineTo(-bodyLen * 0.38, bodyH * 0.92);
      ctx.lineTo(bodyLen * 0.26, bodyH * 1.04);
      ctx.lineTo(bodyLen * 0.78, bodyH * 0.78);
      ctx.closePath();
      break;
    }
    case 'spiky': {
      // Aggressive serrated silhouette with barbed dorsal/ventral spines and fierce jaw line
      ctx.moveTo(bodyLen * 1.02, 0);
      ctx.lineTo(bodyLen * 0.68, -bodyH * 0.95);
      ctx.lineTo(bodyLen * 0.38, -bodyH * 0.78);
      ctx.lineTo(bodyLen * 0.18, -bodyH * 1.24);
      ctx.lineTo(-bodyLen * 0.04, -bodyH * 0.84);
      ctx.lineTo(-bodyLen * 0.28, -bodyH * 1.18);
      ctx.lineTo(-bodyLen * 0.48, -bodyH * 0.76);
      ctx.lineTo(-bodyLen * 0.92, bodyFlex * 0.35);
      ctx.lineTo(-bodyLen * 0.52, bodyH * 0.78);
      ctx.lineTo(-bodyLen * 0.24, bodyH * 1.12);
      ctx.lineTo(0, bodyH * 0.78);
      ctx.lineTo(bodyLen * 0.32, bodyH * 1.06);
      ctx.lineTo(bodyLen * 0.72, bodyH * 0.72);
      ctx.closePath();
      break;
    }
    case 'crystalline': {
      // Sharp faceted gem/diamond prism profile with chiseled prow and crisp polygon edges
      ctx.moveTo(bodyLen * 1.04, 0);
      ctx.lineTo(bodyLen * 0.55, -bodyH * 0.88);
      ctx.lineTo(bodyLen * 0.05, -bodyH * 1.16);
      ctx.lineTo(-bodyLen * 0.52, -bodyH * 0.82);
      ctx.lineTo(-bodyLen * 0.94, 0);
      ctx.lineTo(-bodyLen * 0.52, bodyH * 0.82);
      ctx.lineTo(bodyLen * 0.08, bodyH * 1.12);
      ctx.lineTo(bodyLen * 0.6, bodyH * 0.8);
      ctx.closePath();
      break;
    }
    case 'void': {
      // Sinuous dark singularity silhouette with swollen event-horizon crown and pinched tail waist
      const warp = Math.sin(timeSec * 3.2) * 0.9;
      ctx.moveTo(bodyLen * 0.96, 0);
      ctx.bezierCurveTo(
        bodyLen * 0.74,
        -bodyH * 1.22,
        bodyLen * 0.06,
        -bodyH * 1.32 + warp,
        -bodyLen * 0.36,
        -bodyH * 0.55
      );
      ctx.bezierCurveTo(
        -bodyLen * 0.64,
        -bodyH * 0.2,
        -bodyLen * 0.82,
        -bodyH * 0.42,
        -bodyLen * 0.95,
        bodyFlex * 0.4
      );
      ctx.bezierCurveTo(
        -bodyLen * 0.82,
        bodyH * 0.42,
        -bodyLen * 0.64,
        bodyH * 0.2,
        -bodyLen * 0.36,
        bodyH * 0.55
      );
      ctx.bezierCurveTo(
        bodyLen * 0.06,
        bodyH * 1.32 - warp,
        bodyLen * 0.74,
        bodyH * 1.22,
        bodyLen * 0.96,
        0
      );
      ctx.closePath();
      break;
    }
    case 'ethereal': {
      // Graceful elongated willow-leaf silhouette with undulating silk-ribbon tail taper
      const drift = Math.sin(timeSec * 2.8) * 1.4;
      ctx.moveTo(bodyLen * 1.02, -0.5);
      ctx.bezierCurveTo(
        bodyLen * 0.58,
        -bodyH * 1.18,
        -bodyLen * 0.18,
        -bodyH * 0.95 + drift * 0.5,
        -bodyLen * 0.96,
        bodyFlex * 0.5
      );
      ctx.bezierCurveTo(
        -bodyLen * 0.22,
        bodyH * 0.98 + drift * 0.5,
        bodyLen * 0.58,
        bodyH * 1.12,
        bodyLen * 1.02,
        0.5
      );
      ctx.closePath();
      break;
    }
    case 'angular': {
      ctx.moveTo(bodyLen, 0);
      ctx.lineTo(bodyLen * 0.48, -bodyH);
      ctx.lineTo(-bodyLen * 0.46, -bodyH * 0.82);
      ctx.lineTo(-bodyLen * 0.92, 0);
      ctx.lineTo(-bodyLen * 0.46, bodyH * 0.82);
      ctx.lineTo(bodyLen * 0.48, bodyH);
      ctx.closePath();
      break;
    }
    case 'glitch': {
      // Stepped voxel/scanline-sheared digital silhouette
      const jitter = Math.sin(timeSec * 14) > 0.65 ? 1.8 : 0;
      ctx.moveTo(bodyLen, -2);
      ctx.lineTo(bodyLen * 0.64 + jitter, -bodyH * 0.82);
      ctx.lineTo(bodyLen * 0.32, -bodyH * 0.82);
      ctx.lineTo(bodyLen * 0.26, -bodyH * 1.06);
      ctx.lineTo(-bodyLen * 0.34 - jitter, -bodyH * 1.02);
      ctx.lineTo(-bodyLen * 0.42, -bodyH * 0.64);
      ctx.lineTo(-bodyLen * 0.92, -1);
      ctx.lineTo(-bodyLen * 0.48, bodyH * 0.72);
      ctx.lineTo(-bodyLen * 0.22 + jitter, bodyH * 1.04);
      ctx.lineTo(bodyLen * 0.44, bodyH * 0.96);
      ctx.lineTo(bodyLen * 0.52, bodyH * 0.7);
      ctx.lineTo(bodyLen, 2);
      ctx.closePath();
      break;
    }
    case 'wide_head': {
      ctx.moveTo(bodyLen, -1);
      ctx.bezierCurveTo(
        bodyLen * 0.9,
        -bodyH * 1.28,
        -bodyLen * 0.22,
        -bodyH * 0.96,
        -bodyLen * 0.92,
        bodyFlex * 0.3
      );
      ctx.bezierCurveTo(
        -bodyLen * 0.22,
        bodyH * 0.96,
        bodyLen * 0.9,
        bodyH * 1.24,
        bodyLen,
        2
      );
      ctx.closePath();
      break;
    }
    case 'colossal': {
      // Deep arched-back leviathan silhouette with muscular shoulder hump
      ctx.moveTo(bodyLen, -1);
      ctx.bezierCurveTo(
        bodyLen * 0.72,
        -bodyH * 1.26,
        -bodyLen * 0.15,
        -bodyH * 1.22,
        -bodyLen * 0.92,
        bodyFlex * 0.3
      );
      ctx.bezierCurveTo(
        -bodyLen * 0.3,
        bodyH * 1.04,
        bodyLen * 0.68,
        bodyH * 1.15,
        bodyLen,
        1.5
      );
      ctx.closePath();
      break;
    }
    case 'chubby': {
      ctx.moveTo(bodyLen * 0.96, 0);
      ctx.bezierCurveTo(
        bodyLen * 0.7,
        -bodyH * 1.22,
        -bodyLen * 0.45,
        -bodyH * 1.15,
        -bodyLen * 0.9,
        bodyFlex * 0.32
      );
      ctx.bezierCurveTo(
        -bodyLen * 0.45,
        bodyH * 1.18,
        bodyLen * 0.7,
        bodyH * 1.24,
        bodyLen * 0.96,
        0
      );
      ctx.closePath();
      break;
    }
    case 'sleek': {
      ctx.moveTo(bodyLen * 1.02, 0);
      ctx.bezierCurveTo(
        bodyLen * 0.56,
        -bodyH * 1.05,
        -bodyLen * 0.46,
        -bodyH * 0.94,
        -bodyLen * 0.95,
        bodyFlex * 0.36
      );
      ctx.bezierCurveTo(
        -bodyLen * 0.46,
        bodyH * 0.94,
        bodyLen * 0.56,
        bodyH * 1.05,
        bodyLen * 1.02,
        0
      );
      ctx.closePath();
      break;
    }
    case 'classic':
    default: {
      ctx.moveTo(bodyLen, 0);
      ctx.bezierCurveTo(
        bodyLen * 0.65,
        -bodyH * 1.15,
        -bodyLen * 0.4,
        -bodyH * 1.05,
        -bodyLen * 0.92,
        bodyFlex * 0.35
      );
      ctx.bezierCurveTo(
        -bodyLen * 0.4,
        bodyH * 1.05,
        bodyLen * 0.65,
        bodyH * 1.15,
        bodyLen,
        0
      );
      ctx.closePath();
      break;
    }
  }
}

/**
 * Adds readable internal geometry lines for armored, crystalline, void, ethereal, spiky, and glitch shapes.
 */
function drawShapeInteriorAccents(
  ctx: CanvasRenderingContext2D,
  shape: SpeciesVisualSpec['bodyShape'],
  bodyLen: number,
  bodyH: number,
  secondary: string,
  accent: string,
  timeSec: number
): void {
  if (shape === 'armored') {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.5)';
    ctx.lineWidth = 1.2;
    for (const px of [-9, 0, 9]) {
      ctx.beginPath();
      ctx.moveTo(px, -bodyH);
      ctx.lineTo(px - 2.5, 0);
      ctx.lineTo(px, bodyH);
      ctx.stroke();
    }
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(-bodyLen * 0.5, -bodyH * 0.9, bodyLen, 2.2);
  } else if (shape === 'crystalline') {
    ctx.strokeStyle = 'rgba(255,255,255,0.62)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-bodyLen * 0.8, 0);
    ctx.lineTo(0, -bodyH * 0.95);
    ctx.lineTo(bodyLen * 0.9, 0);
    ctx.lineTo(0, bodyH * 0.95);
    ctx.closePath();
    ctx.moveTo(0, -bodyH);
    ctx.lineTo(0, bodyH);
    ctx.stroke();
  } else if (shape === 'void') {
    const coreR = 6.2 + Math.sin(timeSec * 3.5) * 0.8;
    const grad = ctx.createRadialGradient(-2, 0, 1, -2, 0, coreR * 2.1);
    grad.addColorStop(0, '#000000');
    grad.addColorStop(0.55, hexWithAlpha(secondary, 0.9));
    grad.addColorStop(1, hexWithAlpha(accent, 0.45));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(-2, 0, coreR * 2.1, 0, Math.PI * 2);
    ctx.fill();
  } else if (shape === 'ethereal') {
    ctx.strokeStyle = hexWithAlpha(accent, 0.42);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-bodyLen * 0.75, -2);
    ctx.bezierCurveTo(-4, -bodyH * 0.65, 8, bodyH * 0.45, bodyLen * 0.7, -1);
    ctx.stroke();
  } else if (shape === 'glitch') {
    ctx.fillStyle = hexWithAlpha(accent, 0.5);
    ctx.fillRect(-10, -4, 9, 2.2);
    ctx.fillRect(2, 3, 8, 2);
  }
}

function drawDorsalFin(
  ctx: CanvasRenderingContext2D,
  v: SpeciesVisualSpec,
  bodyLen: number,
  bodyH: number,
  bodyFlex: number,
  secondary: string,
  accent: string,
  silhouette: boolean
): void {
  ctx.save();
  ctx.fillStyle = secondary;
  ctx.strokeStyle = 'rgba(0,0,0,0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();

  if (v.accessory === 'dorsal_spikes' || v.accessory === 'kaiju_plates') {
    ctx.moveTo(-13, -bodyH + 2);
    for (let s = 0; s < 5; s++) {
      const sx = -11 + s * 5.4;
      const h = v.accessory === 'kaiju_plates' ? (s % 2 === 0 ? 11.5 : 8) : s % 2 === 0 ? 9 : 6;
      ctx.lineTo(sx, -bodyH - h);
      ctx.lineTo(sx + 3.0, -bodyH + 1);
    }
    ctx.closePath();
    ctx.fillStyle = silhouette ? secondary : v.accessory === 'kaiju_plates' ? accent : secondary;
  } else if (v.bodyShape === 'crystalline') {
    ctx.moveTo(-12, -bodyH + 2);
    ctx.lineTo(-4, -bodyH - 10);
    ctx.lineTo(3, -bodyH - 5);
    ctx.lineTo(9, -bodyH + 1);
    ctx.closePath();
    if (!silhouette) ctx.fillStyle = hexWithAlpha(accent, 0.85);
  } else if (v.bodyShape === 'ethereal') {
    ctx.moveTo(-15, -bodyH * 0.85);
    ctx.bezierCurveTo(-6, -bodyH - 12 + bodyFlex * 0.5, 4, -bodyH - 10, 10, -bodyH * 0.85);
    ctx.quadraticCurveTo(0, -bodyH * 0.65, -15, -bodyH * 0.85);
    if (!silhouette) ctx.fillStyle = hexWithAlpha(accent, 0.68);
  } else if (v.bodyShape === 'armored') {
    ctx.moveTo(-12, -bodyH + 2);
    ctx.lineTo(-9, -bodyH - 7);
    ctx.lineTo(5, -bodyH - 7);
    ctx.lineTo(8, -bodyH + 2);
    ctx.closePath();
  } else {
    ctx.moveTo(-bodyLen * 0.45, -bodyH + 2);
    ctx.quadraticCurveTo(-2, -bodyH - 10 + bodyFlex * 0.4, 9, -bodyH + 1);
    ctx.lineTo(5, -bodyH + 4);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function drawVentralFins(
  ctx: CanvasRenderingContext2D,
  shape: SpeciesVisualSpec['bodyShape'],
  bodyLen: number,
  bodyH: number,
  secondary: string,
  accent: string,
  silhouette: boolean
): void {
  ctx.save();
  ctx.fillStyle = shape === 'ethereal' && !silhouette ? hexWithAlpha(accent, 0.72) : secondary;
  ctx.beginPath();
  if (shape === 'spiky' || shape === 'crystalline') {
    ctx.moveTo(-bodyLen * 0.5, bodyH - 2);
    ctx.lineTo(-bodyLen * 0.36, bodyH + 7);
    ctx.lineTo(-bodyLen * 0.14, bodyH - 1);
  } else if (shape === 'ethereal') {
    ctx.moveTo(-bodyLen * 0.55, bodyH - 2);
    ctx.bezierCurveTo(-bodyLen * 0.42, bodyH + 10, -bodyLen * 0.16, bodyH + 8, -2, bodyH - 1);
  } else {
    ctx.moveTo(-12, bodyH - 2);
    ctx.quadraticCurveTo(-8, bodyH + 7, -2, bodyH - 1);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawCarpMouth(
  ctx: CanvasRenderingContext2D,
  v: SpeciesVisualSpec,
  bodyLen: number,
  carp: CarpAgent,
  secondary: string,
  silhouette: boolean,
  lodLow: boolean
): void {
  const mouthGap = carp.mouthOpen * 4.2;
  ctx.save();
  ctx.fillStyle = silhouette ? '#0c1a24' : '#1e293b';
  if (mouthGap > 0.3) {
    ctx.beginPath();
    ctx.ellipse(bodyLen - 1.5, 2.2, 3.3, 1.6 + mouthGap * 0.62, 0, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.65)';
    ctx.lineWidth = 1.3;
    ctx.beginPath();
    ctx.moveTo(bodyLen - 1, 2.5);
    ctx.lineTo(bodyLen - 6, 3.8);
    ctx.stroke();
  }

  // Prominent barbels for barbelled species (and subtle carp whiskers on organic species)
  if (!lodLow && (v.accessory === 'barbels' || v.bodyShape === 'classic' || v.bodyShape === 'chubby')) {
    ctx.strokeStyle = silhouette ? '#1e3a4c' : secondary;
    ctx.lineWidth = v.accessory === 'barbels' ? 1.45 : 1.05;
    ctx.beginPath();
    ctx.moveTo(bodyLen - 3, 3.8);
    ctx.quadraticCurveTo(bodyLen + 1.5, 7.8 + Math.sin(carp.swimPhase) * 1.2, bodyLen - 0.8, 10.2);
    ctx.moveTo(bodyLen - 5.2, 4.4);
    ctx.quadraticCurveTo(bodyLen - 3, 8.4, bodyLen - 5.6, 9.8);
    ctx.stroke();
  }
  ctx.restore();
}

function drawTailFin(
  ctx: CanvasRenderingContext2D,
  style: SpeciesVisualSpec['tailStyle'],
  secondary: string,
  accent: string,
  bodyH: number,
  silhouette: boolean
): void {
  ctx.fillStyle = secondary;
  ctx.strokeStyle = 'rgba(8, 22, 32, 0.45)';
  ctx.lineWidth = 1.1;
  ctx.beginPath();
  if (style === 'flowing') {
    ctx.moveTo(0, 0);
    ctx.quadraticCurveTo(-11, -bodyH * 1.25, -19, -bodyH * 0.9);
    ctx.quadraticCurveTo(-11, 0, -19, bodyH * 0.9);
    ctx.quadraticCurveTo(-11, bodyH * 1.25, 0, 0);
  } else if (style === 'mechanical') {
    ctx.moveTo(0, -3);
    ctx.lineTo(-14, -bodyH * 0.95);
    ctx.lineTo(-10, 0);
    ctx.lineTo(-14, bodyH * 0.95);
    ctx.lineTo(0, 3);
    ctx.closePath();
  } else if (style === 'spiky') {
    ctx.moveTo(0, 0);
    ctx.lineTo(-15, -bodyH);
    ctx.lineTo(-9, -2);
    ctx.lineTo(-17, 0);
    ctx.lineTo(-9, 2);
    ctx.lineTo(-15, bodyH);
    ctx.closePath();
  } else if (style === 'rift') {
    ctx.fillStyle = silhouette ? secondary : accent;
    ctx.moveTo(0, 0);
    ctx.bezierCurveTo(-10, -bodyH * 1.2, -20, -4, -22, 0);
    ctx.bezierCurveTo(-20, 4, -10, bodyH * 1.2, 0, 0);
  } else if (style === 'crystalline') {
    ctx.moveTo(0, 0);
    ctx.lineTo(-12, -bodyH * 0.95);
    ctx.lineTo(-18, -3);
    ctx.lineTo(-11, 0);
    ctx.lineTo(-18, 3);
    ctx.lineTo(-12, bodyH * 0.95);
    ctx.closePath();
  } else {
    // forked
    ctx.moveTo(0, 0);
    ctx.lineTo(-15, -bodyH * 0.95);
    ctx.lineTo(-9, 0);
    ctx.lineTo(-15, bodyH * 0.95);
    ctx.closePath();
  }
  ctx.fill();
  ctx.stroke();
}

function drawScalePattern(
  ctx: CanvasRenderingContext2D,
  pattern: SpeciesVisualSpec['scalePattern'],
  bodyLen: number,
  bodyH: number,
  secondary: string,
  accent: string,
  timeSec: number
): void {
  ctx.save();
  if (pattern === 'standard') {
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 0.9;
    for (let x = -12; x <= 6; x += 5.5) {
      for (let y = -6; y <= 5; y += 5) {
        ctx.beginPath();
        ctx.arc(x + ((y / 5) % 2) * 2.5, y, 2.7, -Math.PI * 0.45, Math.PI * 0.45);
        ctx.stroke();
      }
    }
  } else if (pattern === 'stripes') {
    ctx.fillStyle = hexWithAlpha(secondary, 0.42);
    for (let x = -14; x <= 8; x += 7) {
      ctx.fillRect(x, -bodyH, 3.2, bodyH * 2);
    }
  } else if (pattern === 'spots') {
    ctx.fillStyle = hexWithAlpha(accent, 0.55);
    const pts = [
      [-10, -4, 2.4],
      [-3, 3, 2.8],
      [4, -5, 2.1],
      [-8, 5, 2.0],
      [1, 1, 2.2],
    ];
    for (const [px, py, r] of pts) {
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'bricks') {
    ctx.strokeStyle = 'rgba(255,240,225,0.45)';
    ctx.lineWidth = 1;
    for (let y = -10; y <= 10; y += 5) {
      ctx.beginPath();
      ctx.moveTo(-bodyLen, y);
      ctx.lineTo(bodyLen, y);
      ctx.stroke();
      for (let x = -20 + ((y / 5) % 2) * 5; x <= 16; x += 10) {
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x, y + 5);
        ctx.stroke();
      }
    }
  } else if (pattern === 'bills') {
    ctx.strokeStyle = hexWithAlpha(accent, 0.7);
    ctx.lineWidth = 1;
    ctx.strokeRect(-11, -5, 9, 5);
    ctx.strokeRect(-1, -2, 9, 5);
    ctx.fillStyle = accent;
    ctx.font = 'bold 7px monospace';
    ctx.fillText('$', -8.5, -0.5);
    ctx.fillText('$', 1.5, 2.5);
  } else if (pattern === 'circuit') {
    ctx.strokeStyle = hexWithAlpha(accent, 0.8);
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(-14, -3);
    ctx.lineTo(-4, -3);
    ctx.lineTo(0, 2);
    ctx.lineTo(8, 2);
    ctx.moveTo(-8, 5);
    ctx.lineTo(2, 5);
    ctx.stroke();
    ctx.fillStyle = accent;
    ctx.beginPath();
    ctx.arc(-4, -3, 1.5, 0, Math.PI * 2);
    ctx.arc(8, 2, 1.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (pattern === 'radiation') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
    for (let x = -14; x <= 6; x += 8) {
      ctx.beginPath();
      ctx.moveTo(x, -bodyH);
      ctx.lineTo(x + 4, -bodyH);
      ctx.lineTo(x - 1, bodyH);
      ctx.lineTo(x - 5, bodyH);
      ctx.closePath();
      ctx.fill();
    }
  } else if (pattern === 'cosmic') {
    ctx.fillStyle = accent;
    for (let i = 0; i < 8; i++) {
      const sx = -14 + ((i * 7) % 24);
      const sy = -7 + ((i * 5) % 14);
      const tw = 0.8 + Math.sin(timeSec * 4 + i) * 0.5;
      ctx.beginPath();
      ctx.arc(sx, sy, tw, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (pattern === 'checker') {
    for (let x = -22; x < 18; x += 6) {
      for (let y = -14; y < 14; y += 6) {
        const isMag = (Math.floor(x / 6) + Math.floor(y / 6)) % 2 === 0;
        ctx.fillStyle = isMag ? '#ec4899' : '#0f172a';
        ctx.fillRect(x, y, 6, 6);
      }
    }
  } else if (pattern === 'crystalline') {
    ctx.strokeStyle = 'rgba(255,255,255,0.48)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-4, -9);
    ctx.lineTo(6, 0);
    ctx.lineTo(-4, 9);
    ctx.closePath();
    ctx.stroke();
  }
  ctx.restore();
}

function drawCarpEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  profile: CarpVisualProfile,
  carp: CarpAgent
): void {
  const isGlowing =
    profile.speciesId === 24 ||
    profile.speciesId === 25 ||
    profile.speciesId === 28 ||
    profile.speciesId === 39 ||
    profile.speciesId === 43;
  ctx.save();
  ctx.fillStyle = isGlowing ? profile.visual.accentColor : '#f8fafc';
  ctx.beginPath();
  ctx.arc(x, y, 3.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  const lookX = Math.max(-1, Math.min(1, carp.vx * 0.02 * carp.facing));
  const lookY = Math.max(-1, Math.min(1, carp.vy * 0.02));
  ctx.fillStyle = profile.speciesId === 39 ? '#000000' : '#0f172a';
  ctx.beginPath();
  ctx.arc(x + 0.8 + lookX * 0.8, y + lookY * 0.8, 1.8, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(x + 1.5, y - 0.9, 0.8, 0, Math.PI * 2);
  ctx.fill();

  // Mutant Carp (#20): three expressive eyes
  if (profile.visual.accessory === 'three_eyes') {
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(x - 5.5, y - 3.2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(x - 5, y - 3.2, 1.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAccretionDisc(ctx: CanvasRenderingContext2D, timeSec: number, front: boolean): void {
  ctx.save();
  ctx.rotate(-0.22);
  ctx.strokeStyle = front ? 'rgba(251, 146, 60, 0.92)' : 'rgba(234, 88, 12, 0.5)';
  ctx.lineWidth = front ? 3.2 : 2.2;
  ctx.beginPath();
  ctx.ellipse(0, 0, 32, 9, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = front ? 'rgba(254, 240, 138, 0.85)' : 'rgba(254, 240, 138, 0.3)';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.ellipse(
    0,
    0,
    27 + Math.sin(timeSec * 3) * 1.2,
    6.5,
    0,
    front ? 0 : Math.PI,
    front ? Math.PI : Math.PI * 2
  );
  ctx.stroke();
  ctx.restore();
}

function drawPlanetaryRing(ctx: CanvasRenderingContext2D, timeSec: number, front: boolean): void {
  ctx.save();
  ctx.rotate(-0.35 + Math.sin(timeSec * 0.8) * 0.04);
  ctx.strokeStyle = front ? 'rgba(253, 230, 138, 0.82)' : 'rgba(253, 230, 138, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(0, 0, 34, 8, 0, front ? 0 : Math.PI, front ? Math.PI : Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function drawStarfieldCape(
  ctx: CanvasRenderingContext2D,
  bodyLen: number,
  bodyH: number,
  accent: string,
  timeSec: number,
  front: boolean
): void {
  ctx.save();
  const billow = Math.sin(timeSec * 2.6) * 3;
  if (!front) {
    // Flowing cosmic mantle trailing behind the body
    const capeGrad = ctx.createLinearGradient(-bodyLen * 1.4, -bodyH, 4, bodyH);
    capeGrad.addColorStop(0, 'rgba(99, 102, 241, 0.62)');
    capeGrad.addColorStop(0.55, 'rgba(49, 46, 129, 0.78)');
    capeGrad.addColorStop(1, 'rgba(253, 224, 71, 0.35)');
    ctx.fillStyle = capeGrad;
    ctx.beginPath();
    ctx.moveTo(4, -bodyH * 0.9);
    ctx.bezierCurveTo(-14, -bodyH * 1.45 + billow, -bodyLen * 1.35, -bodyH * 0.8, -bodyLen * 1.45, billow);
    ctx.bezierCurveTo(-bodyLen * 1.2, bodyH * 1.15, -14, bodyH * 1.35 - billow, 4, bodyH * 0.85);
    ctx.closePath();
    ctx.fill();
  } else {
    // Golden celestial clasp & twinkling stars on front edge
    ctx.strokeStyle = hexWithAlpha(accent, 0.88);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.ellipse(2, -bodyH - 7 + Math.sin(timeSec * 2.5) * 1.2, 11, 3.2, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(6, -1, 3.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawAccessory(
  ctx: CanvasRenderingContext2D,
  accessory: SpeciesVisualSpec['accessory'],
  bodyLen: number,
  bodyH: number,
  accent: string,
  primary: string,
  secondary: string,
  timeSec: number,
  carp: CarpAgent
): void {
  ctx.save();
  switch (accessory) {
    case 'none':
    case 'barbels':
    case 'three_eyes':
    case 'dorsal_spikes':
    case 'kaiju_plates':
    case 'planetary_rings':
    case 'accretion_disc':
    case 'starfield_cape':
      // Rendered in dedicated pass (mouth/eyes/dorsal/orbiting layers)
      break;

    case 'vacuum_nozzle': {
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(bodyLen - 2, -2);
      ctx.lineTo(bodyLen + 9, -6.5);
      ctx.lineTo(bodyLen + 9, 7.5);
      ctx.lineTo(bodyLen - 2, 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Dorsal canister
      ctx.fillStyle = '#475569';
      ctx.fillRect(-10, -bodyH - 6.5, 13, 5.5);
      ctx.strokeRect(-10, -bodyH - 6.5, 13, 5.5);
      break;
    }
    case 'trowel_hat': {
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(bodyLen * 0.42, -bodyH + 2, 7.5, Math.PI, 0);
      ctx.lineTo(bodyLen * 0.42 + 10, -bodyH + 2);
      ctx.lineTo(bodyLen * 0.42 - 9, -bodyH + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'mandibles': {
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(bodyLen - 1, -1);
      ctx.quadraticCurveTo(bodyLen + 7, -5, bodyLen + 5, 1);
      ctx.moveTo(bodyLen - 1, 4);
      ctx.quadraticCurveTo(bodyLen + 7, 8, bodyLen + 5, 2);
      ctx.stroke();
      break;
    }
    case 'fungal_caps':
    case 'mushroom_crown': {
      const capColor = accessory === 'mushroom_crown' ? '#ef4444' : '#a855f7';
      for (const [mx, my, r] of [
        [2, -bodyH - 2, 6.2],
        [-7, -bodyH, 4.4],
      ]) {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(mx - 1.5, my, 3, 5);
        ctx.fillStyle = capColor;
        ctx.beginPath();
        ctx.arc(mx, my, r, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(mx - 2, my - 2.2, 1.1, 0, Math.PI * 2);
        ctx.arc(mx + 2, my - 1.6, 1.0, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'prism_aura': {
      // Floating iridescent glass pyramid prism + rainbow refraction halo
      const bob = Math.sin(timeSec * 3.2) * 1.8;
      const px = 2;
      const py = -bodyH - 9 + bob;
      ctx.strokeStyle = 'rgba(244, 114, 182, 0.85)';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.ellipse(px, py + 4, 11.5, 3.2, -0.15, 0, Math.PI * 2);
      ctx.stroke();

      const prismGrad = ctx.createLinearGradient(px - 7, py - 8, px + 7, py + 5);
      prismGrad.addColorStop(0, '#22d3ee');
      prismGrad.addColorStop(0.5, '#f472b6');
      prismGrad.addColorStop(1, '#fde047');
      ctx.fillStyle = prismGrad;
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(px, py - 8);
      ctx.lineTo(px + 7.5, py + 4);
      ctx.lineTo(px - 7.5, py + 4);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Inner refraction facet line
      ctx.beginPath();
      ctx.moveTo(px, py - 8);
      ctx.lineTo(px + 1.5, py + 4);
      ctx.stroke();
      break;
    }
    case 'glasses_notepad': {
      const gx = bodyLen * 0.62;
      const gy = -bodyH * 0.26;
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.25;
      ctx.beginPath();
      ctx.arc(gx, gy, 5.1, 0, Math.PI * 2);
      ctx.moveTo(gx - 5.1, gy);
      ctx.lineTo(gx - 11, gy - 1);
      ctx.stroke();
      ctx.fillStyle = '#f8fafc';
      ctx.fillRect(2, bodyH * 0.55, 7, 9);
      ctx.fillStyle = '#64748b';
      ctx.fillRect(3.5, bodyH * 0.72, 4, 1);
      ctx.fillRect(3.5, bodyH * 0.9, 4, 1);
      break;
    }
    case 'banknote_fins': {
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#14532d';
      ctx.lineWidth = 0.9;
      const bob = Math.sin(timeSec * 4) * 1.4;
      ctx.fillRect(-10, -bodyH - 7 + bob, 12, 6.5);
      ctx.strokeRect(-10, -bodyH - 7 + bob, 12, 6.5);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 6px monospace';
      ctx.fillText('$', -6, -bodyH - 2 + bob);
      break;
    }
    case 'currency_balloon': {
      // Tethered golden $ balloon floating above dorsal ridge
      const bob = Math.sin(timeSec * 3.4 + carp.id) * 2;
      const bx = -2;
      const by = -bodyH - 13 + bob;
      ctx.strokeStyle = '#a16207';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bx, -bodyH + 1);
      ctx.lineTo(bx, by + 6);
      ctx.stroke();
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#854d0e';
      ctx.beginPath();
      ctx.arc(bx, by, 7.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#713f12';
      ctx.font = 'bold 8px sans-serif';
      ctx.fillText('$', bx - 2.6, by + 3);
      break;
    }
    case 'briefcase_tie':
    case 'podium_tie': {
      ctx.fillStyle = accessory === 'podium_tie' ? '#dc2626' : '#ef4444';
      ctx.beginPath();
      ctx.moveTo(bodyLen * 0.42, 4);
      ctx.lineTo(bodyLen * 0.34, 11);
      ctx.lineTo(bodyLen * 0.42, 13.5);
      ctx.lineTo(bodyLen * 0.49, 10.5);
      ctx.closePath();
      ctx.fill();
      if (accessory === 'briefcase_tie') {
        ctx.fillStyle = '#78350f';
        ctx.fillRect(-2, bodyH + 1, 9, 6.5);
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(-2, bodyH + 1, 9, 6.5);
      } else {
        // Miniature diplomat podium
        ctx.fillStyle = '#92400e';
        ctx.fillRect(2, bodyH - 1, 10, 8);
        ctx.strokeStyle = '#fbbf24';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(2, bodyH - 1, 10, 8);
      }
      break;
    }
    case 'red_star_cap': {
      ctx.fillStyle = '#991b1b';
      ctx.beginPath();
      ctx.arc(bodyLen * 0.4, -bodyH + 1, 7, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = '#facc15';
      ctx.beginPath();
      ctx.arc(bodyLen * 0.45, -bodyH - 2, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'stamp_stack': {
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 0.8;
      ctx.fillRect(-7, -bodyH - 7, 11, 5);
      ctx.strokeRect(-7, -bodyH - 7, 11, 5);
      ctx.fillStyle = '#ef4444';
      ctx.fillRect(-4, -bodyH - 10, 5, 3);
      break;
    }
    case 'monocle_tophat': {
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(bodyLen * 0.25, -bodyH - 11, 10, 10);
      ctx.fillRect(bodyLen * 0.16, -bodyH - 2, 14, 2.5);
      ctx.fillStyle = '#fbbf24';
      ctx.fillRect(bodyLen * 0.25, -bodyH - 4, 10, 2);
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(bodyLen * 0.62, -bodyH * 0.26, 4.8, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'bottle_ring': {
      // Translucent white six-pack plastic rings wrapped around Plastic Carp's mid-body
      ctx.strokeStyle = 'rgba(241, 245, 249, 0.88)';
      ctx.lineWidth = 1.7;
      for (const [rx, ry] of [
        [-6, -3.2],
        [1.5, -3.2],
        [-6, 3.2],
        [1.5, 3.2],
      ]) {
        ctx.beginPath();
        ctx.ellipse(rx, ry, 3.4, 2.7, -0.2, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.65)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(-9, 0);
      ctx.lineTo(5, 0);
      ctx.stroke();
      break;
    }
    case 'micro_sparkles': {
      // Glowing neon mutagen nodules + floating multicolored microplastic confetti glints
      const confettiColors = ['#38bdf8', '#fde047', '#a3e635', '#f472b6'];
      for (let i = 0; i < 6; i++) {
        const angle = timeSec * 1.8 + i * 1.05;
        const gx = Math.cos(angle) * (bodyLen * 0.68);
        const gy = Math.sin(angle * 1.2) * (bodyH + 5);
        ctx.fillStyle = confettiColors[i % confettiColors.length];
        ctx.save();
        ctx.translate(gx, gy);
        ctx.rotate(angle);
        ctx.fillRect(-1.7, -1.7, 3.4, 3.4);
        ctx.restore();
      }
      // Subtle translucent polymer sheen bubble
      ctx.strokeStyle = 'rgba(163, 230, 53, 0.72)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(-4, -2, 3, 0, Math.PI * 2);
      ctx.arc(3, 2.5, 2.2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'helmet_radar': {
      ctx.fillStyle = '#365314';
      ctx.beginPath();
      ctx.arc(bodyLen * 0.42, -bodyH + 2, 7.8, Math.PI, 0);
      ctx.fill();
      ctx.strokeStyle = '#facc15';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(bodyLen * 0.35, -bodyH - 5);
      ctx.lineTo(bodyLen * 0.35, -bodyH - 12);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(bodyLen * 0.35, -bodyH - 12, 2.2, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'mecha_joints': {
      ctx.strokeStyle = '#06b6d4';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-2, -bodyH + 1);
      ctx.lineTo(-2, bodyH - 1);
      ctx.moveTo(-11, -bodyH + 3);
      ctx.lineTo(-11, bodyH - 3);
      ctx.stroke();
      ctx.fillStyle = `rgba(34, 211, 238, ${0.55 + Math.sin(timeSec * 12) * 0.35})`;
      ctx.beginPath();
      ctx.arc(-bodyLen * 0.9, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'neural_halo':
    case 'divine_halo': {
      ctx.strokeStyle = accessory === 'divine_halo' ? '#fef08a' : '#38bdf8';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(
        bodyLen * 0.32,
        -bodyH - 9 + Math.sin(timeSec * 3) * 1.5,
        11.5,
        3.5,
        0,
        0,
        Math.PI * 2
      );
      ctx.stroke();
      break;
    }
    case 'magnifying_glass': {
      ctx.strokeStyle = '#fbbf24';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.arc(bodyLen + 7, -2, 5.5, 0, Math.PI * 2);
      ctx.moveTo(bodyLen + 3, 2);
      ctx.lineTo(bodyLen - 2, 7);
      ctx.stroke();
      ctx.fillStyle = 'rgba(186, 230, 253, 0.35)';
      ctx.beginPath();
      ctx.arc(bodyLen + 7, -2, 4.8, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'hazard_fins': {
      // Strapped atomic warhead capsule along lower flank
      ctx.fillStyle = '#facc15';
      ctx.strokeStyle = '#18181b';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.ellipse(0, 4.5, 9.5, 4.2, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#18181b';
      ctx.beginPath();
      ctx.arc(2, 4.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'reactor_core': {
      // Dorsal pressurized nuclear reactor dome with pulsing green core
      const pulse = 0.6 + Math.sin(timeSec * 6 + carp.id) * 0.35;
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.1;
      ctx.fillRect(-7, -bodyH - 8.5, 13, 8);
      ctx.strokeRect(-7, -bodyH - 8.5, 13, 8);
      ctx.fillStyle = hexWithAlpha('#bef264', pulse);
      ctx.fillRect(-4.5, -bodyH - 6.8, 8, 4.6);
      break;
    }
    case 'lightning_arcs': {
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 1.4;
      const jitter = Math.sin(timeSec * 22 + carp.id) * 3;
      ctx.beginPath();
      ctx.moveTo(-12, -bodyH - 2);
      ctx.lineTo(-4, -bodyH - 8 + jitter);
      ctx.lineTo(4, -bodyH - 3 - jitter);
      ctx.lineTo(12, -bodyH - 9);
      ctx.stroke();
      break;
    }
    case 'thermometer_crest': {
      // Glass thermometer mounted along dorsal ridge with rising/falling red mercury column
      const mercuryFill = 4 + (0.5 + 0.5 * Math.sin(timeSec * 2.2 + carp.id)) * 7;
      ctx.fillStyle = '#e0f2fe';
      ctx.strokeStyle = '#0369a1';
      ctx.lineWidth = 1;
      ctx.fillRect(-10, -bodyH - 7, 16, 4.6);
      ctx.strokeRect(-10, -bodyH - 7, 16, 4.6);
      // Red bulb + mercury bar
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-10.5, -bodyH - 4.7, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(-9, -bodyH - 5.9, mercuryFill, 2.4);
      // Degree ticks
      ctx.strokeStyle = '#0c4a6e';
      ctx.lineWidth = 0.7;
      for (let tx = -5; tx <= 4; tx += 3) {
        ctx.beginPath();
        ctx.moveTo(tx, -bodyH - 7);
        ctx.lineTo(tx, -bodyH - 5.2);
        ctx.stroke();
      }
      break;
    }
    case 'ice_shards': {
      // Jagged faceted glacial ice spires bursting along the dorsal ridge
      const spires: Array<[number, number, number]> = [
        [-11, -bodyH + 1, 7],
        [-4, -bodyH, 11],
        [3, -bodyH + 1, 8.5],
        [9, -bodyH + 2, 5.5],
      ];
      for (const [sx, sy, sh] of spires) {
        ctx.fillStyle = 'rgba(186, 230, 253, 0.88)';
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 0.9;
        ctx.beginPath();
        ctx.moveTo(sx - 3, sy);
        ctx.lineTo(sx - 0.5, sy - sh);
        ctx.lineTo(sx + 3.2, sy);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'wave_mane': {
      // Curling oceanic wave crest with foamy white caps & spray droplets
      const surge = Math.sin(timeSec * 3.4) * 1.4;
      ctx.fillStyle = '#0284c7';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(-14, -bodyH + 1);
      ctx.quadraticCurveTo(-8, -bodyH - 10 + surge, -1, -bodyH - 8 + surge);
      ctx.quadraticCurveTo(5, -bodyH - 13 - surge, 11, -bodyH - 5);
      ctx.quadraticCurveTo(6, -bodyH - 1, 10, -bodyH + 2);
      ctx.lineTo(-14, -bodyH + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Spray droplets
      ctx.fillStyle = '#f0f9ff';
      ctx.beginPath();
      ctx.arc(13, -bodyH - 7 + surge, 1.5, 0, Math.PI * 2);
      ctx.arc(4, -bodyH - 13 - surge, 1.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'sand_crown': {
      // Sculpted desert dune ridge crown + swirling golden sand grains
      ctx.fillStyle = '#d97706';
      ctx.strokeStyle = '#fef3c7';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(-12, -bodyH + 2);
      ctx.lineTo(-7, -bodyH - 7.5);
      ctx.lineTo(-2, -bodyH - 2);
      ctx.lineTo(3, -bodyH - 9);
      ctx.lineTo(8, -bodyH - 2);
      ctx.lineTo(12, -bodyH + 2);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Drifting ochre sand motes
      ctx.fillStyle = '#fde68a';
      for (let i = 0; i < 4; i++) {
        const dx = -12 + ((i * 7 + timeSec * 14) % 24);
        const dy = -bodyH - 6 - Math.sin(timeSec * 3 + i) * 3;
        ctx.beginPath();
        ctx.arc(dx, dy, 1.15, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'cloud_gills': {
      // Layered puffy white cumulus clouds drifting along dorsal ridge & gills
      const puff = Math.sin(timeSec * 2.2) * 1.1;
      ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
      ctx.strokeStyle = 'rgba(147, 197, 253, 0.85)';
      ctx.lineWidth = 1;
      const puffs: Array<[number, number, number]> = [
        [-6, -bodyH - 4 + puff, 4.5],
        [0, -bodyH - 6 + puff, 5.5],
        [6, -bodyH - 4 + puff, 4.2],
        [4, 2, 3.2],
        [0, 3.5, 2.8],
      ];
      for (const [cx, cy, r] of puffs) {
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
      break;
    }
    case 'o2_tank': {
      // Pressurized scuba tank with valve hose & dial gauge
      ctx.fillStyle = '#38bdf8';
      ctx.strokeStyle = '#0e7490';
      ctx.lineWidth = 1.1;
      ctx.fillRect(-10, -bodyH - 7, 14, 6);
      ctx.strokeRect(-10, -bodyH - 7, 14, 6);
      // Brass strap & gauge
      ctx.fillStyle = '#facc15';
      ctx.fillRect(-6, -bodyH - 7, 2.2, 6);
      ctx.fillRect(0, -bodyH - 7, 2.2, 6);
      ctx.fillStyle = '#f8fafc';
      ctx.beginPath();
      ctx.arc(6, -bodyH - 8.5, 2.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'orbiting_moons': {
      for (let m = 0; m < 2; m++) {
        const a = timeSec * 2.4 + m * Math.PI;
        const mx = Math.cos(a) * 28;
        const my = Math.sin(a) * 16;
        ctx.fillStyle = m === 0 ? '#e0e7ff' : '#94a3b8';
        ctx.beginPath();
        ctx.arc(mx, my, 3.2, 0, Math.PI * 2);
        ctx.fill();
      }
      break;
    }
    case 'clock_gears': {
      ctx.save();
      ctx.translate(-3, -bodyH - 7);
      ctx.rotate(timeSec * 1.8);
      ctx.fillStyle = '#fef9c3';
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(0, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Clock hands
      ctx.strokeStyle = '#78350f';
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(0, -4.4);
      ctx.moveTo(0, 0);
      ctx.lineTo(3.5, 1.2);
      ctx.stroke();
      ctx.restore();
      // Secondary interlocking gear
      ctx.save();
      ctx.translate(6, -bodyH - 4);
      ctx.rotate(-timeSec * 3.1);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.arc(0, 0, 3.6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
      break;
    }
    case 'echo_clones': {
      // Subtle dimensional ring clasp (main split clones are drawn by CarpRenderer)
      ctx.strokeStyle = 'rgba(34, 211, 238, 0.85)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, -bodyH * 0.2, bodyLen * 0.55, bodyH * 0.95, 0.35, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'tentacle_fins': {
      ctx.strokeStyle = '#d946ef';
      ctx.lineWidth = 2.0;
      for (let t = 0; t < 3; t++) {
        const wave = Math.sin(timeSec * 5 + t * 1.4) * 4;
        ctx.beginPath();
        ctx.moveTo(-6 + t * 5, bodyH - 2);
        ctx.quadraticCurveTo(-8 + t * 5 + wave, bodyH + 9, -12 + t * 5 - wave, bodyH + 14);
        ctx.stroke();
      }
      break;
    }
    case 'headset_code':
    case 'debug_visor': {
      ctx.fillStyle =
        accessory === 'debug_visor' ? 'rgba(74, 222, 128, 0.85)' : 'rgba(56, 189, 248, 0.85)';
      ctx.fillRect(bodyLen * 0.48, -bodyH * 0.55, 8.5, 5);
      ctx.fillStyle = '#4ade80';
      ctx.font = 'bold 6px monospace';
      ctx.fillText(accessory === 'debug_visor' ? 'BUG' : '</>', -11, 2);
      break;
    }
    case 'wireframe_patch': {
      // Cyan 3D wireframe mesh grid patch on flank + detached magenta/cyan glitch blocks
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 0.95;
      ctx.strokeRect(-11, -5, 13, 10);
      for (let gx = -7; gx <= 0; gx += 4) {
        ctx.beginPath();
        ctx.moveTo(gx, -5);
        ctx.lineTo(gx, 5);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(-11, 0);
      ctx.lineTo(2, 0);
      ctx.stroke();
      // Floating glitch pixel blocks
      const shift = Math.sin(timeSec * 12) * 1.5;
      ctx.fillStyle = '#ec4899';
      ctx.fillRect(-16 + shift, -bodyH - 5, 5, 2.5);
      ctx.fillStyle = '#22d3ee';
      ctx.fillRect(4 - shift, bodyH + 3, 5.5, 2.5);
      break;
    }
    case 'fps_wing': {
      // Dual-fan green GPU cooler module on dorsal ridge + glowing translucent speed wings
      const wingFlap = Math.sin(timeSec * 8) * 2.2;
      ctx.fillStyle = 'rgba(74, 222, 128, 0.65)';
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(-4, -bodyH - 3);
      ctx.lineTo(-18, -bodyH - 13 + wingFlap);
      ctx.lineTo(-11, -bodyH - 4);
      ctx.lineTo(-16, -bodyH - 7 + wingFlap * 0.6);
      ctx.lineTo(-2, -bodyH - 1);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      // Dual-fan GPU shroud
      ctx.fillStyle = '#1e293b';
      ctx.strokeStyle = '#94a3b8';
      ctx.fillRect(-6, -bodyH - 6.5, 13, 5.5);
      ctx.strokeRect(-6, -bodyH - 6.5, 13, 5.5);
      ctx.fillStyle = '#4ade80';
      ctx.beginPath();
      ctx.arc(-2.5, -bodyH - 3.8, 1.9, 0, Math.PI * 2);
      ctx.arc(3.5, -bodyH - 3.8, 1.9, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'copyright_mark': {
      // Clean metallic circular © seal badge on mid-flank
      ctx.fillStyle = '#f8fafc';
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(-2, 0, 6.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 9px sans-serif';
      ctx.fillText('©', -5.4, 3.2);
      break;
    }
    case 'primordial_glow': {
      // Lush glowing golden-emerald primordial grass crest crowning Original Carp (#50)
      const sway = Math.sin(timeSec * 3.2) * 1.4;
      ctx.fillStyle = '#22c55e';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 0.9;
      for (const [bx, bh] of [
        [-8, 7],
        [-3, 10],
        [2, 9],
        [7, 6.5],
      ]) {
        ctx.beginPath();
        ctx.moveTo(bx - 2, -bodyH + 1);
        ctx.quadraticCurveTo(bx + sway, -bodyH - bh, bx + 1.5, -bodyH - bh + 1);
        ctx.quadraticCurveTo(bx + 2.5, -bodyH - 2, bx + 2, -bodyH + 1);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
      }
      // Subtle primordial golden halo glint
      ctx.strokeStyle = hexWithAlpha(accent, 0.7);
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, 23 + Math.sin(timeSec * 2.5) * 1.8, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
  }
  ctx.restore();
}
