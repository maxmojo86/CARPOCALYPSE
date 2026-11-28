export type EraId = 1 | 2 | 3 | 4 | 5 | 6;

export type GameMode = 'classic' | 'endless' | 'sandbox' | 'apocalypse';

export type GraphicsQuality = 'high' | 'balanced' | 'performance';

export type CarpBehaviorState =
  | 'idle'
  | 'exploring'
  | 'searching'
  | 'pursuing'
  | 'feeding'
  | 'digesting'
  | 'excreting'
  | 'resting'
  | 'reproducing'
  | 'fleeing'
  | 'dying';

export type ResourceCategory =
  | 'natural'
  | 'civilization'
  | 'economy'
  | 'monsters'
  | 'planetary'
  | 'reality';

export type PhysicalVisualType =
  | 'grass'
  | 'algae'
  | 'fleas'
  | 'sludge'
  | 'sediment'
  | 'bricks'
  | 'buildings'
  | 'wood'
  | 'mushrooms'
  | 'spores'
  | 'hallucination'
  | 'bills'
  | 'money'
  | 'inflation_bubble'
  | 'recession_cloud'
  | 'monopoly_tower'
  | 'paperwork'
  | 'unemployment_sign'
  | 'smog'
  | 'microplastic'
  | 'mutagen'
  | 'mutant'
  | 'kaiju'
  | 'military'
  | 'robot'
  | 'rogue_ai'
  | 'misinfo'
  | 'outrage'
  | 'atomic_bomb'
  | 'rad_waste'
  | 'energy_orb'
  | 'heat_wave'
  | 'glacier'
  | 'flood_wave'
  | 'desert_dune'
  | 'dust_cloud'
  | 'oxygen_void'
  | 'pressure_ring'
  | 'gravity_rift'
  | 'black_hole'
  | 'time_rift'
  | 'timeline_shard'
  | 'paradox'
  | 'eldritch_eye'
  | 'schism_sigil'
  | 'bug_error'
  | 'missing_tex'
  | 'gpu_flame'
  | 'copyright_strike'
  | 'void_orb'
  | 'primordial_grass';

export interface ResourceDefinition {
  id: string;
  name: string;
  unit: string;
  era: EraId;
  category: ResourceCategory;
  color: string;
  secondaryColor: string;
  isAbstract: boolean;
  visualType: PhysicalVisualType;
  preferredZone: 'bottom' | 'mid' | 'top' | 'anywhere';
  maxCapacity: number;
  naturalGrowthRate: number;
  naturalDecayRate: number;
  dangerThreshold: number;
  description: string;
  transformsInto?: {
    targetId: string;
    threshold: number;
    rate: number;
    ratio: number;
  };
  waterQualityImpact: number;
}

export type CarpBodyShape =
  | 'classic'
  | 'sleek'
  | 'chubby'
  | 'wide_head'
  | 'armored'
  | 'angular'
  | 'spiky'
  | 'colossal'
  | 'crystalline'
  | 'void'
  | 'ethereal'
  | 'glitch';

export type CarpAccessory =
  | 'none'
  | 'barbels'
  | 'vacuum_nozzle'
  | 'trowel_hat'
  | 'mandibles'
  | 'fungal_caps'
  | 'mushroom_crown'
  | 'prism_aura'
  | 'glasses_notepad'
  | 'banknote_fins'
  | 'currency_balloon'
  | 'briefcase_tie'
  | 'red_star_cap'
  | 'stamp_stack'
  | 'monocle_tophat'
  | 'bottle_ring'
  | 'micro_sparkles'
  | 'three_eyes'
  | 'dorsal_spikes'
  | 'kaiju_plates'
  | 'helmet_radar'
  | 'mecha_joints'
  | 'neural_halo'
  | 'magnifying_glass'
  | 'podium_tie'
  | 'hazard_fins'
  | 'reactor_core'
  | 'lightning_arcs'
  | 'thermometer_crest'
  | 'ice_shards'
  | 'wave_mane'
  | 'sand_crown'
  | 'cloud_gills'
  | 'o2_tank'
  | 'planetary_rings'
  | 'orbiting_moons'
  | 'accretion_disc'
  | 'clock_gears'
  | 'echo_clones'
  | 'tentacle_fins'
  | 'divine_halo'
  | 'headset_code'
  | 'debug_visor'
  | 'wireframe_patch'
  | 'fps_wing'
  | 'copyright_mark'
  | 'starfield_cape'
  | 'primordial_glow';

