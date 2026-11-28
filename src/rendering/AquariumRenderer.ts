import { SimulationEngine } from '../engine/SimulationEngine';
import { DEFAULT_TANK_BOUNDS } from '../engine/PhysicsSystem';
import { RESOURCE_MAP } from '../data/resources';
import { SPECIES_MAP } from '../data/species';
import { AQUARIUM_TIER_MAP, STORE_ITEM_MAP } from '../data/store';
import { AQUARIUM_ITEM_SPRITES } from '../data/aquariumAtlasManifest';
import { VIEWPORT_FRAME_SPRITES } from '../data/viewportUiManifest';
import {
  AquariumTierDefinition,
  InstalledEquipment,
  StoreItemDefinition,
  TankBounds,
  WorldResourceNode,
} from '../types/game';
import { aquariumAtlasManager } from './AquariumAtlasManager';
import { viewportUiAtlasManager } from './ViewportUiAtlasManager';
import { drawCarp } from './CarpRenderer';
import { ParticleSystem } from './ParticleSystem';

export interface CameraState {
  x: number;
  y: number;
  zoom: number;
  targetZoom: number;
  followCarpId: number | null;
}

export interface PlacementPreview {
  itemId: string;
  worldX: number;
  worldY: number;
  rotation?: 0 | 180;
}

/**
 * Layered 2.5D Aquarium Diorama Renderer.
 * Scales across all 12 Aquarium Expansion Tiers while keeping the iconic glass
 * enclosure visibly framing everything from starter gravel to overlapping realities.
 */
export class AquariumRenderer {
  public camera: CameraState = {
    x: DEFAULT_TANK_BOUNDS.width * 0.5,
    y: DEFAULT_TANK_BOUNDS.height * 0.5,
    zoom: 1.0,
    targetZoom: 1.0,
    followCarpId: null,
  };

  private pebbles: Array<{ nx: number; ny: number; rx: number; ry: number; shadeIdx: number }> = [];
  private bgRocks: Array<{ nx: number; nw: number; nh: number; shadeIdx: number }> = [];
  private stars: Array<{ nx: number; ny: number; r: number; phase: number }> = [];
  private lastTier: number = 1;
  private lastTierId: string = 'starter_tank';

  constructor() {
    let seed = 4242;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    for (let i = 0; i < 180; i++) {
      this.pebbles.push({
        nx: rand(),
        ny: rand(),
        rx: 4 + rand() * 8,
        ry: 2.5 + rand() * 4.5,
        shadeIdx: Math.floor(rand() * 3),
      });
    }

    for (let i = 0; i < 9; i++) {
      this.bgRocks.push({
        nx: 0.06 + i * 0.11 + rand() * 0.03,
        nw: 0.065 + rand() * 0.055,
        nh: 0.09 + rand() * 0.14,
        shadeIdx: i % 2,
      });
    }

    for (let i = 0; i < 110; i++) {
      this.stars.push({
        nx: rand(),
        ny: rand(),
        r: 0.8 + rand() * 1.9,
        phase: rand() * Math.PI * 2,
      });
    }

    // Begin decoding core environment, substrate, early resource, equipment, and viewport-UI atlases once
    aquariumAtlasManager.preloadCoreSheets();
    viewportUiAtlasManager.preloadCoreUiSheets();
  }

  private getFitCameraForTier(
    canvasW: number,
    canvasH: number,
    bounds: TankBounds,
    tierId: string
  ): { x: number; y: number; zoom: number } {
    const frameEntry = VIEWPORT_FRAME_SPRITES[tierId];
    const availW = Math.max(200, canvasW - 36);
    const availH = Math.max(200, canvasH - 138);

    if (frameEntry) {
      const layout = this.computeWorldContainerFrameLayout(bounds, frameEntry);
      const fitZoom = Math.min(availW / (layout.outerW + 24), availH / (layout.outerH + 20));
      return {
        x: layout.outerX + layout.outerW * 0.5,
        y: layout.outerY + layout.outerH * 0.5,
        zoom: Math.max(0.14, Math.min(1.25, fitZoom)),
      };
    }

    const fitZoom = Math.min(
      (canvasW - 44) / (bounds.width + 80),
      (canvasH - 128) / (bounds.height + 60)
    );
    return {
      x: bounds.width * 0.5,
      y: bounds.height * 0.5,
      zoom: Math.max(0.14, Math.min(1.25, fitZoom)),
    };
  }

  public resetCamera(
    canvasW: number,
    canvasH: number,
    bounds: TankBounds = DEFAULT_TANK_BOUNDS,
    tierId?: string
  ): void {
    const resolvedTierId = tierId ?? this.lastTierId;
    const fit = this.getFitCameraForTier(canvasW, canvasH, bounds, resolvedTierId);
    this.camera.x = fit.x;
    this.camera.y = fit.y;
    this.camera.targetZoom = fit.zoom;
    this.camera.zoom = fit.zoom;
    this.camera.followCarpId = null;
  }

  public screenToWorld(
    sx: number,
    sy: number,
    canvasW: number,
    canvasH: number
  ): { x: number; y: number } {
    return {
      x: (sx - canvasW * 0.5) / this.camera.zoom + this.camera.x,
      y: (sy - canvasH * 0.5) / this.camera.zoom + this.camera.y,
    };
  }

  public render(
    ctx: CanvasRenderingContext2D,
    canvasW: number,
    canvasH: number,
    engine: SimulationEngine,
    particles: ParticleSystem,
    timeSec: number,
    placementPreview: PlacementPreview | null = null
  ): void {
    const tier = engine.getCurrentTier();
    const bounds = engine.getTankBounds();
    const activeFrame = viewportUiAtlasManager.resolveFrameSprite(tier.id);
    const frameEntry = VIEWPORT_FRAME_SPRITES[tier.id];
    const containerLayout = frameEntry
      ? this.computeWorldContainerFrameLayout(bounds, frameEntry)
      : null;

    this.lastTierId = tier.id;

    // Smoothly auto-fit camera when upgrading to a larger aquarium tier
    if (tier.tier !== this.lastTier) {
      this.lastTier = tier.tier;
      const fit = this.getFitCameraForTier(canvasW, canvasH, bounds, tier.id);
      this.camera.targetZoom = Math.min(1.2, fit.zoom);
      this.camera.x = fit.x;
      this.camera.y = fit.y;
      this.camera.followCarpId = null;
    }

    this.camera.zoom += (this.camera.targetZoom - this.camera.zoom) * 0.14;
    if (this.camera.followCarpId !== null) {
      const target = engine.carps.find((c) => c.id === this.camera.followCarpId);
      if (target) {
        this.camera.x += (target.x - this.camera.x) * 0.08;
        this.camera.y += (target.y - this.camera.y) * 0.08;
      } else {
        this.camera.followCarpId = null;
      }
    }

    const minCamX = containerLayout
      ? containerLayout.outerX + Math.min(240, containerLayout.outerW * 0.12)
      : Math.min(260, bounds.width * 0.14);
    const maxCamX = containerLayout
      ? containerLayout.outerX + containerLayout.outerW - Math.min(240, containerLayout.outerW * 0.12)
      : bounds.width - Math.min(260, bounds.width * 0.14);
    const minCamY = containerLayout
      ? containerLayout.outerY + Math.min(180, containerLayout.outerH * 0.12)
      : Math.min(200, bounds.height * 0.18);
    const maxCamY = containerLayout
      ? containerLayout.outerY + containerLayout.outerH - Math.min(180, containerLayout.outerH * 0.12)
      : bounds.height - Math.min(200, bounds.height * 0.18);
    this.camera.x = Math.max(minCamX, Math.min(maxCamX, this.camera.x));
    this.camera.y = Math.max(minCamY, Math.min(maxCamY, this.camera.y));

    // Outer room / facility / cosmic studio backdrop
    const roomGrad = ctx.createLinearGradient(0, 0, 0, canvasH);
    if (tier.visualTheme === 'outdoor_pond' || tier.visualTheme === 'national_reserve') {
      roomGrad.addColorStop(0, '#0a1f24');
      roomGrad.addColorStop(1, '#051114');
    } else if (tier.tier >= 10) {
      roomGrad.addColorStop(0, '#070918');
      roomGrad.addColorStop(1, '#03040a');
    } else {
      roomGrad.addColorStop(0, '#07141c');
      roomGrad.addColorStop(1, '#040b10');
    }
    ctx.fillStyle = roomGrad;
    ctx.fillRect(0, 0, canvasW, canvasH);

    ctx.save();
    ctx.translate(canvasW * 0.5, canvasH * 0.5);
    ctx.scale(this.camera.zoom, this.camera.zoom);
    ctx.translate(-this.camera.x, -this.camera.y);

    // Tier-specific external stand (procedural fallback when illustrated container frame is unloaded)
    if (!activeFrame) {
      this.drawTierExternalStand(ctx, tier, bounds);
    } else if (containerLayout) {
      // Grounding studio shadow directly under the illustrated aquarium container base
      ctx.save();
      ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
      ctx.beginPath();
      ctx.ellipse(
        containerLayout.outerX + containerLayout.outerW * 0.5,
        containerLayout.outerY + containerLayout.outerH + 4,
        containerLayout.outerW * 0.46,
        Math.max(16, containerLayout.dB * 0.24),
        0,
        0,
        Math.PI * 2
      );
      ctx.fill();
      ctx.restore();
    }

    // Clip everything inside the glass aquarium interior
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(22, 18, bounds.width - 44, bounds.height - 32, 12);
    ctx.clip();

    // 1. WATER BACKDROP
    this.drawWaterBackdrop(ctx, engine, tier, bounds, timeSec);

    // 2. TIER-SPECIFIC SCENERY & ERA PARALLAX BACKGROUND
    const quality = engine.settings.graphicsQuality;
    this.drawTierInteriorBackdrop(ctx, tier, bounds, timeSec);
    this.drawParallaxEnvironment(ctx, engine, bounds, timeSec, quality === 'high');

    // 3. CUSTOMIZABLE LIGHT RAYS / CAUSTICS
    if (quality !== 'performance') {
      this.drawLightRays(ctx, engine, bounds, timeSec);
    }

    // 4. WATER SURFACE WAVE
    this.drawWaterSurface(ctx, engine, bounds, timeSec);

    // 5. SUBSTRATE BED & PEBBLES (uses active substrate palette!)
    this.drawSubstrate(ctx, engine, bounds);

    // 6. INSTALLED EQUIPMENT & DECORATIONS (behind carps so carps swim in front cleanly)
    for (let i = 0; i < engine.installedEquipment.length; i++) {
      this.drawInstalledEquipment(ctx, engine.installedEquipment[i], bounds, timeSec);
    }

    // 7. REPRESENTATIVE SCHOOLING SILHOUETTES FOR AGGREGATED LARGE POPULATIONS
    this.drawAggregatedSchools(ctx, engine, bounds, timeSec);

    // 8. PHYSICAL RESOURCE NODES
    const viewHalfW = (canvasW * 0.5) / this.camera.zoom + 140;
    const viewHalfH = (canvasH * 0.5) / this.camera.zoom + 140;
    for (let i = 0; i < engine.nodes.length; i++) {
      const node = engine.nodes[i];
      if (
        Math.abs(node.x - this.camera.x) > viewHalfW ||
        Math.abs(node.y - this.camera.y) > viewHalfH
      ) {
        continue;
      }
      this.drawResourceNode(ctx, node, timeSec);
    }

    // 9. AUTONOMOUS INDIVIDUAL CARPS
    const lodLow = this.camera.zoom < 0.45 && engine.carps.length > 50;
    for (let i = 0; i < engine.carps.length; i++) {
      const carp = engine.carps[i];
      if (
        Math.abs(carp.x - this.camera.x) > viewHalfW ||
        Math.abs(carp.y - this.camera.y) > viewHalfH
      ) {
        continue;
      }
      drawCarp(ctx, carp, {
        selected: engine.selectedCarpId === carp.id,
        lodLow,
        timeSec,
      });
    }

    // 10. PARTICLES
    particles.render(ctx);

    // 11. LIGHTING TINT & DAY/NIGHT SHADE OVERLAY
    this.drawLightingAtmosphere(ctx, engine, bounds, timeSec);

    // 12. ERA VI REALITY OVERLAYS
    this.drawRealityOverlays(ctx, engine, bounds, timeSec);

    // 13. PLACEMENT PREVIEW OVERLAY (when player is placing store equipment in tank)
    if (placementPreview) {
      this.drawPlacementPreview(ctx, engine, placementPreview, bounds, timeSec);
    }

    // 14. ANIMATED EXPANSION WAVE (when tank just upgraded!)
    if (engine.expansionBannerTier !== null && engine.expansionBannerTimer > 0) {
      this.drawExpansionWave(ctx, engine, bounds);
    }

    ctx.restore(); // end interior clip

    // 15. GLASS SHEEN & FALLBACK BEZEL
    this.drawGlassEnclosure(ctx, engine, tier, bounds, Boolean(activeFrame));

    // 16. WORLD-SPACE AQUARIUM CONTAINER FRAME (scales & pans directly with the aquarium)
    if (activeFrame) {
      this.drawWorldAquariumContainerFrame(ctx, bounds, activeFrame.image, activeFrame.entry);
    }

    ctx.restore(); // end world camera transform
  }

