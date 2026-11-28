import { CarpAgent, TankBounds, WorldResourceNode } from '../types/game';
import { SPECIES_MAP } from '../data/species';
import { SpatialHash } from './SpatialHash';

export const TANK_WIDTH = 1400;
export const TANK_HEIGHT = 760;
export const WATER_TOP = 64;
export const SUBSTRATE_Y = 690;
export const TANK_MARGIN_X = 48;

export const DEFAULT_TANK_BOUNDS: TankBounds = {
  width: TANK_WIDTH,
  height: TANK_HEIGHT,
  waterTop: WATER_TOP,
  substrateY: SUBSTRATE_Y,
  marginX: TANK_MARGIN_X,
};

export function createTankBounds(width: number, height: number): TankBounds {
  return {
    width,
    height,
    waterTop: Math.round(height * 0.085),
    substrateY: Math.round(height * 0.905),
    marginX: Math.round(Math.max(48, width * 0.032)),
  };
}

export interface PhysicsContext {
  timeSec: number;
  gravityInstability: number;
  blackHoleNodes: WorldResourceNode[];
  carpHash: SpatialHash<CarpAgent>;
  bounds?: TankBounds;
}

/**
 * Updates carp steering, smooth turning, separation, currents, depth buoyancy,
 * gravitational lensing pulls, and glass wall containment within dynamic tank bounds.
 */
export function stepCarpPhysics(
  carp: CarpAgent,
  dt: number,
  ctx: PhysicsContext,
  neighborScratch: CarpAgent[]
): void {
  const spec = SPECIES_MAP[carp.speciesId];
  if (!spec) return;

  const bounds = ctx.bounds ?? DEFAULT_TANK_BOUNDS;
  const sizeRadius = 18 * spec.visual.sizeMultiplier;
  const maxSpeed =
    carp.state === 'pursuing'
      ? spec.swimSpeed * 1.38
      : carp.state === 'fleeing'
      ? spec.swimSpeed * 1.55
      : carp.state === 'resting' || carp.state === 'digesting'
      ? spec.swimSpeed * 0.42
      : spec.swimSpeed;

  const dx = carp.targetX - carp.x;
  const dy = carp.targetY - carp.y;
  const dist = Math.hypot(dx, dy);

  let desiredVx = 0;
  let desiredVy = 0;

  if (dist > 4) {
    const arriveScale = carp.state === 'pursuing' ? 1 : Math.min(1, dist / 65);
    desiredVx = (dx / dist) * maxSpeed * arriveScale;
    desiredVy = (dy / dist) * maxSpeed * arriveScale;
  }

  if (carp.state === 'idle' || carp.state === 'exploring' || carp.state === 'resting') {
    const prefY = bounds.waterTop + 30 + spec.preferredDepth * (bounds.substrateY - bounds.waterTop - 65);
    desiredVy += (prefY - carp.y) * 0.45;
  }

  const currentX = Math.sin(ctx.timeSec * 0.35 + carp.y * 0.008) * 9;
  const currentY = Math.cos(ctx.timeSec * 0.28 + carp.x * 0.006) * 4;
  desiredVx += currentX;
  desiredVy += currentY;

  const sepRadius = Math.max(36, sizeRadius * 2.1);
  ctx.carpHash.queryRadius(carp.x, carp.y, sepRadius, neighborScratch);
  let sepX = 0;
  let sepY = 0;
  for (let i = 0; i < neighborScratch.length; i++) {
    const other = neighborScratch[i];
    if (other.id === carp.id) continue;
    const ox = carp.x - other.x;
    const oy = carp.y - other.y;
    const dSq = ox * ox + oy * oy;
    if (dSq > 0.01 && dSq < sepRadius * sepRadius) {
      const d = Math.sqrt(dSq);
      const push = ((sepRadius - d) / sepRadius) * 46;
      sepX += (ox / d) * push;
      sepY += (oy / d) * push;
    }
  }
  desiredVx += sepX;
  desiredVy += sepY;

  if (ctx.blackHoleNodes.length > 0 && carp.speciesId !== 39 && carp.speciesId !== 38) {
    for (let i = 0; i < ctx.blackHoleNodes.length; i++) {
      const bh = ctx.blackHoleNodes[i];
      const bx = bh.x - carp.x;
      const by = bh.y - carp.y;
      const dSq = bx * bx + by * by;
      if (dSq > 1600 && dSq < 68000) {
        const d = Math.sqrt(dSq);
        const pull = (1 - d / 260) * 34;
        desiredVx += (bx / d) * pull * 0.45 - (by / d) * pull * 0.55;
        desiredVy += (by / d) * pull * 0.45 + (bx / d) * pull * 0.55;
      }
    }
  }

  const accel = carp.state === 'pursuing' ? 5.2 : 3.2;
  const blend = Math.min(1, accel * dt);
  carp.vx += (desiredVx - carp.vx) * blend;
  carp.vy += (desiredVy - carp.vy) * blend;

  const speed = Math.hypot(carp.vx, carp.vy);
  const hardCap = maxSpeed * 1.65;
  if (speed > hardCap && speed > 0) {
    carp.vx = (carp.vx / speed) * hardCap;
    carp.vy = (carp.vy / speed) * hardCap;
  }

  carp.x += carp.vx * dt;
  carp.y += carp.vy * dt;

  const minX = bounds.marginX + sizeRadius * 0.7;
  const maxX = bounds.width - bounds.marginX - sizeRadius * 0.7;
  const minY = bounds.waterTop + 18 + sizeRadius * 0.5;
  const maxY = bounds.substrateY - 12 - sizeRadius * 0.45;

  if (carp.x < minX) {
    carp.x = minX;
    carp.vx = Math.abs(carp.vx) * 0.65 + 12;
  } else if (carp.x > maxX) {
    carp.x = maxX;
    carp.vx = -Math.abs(carp.vx) * 0.65 - 12;
  }

  if (carp.y < minY) {
    carp.y = minY;
    carp.vy = Math.abs(carp.vy) * 0.5 + 8;
  } else if (carp.y > maxY) {
    carp.y = maxY;
    carp.vy = -Math.abs(carp.vy) * 0.5 - 8;
  }

  if (Math.abs(carp.vx) > 4.5) {
    carp.facing = carp.vx >= 0 ? 1 : -1;
  }
  const targetAngle = Math.max(
    -0.42,
    Math.min(0.42, (carp.vy / Math.max(30, Math.abs(carp.vx) + 25)) * carp.facing)
  );
  carp.angle += (targetAngle - carp.angle) * Math.min(1, 6 * dt);

  const swimEffort = Math.max(0.4, Math.min(2.6, speed / 45));
  carp.swimPhase += dt * (4.2 + swimEffort * 4.5);

  carp.mouthOpen = Math.max(0, carp.mouthOpen - dt * 2.8);
  carp.glowPulse = Math.max(0, carp.glowPulse - dt * 0.9);
  carp.hurtFlash = Math.max(0, carp.hurtFlash - dt * 2.5);
}