export interface SpeciesVisualSpec {
  bodyShape: CarpBodyShape;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
  bellyColor: string;
  scalePattern: 'standard' | 'stripes' | 'spots' | 'circuit' | 'bricks' | 'bills' | 'radiation' | 'cosmic' | 'checker' | 'crystalline';
  accessory: CarpAccessory;
  glowColor?: string;
  sizeMultiplier: number;
  tailStyle: 'forked' | 'flowing' | 'mechanical' | 'spiky' | 'rift' | 'crystalline';
}

export interface SpeciesDefinition {
  id: number;
  slug: string;
  name: string;
  scientificName: string;
  era: EraId;
  consumes: string;
  produces: string;
  secondaryProduces?: { resourceId: string; ratio: number };
  conversionRatio: number;
  feedingRate: number;
  metabolismRate: number;
  swimSpeed: number;
  preferredDepth: number;
  reproductionThreshold: number;
  maxAge: number;
  costEP: number;
  researchCostEP: number;
  researchDurationSec: number;
  unlockProblemThreshold: number;
  predecessorId: number | null;
  dietSummary: string;
  byproductSummary: string;
  benefits: string;
  hazards: string;
  commentary: string;
  statusQuips: string[];
  visual: SpeciesVisualSpec;
}

export interface CarpAgent {
  id: number;
  speciesId: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: 1 | -1;
  angle: number;
  age: number;
  health: number;
  hunger: number;
  energy: number;
  reproductionReadiness: number;
  state: CarpBehaviorState;
  stateTimer: number;
  targetNodeId: number | null;
  targetX: number;
  targetY: number;
  stomachBuffer: number;
  lifetimeConsumed: number;
  lifetimeProduced: number;
  offspringCount: number;
  swimPhase: number;
  mouthOpen: number;
  glowPulse: number;
  inflateScale: number;
  hurtFlash: number;
  customName?: string;
  quipIndex: number;
  protected?: boolean; // Protected from automatic selling
}

export interface WorldResourceNode {
  id: number;
  resourceId: string;
  x: number;
  y: number;
  amount: number;
  maxAmount: number;
  size: number;
  phase: number;
  vx: number;
  vy: number;
  label?: string;
}

export interface ResourceState {
  amount: number;
  ratePerSec: number;
  peakAmount: number;
  totalProduced: number;
  totalConsumed: number;
  discovered: boolean;
  history: number[];
}

export interface ResearchProgress {
  speciesId: number;
  progressSec: number;
  durationSec: number;
}

export interface EventDefinition {
  id: string;
  title: string;
  era: EraId;
  severity: 'notice' | 'warning' | 'crisis' | 'absurd';
  description: string;
  causeDescription: string;
  consequenceDescription: string;
  durationSec: number;
  resourceImpacts: Array<{ resourceId: string; delta: number; rateMultiplier?: number }>;
  epRewardOnSurvive: number;
  triggerCondition?: {
    resourceId?: string;
    minAmount?: number;
    minSpeciesCount?: number;
    speciesId?: number;
  };
}

export interface ActiveWorldEvent {
  uid: number;
  eventId: string;
  title: string;
  severity: EventDefinition['severity'];
  description: string;
  causeDescription: string;
  consequenceDescription: string;
  remainingSec: number;
  totalSec: number;
  startedDay: number;
  resolved: boolean;
}