  private drawTierExternalStand(
    ctx: CanvasRenderingContext2D,
    tier: AquariumTierDefinition,
    bounds: TankBounds
  ): void {
    ctx.save();
    // Base drop shadow
    ctx.fillStyle = 'rgba(0, 0, 0, 0.48)';
    ctx.fillRect(10, bounds.height - 2, bounds.width - 20, 26);

    if (tier.visualTheme === 'starter_table') {
      // Cozy wooden tabletop & legs under Starter Fish Tank
      const woodGrad = ctx.createLinearGradient(0, bounds.height - 4, 0, bounds.height + 56);
      woodGrad.addColorStop(0, '#6b4423');
      woodGrad.addColorStop(1, '#3f2612');
      ctx.fillStyle = woodGrad;
      ctx.fillRect(-60, bounds.height - 4, bounds.width + 120, 38);
      ctx.fillStyle = '#4a2d15';
      ctx.fillRect(36, bounds.height + 34, 34, 95);
      ctx.fillRect(bounds.width - 70, bounds.height + 34, 34, 95);
    } else if (tier.visualTheme === 'family_home' || tier.visualTheme === 'deluxe_panoramic') {
      // Polished aquarium cabinet stand
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-10, bounds.height - 4, bounds.width + 20, 68);
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 2;
      ctx.strokeRect(-10, bounds.height - 4, bounds.width + 20, 68);
      // Cabinet doors
      const doors = tier.visualTheme === 'deluxe_panoramic' ? 4 : 3;
      const dw = (bounds.width - 40) / doors;
      for (let d = 0; d < doors; d++) {
        ctx.strokeRect(20 + d * dw + 6, bounds.height + 6, dw - 12, 48);
      }
    } else if (tier.visualTheme === 'giant_room' || tier.visualTheme === 'commercial_farm') {
      // Steel exhibition girder base & support pillars
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-24, bounds.height - 4, bounds.width + 48, 52);
      ctx.fillStyle = '#475569';
      for (let x = 40; x < bounds.width; x += 260) {
        ctx.fillRect(x, bounds.height + 4, 24, 42);
      }
    } else if (tier.visualTheme === 'multiversal') {
      // Overlapping translucent alternate-timeline tank outlines around the main glass!
      ctx.strokeStyle = 'rgba(192, 132, 252, 0.28)';
      ctx.lineWidth = 5;
      ctx.strokeRect(-18, -12, bounds.width + 12, bounds.height + 8);
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
      ctx.strokeRect(26, 20, bounds.width + 10, bounds.height + 6);
    }
    ctx.restore();
  }

  private drawWaterBackdrop(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    tier: AquariumTierDefinition,
    bounds: TankBounds,
    timeSec: number
  ): void {
    const algae = Math.min(1, (engine.resources.algae?.amount ?? 0) / (90 * tier.resourceCapacityMultiplier));
    const sediment = Math.min(1, (engine.resources.suspended_sediment?.amount ?? 0) / (90 * tier.resourceCapacityMultiplier));
    const rad = Math.min(1, (engine.resources.radioactive_waste?.amount ?? 0) / (80 * tier.resourceCapacityMultiplier));
    const cosmic = Math.max(
      engine.era >= 5 ? (engine.era === 6 ? 0.72 : 0.45) : 0,
      tier.tier >= 10 ? 0.65 : tier.tier === 9 ? 0.35 : 0
    );

    const topR = Math.round(24 + algae * 22 + sediment * 42 + cosmic * 10);
    const topG = Math.round(118 + algae * 34 - sediment * 18 + rad * 35 - cosmic * 62);
    const topB = Math.round(148 - algae * 48 - sediment * 55 - cosmic * 36);

    const botR = Math.round(9 + sediment * 32 + cosmic * 8);
    const botG = Math.round(48 + algae * 22 - sediment * 12 + rad * 24 - cosmic * 28);
    const botB = Math.round(74 - algae * 25 - sediment * 34 + cosmic * 12);

    const grad = ctx.createLinearGradient(0, bounds.waterTop, 0, bounds.height);
    grad.addColorStop(0, `rgb(${clampByte(topR)}, ${clampByte(topG)}, ${clampByte(topB)})`);
    grad.addColorStop(1, `rgb(${clampByte(botR)}, ${clampByte(botG)}, ${clampByte(botB)})`);

    ctx.fillStyle = tier.visualTheme === 'outdoor_pond' ? '#132a36' : '#0c1d27';
    ctx.fillRect(0, 0, bounds.width, bounds.waterTop + 6);

    ctx.fillStyle = grad;
    ctx.fillRect(0, bounds.waterTop, bounds.width, bounds.height - bounds.waterTop);

    // Illustrated interior-cropped backdrop from viewport_backdrops.png behind live fish & equipment.
    // Uses `interiorRect` so painted backdrop borders never double-frame with the stationary tier frame.
    const backdropSprite = viewportUiAtlasManager.resolveBackdropForTier(tier.id);
    if (backdropSprite) {
      const src = backdropSprite.entry.interiorRect;
      const destX = 18;
      const destY = Math.max(14, bounds.waterTop - 16);
      const destW = bounds.width - 36;
      const destH = bounds.height - destY - 12;
      // Cover-fit interior backdrop cleanly without distortion
      const srcAspect = src.w / src.h;
      const dstAspect = destW / Math.max(1, destH);
      let sx = src.x;
      let sy = src.y;
      let sw = src.w;
      let sh = src.h;
      if (dstAspect > srcAspect) {
        const nextH = src.w / dstAspect;
        sy = src.y + (src.h - nextH) * 0.5;
        sh = nextH;
      } else {
        const nextW = src.h * dstAspect;
        sx = src.x + (src.w - nextW) * 0.5;
        sw = nextW;
      }
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.drawImage(backdropSprite.image, sx, sy, sw, sh, destX, destY, destW, destH);
      // Subtle dynamic water-chemistry color glaze so algae/sediment/cosmic shifts stay legible
      ctx.globalAlpha = 0.28 + algae * 0.14 + sediment * 0.16;
      ctx.fillStyle = grad;
      ctx.fillRect(destX, destY, destW, destH);
      ctx.restore();
    }

    // Stars & nebula inside glass for cosmic eras OR cosmic aquarium tiers (9-12)
    if (cosmic > 0.05) {
      ctx.save();
      const innerW = bounds.width - bounds.marginX * 2;
      const innerH = bounds.substrateY - bounds.waterTop - 40;
      for (const s of this.stars) {
        const sx = bounds.marginX + s.nx * innerW;
        const sy = bounds.waterTop + s.ny * innerH;
        const alpha = (0.35 + Math.sin(timeSec * 2.2 + s.phase) * 0.3) * cosmic;
        ctx.fillStyle = `rgba(241, 245, 249, ${alpha})`;
        ctx.beginPath();
        ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
        ctx.fill();
      }
      const neb = ctx.createRadialGradient(
        bounds.width * 0.62,
        bounds.height * 0.38,
        30,
        bounds.width * 0.62,
        bounds.height * 0.38,
        bounds.width * 0.32
      );
      neb.addColorStop(0, `rgba(168, 85, 247, ${0.24 * cosmic})`);
      neb.addColorStop(0.5, `rgba(56, 189, 248, ${0.13 * cosmic})`);
      neb.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = neb;
      ctx.fillRect(0, bounds.waterTop, bounds.width, bounds.substrateY - bounds.waterTop);
      ctx.restore();
    }

    const halluc = Math.min(1, (engine.resources.hallucinations?.amount ?? 0) / 70);
    if (halluc > 0.08) {
      const psyGrad = ctx.createLinearGradient(0, bounds.waterTop, bounds.width, bounds.substrateY);
      const hue = (timeSec * 28) % 360;
      psyGrad.addColorStop(0, `hsla(${hue}, 80%, 60%, ${halluc * 0.14})`);
      psyGrad.addColorStop(1, `hsla(${(hue + 110) % 360}, 80%, 55%, ${halluc * 0.12})`);
      ctx.fillStyle = psyGrad;
      ctx.fillRect(0, bounds.waterTop, bounds.width, bounds.substrateY - bounds.waterTop);
    }
  }

  private drawTierInteriorBackdrop(
    ctx: CanvasRenderingContext2D,
    tier: AquariumTierDefinition,
    bounds: TankBounds,
    timeSec: number
  ): void {
    ctx.save();
    switch (tier.visualTheme) {
      case 'outdoor_pond': {
        // Sloped earthen pond banks & reeds on left/right edges
        ctx.fillStyle = 'rgba(46, 76, 48, 0.42)';
        ctx.beginPath();
        ctx.moveTo(0, bounds.waterTop);
        ctx.quadraticCurveTo(180, bounds.substrateY * 0.55, 290, bounds.substrateY);
        ctx.lineTo(0, bounds.substrateY);
        ctx.closePath();
        ctx.fill();
        ctx.beginPath();
        ctx.moveTo(bounds.width, bounds.waterTop);
        ctx.quadraticCurveTo(bounds.width - 180, bounds.substrateY * 0.55, bounds.width - 290, bounds.substrateY);
        ctx.lineTo(bounds.width, bounds.substrateY);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'commercial_farm': {
        // Interconnected aquaculture bay pillars & overhead catwalk rail
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 4;
        for (let b = 1; b <= 3; b++) {
          const bx = (bounds.width * b) / 4;
          ctx.beginPath();
          ctx.moveTo(bx, bounds.waterTop);
          ctx.lineTo(bx, bounds.substrateY);
          ctx.stroke();
        }
        ctx.fillStyle = 'rgba(30, 41, 59, 0.45)';
        ctx.fillRect(30, bounds.waterTop - 16, bounds.width - 60, 14);
        break;
      }
      case 'national_reserve': {
        // Miniature underwater canyon cliffs & distant pine ridge silhouette
        ctx.fillStyle = 'rgba(15, 52, 66, 0.55)';
        ctx.beginPath();
        ctx.moveTo(20, bounds.substrateY);
        ctx.lineTo(220, bounds.substrateY - 260);
        ctx.lineTo(520, bounds.substrateY - 190);
        ctx.lineTo(780, bounds.substrateY - 310);
        ctx.lineTo(1160, bounds.substrateY - 140);
        ctx.lineTo(bounds.width - 20, bounds.substrateY - 240);
        ctx.lineTo(bounds.width - 20, bounds.substrateY);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'continental': {
        // Distant continental landmass silhouette & port lights
        ctx.fillStyle = 'rgba(19, 44, 62, 0.55)';
        ctx.beginPath();
        ctx.moveTo(40, bounds.substrateY);
        ctx.quadraticCurveTo(bounds.width * 0.35, bounds.substrateY - 340, bounds.width * 0.65, bounds.substrateY - 210);
        ctx.quadraticCurveTo(bounds.width * 0.85, bounds.substrateY - 290, bounds.width - 40, bounds.substrateY);
        ctx.closePath();
        ctx.fill();
        break;
      }
      case 'planetary': {
        // Entire planet suspended gently in the center of the glass aquarium!
        const cx = bounds.width * 0.5;
        const cy = bounds.height * 0.48;
        const r = Math.min(bounds.width, bounds.height) * 0.28;
        const pGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, r * 0.1, cx, cy, r);
        pGrad.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
        pGrad.addColorStop(0.7, 'rgba(29, 78, 216, 0.28)');
        pGrad.addColorStop(1, 'rgba(15, 23, 42, 0.08)');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, r, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(125, 211, 252, 0.25)';
        ctx.lineWidth = 3;
        ctx.stroke();
        break;
      }
      case 'solar_system': {
        // Cheerful miniature sun + concentric planetary orbits inside the glass tank
        const cx = bounds.width * 0.5;
        const cy = bounds.height * 0.46;
        const sunGrad = ctx.createRadialGradient(cx, cy, 12, cx, cy, 110);
        sunGrad.addColorStop(0, 'rgba(254, 240, 138, 0.65)');
        sunGrad.addColorStop(0.5, 'rgba(251, 146, 60, 0.28)');
        sunGrad.addColorStop(1, 'rgba(251, 146, 60, 0)');
        ctx.fillStyle = sunGrad;
        ctx.beginPath();
        ctx.arc(cx, cy, 110, 0, Math.PI * 2);
        ctx.fill();

        const orbits = [
          { rx: 280, ry: 90, speed: 0.45, color: '#fbbf24', size: 10 },
          { rx: 520, ry: 165, speed: 0.28, color: '#38bdf8', size: 15 },
          { rx: 820, ry: 250, speed: 0.16, color: '#f97316', size: 22 },
          { rx: 1180, ry: 340, speed: 0.1, color: '#a78bfa', size: 18 },
        ];
        for (const o of orbits) {
          ctx.strokeStyle = 'rgba(148, 163, 184, 0.15)';
          ctx.lineWidth = 1.5;
          ctx.beginPath();
          ctx.ellipse(cx, cy, o.rx, o.ry, -0.05, 0, Math.PI * 2);
          ctx.stroke();
          const a = timeSec * o.speed;
          ctx.fillStyle = o.color;
          ctx.globalAlpha = 0.65;
          ctx.beginPath();
          ctx.arc(cx + Math.cos(a) * o.rx, cy + Math.sin(a) * o.ry, o.size, 0, Math.PI * 2);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
        break;
      }
      case 'galactic':
      case 'multiversal': {
        // Luminous spiral galaxy core inside the tank
        const cx = bounds.width * 0.5;
        const cy = bounds.height * 0.47;
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(timeSec * 0.04);
        for (let arm = 0; arm < 3; arm++) {
          ctx.rotate((Math.PI * 2) / 3);
          ctx.strokeStyle = tier.visualTheme === 'multiversal'
            ? 'rgba(232, 121, 249, 0.2)'
            : 'rgba(125, 211, 252, 0.18)';
          ctx.lineWidth = 24;
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(220, -140, 620, 120, 1100, -240);
          ctx.stroke();
        }
        ctx.restore();
        break;
      }
      default:
        break;
    }
    ctx.restore();
  }

  private drawParallaxEnvironment(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    bounds: TankBounds,
    timeSec: number,
    highDetail: boolean
  ): void {
    const parallaxX = (this.camera.x - bounds.width * 0.5) * 0.1;
    ctx.save();
    ctx.translate(parallaxX, 0);

    const hideRocks = (engine.resources.infringing_content?.amount ?? 0) > 25;
    if (!hideRocks) {
      const darkRock = aquariumAtlasManager.resolveEnvSprite('dark_parallax_rock_mound');
      const mossyBoulder = aquariumAtlasManager.resolveEnvSprite('mossy_backdrop_boulder');

      for (let i = 0; i < this.bgRocks.length; i++) {
        const r = this.bgRocks[i];
        const rx = bounds.marginX + r.nx * (bounds.width - bounds.marginX * 2);
        const rw = r.nw * bounds.width;
        const rh = r.nh * bounds.height;
        const sprite = r.shadeIdx === 0 ? darkRock : mossyBoulder;

        if (sprite) {
          const { x, y, w, h } = sprite.entry.rect;
          const aspect = w / h;
          const targetH = Math.max(76, Math.min(220, rh * 1.35));
          const targetW = targetH * aspect;
          ctx.save();
          ctx.globalAlpha = r.shadeIdx === 0 ? 0.56 : 0.48;
          if (i % 3 === 1) {
            ctx.translate(rx, bounds.substrateY + 14);
            ctx.scale(-1, 1);
            ctx.drawImage(sprite.image, x, y, w, h, -targetW * 0.5, -targetH, targetW, targetH);
          } else {
            ctx.drawImage(
              sprite.image,
              x,
              y,
              w,
              h,
              rx - targetW * 0.5,
              bounds.substrateY + 14 - targetH,
              targetW,
              targetH
            );
          }
          ctx.restore();
        } else {
          ctx.fillStyle = r.shadeIdx === 0 ? '#183745' : '#122c38';
          ctx.beginPath();
          ctx.moveTo(rx - rw * 0.5, bounds.substrateY + 12);
          ctx.quadraticCurveTo(
            rx - rw * 0.2,
            bounds.substrateY - rh,
            rx + rw * 0.15,
            bounds.substrateY - rh * 0.82
          );
          ctx.quadraticCurveTo(
            rx + rw * 0.45,
            bounds.substrateY - rh * 0.45,
            rx + rw * 0.55,
            bounds.substrateY + 12
          );
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Era II-IV Underwater City Skyline
    const buildings = engine.resources.buildings?.amount ?? 0;
    const monopolies = engine.resources.monopolies?.amount ?? 0;
    const pollution = engine.resources.industrial_pollution?.amount ?? 0;
    const skylineLevel = Math.min(1, (buildings + monopolies * 2 + pollution) / 45);
    if (skylineLevel > 0.08) {
      const skylineSprite = aquariumAtlasManager.resolveEnvSprite('underwater_city_skyline');
      ctx.save();
      ctx.globalAlpha = 0.28 + skylineLevel * 0.42;
      if (skylineSprite) {
        const { x, y, w, h } = skylineSprite.entry.rect;
        const aspect = w / h;
        const drawH = Math.min(bounds.height * 0.42, 130 + skylineLevel * 120);
        const drawW = drawH * aspect;
        const innerStart = bounds.marginX + 20;
        const innerEnd = bounds.width - bounds.marginX - 20;
        const step = drawW * 0.88;
        let idx = 0;
        for (let sx = innerStart; sx < innerEnd; sx += step) {
          ctx.save();
          if (idx % 2 === 1) {
            ctx.translate(sx + drawW * 0.5, bounds.substrateY + 10);
            ctx.scale(-1, 1);
            ctx.drawImage(skylineSprite.image, x, y, w, h, -drawW * 0.5, -drawH, drawW, drawH);
          } else {
            ctx.drawImage(skylineSprite.image, x, y, w, h, sx, bounds.substrateY + 10 - drawH, drawW, drawH);
          }
          ctx.restore();
          idx++;
        }
      } else {
        const bCount = Math.min(18, Math.ceil(skylineLevel * 18));
        const spacing = (bounds.width - 220) / Math.max(1, bCount);
        for (let i = 0; i < bCount; i++) {
          const bx = 110 + i * spacing;
          const bw = 38 + (i % 3) * 14;
          const bh = 55 + ((i * 37) % 125) * (0.6 + skylineLevel * 0.6);
          ctx.fillStyle = i % 4 === 0 && monopolies > 5 ? '#1e3a5f' : '#1b2e3c';
          ctx.fillRect(bx, bounds.substrateY - bh, bw, bh);

          ctx.fillStyle = 'rgba(253, 224, 71, 0.55)';
          for (let wy = bounds.substrateY - bh + 10; wy < bounds.substrateY - 12; wy += 14) {
            for (let wx = bx + 6; wx < bx + bw - 8; wx += 10) {
              if ((Math.floor(wx) + Math.floor(wy)) % 3 !== 0) {
                ctx.fillRect(wx, wy, 5, 6);
              }
            }
          }
        }
      }
      ctx.restore();
    }

    // Era IV Searchlights (sweep beam + grounded searchlight_fixture sprite)
    if (engine.era >= 4 && highDetail) {
      const fixtureSprite = aquariumAtlasManager.resolveEnvSprite('searchlight_fixture');
      for (let s = 0; s < 2; s++) {
        const sx = s === 0 ? bounds.width * 0.24 : bounds.width * 0.76;
        const sweep = Math.sin(timeSec * 0.7 + s * 2.1) * 0.45;
        ctx.save();
        ctx.translate(sx, bounds.substrateY - 8);
        ctx.rotate(sweep);
        const beam = ctx.createLinearGradient(0, 0, 0, -bounds.height * 0.65);
        beam.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
        beam.addColorStop(1, 'rgba(56, 189, 248, 0)');
        ctx.fillStyle = beam;
        ctx.beginPath();
        ctx.moveTo(-10, 0);
        ctx.lineTo(-85, -bounds.height * 0.65);
        ctx.lineTo(85, -bounds.height * 0.65);
        ctx.lineTo(10, 0);
        ctx.closePath();
        ctx.fill();
        ctx.restore();

        if (fixtureSprite) {
          const { x, y, w, h } = fixtureSprite.entry.rect;
          const fh = 52;
          const fw = fh * (w / h);
          ctx.save();
          ctx.globalAlpha = 0.85;
          ctx.translate(sx, bounds.substrateY + 6);
          if (s === 1) ctx.scale(-1, 1);
          ctx.drawImage(fixtureSprite.image, x, y, w, h, -fw * 0.5, -fh, fw, fh);
          ctx.restore();
        }
      }
    }

    // Era V Glaciers (submerged_glacier_shelf sprite)
    const glaciers = engine.resources.glaciers?.amount ?? 0;
    if (glaciers > 3) {
      const glacierSprite = aquariumAtlasManager.resolveEnvSprite('submerged_glacier_shelf');
      const count = Math.min(7, Math.ceil(glaciers / 18));
      for (let g = 0; g < count; g++) {
        const gx =
          bounds.marginX +
          120 +
          (g * (bounds.width - 280)) / Math.max(1, count) +
          Math.sin(timeSec * 0.5 + g) * 14;
        const bob = Math.sin(timeSec * 1.1 + g * 1.7) * 3;
        if (glacierSprite) {
          const { x, y, w, h } = glacierSprite.entry.rect;
          const gw = 108 + (g % 2) * 28;
          const gh = gw * (h / w);
          ctx.save();
          ctx.globalAlpha = 0.78;
          ctx.translate(gx, bounds.waterTop - 4 + bob);
          if (g % 2 === 1) ctx.scale(-1, 1);
          ctx.drawImage(glacierSprite.image, x, y, w, h, -gw * 0.5, 0, gw, gh);
          ctx.restore();
        } else {
          ctx.fillStyle = 'rgba(224, 242, 254, 0.58)';
          ctx.beginPath();
          ctx.moveTo(gx - 42, bounds.waterTop + 2 + bob);
          ctx.lineTo(gx - 22, bounds.waterTop + 44 + bob);
          ctx.lineTo(gx + 16, bounds.waterTop + 54 + bob);
          ctx.lineTo(gx + 44, bounds.waterTop + 2 + bob);
          ctx.closePath();
          ctx.fill();
        }
      }
    }

    // Suspended Sediment drifting puffs (sediment_puff sprite) when turbidity is elevated
    const sedimentAmt = engine.resources.suspended_sediment?.amount ?? 0;
    if (sedimentAmt > 12 && highDetail) {
      const puffSprite = aquariumAtlasManager.resolveEnvSprite('sediment_puff');
      if (puffSprite) {
        const { x, y, w, h } = puffSprite.entry.rect;
        const puffCount = Math.min(7, Math.ceil(sedimentAmt / 18));
        const innerW = Math.max(120, bounds.width - bounds.marginX * 2);
        const alphaBase = Math.min(0.38, 0.1 + (sedimentAmt / 120) * 0.28);
        ctx.save();
        for (let p = 0; p < puffCount; p++) {
          const drift = ((timeSec * (10 + (p % 3) * 4) + p * 197) % innerW);
          const px = bounds.marginX + drift;
          const py = bounds.substrateY - 26 - ((p * 39) % Math.max(50, (bounds.substrateY - bounds.waterTop) * 0.42)) + Math.sin(timeSec * 0.9 + p) * 9;
          const pw = 66 + (p % 3) * 20;
          const ph = pw * (h / w);
          ctx.globalAlpha = alphaBase * (0.75 + 0.25 * Math.sin(timeSec * 0.7 + p));
          ctx.drawImage(puffSprite.image, x, y, w, h, px - pw * 0.5, py - ph * 0.5, pw, ph);
        }
        ctx.restore();
      }
    }

    ctx.restore();
  }

  private drawLightRays(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    bounds: TankBounds,
    timeSec: number
  ): void {
    ctx.save();
    const turbidity = Math.min(0.75, (engine.resources.suspended_sediment?.amount ?? 0) / 140);
    const cycleWave = engine.lighting.dayNightCycle
      ? 0.45 + 0.55 * Math.sin(engine.simTimeSec * 0.14)
      : 1.0;
    const baseAlpha = 0.085 * engine.lighting.brightness * cycleWave * (1 - turbidity * 0.7);
    const causticSprite = aquariumAtlasManager.resolveEnvSprite('soft_caustic_light_rays');

    if (causticSprite) {
      const { x, y, w, h } = causticSprite.entry.rect;
      const count = Math.min(6, Math.max(3, Math.round(bounds.width / 380)));
      const rayH = Math.max(180, (bounds.substrateY - bounds.waterTop) * 0.84);
      const rayW = rayH * (w / h);
      ctx.globalCompositeOperation = 'screen';
      for (let i = 0; i < count; i++) {
        const sway = Math.sin(timeSec * 0.42 + i * 1.35) * 32;
        const xTop = bounds.marginX + 60 + ((i + 0.35) * (bounds.width - bounds.marginX * 2 - 120)) / count + sway;
        ctx.globalAlpha = Math.max(0.02, Math.min(0.32, baseAlpha * 2.1 * (0.8 + 0.2 * Math.sin(timeSec * 0.6 + i))));
        ctx.drawImage(causticSprite.image, x, y, w, h, xTop - rayW * 0.5, bounds.waterTop - 4, rayW, rayH);
      }
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    }

    const rayColor = hexToRgba(engine.lighting.colorTint, Math.max(0.01, Math.min(0.18, baseAlpha * (causticSprite ? 0.55 : 1))));
    const rayCount = Math.min(10, Math.max(6, Math.round(bounds.width / 260)));

    for (let i = 0; i < rayCount; i++) {
      const sway = Math.sin(timeSec * 0.45 + i * 1.1) * 28;
      const xTop = bounds.marginX + 100 + (i * (bounds.width - 200)) / rayCount + sway;
      const grad = ctx.createLinearGradient(xTop, bounds.waterTop, xTop + 70, bounds.substrateY);
      grad.addColorStop(0, rayColor);
      grad.addColorStop(1, 'rgba(224, 247, 250, 0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(xTop - 32, bounds.waterTop);
      ctx.lineTo(xTop + 36, bounds.waterTop);
      ctx.lineTo(xTop + 135, bounds.substrateY);
      ctx.lineTo(xTop - 10, bounds.substrateY);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  private drawWaterSurface(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    bounds: TankBounds,
    timeSec: number
  ): void {
    const floodRise = Math.min(20, (engine.resources.excess_seawater?.amount ?? 0) * 0.22);
    const surfY = bounds.waterTop - floodRise;

    ctx.save();
    const rippleSprite = aquariumAtlasManager.resolveEnvSprite('water_surface_ripple_strip');
    if (rippleSprite) {
      const { x, y, w, h } = rippleSprite.entry.rect;
      const stripH = 26;
      const stripW = Math.max(140, stripH * (w / h));
      const scroll = (timeSec * 18) % stripW;
      ctx.globalAlpha = 0.55;
      for (let rx = 18 - scroll; rx < bounds.width - 16; rx += stripW - 8) {
        const bob = Math.sin(timeSec * 1.9 + rx * 0.015) * 1.8;
        ctx.drawImage(rippleSprite.image, x, y, w, h, rx, surfY - stripH * 0.45 + bob, stripW, stripH);
      }
      ctx.globalAlpha = 1;
    }

    ctx.beginPath();
    ctx.moveTo(20, surfY);
    for (let x = 20; x <= bounds.width - 20; x += 36) {
      const wy = surfY + Math.sin(x * 0.014 + timeSec * 2.1) * 3.5;
      ctx.lineTo(x, wy);
    }
    ctx.strokeStyle = 'rgba(186, 230, 253, 0.72)';
    ctx.lineWidth = 3;
    ctx.stroke();

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.24)';
    ctx.lineWidth = 8;
    ctx.stroke();
    ctx.restore();
  }

  private drawSubstrate(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    bounds: TankBounds
  ): void {
    const desert = Math.min(1, (engine.resources.deserts?.amount ?? 0) / 60);
    const sludge = Math.min(1, (engine.resources.organic_sludge?.amount ?? 0) / 80);
    const subDef = STORE_ITEM_MAP[engine.activeSubstrateId];
    const pal = subDef?.effects.substratePalette ?? {
      top: '#736552',
      bottom: '#3a3228',
      pebble: '#9c8c72',
    };

    const buildFloorPath = () => {
      ctx.beginPath();
      ctx.moveTo(20, bounds.substrateY + 2);
      for (let x = 20; x <= bounds.width - 20; x += 80) {
        const hill = Math.sin(x * 0.008) * (7 + desert * 12);
        ctx.lineTo(x, bounds.substrateY + hill);
      }
      ctx.lineTo(bounds.width - 20, bounds.height);
      ctx.lineTo(20, bounds.height);
      ctx.closePath();
    };

    const grad = ctx.createLinearGradient(0, bounds.substrateY - 8, 0, bounds.height);
    grad.addColorStop(0, desert > 0.3 ? '#d9a452' : pal.top);
    grad.addColorStop(1, desert > 0.3 ? '#9a6829' : pal.bottom);

    ctx.save();
    buildFloorPath();
    ctx.fillStyle = grad;
    ctx.fill();

    // Seamless horizontally tiled substrate material clipped strictly inside the wavy floor bed
    const tileCanvas = aquariumAtlasManager.getSubstrateTileCanvas(engine.activeSubstrateId);
    if (tileCanvas) {
      ctx.save();
      buildFloorPath();
      ctx.clip();

      const pattern = ctx.createPattern(tileCanvas, 'repeat');
      if (pattern) {
        ctx.save();
        ctx.translate(20, bounds.substrateY - 12);
        ctx.globalAlpha = desert > 0.45 ? 0.52 : 0.88;
        ctx.fillStyle = pattern;
        ctx.fillRect(0, 0, bounds.width - 40, bounds.height - bounds.substrateY + 24);
        ctx.restore();
      }

      // Soft bottom depth shadow and top waterline rim highlight so floor integrates naturally
      const depthShade = ctx.createLinearGradient(0, bounds.substrateY - 8, 0, bounds.height);
      depthShade.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
      depthShade.addColorStop(0.28, 'rgba(0, 0, 0, 0)');
      depthShade.addColorStop(1, 'rgba(4, 10, 18, 0.62)');
      ctx.fillStyle = depthShade;
      ctx.fillRect(20, bounds.substrateY - 14, bounds.width - 40, bounds.height - bounds.substrateY + 18);

      if (desert > 0.25) {
        ctx.fillStyle = `rgba(217, 164, 82, ${Math.min(0.42, desert * 0.45)})`;
        ctx.fillRect(20, bounds.substrateY - 14, bounds.width - 40, bounds.height - bounds.substrateY + 18);
      }
      ctx.restore();
    } else {
      // Procedural pebble fallback while S04_Substrates.png is still decoding
      const innerW = bounds.width - bounds.marginX * 2;
      const subH = Math.max(24, bounds.height - bounds.substrateY - 18);
      for (const p of this.pebbles) {
        const px = bounds.marginX + p.nx * innerW;
        const py = bounds.substrateY + 4 + p.ny * subH;
        ctx.fillStyle = p.shadeIdx === 0 ? pal.pebble : p.shadeIdx === 1 ? pal.top : pal.bottom;
        ctx.globalAlpha = 0.85;
        ctx.beginPath();
        ctx.ellipse(px, py, p.rx, p.ry, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Subtle grounded river pebble cluster accents along the top contour
    const pebbleCluster = aquariumAtlasManager.resolveEnvSprite('smooth_river_pebble_cluster');
    if (pebbleCluster && engine.activeSubstrateId !== 'sub_sand') {
      const { x, y, w, h } = pebbleCluster.entry.rect;
      const innerW = bounds.width - bounds.marginX * 2;
      const clusters = Math.min(8, Math.max(3, Math.round(innerW / 320)));
      ctx.save();
      ctx.globalAlpha = engine.activeSubstrateId === 'sub_starlight' ? 0.35 : 0.72;
      for (let i = 0; i < clusters; i++) {
        const frac = (i + 0.4 + ((i * 37) % 10) * 0.025) / clusters;
        const cx = bounds.marginX + frac * innerW;
        const hill = Math.sin(cx * 0.008) * (7 + desert * 12);
        const cw = 64 + (i % 3) * 14;
        const ch = cw * (h / w);
        ctx.save();
        ctx.translate(cx, bounds.substrateY + hill + 10);
        if (i % 2 === 1) ctx.scale(-1, 1);
        ctx.drawImage(pebbleCluster.image, x, y, w, h, -cw * 0.5, -ch * 0.82, cw, ch);
        ctx.restore();
      }
      ctx.restore();
    }

    if (sludge > 0.05) {
      ctx.fillStyle = `rgba(92, 52, 18, ${sludge * 0.45})`;
      ctx.fillRect(20, bounds.substrateY - 2, bounds.width - 40, 24);
    }
    ctx.restore();
  }

  /**
   * Shared layout metrics for store equipment & decorations so drawInstalledEquipment and
   * drawPlacementPreview match 1:1 in world dimensions, anchor alignment, and footprint.
   */
  private getEquipmentSpriteMetrics(itemId: string): {
    dw: number;
    dh: number;
    offsetX: number;
    offsetY: number;
    hasPaintedEffects?: 'bubbles' | 'glow' | 'smoke';
  } {
    const entry = AQUARIUM_ITEM_SPRITES[itemId];
    if (!entry) {
      return { dw: 56, dh: 56, offsetX: -28, offsetY: -28 };
    }
    const dh = entry.worldHeight ?? 68;
    const dw = dh * (entry.rect.w / Math.max(1, entry.rect.h));
    const offsetX = -dw * entry.anchor.x;
    const offsetY = -dh * entry.anchor.y;
    return { dw, dh, offsetX, offsetY, hasPaintedEffects: entry.hasPaintedEffects };
  }

  /**
   * Computes exact world anchor point for an equipment item given normalized (normX, normY)
   * matching SimulationEngine.installEquipment zone clamping rules.
   */
  private resolveEquipmentWorldPoint(
    def: StoreItemDefinition,
    normX: number,
    normY: number,
    bounds: TankBounds
  ): { wx: number; wy: number; clampedNormX: number; clampedNormY: number } {
    const clampedNormX = Math.max(0.06, Math.min(0.94, normX));
    let clampedNormY = normY;
    if (def.placementZone === 'top') {
      clampedNormY = Math.min(0.22, Math.max(0.04, normY));
    } else if (def.placementZone === 'bottom') {
      clampedNormY = Math.max(0.76, Math.min(0.94, normY));
    } else {
      clampedNormY = Math.max(0.1, Math.min(0.92, normY));
    }

    const innerW = bounds.width - bounds.marginX * 2;
    const innerH = bounds.substrateY - bounds.waterTop;
    const wx = bounds.marginX + clampedNormX * innerW;
    // Bottom-zone objects rest cleanly on the substrate when placed near the bottom band
    const wy =
      def.placementZone === 'bottom'
        ? bounds.substrateY + 4 - (0.94 - clampedNormY) * innerH * 0.22
        : def.placementZone === 'top'
        ? bounds.waterTop + (clampedNormY - 0.04) * innerH * 0.55
        : bounds.waterTop + clampedNormY * innerH;

    return { wx, wy, clampedNormX, clampedNormY };
  }

  private drawEquipmentCore(
    ctx: CanvasRenderingContext2D,
    def: StoreItemDefinition,
    active: boolean,
    uidSeed: number,
    timeSec: number,
    isPreview: boolean
  ): { dw: number; dh: number; offsetX: number; offsetY: number } {
    const metrics = this.getEquipmentSpriteMetrics(def.id);
    const resolved = aquariumAtlasManager.resolveItemSprite(def.id);

    if (resolved) {
      const { x, y, w, h } = resolved.entry.rect;

      // Subtle back-aura for active lighting / cosmic / reactor equipment (without occluding painted flares)
      if (active && !isPreview) {
        if (def.category === 'lighting') {
          const glowR = Math.max(metrics.dw, metrics.dh) * (metrics.hasPaintedEffects === 'glow' ? 0.95 : 1.15);
          const g = ctx.createRadialGradient(
            metrics.offsetX + metrics.dw * 0.5,
            metrics.offsetY + metrics.dh * 0.5,
            4,
            metrics.offsetX + metrics.dw * 0.5,
            metrics.offsetY + metrics.dh * 0.5,
            glowR
          );
          g.addColorStop(0, hexToRgba(def.accentColor, metrics.hasPaintedEffects === 'glow' ? 0.24 : 0.34));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(
            metrics.offsetX + metrics.dw * 0.5,
            metrics.offsetY + metrics.dh * 0.5,
            glowR,
            0,
            Math.PI * 2
          );
          ctx.fill();
        } else if (def.category === 'aeration' || def.category === 'filtration') {
          // Gentle rising air_bubble_trail sprite above the top edge so we animate motion without
          // duplicating bubbles already painted inside air_stone / bubble_wall / filter_sponge
          const isBubbleGear =
            def.category === 'filtration' ||
            ((def.effects.tempDeltaC ?? 0) === 0 && def.category === 'aeration');
          if (isBubbleGear) {
            const bubbleTrail = aquariumAtlasManager.resolveEnvSprite('air_bubble_trail');
            if (bubbleTrail) {
              const br = bubbleTrail.entry.rect;
              const prog = ((timeSec * 0.42 + uidSeed * 0.31) % 1);
              const bh = 44;
              const bw = bh * (br.w / br.h);
              const bx = metrics.offsetX + metrics.dw * 0.5 + Math.sin(timeSec * 2.4 + uidSeed) * 4;
              const by = metrics.offsetY - 6 - prog * 56;
              ctx.save();
              ctx.globalAlpha = Math.sin(prog * Math.PI) * 0.58;
              ctx.drawImage(bubbleTrail.image, br.x, br.y, br.w, br.h, bx - bw * 0.5, by - bh, bw, bh);
              ctx.restore();
            }
          }
        }
      }

      // Soft contact shadow for floor-grounded equipment/decorations
      if (def.placementZone === 'bottom' && !isPreview) {
        ctx.save();
        ctx.fillStyle = 'rgba(4, 12, 20, 0.32)';
        ctx.beginPath();
        ctx.ellipse(0, 1, metrics.dw * 0.42, 6, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      // Subtle alive pulse for floating/cosmic equipment
      let scalePulse = 1;
      let bobY = 0;
      if (active && !isPreview && (def.placementZone === 'anywhere' || metrics.hasPaintedEffects === 'glow')) {
        scalePulse = 1 + Math.sin(timeSec * 2.3 + uidSeed) * 0.022;
        if (def.placementZone === 'anywhere') {
          bobY = Math.sin(timeSec * 1.6 + uidSeed) * 3.5;
        }
      }

      ctx.save();
      if (!active && !isPreview) {
        ctx.globalAlpha *= 0.62;
      }
      ctx.translate(0, bobY);
      if (scalePulse !== 1) ctx.scale(scalePulse, scalePulse);
      ctx.drawImage(
        resolved.image,
        x,
        y,
        w,
        h,
        metrics.offsetX,
        metrics.offsetY,
        metrics.dw,
        metrics.dh
      );
      ctx.restore();

      return metrics;
    }

    // Procedural fallback while atlas sheet is still decoding or if unavailable
    this.drawEquipmentProceduralFallback(ctx, def, active, uidSeed, timeSec);
    return metrics;
  }

  private drawEquipmentProceduralFallback(
    ctx: CanvasRenderingContext2D,
    def: StoreItemDefinition,
    active: boolean,
    uidSeed: number,
    timeSec: number
  ): void {
    if (def.category === 'lighting') {
      ctx.fillStyle = def.color;
      if (def.id === 'light_sun' || def.id === 'light_supernova' || def.id === 'light_stellar') {
        const r = def.id === 'light_supernova' ? 28 : 22;
        if (active) {
          const g = ctx.createRadialGradient(0, 0, 4, 0, 0, r * 2.8);
          g.addColorStop(0, def.accentColor);
          g.addColorStop(0.5, hexToRgba(def.color, 0.35));
          g.addColorStop(1, 'rgba(0,0,0,0)');
          ctx.fillStyle = g;
          ctx.beginPath();
          ctx.arc(0, 0, r * 2.8, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.fillStyle = active ? def.color : '#475569';
        ctx.beginPath();
        ctx.arc(0, 0, r, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-38, -10, 76, 14);
        ctx.fillStyle = active ? def.accentColor : '#475569';
        ctx.fillRect(-32, 2, 64, 5);
      }
    } else if (def.category === 'filtration') {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-16, -44, 32, 44, 6);
      ctx.fill();
      ctx.stroke();
      if (active) {
        const by = -48 - ((timeSec * 45 + uidSeed * 11) % 52);
        ctx.fillStyle = hexToRgba(def.accentColor, 0.75);
        ctx.beginPath();
        ctx.arc(Math.sin(timeSec * 5 + uidSeed) * 4, by, 3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (def.category === 'aeration') {
      if ((def.effects.tempDeltaC ?? 0) > 0) {
        ctx.fillStyle = '#1e293b';
        ctx.fillRect(-7, -26, 14, 52);
        ctx.fillStyle = active ? '#fb923c' : '#64748b';
        ctx.fillRect(-3, -18, 6, 36);
      } else if ((def.effects.tempDeltaC ?? 0) < 0) {
        ctx.fillStyle = def.color;
        ctx.strokeStyle = def.accentColor;
        ctx.lineWidth = 2;
        ctx.fillRect(-20, -18, 40, 36);
        ctx.strokeRect(-20, -18, 40, 36);
      } else {
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.roundRect(-24, -12, 48, 12, 4);
        ctx.fill();
      }
    } else if (def.isDecoration) {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, -10, 22, Math.PI, 0);
      ctx.lineTo(22, 0);
      ctx.lineTo(-22, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    } else {
      ctx.fillStyle = def.color;
      ctx.strokeStyle = def.accentColor;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.roundRect(-18, -16, 36, 32, 7);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = active ? def.accentColor : '#64748b';
      ctx.fillRect(-10, -8, 20, 10);
    }
  }

  private drawInstalledEquipment(
    ctx: CanvasRenderingContext2D,
    eq: InstalledEquipment,
    bounds: TankBounds,
    timeSec: number
  ): void {
    const def = STORE_ITEM_MAP[eq.itemId];
    if (!def) return;

    const { wx, wy } = this.resolveEquipmentWorldPoint(def, eq.x, eq.y, bounds);
    const active = eq.enabled && eq.status !== 'no_energy' && eq.status !== 'disabled';

    ctx.save();
    ctx.translate(wx, wy);
    if (eq.rotation === 180) ctx.scale(-1, 1);

    const metrics = this.drawEquipmentCore(ctx, def, active, eq.uid, timeSec, false);

    // Compact status indicator if attention needed (no-energy / maintenance / malfunctioning)
    if (eq.status === 'no_energy' || eq.status === 'maintenance' || eq.status === 'malfunctioning') {
      if (eq.rotation === 180) ctx.scale(-1, 1);
      const badgeX = metrics.offsetX + metrics.dw - 6;
      const badgeY = metrics.offsetY + 6;
      ctx.fillStyle = eq.status === 'no_energy' ? '#ef4444' : '#f59e0b';
      ctx.beginPath();
      ctx.arc(badgeX, badgeY, 8.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 10px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(eq.status === 'no_energy' ? '!' : '?', badgeX, badgeY + 3.5);
    }

    ctx.restore();
  }

  private drawAggregatedSchools(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    bounds: TankBounds,
    timeSec: number
  ): void {
    const entries = Object.entries(engine.aggregatedBySpecies);
    if (entries.length === 0) return;

    const innerW = bounds.width - bounds.marginX * 2;
    const innerH = bounds.substrateY - bounds.waterTop - 60;

    ctx.save();
    let idx = 0;
    for (const [k, count] of entries) {
      if (count <= 0) continue;
      const spec = SPECIES_MAP[Number(k)];
      if (!spec) continue;
      const schoolFish = Math.min(28, Math.max(4, Math.ceil(Math.log2(1 + count) * 3)));
      const baseY = bounds.waterTop + 30 + spec.preferredDepth * innerH;

      ctx.fillStyle = spec.visual.primaryColor;
      ctx.globalAlpha = 0.34;
      for (let f = 0; f < schoolFish; f++) {
        const speed = 22 + (idx % 5) * 6;
        const dir = (idx + f) % 2 === 0 ? 1 : -1;
        const rawX = (timeSec * speed * dir + f * 173 + idx * 311) % innerW;
        const sx = bounds.marginX + ((rawX + innerW) % innerW);
        const sy = baseY + Math.sin(timeSec * 1.4 + f * 0.9 + idx) * 36;
        ctx.beginPath();
        ctx.ellipse(sx, sy, 8, 3.6, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      idx++;
    }
    ctx.restore();
  }

  private drawLightingAtmosphere(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    bounds: TankBounds,
    _timeSec: number
  ): void {
    const cycleWave = engine.lighting.dayNightCycle
      ? 0.48 + 0.52 * Math.sin(engine.simTimeSec * 0.14)
      : 1.0;
    const effBright = engine.lighting.brightness * cycleWave;

    ctx.save();
    // Subtle color tint wash
    if (engine.lighting.colorTint !== '#e0f2fe') {
      ctx.fillStyle = hexToRgba(engine.lighting.colorTint, 0.08);
      ctx.fillRect(22, 18, bounds.width - 44, bounds.height - 32);
    }
    // Night / dim lighting veil
    if (effBright < 0.95) {
      const darkness = Math.min(0.45, (1 - effBright) * 0.6);
      ctx.fillStyle = `rgba(3, 10, 22, ${darkness})`;
      ctx.fillRect(22, 18, bounds.width - 44, bounds.height - 32);
    }
    ctx.restore();
  }

  private drawPlacementPreview(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    preview: PlacementPreview,
    bounds: TankBounds,
    timeSec: number
  ): void {
    const def = STORE_ITEM_MAP[preview.itemId];
    if (!def) return;

    const innerW = Math.max(1, bounds.width - bounds.marginX * 2);
    const innerH = Math.max(1, bounds.substrateY - bounds.waterTop);
    const rawNormX = (preview.worldX - bounds.marginX) / innerW;
    const rawNormY = (preview.worldY - bounds.waterTop) / innerH;
    const { wx, wy } = this.resolveEquipmentWorldPoint(def, rawNormX, rawNormY, bounds);

    // Check slot & limit validity so invalid placements get clear rose feedback
    const slots = engine.getSlotCounts();
    const currentlyInstalled = engine.installedEquipment.filter((e) => e.itemId === def.id).length;
    let invalidReason: string | null = null;
    if (def.maxInstalled && currentlyInstalled >= def.maxInstalled) {
      invalidReason = `Max ${def.maxInstalled} installed`;
    } else if (def.isDecoration && slots.decorationSlotsUsed >= slots.decorationSlotsMax) {
      invalidReason = 'Decoration slots full';
    } else if (!def.isDecoration && slots.equipmentSlotsUsed >= slots.equipmentSlotsMax) {
      invalidReason = 'Equipment slots full';
    } else if (rawNormX < 0 || rawNormX > 1 || rawNormY < -0.05 || rawNormY > 1.08) {
      invalidReason = 'Outside aquarium';
    }
    const isValid = invalidReason === null;

    // Subtle zone guide strip for top or bottom restricted equipment
    if (def.placementZone === 'top' || def.placementZone === 'bottom') {
      ctx.save();
      ctx.fillStyle = isValid ? 'rgba(56, 189, 248, 0.08)' : 'rgba(244, 63, 94, 0.09)';
      ctx.strokeStyle = isValid ? 'rgba(56, 189, 248, 0.25)' : 'rgba(244, 63, 94, 0.3)';
      ctx.setLineDash([6, 6]);
      ctx.lineWidth = 1.5;
      if (def.placementZone === 'top') {
        const zh = innerH * 0.16;
        ctx.fillRect(bounds.marginX, bounds.waterTop, innerW, zh);
        ctx.strokeRect(bounds.marginX, bounds.waterTop, innerW, zh);
      } else {
        const zh = innerH * 0.2;
        ctx.fillRect(bounds.marginX, bounds.substrateY - zh, innerW, zh + 6);
        ctx.strokeRect(bounds.marginX, bounds.substrateY - zh, innerW, zh + 6);
      }
      ctx.restore();
    }

    ctx.save();
    ctx.translate(wx, wy);
    if (preview.rotation === 180) ctx.scale(-1, 1);

    const metrics = this.getEquipmentSpriteMetrics(def.id);
    const pad = 6;
    const strokeCol = isValid ? '#38bdf8' : '#fb7185';
    const fillCol = isValid ? 'rgba(56, 189, 248, 0.14)' : 'rgba(244, 63, 94, 0.18)';
    const pulseAlpha = 0.72 + Math.sin(timeSec * 5.5) * 0.12;

    // Footprint box matching the exact world dimensions & anchor of the installed sprite
    ctx.fillStyle = fillCol;
    ctx.strokeStyle = strokeCol;
    ctx.lineWidth = 2;
    ctx.setLineDash([6, 4]);
    ctx.beginPath();
    ctx.roundRect(
      metrics.offsetX - pad,
      metrics.offsetY - pad,
      metrics.dw + pad * 2,
      metrics.dh + pad * 2,
      8
    );
    ctx.fill();
    ctx.stroke();
    ctx.setLineDash([]);

    // Draw exact item sprite at matching size, anchor, and orientation
    ctx.save();
    ctx.globalAlpha = pulseAlpha;
    this.drawEquipmentCore(ctx, def, isValid, 0, timeSec, true);
    ctx.restore();

    // Anchor reticle dot
    ctx.fillStyle = strokeCol;
    ctx.beginPath();
    ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
    ctx.fill();

    // Crisp unflipped status label above footprint
    if (preview.rotation === 180) ctx.scale(-1, 1);
    const labelText = isValid
      ? `Click to place ${def.name}`
      : `${def.name} — ${invalidReason}`;
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    const textW = ctx.measureText(labelText).width;
    const labelY = metrics.offsetY - pad - 12;
    ctx.fillStyle = 'rgba(7, 20, 29, 0.86)';
    ctx.beginPath();
    ctx.roundRect(-textW * 0.5 - 8, labelY - 12, textW + 16, 18, 5);
    ctx.fill();
    ctx.fillStyle = isValid ? '#e0f2fe' : '#fecdd3';
    ctx.fillText(labelText, 0, labelY + 1);
    ctx.restore();
  }

  private drawExpansionWave(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    bounds: TankBounds
  ): void {
    const progress = 1 - Math.max(0, Math.min(1, engine.expansionBannerTimer / 4.8));
    const tierDef = engine.expansionBannerTier ? AQUARIUM_TIER_MAP[engine.expansionBannerTier] : null;
    if (!tierDef) return;

    ctx.save();
    const radius = progress * Math.max(bounds.width, bounds.height) * 0.75;
    ctx.strokeStyle = `rgba(56, 189, 248, ${Math.max(0, (1 - progress) * 0.7)})`;
    ctx.lineWidth = 10 * (1 - progress) + 2;
    ctx.beginPath();
    ctx.arc(bounds.width * 0.5, bounds.height * 0.5, radius, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  private drawResourceNode(
    ctx: CanvasRenderingContext2D,
    node: WorldResourceNode,
    timeSec: number
  ): void {
    const def = RESOURCE_MAP[node.resourceId];
    if (!def) return;

    const s = node.size;
    const sway = Math.sin(timeSec * 2.2 + node.phase) * 4;
    const resolved = aquariumAtlasManager.resolveResourceSprite(node.resourceId);

    ctx.save();
    ctx.translate(node.x, node.y);

    if (resolved) {
      const { x, y, w, h } = resolved.entry.rect;
      const anchor = resolved.entry.anchor;
      const scaleFactor = resolved.entry.sizeScale ?? 2.35;
      const targetDim = Math.max(20, s * scaleFactor);
      const maxSide = Math.max(w, h);
      const dw = (w / maxSide) * targetDim;
      const dh = (h / maxSide) * targetDim;

      // Subtle motion tailored by resource type without obscuring inked sprite artwork
      const isGrass = node.resourceId === 'aquatic_grass' || node.resourceId === 'primordial_grass';
      const isAnomaly =
        def.visualType === 'black_hole' ||
        def.visualType === 'energy_orb' ||
        def.visualType === 'eldritch_eye' ||
        def.era >= 5;

      if (isGrass) {
        ctx.transform(1, 0, sway * 0.032, 1, 0, 0);
      } else if (anchor.kind === 'center') {
        const bob = Math.sin(timeSec * 2.1 + node.phase) * 2.4;
        const tilt = Math.sin(timeSec * 1.4 + node.phase) * 0.08;
        ctx.translate(0, bob);
        ctx.rotate(tilt);
      }

      if (isAnomaly) {
        const pulse = 1 + Math.sin(timeSec * 3.1 + node.phase) * 0.07;
        ctx.scale(pulse, pulse);
      }

      // Keep generated 'buildings' resource nodes visually distinct from installed store decorations
      // via smaller resource footprint + soft aqua-gold resource indicator shimmer beneath base
      if (node.resourceId === 'buildings') {
        const shimmer = 0.22 + Math.sin(timeSec * 3 + node.phase) * 0.08;
        ctx.fillStyle = `rgba(56, 189, 248, ${shimmer})`;
        ctx.beginPath();
        ctx.ellipse(0, 6, dw * 0.55, 4.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }

      const drawX = -dw * anchor.x;
      const drawY = anchor.kind === 'bottom' ? 10 - dh * anchor.y : -dh * anchor.y;
      ctx.drawImage(resolved.image, x, y, w, h, drawX, drawY, dw, dh);

      // Keep crisp dynamic error caption on floating bug_error nodes when labeled
      if (node.resourceId === 'bugs_errors' && node.label) {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.78)';
        ctx.fillRect(-34, drawY + dh + 1, 68, 12);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 8px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(node.label.slice(0, 12), 0, drawY + dh + 10);
      }

      ctx.restore();
      return;
    }

    switch (def.visualType) {
      case 'grass':
      case 'primordial_grass': {
        const blades = 5;
        for (let b = 0; b < blades; b++) {
          const ox = (b - 2) * 5.2;
          const bh = s * (1.55 + (b % 2) * 0.45);
          ctx.strokeStyle = b % 2 === 0 ? def.color : def.secondaryColor;
          ctx.lineWidth = def.visualType === 'primordial_grass' ? 3.5 : 2.8;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(ox, 12);
          ctx.quadraticCurveTo(ox + sway * 0.7, 12 - bh * 0.55, ox + sway, 12 - bh);
          ctx.stroke();
        }
        if (def.visualType === 'primordial_grass') {
          ctx.fillStyle = 'rgba(110, 231, 183, 0.25)';
          ctx.beginPath();
          ctx.arc(0, -4, s * 1.4, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'algae': {
        ctx.fillStyle = 'rgba(132, 204, 22, 0.46)';
        for (let i = 0; i < 4; i++) {
          const a = (i * Math.PI) / 2 + node.phase * 0.2;
          ctx.beginPath();
          ctx.arc(Math.cos(a) * s * 0.45, Math.sin(a) * s * 0.35, s * 0.62, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'fleas': {
        ctx.fillStyle = '#fde047';
        for (let i = 0; i < 6; i++) {
          const fx = Math.sin(timeSec * 7 + i * 2.1 + node.phase) * s * 0.9;
          const fy = Math.cos(timeSec * 8 + i * 1.7 + node.phase) * s * 0.65;
          ctx.beginPath();
          ctx.arc(fx, fy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        }
        break;
      }

      case 'sludge': {
        ctx.fillStyle = '#78350f';
        ctx.beginPath();
        ctx.ellipse(0, 5, s * 1.25, s * 0.58, 0, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.ellipse(-s * 0.2, 4, s * 0.7, s * 0.35, 0, Math.PI, 0);
        ctx.fill();
        break;
      }

      case 'sediment':
      case 'dust_cloud':
      case 'smog': {
        ctx.fillStyle =
          def.visualType === 'smog'
            ? 'rgba(82, 82, 91, 0.5)'
            : def.visualType === 'dust_cloud'
            ? 'rgba(253, 186, 116, 0.45)'
            : 'rgba(214, 180, 140, 0.44)';
        ctx.beginPath();
        ctx.arc(-s * 0.4, 0, s * 0.75, 0, Math.PI * 2);
        ctx.arc(s * 0.35, -3, s * 0.68, 0, Math.PI * 2);
        ctx.arc(0, 4, s * 0.6, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'bricks': {
        ctx.fillStyle = '#c26d47';
        ctx.strokeStyle = '#7c3a21';
        ctx.lineWidth = 1.1;
        ctx.fillRect(-10, 0, 11, 6);
        ctx.strokeRect(-10, 0, 11, 6);
        ctx.fillRect(1, 0, 11, 6);
        ctx.strokeRect(1, 0, 11, 6);
        ctx.fillRect(-5, -6, 11, 6);
        ctx.strokeRect(-5, -6, 11, 6);
        break;
      }

      case 'buildings':
      case 'monopoly_tower': {
        const tall = def.visualType === 'monopoly_tower';
        const bw = tall ? 18 : 22;
        const bh = tall ? 34 : 20;
        ctx.fillStyle = tall ? '#0369a1' : '#cbd5e1';
        ctx.strokeStyle = '#334155';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-bw / 2, -bh + 10, bw, bh);
        ctx.strokeRect(-bw / 2, -bh + 10, bw, bh);
        if (!tall) {
          ctx.fillStyle = '#b91c1c';
          ctx.beginPath();
          ctx.moveTo(-bw / 2 - 3, -bh + 10);
          ctx.lineTo(0, -bh - 2);
          ctx.lineTo(bw / 2 + 3, -bh + 10);
          ctx.closePath();
          ctx.fill();
        }
        ctx.fillStyle = '#fde047';
        ctx.fillRect(-5, -bh + 15, 4, 4);
        ctx.fillRect(2, -bh + 15, 4, 4);
        break;
      }

      case 'mushrooms': {
        ctx.fillStyle = '#f8fafc';
        ctx.fillRect(-2.5, -2, 5, 11);
        ctx.fillStyle = '#a855f7';
        ctx.beginPath();
        ctx.arc(0, -2, 10, Math.PI, 0);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = '#f5d0fe';
        ctx.beginPath();
        ctx.arc(-3.5, -5, 1.8, 0, Math.PI * 2);
        ctx.arc(3, -6, 1.5, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'money':
      case 'bills':
      case 'paperwork': {
        ctx.rotate(Math.sin(timeSec * 2 + node.phase) * 0.25);
        ctx.fillStyle = def.visualType === 'money' ? '#22c55e' : '#f8fafc';
        ctx.strokeStyle = def.visualType === 'money' ? '#14532d' : '#64748b';
        ctx.lineWidth = 1;
        ctx.fillRect(-9, -5.5, 18, 11);
        ctx.strokeRect(-9, -5.5, 18, 11);
        ctx.fillStyle = def.visualType === 'money' ? '#fef08a' : '#ef4444';
        ctx.font = 'bold 8px monospace';
        ctx.fillText(def.visualType === 'money' ? '$' : '§', -3, 3);
        break;
      }

      case 'atomic_bomb': {
        ctx.fillStyle = '#27272a';
        ctx.strokeStyle = '#facc15';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 12, 7.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#facc15';
        ctx.fillRect(-3, -6, 6, 12);
        ctx.beginPath();
        ctx.moveTo(-11, 0);
        ctx.lineTo(-16, -6);
        ctx.lineTo(-16, 6);
        ctx.closePath();
        ctx.fill();
        break;
      }

      case 'kaiju':
      case 'mutant': {
        ctx.fillStyle = def.color;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.72, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(-4, -3, 2.3, 0, Math.PI * 2);
        ctx.arc(4, -3, 2.3, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'robot':
      case 'rogue_ai': {
        ctx.fillStyle = def.color;
        ctx.strokeStyle = def.secondaryColor;
        ctx.lineWidth = 1.4;
        ctx.fillRect(-8, -8, 16, 16);
        ctx.strokeRect(-8, -8, 16, 16);
        ctx.fillStyle = '#22d3ee';
        ctx.fillRect(-5, -3, 10, 4);
        break;
      }

      case 'black_hole': {
        const g = ctx.createRadialGradient(0, 0, 4, 0, 0, s * 1.4);
        g.addColorStop(0, '#000000');
        g.addColorStop(0.45, '#09090b');
        g.addColorStop(0.68, 'rgba(249, 115, 22, 0.85)');
        g.addColorStop(1, 'rgba(249, 115, 22, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(0, 0, s * 1.4, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#000000';
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.55, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'bug_error': {
        ctx.fillStyle = 'rgba(15, 23, 42, 0.88)';
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 1.2;
        ctx.fillRect(-48, -10, 96, 20);
        ctx.strokeRect(-48, -10, 96, 20);
        ctx.fillStyle = '#4ade80';
        ctx.font = 'bold 9px monospace';
        ctx.textAlign = 'center';
        ctx.fillText(node.label ?? 'ERR_CARP', 0, 3);
        break;
      }

      case 'missing_tex': {
        for (let ix = -10; ix < 10; ix += 5) {
          for (let iy = -10; iy < 10; iy += 5) {
            ctx.fillStyle = (ix / 5 + iy / 5) % 2 === 0 ? '#ff00ff' : '#111827';
            ctx.fillRect(ix, iy, 5, 5);
          }
        }
        break;
      }

      default: {
        const pulse = 1 + Math.sin(timeSec * 3.2 + node.phase) * 0.12;
        const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, s * 0.85 * pulse);
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.35, def.color);
        grad.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(0, 0, s * 0.85 * pulse, 0, Math.PI * 2);
        ctx.fill();
        break;
      }
    }

    ctx.restore();
  }

  private drawRealityOverlays(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    bounds: TankBounds,
    timeSec: number
  ): void {
    const missingTex = engine.resources.missing_textures?.amount ?? 0;
    const timelines = engine.resources.alternate_timelines?.amount ?? 0;
    const bugs = engine.resources.bugs_errors?.amount ?? 0;
    const glitchIntensity = Math.min(1, (missingTex + timelines + bugs) / 90);

    if (glitchIntensity > 0.08) {
      const glitchSprite = aquariumAtlasManager.resolveEnvSprite('cosmic_reality_glitch_overlay');
      if (glitchSprite) {
        const { x, y, w, h } = glitchSprite.entry.rect;
        const patches = Math.min(3, Math.ceil(glitchIntensity * 3));
        ctx.save();
        ctx.globalCompositeOperation = 'screen';
        for (let i = 0; i < patches; i++) {
          const jitterX = Math.sin(timeSec * 3.7 + i * 2.9) * 28;
          const gx = bounds.marginX + ((i + 0.5) / patches) * (bounds.width - bounds.marginX * 2) + jitterX;
          const gy = bounds.waterTop + (bounds.substrateY - bounds.waterTop) * (0.3 + (i % 2) * 0.34);
          const gw = 160 + glitchIntensity * 90;
          const gh = gw * (h / w);
          ctx.globalAlpha = (0.14 + glitchIntensity * 0.24) * (0.7 + 0.3 * Math.sin(timeSec * 6.5 + i));
          ctx.drawImage(glitchSprite.image, x, y, w, h, gx - gw * 0.5, gy - gh * 0.5, gw, gh);
        }
        ctx.restore();
      }
    }

    if (missingTex > 14) {
      ctx.save();
      ctx.globalAlpha = Math.min(0.45, missingTex / 120);
      for (let x = 60; x < 180; x += 20) {
        for (let y = bounds.substrateY; y < bounds.substrateY + 40; y += 20) {
          ctx.fillStyle = ((x + y) / 20) % 2 === 0 ? '#ec4899' : '#09090b';
          ctx.fillRect(x, y, 20, 20);
        }
      }
      ctx.restore();
    }

    if (timelines > 10) {
      ctx.save();
      ctx.strokeStyle = `rgba(232, 121, 249, ${Math.min(0.28, timelines / 140)})`;
      ctx.lineWidth = 1.5;
      const sx = ((timeSec * 90) % (bounds.width - 100)) + 50;
      ctx.beginPath();
      ctx.moveTo(sx, bounds.waterTop);
      ctx.lineTo(sx - 30, bounds.substrateY);
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawGlassEnclosure(
    ctx: CanvasRenderingContext2D,
    engine: SimulationEngine,
    tier: AquariumTierDefinition,
    bounds: TankBounds,
    hasViewportFrameOverlay = false
  ): void {
    const goldenTrim = engine.prestige.activeBonuses.includes('golden_glass');
    const rimColor = goldenTrim
      ? '#d4af37'
      : tier.tier >= 10
      ? '#4c1d95'
      : tier.tier >= 6
      ? '#334155'
      : '#294857';
    const highlightColor = goldenTrim ? 'rgba(254, 240, 138, 0.45)' : 'rgba(186, 230, 253, 0.25)';

    ctx.save();
    // Diagonal glass reflection sheen
    const sheen = ctx.createLinearGradient(80, 20, 420, 440);
    sheen.addColorStop(0, 'rgba(255, 255, 255, 0.08)');
    sheen.addColorStop(0.5, 'rgba(255, 255, 255, 0.02)');
    sheen.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = sheen;
    ctx.beginPath();
    ctx.moveTo(40, 22);
    ctx.lineTo(Math.min(340, bounds.width * 0.22), 22);
    ctx.lineTo(Math.min(180, bounds.width * 0.12), bounds.height - 20);
    ctx.lineTo(40, bounds.height - 20);
    ctx.closePath();
    ctx.fill();

    // Inner glass silicone highlight & procedural outer bezel (only when illustrated tier container is unloaded)
    if (!hasViewportFrameOverlay) {
      ctx.strokeStyle = highlightColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(22, 18, bounds.width - 44, bounds.height - 32, 12);
      ctx.stroke();

      ctx.strokeStyle = rimColor;
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.roundRect(18, 14, bounds.width - 36, bounds.height - 24, 14);
      ctx.stroke();

      // Transparent glass corner bracket highlights from E01_Aquarium_Environment.png
      const cornerSprite = aquariumAtlasManager.resolveEnvSprite(
        'transparent_glass_corner_and_frame_segment'
      );
      if (cornerSprite) {
        const { x, y, w, h } = cornerSprite.entry.rect;
        const cw = Math.min(96, bounds.width * 0.09);
        const ch = cw * (h / w);
        const corners: Array<{ cx: number; cy: number; sx: number; sy: number }> = [
          { cx: 14, cy: 10, sx: 1, sy: 1 },
          { cx: bounds.width - 14, cy: 10, sx: -1, sy: 1 },
          { cx: 14, cy: bounds.height - 10, sx: 1, sy: -1 },
          { cx: bounds.width - 14, cy: bounds.height - 10, sx: -1, sy: -1 },
        ];
        ctx.save();
        ctx.globalAlpha = 0.62;
        for (const c of corners) {
          ctx.save();
          ctx.translate(c.cx, c.cy);
          ctx.scale(c.sx, c.sy);
          ctx.drawImage(cornerSprite.image, x, y, w, h, 0, 0, cw, ch);
          ctx.restore();
        }
        ctx.restore();
      }

      // Top hood light bar fallback
      ctx.fillStyle = '#0f2330';
      ctx.fillRect(bounds.width * 0.24, 4, bounds.width * 0.52, 14);
      ctx.fillStyle = hexToRgba(engine.lighting.colorTint, 0.65);
      ctx.fillRect(bounds.width * 0.28, 15, bounds.width * 0.44, 3);
    } else if (goldenTrim) {
      // Preserve prestige golden glass highlight cleanly inside the illustrated container
      ctx.strokeStyle = highlightColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(24, 20, bounds.width - 48, bounds.height - 36, 10);
      ctx.stroke();
    }
    ctx.restore();
  }

  /**
   * Computes world-space container geometry for the active tier's transparent aquarium frame.
   * Aligns the frame's transparent opening directly with the playable glass interior
   * `[22, 18, bounds.width - 44, bounds.height - 32]` so the frame serves as the physical
   * aquarium container itself and scales seamlessly with camera zoom and pan.
   */
  public computeWorldContainerFrameLayout(
    bounds: TankBounds,
    entry: {
      rect: { x: number; y: number; w: number; h: number };
      opening: { left: number; top: number; right: number; bottom: number };
    }
  ): {
    outerX: number;
    outerY: number;
    outerW: number;
    outerH: number;
    dL: number;
    dT: number;
    dR: number;
    dB: number;
    openX: number;
    openY: number;
    openW: number;
    openH: number;
    glassRect: { x: number; y: number; w: number; h: number };
  } {
    const innerX = 22;
    const innerY = 18;
    const innerW = Math.max(80, bounds.width - 44);
    const innerH = Math.max(80, bounds.height - 32);

    // Tuck the water clip 3 world units beneath the frame's inner lip to eliminate sub-pixel seams at any zoom
    const lipOverlap = 3;
    const openX = innerX + lipOverlap;
    const openY = innerY + lipOverlap;
    const openW = Math.max(40, innerW - lipOverlap * 2);
    const openH = Math.max(40, innerH - lipOverlap * 2);

    const { rect, opening } = entry;
    const sL = Math.max(8, Math.round(rect.w * opening.left));
    const sR = Math.max(8, Math.round(rect.w * opening.right));
    const sT = Math.max(8, Math.round(rect.h * opening.top));
    const sB = Math.max(8, Math.round(rect.h * opening.bottom));
    const sMidW = Math.max(1, rect.w - sL - sR);
    const sMidH = Math.max(1, rect.h - sT - sB);

    // Uniform scale keeps hoods, pillars, pipes, and corner artwork at 1:1 native proportions across all 12 tiers
    const scaleW = openW / sMidW;
    const scaleH = openH / sMidH;
    const maxTop = openH * 0.28;
    const maxBot = openH * 0.22;
    const maxSide = openW * 0.16;
    const trimScale = Math.min(
      scaleW * 0.85,
      scaleH * 0.85,
      maxTop / sT,
      maxBot / sB,
      maxSide / Math.max(sL, sR)
    );

    const dL = Math.max(18, Math.round(sL * trimScale));
    const dR = Math.max(18, Math.round(sR * trimScale));
    const dT = Math.max(28, Math.round(sT * trimScale));
    const dB = Math.max(20, Math.round(sB * trimScale));

    const outerX = openX - dL;
    const outerY = openY - dT;
    const outerW = dL + openW + dR;
    const outerH = dT + openH + dB;

    return {
      outerX,
      outerY,
      outerW,
      outerH,
      dL,
      dT,
      dR,
      dB,
      openX,
      openY,
      openW,
      openH,
      glassRect: { x: innerX, y: innerY, w: innerW, h: innerH },
    };
  }

  private drawWorldAquariumContainerFrame(
    ctx: CanvasRenderingContext2D,
    bounds: TankBounds,
    image: CanvasImageSource,
    entry: {
      rect: { x: number; y: number; w: number; h: number };
      opening: { left: number; top: number; right: number; bottom: number };
    }
  ): void {
    const { rect, opening } = entry;
    const sL = Math.max(8, Math.round(rect.w * opening.left));
    const sR = Math.max(8, Math.round(rect.w * opening.right));
    const sT = Math.max(8, Math.round(rect.h * opening.top));
    const sB = Math.max(8, Math.round(rect.h * opening.bottom));
    const sMidW = Math.max(1, rect.w - sL - sR);
    const sMidH = Math.max(1, rect.h - sT - sB);

    const { outerX, outerY, dL, dT, dR, dB, openW, openH } =
      this.computeWorldContainerFrameLayout(bounds, entry);

    const sx0 = rect.x;
    const sx1 = rect.x + sL;
    const sx2 = rect.x + rect.w - sR;
    const sy0 = rect.y;
    const sy1 = rect.y + sT;
    const sy2 = rect.y + rect.h - sB;

    ctx.save();
    // Draw the 8 outer container slices in world space around the transparent glass opening.
    // Top-left, Top hood, Top-right
    ctx.drawImage(image, sx0, sy0, sL, sT, outerX, outerY, dL, dT);
    ctx.drawImage(image, sx1, sy0, sMidW, sT, outerX + dL, outerY, openW, dT);
    ctx.drawImage(image, sx2, sy0, sR, sT, outerX + dL + openW, outerY, dR, dT);

    // Left and Right container walls (center opening intentionally skipped -> 100% transparent!)
    ctx.drawImage(image, sx0, sy1, sL, sMidH, outerX, outerY + dT, dL, openH);
    ctx.drawImage(image, sx2, sy1, sR, sMidH, outerX + dL + openW, outerY + dT, dR, openH);

    // Bottom-left, Bottom stand/base, Bottom-right
    ctx.drawImage(image, sx0, sy2, sL, sB, outerX, outerY + dT + openH, dL, dB);
    ctx.drawImage(image, sx1, sy2, sMidW, sB, outerX + dL, outerY + dT + openH, openW, dB);
    ctx.drawImage(image, sx2, sy2, sR, sB, outerX + dL + openW, outerY + dT + openH, dR, dB);
    ctx.restore();
  }
}

function clampByte(v: number): number {
  return Math.max(0, Math.min(255, v));
}

function hexToRgba(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(224, 247, 250, ${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  if (Number.isNaN(r) || Number.isNaN(g) || Number.isNaN(b)) {
    return `rgba(224, 247, 250, ${alpha})`;
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
