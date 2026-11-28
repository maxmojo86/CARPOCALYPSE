import { EraId, SpeciesDefinition, SpeciesVisualSpec } from '../types/game';
import { SPECIES_MAP } from '../data/species';
import {
  CARP_ATLAS_SHEETS,
  CARP_SPRITE_MANIFEST,
  CarpSpeciesSpriteEntry,
  isValidLayeredRig,
} from '../data/carpAtlasManifest';

export type CarpRenderPath = 'layered_rig' | 'complete_sprite' | 'procedural';
export type CarpRenderPathPreference = 'auto' | CarpRenderPath;
export type CarpEchoVariant = 'none' | 'time_trail' | 'multiverse_split';

export interface CarpVisualProfile {
  speciesId: number;
  slug: string;
  name: string;
  era: EraId;
  visual: SpeciesVisualSpec;
  spriteEntry: CarpSpeciesSpriteEntry | null;
  hasVerifiedLayeredRig: boolean;
  echoVariant: CarpEchoVariant;
  /**
   * True when the complete sprite artwork already paints prominent rings, discs,
   * halos, or aura bursts into the PNG frame so the renderer does not duplicate them.
   */
  completeSpriteBakesEffects: boolean;
  /** Canonical world-space bounds at sizeMultiplier = 1 shared across all 3 paths */
  worldBounds: { width: number; height: number };
  /** Distinct procedural silhouette proportions resolved from SpeciesVisualSpec.bodyShape */
  proceduralDimensions: { bodyLen: number; bodyH: number };
}

/**
 * Species whose complete full-body sprites already contain baked rings, discs, halos,
 * lightning arcs, or aura glows. Suppressing duplicate ambient glows/rings on complete
 * frames keeps silhouettes crisp without double-stacking effects.
 */
const BAKED_EFFECT_SPECIES_IDS = new Set<number>([
  10, // Psychedelic Carp (baked prism + rainbow rings)
  13, // Inflation Carp (baked golden balloon)
  19, // Microplastic Carp (baked floating glints)
  21, // Kaiju Carp (baked neon dorsal glow)
  22, // Godzilla Carp (baked cyan atomic plates)
  24, // MechaCarp (baked glowing joints)
  25, // AI Carp (baked neural halo)
  28, // Atomic Bomb Carp (baked strapped nuke)
  29, // Nuclear Carp (baked reactor glow)
  30, // Blackout Carp (baked lightning crest)
  35, // Atmosphere Carp (baked clouds)
  37, // Planet Carp (baked ringed planet)
  38, // Gravity Carp (baked orbiting moons)
  39, // Black Hole Carp (baked accretion disc)
  40, // Time Carp (baked gears + crystal tail)
  41, // Multiverse Carp (baked dimensional rings)
  42, // Eldritch Carp (baked tentacles + glow)
  43, // God Carp (baked divine halo + gems)
  49, // Creator Carp (baked starfield cape + halo)
  50, // Original Carp (baked primordial grass glow)
]);

const profileCache = new Map<number, CarpVisualProfile>();

export function resolveProceduralBodyDimensions(
  bodyShape: SpeciesVisualSpec['bodyShape']
): { bodyLen: number; bodyH: number } {
  switch (bodyShape) {
    case 'sleek':
      return { bodyLen: 26.5, bodyH: 10.0 };
    case 'chubby':
      return { bodyLen: 22.8, bodyH: 15.6 };
    case 'wide_head':
      return { bodyLen: 25.0, bodyH: 14.8 };
    case 'armored':
      return { bodyLen: 25.5, bodyH: 13.8 };
    case 'angular':
      return { bodyLen: 25.5, bodyH: 12.2 };
    case 'spiky':
      return { bodyLen: 26.0, bodyH: 13.4 };
    case 'colossal':
      return { bodyLen: 28.5, bodyH: 16.0 };
    case 'crystalline':
      return { bodyLen: 26.2, bodyH: 13.0 };
    case 'void':
      return { bodyLen: 26.4, bodyH: 13.6 };
    case 'ethereal':
      return { bodyLen: 27.2, bodyH: 11.4 };
    case 'glitch':
      return { bodyLen: 25.2, bodyH: 12.6 };
    case 'classic':
    default:
      return { bodyLen: 24.2, bodyH: 12.6 };
  }
}

export function buildCarpVisualProfile(spec: SpeciesDefinition): CarpVisualProfile {
  const spriteEntry = CARP_SPRITE_MANIFEST[spec.id] ?? null;
  const sheet = spriteEntry ? CARP_ATLAS_SHEETS[spriteEntry.sheet] : null;
  const hasVerifiedLayeredRig = Boolean(
    spriteEntry?.layeredRig &&
      sheet &&
      isValidLayeredRig(spriteEntry.layeredRig, sheet.width, sheet.height)
  );

  let echoVariant: CarpEchoVariant = 'none';
  if (spec.id === 40) {
    echoVariant = 'time_trail';
  } else if (spec.id === 41) {
    echoVariant = 'multiverse_split';
  }

  const proceduralDimensions = resolveProceduralBodyDimensions(spec.visual.bodyShape);
  const worldBounds = spriteEntry
    ? {
        width: spriteEntry.fitBounds.worldWidth,
        height: spriteEntry.fitBounds.worldHeight,
      }
    : {
        width: proceduralDimensions.bodyLen * 2.6,
        height: proceduralDimensions.bodyH * 3.1,
      };

  return {
    speciesId: spec.id,
    slug: spec.slug,
    name: spec.name,
    era: spec.era,
    visual: spec.visual,
    spriteEntry,
    hasVerifiedLayeredRig,
    echoVariant,
    completeSpriteBakesEffects: BAKED_EFFECT_SPECIES_IDS.has(spec.id),
    worldBounds,
    proceduralDimensions,
  };
}

/**
 * Resolves and caches the data-driven visual profile for any of the 50 species
 * from SPECIES_MAP and CARP_SPRITE_MANIFEST.
 */
export function getCarpVisualProfile(speciesId: number): CarpVisualProfile | null {
  const cached = profileCache.get(speciesId);
  if (cached) return cached;

  const spec = SPECIES_MAP[speciesId];
  if (!spec) return null;

  const profile = buildCarpVisualProfile(spec);
  profileCache.set(speciesId, profile);
  return profile;
}

export function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return `rgba(255,255,255,${alpha})`;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  return `rgba(${r},${g},${b},${alpha})`;
}