export interface GameNotification {
  id: number;
  day: number;
  title: string;
  message: string;
  severity: 'info' | 'warning' | 'success' | 'crisis';
  count: number;
  timestamp: number;
}

export interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  era: EraId;
  epReward: number;
}

export interface EconomyMetrics {
  gdp: number;
  inflationRate: number;
  unemploymentRate: number;
  taxRate: number;
  stockIndex: number;
  happiness: number;
  unlocked: boolean;
}

export interface PrestigeBonus {
  id: string;
  name: string;
  description: string;
}

export interface PrestigeState {
  universeNumber: number;
  totalResets: number;
  permanentCarpediaIds: number[];
  unlockedAchievements: string[];
  activeBonuses: string[];
  lifetimeConsumedAllUniverses: number;
  lifetimeEpAllUniverses: number;
}

export interface TutorialState {
  active: boolean;
  step: number;
  completed: boolean;
  dismissed: boolean;
}

// ==================== AQUARIUM STORE, EXPANSION & EQUIPMENT TYPES ====================

export type StoreCategory =
  | 'aquariums'
  | 'filtration'
  | 'aeration'
  | 'lighting'
  | 'substrate'
  | 'decorations'
  | 'automation'
  | 'research'
  | 'industrial'
  | 'disaster'
  | 'cosmic';

export type EquipmentStatus =
  | 'operational'
  | 'disabled'
  | 'no_energy'
  | 'maintenance'
  | 'overloaded'
  | 'malfunctioning';

export interface TankBounds {
  width: number;
  height: number;
  waterTop: number;
  substrateY: number;
  marginX: number;
}

export interface AquariumTierDefinition {
  tier: number; // 1..12
  id: string;
  name: string;
  era: EraId;
  priceCC: number;
  maxPopulation: number;
  maxBiomass: number;
  waterVolumeLiters: number;
  resourceCapacityMultiplier: number;
  equipmentSlots: number;
  decorationSlots: number;
  tankWidth: number;
  tankHeight: number;
  requiredSpeciesId: number | null;
  maintenancePerDayCC: number;
  description: string;
  visualTheme:
    | 'starter_table'
    | 'family_home'
    | 'deluxe_panoramic'
    | 'giant_room'
    | 'outdoor_pond'
    | 'commercial_farm'
    | 'national_reserve'
    | 'continental'
    | 'planetary'
    | 'solar_system'
    | 'galactic'
    | 'multiversal';
}

export interface StoreItemEffects {
  /** Resource removed per second (filtration / disaster / scrubber) */
  removesResource?: { resourceId: string; ratePerSec: number };
  /** Secondary problem produced per second while running */
  producesResource?: { resourceId: string; ratePerSec: number };
  /** Oxygen per second bonus (scaled by tank volume) */
  oxygenBonus?: number;
  /** Water quality passive resilience bonus */
  waterQualityBonus?: number;
  /** Temperature offset in °C */
  tempDeltaC?: number;
  /** Grass growth multiplier delta */
  grassGrowthDelta?: number;
  /** Algae growth multiplier delta */
  algaeGrowthDelta?: number;
  /** Research speed multiplier delta */
  researchSpeedBonus?: number;
  /** EP gain multiplier delta */
  epGainBonus?: number;
  /** CarpCoin income multiplier delta */
  ccIncomeBonus?: number;
  /** Stress reduction / breeding boost */
  stressReduction?: number;
  /** Disaster severity reduction (0..0.5) */
  catastropheShield?: number;
  /** Power generated in Watts (positive) */
  energyGenerated?: number;
  /** Active disaster burst ability */
  disasterAction?: {
    cooldownSec: number;
    maxCharges: number;
    targetResources: string[];
    reductionPercent: number;
    oxygenBoost?: number;
    triggersUniverseReset?: boolean;
  };
  /** Substrate visual palette override */
  substratePalette?: { top: string; bottom: string; pebble: string };
  /** Lighting tint hex & intensity */
  lightingSpec?: { defaultTint: string; maxBrightness: number; supportsCycle: boolean };
  /** Automation capability key */
  automationKey?:
    | 'feeder'
    | 'pop_monitor'
    | 'water_sensor'
    | 'sludge_collector'
    | 'breeding_controller'
    | 'auto_seller'
    | 'emergency_alert'
    | 'economic_stabilizer'
    | 'disaster_computer'
    | 'universal_ai';
}

export interface StoreItemDefinition {
  id: string;
  name: string;
  category: StoreCategory;
  era: EraId;
  priceCC: number;
  energyDemand: number; // Watts consumed
  maintenanceCostCC: number; // cost to repair from 0% to 100%
  degradationPerSec: number; // condition % lost per sec
  requiredSpeciesId?: number;
  requiredTier?: number;
  maxInstalled?: number;
  placementZone: 'top' | 'bottom' | 'wall' | 'anywhere';
  isDecoration?: boolean;
  isSubstrate?: boolean;
  isExclusiveReward?: boolean;
  benefitsText: string;
  disadvantagesText: string;
  description: string;
  iconStyle: string;
  color: string;
  accentColor: string;
  effects: StoreItemEffects;
}

export interface InstalledEquipment {
  uid: number;
  itemId: string;
  x: number; // normalized 0.06..0.94 of tank width
  y: number; // normalized 0.12..0.92 of water height
  rotation: number; // 0 or 180 flip
  enabled: boolean;
  condition: number; // 0..100
  status: EquipmentStatus;
  cooldownRemaining: number;
  chargesRemaining: number;
}

export interface LightingSettings {
  colorTint: string;
  brightness: number; // 0.35..1.4
  dayNightCycle: boolean;
}

export interface AutomationConfig {
  minGrassCarps: number;
  maxPopSellThreshold: number; // 0 = disabled
  sellTargetSpeciesId: number;
  autoFilterTurbidityThreshold: number;
  autoCoolTempThreshold: number;
  minCarpCoinReserve: number;
  autoMaintenance: boolean;
  allowSellLastSpecimen: boolean;
  autoTriggerDisasters: boolean;
}

export interface MarketplaceState {
  speciesDemand: Record<number, number>; // 0.45..1.45 price multiplier
  resourceDemand: Record<string, number>; // 0.45..1.35 price multiplier
  lastHeadline: string;
  totalSalesCC: number;
  totalCarpsSold: number;
}

export interface InspectionAuthorityDefinition {
  id: string;
  name: string;
  era: EraId;
  rewardCC: number;
  rewardEP: number;
  trophyItemId: string;
  description: string;
}

export interface InspectionLineItem {
  label: string;
  rating: string;
  passed: boolean;
}

export interface InspectionReport {
  id: number;
  authorityId: string;
  authorityName: string;
  day: number;
  overallResult: 'Pass' | 'Conditional Pass' | 'Fail';
  lines: InspectionLineItem[];
  rewardCC: number;
  rewardEP: number;
  unlockedTrophyId?: string;
}

export interface SimulationSettings {
  musicVolume: number;
  ambienceVolume: number;
  sfxVolume: number;
  muted: boolean;
  graphicsQuality: GraphicsQuality;
  particleLimit: number;
  sandboxImmortal: boolean;
  showDebugPanel: boolean;
}

export interface SimHistoryPoint {
  day: number;
  population: number;
  waterQuality: number;
  stability: number;
  ep: number;
  gdp: number;
  carpCoins?: number;
}

export interface SimulationSnapshot {
  day: number;
  simTimeSec: number;
  era: EraId;
  eraName: string;
  mode: GameMode;
  speed: number;
  paused: boolean;
  evolutionPoints: number;
  carpCoins: number;
  ccIncomePerSec: number;
  aquariumTier: number;
  maxPopulation: number;
  totalPopulation: number;
  individualPopulation: number;
  aggregatedPopulation: number;
  aggregatedBySpecies: Record<number, number>;
  currentBiomass: number;
  maxBiomass: number;
  overcrowded: boolean;
  overcrowdingSeverity: number; // 0..1
  energyProduced: number;
  energyConsumed: number;
  equipmentSlotsUsed: number;
  equipmentSlotsMax: number;
  decorationSlotsUsed: number;
  decorationSlotsMax: number;
  ownedInventory: Record<string, number>;
  installedEquipment: InstalledEquipment[];
  activeSubstrateId: string;
  lighting: LightingSettings;
  automation: AutomationConfig;
  marketplace: MarketplaceState;
  passedInspections: string[];
  latestInspection: InspectionReport | null;
  inspectionHistory: InspectionReport[];
  inspectionCooldownSec: number;
  expansionBannerTier: number | null;
  speciesPopulations: Record<number, number>;
  speciesDiscovered: number[];
  speciesUnlocked: number[];
  speciesAvailableToResearch: number[];
  discoveryDays: Record<number, number>;
  activeResearch: ResearchProgress | null;
  waterQuality: number;
  oxygen: number;
  stability: number;
  realityStability: number;
  planetaryTempC: number;
  economy: EconomyMetrics;
  resources: Record<string, ResourceState>;
  activeEvents: ActiveWorldEvent[];
  eventHistory: ActiveWorldEvent[];
  notifications: GameNotification[];
  achievements: string[];
  tutorial: TutorialState;
  prestige: PrestigeState;
  canResetUniverse: boolean;
  history: SimHistoryPoint[];
  selectedCarp: CarpAgent | null;
  diagnostics: {
    fps: number;
    tickMs: number;
    nodeCount: number;
    particleCount: number;
    hasInvalidValues: boolean;
  };
}

export interface SaveSlotData {
  version: number; // 1 (legacy) or 2 (Store & Expansion)
  slotId: string;
  savedAt: number;
  mode: GameMode;
  day: number;
  simTimeSec: number;
  era: EraId;
  evolutionPoints: number;
  carpCoins?: number;
  aquariumTier?: number;
  aggregatedBySpecies?: Record<number, number>;
  ownedInventory?: Record<string, number>;
  installedEquipment?: InstalledEquipment[];
  activeSubstrateId?: string;
  lighting?: LightingSettings;
  automation?: AutomationConfig;
  marketplace?: MarketplaceState;
  passedInspections?: string[];
  inspectionHistory?: InspectionReport[];
  rngState: number;
  speciesUnlocked: number[];
  speciesDiscovered: number[];
  discoveryDays: Record<number, number>;
  activeResearch: ResearchProgress | null;
  resources: Record<string, ResourceState>;
  carps: CarpAgent[];
  nodes: WorldResourceNode[];
  activeEvents: ActiveWorldEvent[];
  eventHistory: ActiveWorldEvent[];
  achievements: string[];
  tutorial: TutorialState;
  prestige: PrestigeState;
  economy: EconomyMetrics;
  history: SimHistoryPoint[];
  settings: SimulationSettings;
  nextEntityId: number;
}

export const ERA_INFO: Record<EraId, { roman: string; name: string; subtitle: string; color: string }> = {
  1: { roman: 'I', name: 'Natural Ecology', subtitle: 'A peaceful freshwater aquarium.', color: '#34d399' },
  2: { roman: 'II', name: 'Questionable Biology', subtitle: 'Architecture, fungi, and questionable therapy.', color: '#fbbf24' },
  3: { roman: 'III', name: 'The Underwater Economy', subtitle: 'Fiscal policy with fins.', color: '#f59e0b' },
  4: { roman: 'IV', name: 'The Age of Monsters', subtitle: 'Kaiju, robotics, and glowing burps.', color: '#fb7185' },
  5: { roman: 'V', name: 'Planetary Catastrophe', subtitle: 'Weather, orbits, and gravitational anomalies.', color: '#60a5fa' },
  6: { roman: 'VI', name: 'Crimes Against Reality', subtitle: 'Timelines, missing textures, and cosmic resets.', color: '#c084fc' },
};
