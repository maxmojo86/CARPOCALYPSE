import { SimulationEngine } from '../engine/SimulationEngine';
import { SPECIES, SPECIES_MAP } from '../data/species';
import { RESOURCE_MAP, RESOURCES } from '../data/resources';
import { AQUARIUM_TIERS, STORE_ITEMS } from '../data/store';
import { validateSaveData } from '../save/SaveManager';
import {
  CARP_ATLAS_SHEETS,
  CARP_LAYERED_RIGS,
  CARP_SPRITE_MANIFEST,
  CarpAtlasSheetKey,
  isValidLayeredRig,
  isValidSpriteFrame,
  validateCarpSpriteManifest,
} from '../data/carpAtlasManifest';
import {
  ALL_AQUARIUM_SPRITES,
  AQUARIUM_ATLAS_SHEETS,
  AQUARIUM_ENV_SPRITES,
  AQUARIUM_ITEM_SPRITES,
  AQUARIUM_RESOURCE_SPRITES,
  AQUARIUM_TIER_SPRITES,
  AquariumAtlasSheetKey,
  validateAquariumAtlasManifest,
} from '../data/aquariumAtlasManifest';
import {
  ALL_VIEWPORT_UI_SPRITES,
  HUD_CHROME_SPRITES,
  HUD_ICON_SPRITES,
  TIER_ID_TO_BACKDROP_ID,
  VIEWPORT_BACKDROP_SPRITES,
  VIEWPORT_FRAME_SPRITES,
  VIEWPORT_UI_SHEETS,
  ViewportUiSheetKey,
  validateViewportUiManifest,
} from '../data/viewportUiManifest';
import { carpAtlasManager } from '../rendering/CarpAtlasManager';
import { aquariumAtlasManager } from '../rendering/AquariumAtlasManager';
import { viewportUiAtlasManager } from '../rendering/ViewportUiAtlasManager';
import { AquariumRenderer } from '../rendering/AquariumRenderer';
import { ParticleSystem } from '../rendering/ParticleSystem';
import { drawCarp, resolveCarpRenderPath } from '../rendering/CarpRenderer';
import { getCarpVisualProfile } from '../rendering/CarpVisualProfile';
import {
  hasProceduralCoverageForVisual,
  SUPPORTED_PROCEDURAL_ACCESSORIES,
  SUPPORTED_PROCEDURAL_BODY_SHAPES,
  SUPPORTED_PROCEDURAL_SCALE_PATTERNS,
  SUPPORTED_PROCEDURAL_TAIL_STYLES,
} from '../rendering/CarpProceduralRenderer';
import { CarpAgent } from '../types/game';

function assert(cond: boolean, message: string): void {
  if (!cond) {
    throw new Error(`TEST FAILED: ${message}`);
  }
}

function runSuite(): void {
  console.log('=== CARPOCALYPSE Automated Ecosystem Verification ===');

  // 1. Test Era I Core Chain (Grass -> Grass Carp -> Algae -> Silver Carp -> Water Fleas -> Bighead -> Sludge -> Common -> Sediment -> Vacuum Carp)
  const sim = new SimulationEngine(999111);
  sim.startNewGame('classic', false);
  sim.dismissTutorial();

  assert(sim.resources.aquatic_grass.amount > 10, 'Aquarium starts with aquatic grass');

  // Introduce Grass Carp
  assert(sim.spawnCarp(1, true), 'Spawn Grass Carp');
  const grassBefore = sim.resources.aquatic_grass.totalConsumed;
  sim.stepFixedSteps(30 * 30); // 30 sim seconds
  assert(
    sim.resources.aquatic_grass.totalConsumed > grassBefore,
    'Grass Carp physically consumes aquatic grass'
  );
  assert(
    sim.resources.algae.totalProduced > 0,
    'Grass Carp waste causes algae growth'
  );

  // Boost algae slightly & introduce Silver Carp
  sim.spawnResource('algae', 25);
  assert(sim.spawnCarp(2, true), 'Spawn Silver Carp');
  sim.stepFixedSteps(30 * 30);
  assert(
    sim.resources.algae.totalConsumed > 0,
    'Silver Carp physically reduces algae'
  );
  assert(
    sim.resources.water_fleas.totalProduced > 0,
    'Silver Carp creates conditions producing water fleas'
  );

  // Introduce Bighead Carp
  sim.spawnResource('water_fleas', 25);
  assert(sim.spawnCarp(3, true), 'Spawn Bighead Carp');
  sim.stepFixedSteps(30 * 30);
  assert(
    sim.resources.water_fleas.totalConsumed > 0,
    'Bighead Carp consumes water fleas'
  );
  assert(
    sim.resources.organic_sludge.totalProduced > 0,
    'Bighead Carp produces organic sludge'
  );

  // Introduce Common Carp
  sim.spawnResource('organic_sludge', 25);
  assert(sim.spawnCarp(4, true), 'Spawn Common Carp');
  sim.stepFixedSteps(30 * 30);
  assert(
    sim.resources.organic_sludge.totalConsumed > 0,
    'Common Carp consumes organic sludge'
  );
  assert(
    sim.resources.suspended_sediment.totalProduced > 0,
    'Common Carp increases suspended sediment'
  );

  // Verify Vacuum Carp discovery from sediment
  sim.spawnResource('suspended_sediment', 20);
  sim.stepFixedSteps(30 * 3);
  const snap1 = sim.getSnapshot();
  assert(
    snap1.speciesAvailableToResearch.includes(5),
    'Suspended sediment unlocks Vacuum Carp (#05) for research in Evolution Lab'
  );
  console.log('✓ Era I ecological chain & Vacuum Carp unlock verified');

  // 2. Verify ALL 50 Species Input -> Output Chain End-to-End (1 through 50)
  assert(SPECIES.length === 50, 'Exactly 50 species defined');
  const visualFingerprints = new Set<string>();

  for (const spec of SPECIES) {
    assert(Boolean(RESOURCE_MAP[spec.consumes]), `Species #${spec.id} consumes valid resource ${spec.consumes}`);
    assert(Boolean(RESOURCE_MAP[spec.produces]), `Species #${spec.id} produces valid resource ${spec.produces}`);

    const fp = `${spec.visual.bodyShape}|${spec.visual.primaryColor}|${spec.visual.accessory}|${spec.visual.scalePattern}`;
    visualFingerprints.add(fp);

    const chainSim = new SimulationEngine(1000 + spec.id);
    chainSim.startNewGame('sandbox', false);
    chainSim.spawnResource(spec.consumes, 40);
    chainSim.spawnCarp(spec.id, true);
    chainSim.stepFixedSteps(30 * 28); // 28 seconds of autonomous movement, feeding, digesting, excreting

    assert(
      chainSim.resources[spec.consumes].totalConsumed > 0,
      `Species #${spec.id} (${spec.name}) consumes ${spec.consumes}`
    );
    assert(
      chainSim.resources[spec.produces].totalProduced > 0,
      `Species #${spec.id} (${spec.name}) produces ${spec.produces}`
    );
    assert(
      !chainSim.hasInvalidSimulationValues(),
      `Species #${spec.id} maintains valid numeric invariants`
    );
  }
  assert(
    visualFingerprints.size >= 45,
    `Distinct procedural visual identities across 50 species (got ${visualFingerprints.size})`
  );
  console.log('✓ All 50 species verified for autonomous feeding, byproduct production, and distinct visuals');

  // 3. Verify Legitimate Accelerated Progression through Research & Universe Reset
  const progSim = new SimulationEngine(424242);
  progSim.startNewGame('classic', false);
  progSim.dismissTutorial();
  progSim.evolutionPoints = 500000; // grant research budget to verify every unlock threshold sequentially
  for (const spec of SPECIES) {
    if (!progSim.speciesUnlocked.has(spec.id)) {
      progSim.spawnResource(spec.consumes, spec.unlockProblemThreshold + 5);
      progSim.stepFixedSteps(5);
      assert(progSim.startResearch(spec.id), `Start legitimate research for #${spec.id} ${spec.name}`);
      progSim.stepFixedSteps(Math.ceil((spec.researchDurationSec + 2) * 30));
      assert(progSim.speciesUnlocked.has(spec.id), `Research completed for #${spec.id} ${spec.name}`);
    }
  }
  assert(progSim.speciesUnlocked.size === 50, 'All 50 species legitimately reachable through research');
  assert(progSim.canResetUniverse(), 'Universe reset unlocked after Creator/Original Carp');
  assert(!progSim.hasInvalidSimulationValues(), 'No NaN/Inf/Negative after full 50-species progression');

  // Execute Universe Reset & verify permanent retention
  progSim.executeUniverseReset(['ep_multiplier', 'golden_glass']);
  assert(progSim.prestige.universeNumber === 2, 'Universe number incremented to 2');
  assert(progSim.prestige.permanentCarpediaIds.length === 50, 'Carpedia retained across universe reset');
  assert(progSim.achievements.has('here_we_go_again'), 'Universe reset achievement awarded');
  assert(progSim.speciesUnlocked.size === 1 && progSim.speciesUnlocked.has(1), 'Current universe species reset cleanly');
  console.log('✓ Full 50-species progression & New Universe Plus prestige verified');

  // 4. Verify Fast-Forward Consistency (1x vs 10x wall-time stepping)
  const sim1x = new SimulationEngine(777);
  sim1x.startNewGame('endless', false);
  sim1x.setSpeed(1);
  for (let i = 0; i < 300; i++) sim1x.advanceWallTime(1 / 30); // 10s sim time

  const sim10x = new SimulationEngine(777);
  sim10x.startNewGame('endless', false);
  sim10x.setSpeed(10);
  for (let i = 0; i < 30; i++) sim10x.advanceWallTime(1 / 30); // 10s sim time

  assert(
    Math.abs(sim1x.simTimeSec - sim10x.simTimeSec) < 0.05,
    'Fast-forward 10x matches 1x simulated duration'
  );
  assert(
    Math.abs(sim1x.resources.aquatic_grass.amount - sim10x.resources.aquatic_grass.amount) < 0.1,
    'Fast-forward 10x produces identical deterministic resource state as 1x'
  );
  console.log('✓ Fast-forward fixed-timestep parity verified');

  // 5. Verify Save/Load Round-Trip & Extinction Recovery
  const serialized = sim.serialize('slot1');
  assert(validateSaveData(serialized), 'Save schema validates cleanly');
  const loadedSim = new SimulationEngine(123);
  assert(loadedSim.loadFromSave(serialized, false), 'Save loads cleanly');
  assert(loadedSim.carps.length === sim.carps.length, 'Carp population preserved on load');
  assert(
    Math.abs(loadedSim.resources.algae.amount - sim.resources.algae.amount) < 0.001,
    'Resource amounts preserved on load'
  );

  // Extinction recovery test
  loadedSim.carps = [];
  loadedSim.evolutionPoints = 0;
  loadedSim.resources.aquatic_grass.amount = 0;
  loadedSim.triggerEmergencyRecovery();
  assert(loadedSim.carps.length >= 1, 'Emergency recovery restores starter carp');
  assert(loadedSim.resources.aquatic_grass.amount >= 25, 'Emergency recovery restores grass');
  console.log('✓ Save/Load serialization and extinction recovery verified');

  // ==================== STORE & EXPANSION UPDATE TESTS ====================

  // 6. CarpCoins Earning, Purchase Guards & Aquarium Expansion Tiers
  const storeSim = new SimulationEngine(555123);
  storeSim.startNewGame('classic', false);
  storeSim.dismissTutorial();
  storeSim.spawnCarp(1, true);
  storeSim.spawnCarp(1, true);
  const ccStart = storeSim.carpCoins;
  storeSim.stepFixedSteps(30 * 15); // 15s sim time
  assert(storeSim.carpCoins > ccStart, 'CarpCoins earned through active healthy gameplay');

  // Unaffordable / locked purchase must be blocked
  const failExpensive = storeSim.buyStoreItem('cos_warranty');
  assert(!failExpensive.ok, 'Locked/unaffordable cosmic item cannot be purchased early');

  // Buy Sponge Filter (100 CC) and verify deduction + installation + actual sediment removal & sludge output
  const ccBeforeBuy = storeSim.carpCoins;
  const buyFilter = storeSim.buyStoreItem('filter_sponge');
  assert(buyFilter.ok, 'Affordable Sponge Filter purchased successfully');
  assert(storeSim.carpCoins === ccBeforeBuy - 100, 'Purchase deducts exact CarpCoin price');
  const instFilter = storeSim.installEquipment('filter_sponge', 0.5, 0.85);
  assert(instFilter.ok, 'Sponge Filter installed cleanly');

  storeSim.spawnResource('suspended_sediment', 40);
  const sedBefore = storeSim.resources.suspended_sediment.totalConsumed;
  const sludgeBefore = storeSim.resources.organic_sludge.totalProduced;
  storeSim.stepFixedSteps(30 * 10);
  assert(
    storeSim.resources.suspended_sediment.totalConsumed > sedBefore,
    'Installed Sponge Filter actively removes suspended sediment'
  );
  assert(
    storeSim.resources.organic_sludge.totalProduced > sludgeBefore,
    'Installed Sponge Filter creates secondary organic sludge problem'
  );
  assert(
    storeSim.installedEquipment[0].condition < 100,
    'Active equipment degrades slowly over time'
  );
  console.log('✓ CarpCoins earning, purchase validation, filtration effects & side-effects verified');

  // 7. Energy Budget & Unpowered Equipment State
  storeSim.addCarpCoinsDebug(50000);
  storeSim.unlockEraDebug(3);
  assert(storeSim.buyStoreItem('filter_industrial').ok, 'Buy high-wattage Industrial Filter');
  assert(storeSim.installEquipment('filter_industrial').ok, 'Install Industrial Filter');
  storeSim.stepFixedSteps(15);
  const bioEq = storeSim.installedEquipment.find((e) => e.itemId === 'filter_industrial');
  assert(bioEq !== undefined && bioEq.status === 'no_energy', 'High-demand equipment enters no_energy without generator');

  assert(storeSim.buyStoreItem('pwr_solar').ok, 'Buy Solar Panel Array');
  assert(storeSim.installEquipment('pwr_solar').ok, 'Install Solar Panel Array');
  storeSim.stepFixedSteps(15);
  assert(bioEq!.status === 'operational', 'Power generator restores equipment to operational status');
  console.log('✓ Energy generation, demand budgets, and no_energy status verified');

  // 8. Aquarium Expansion Tier Upgrade & Preservation of Residents
  const boundsBefore = storeSim.getTankBounds();
  const carpsBeforeUpgrade = storeSim.carps.length;
  const upRes = storeSim.upgradeAquariumTier(2); // Family Aquarium
  assert(upRes.ok, 'Upgrade to Tier 2 Family Aquarium succeeds');
  const boundsAfter = storeSim.getTankBounds();
  assert(boundsAfter.width > boundsBefore.width, 'Aquarium expansion physically widens simulation bounds');
  assert(storeSim.getCurrentTier().maxPopulation === 40, 'Tier 2 increases max population to 40');
  assert(storeSim.carps.length === carpsBeforeUpgrade, 'All existing carps preserved during expansion');
  console.log('✓ Aquarium Tier expansion, bounds growth, and carp preservation verified');

  // 9. Biomass & Overcrowding Penalties (Without Instant Mass Death)
  const crowdSim = new SimulationEngine(888222);
  crowdSim.startNewGame('classic', false);
  crowdSim.dismissTutorial();
  crowdSim.unlockEraDebug(4);
  // Starter tank maxBiomass is 40; spawning 2 Atomic Bomb Carps (40 biomass each = 80) causes overcrowding
  assert(crowdSim.spawnCarp(28, true), 'Spawn first Atomic Bomb Carp');
  assert(crowdSim.spawnCarp(28, true), 'Spawn second Atomic Bomb Carp');
  assert(crowdSim.getOvercrowdingSeverity() > 0, 'Heavy biomass species triggers overcrowding warning');
  const o2BeforeCrowd = crowdSim.oxygen;
  crowdSim.stepFixedSteps(30 * 5);
  assert(crowdSim.oxygen < o2BeforeCrowd, 'Overcrowding reduces oxygen levels');
  assert(crowdSim.carps.length === 2, 'Overcrowding does not cause instant mass death');
  console.log('✓ Biomass weights and gradual overcrowding penalties verified');

  // 10. Large-Scale Population Simulation (5,000+ Carps in Tier 9 Planetary Aquarium)
  const bigSim = new SimulationEngine(314159);
  bigSim.startNewGame('sandbox', false);
  assert(bigSim.upgradeAquariumTier(9).ok, 'Jump to Tier 9 Planetary Aquarium in sandbox');
  const added = bigSim.spawnBulkCarps(1, 5000, true);
  assert(added === 5000, `Bulk spawned 5,000 carps (got ${added})`);
  assert(bigSim.getTotalPopulation() === 5000, 'Total population reports exact 5,000 without duplication');
  assert(bigSim.carps.length <= 110, 'Visual carp agents capped for 60 FPS performance');
  const tStart = performance.now();
  bigSim.stepFixedSteps(30 * 5); // 5 full sim seconds at 5,000 carps
  const elapsedMs = performance.now() - tStart;
  assert(!bigSim.hasInvalidSimulationValues(), '5,000-carp simulation maintains valid numeric invariants');
  assert(elapsedMs < 1500, `5,000-carp 5s simulation ran smoothly (${elapsedMs.toFixed(1)}ms)`);
  console.log(`✓ Large-scale 5,000-carp statistical aggregation verified (${elapsedMs.toFixed(1)}ms for 150 ticks)`);

  // 11. Marketplace Selling, Protected Flag & Supply/Demand Adjustment
  const mktSim = new SimulationEngine(246810);
  mktSim.startNewGame('classic', false);
  mktSim.dismissTutorial();
  mktSim.spawnCarp(1, true);
  mktSim.spawnCarp(1, true);
  const firstCarp = mktSim.carps[0];
  const secondCarp = mktSim.carps[1];
  mktSim.toggleCarpProtected(firstCarp.id);
  assert(!mktSim.sellCarp(firstCarp.id).ok, 'Protected carp cannot be sold');
  const priceBefore = mktSim.getCarpSellPrice(secondCarp.id);
  const sellRes = mktSim.sellCarp(secondCarp.id);
  assert(sellRes.ok && sellRes.earnedCC === priceBefore, 'Unprotected carp sold for quoted CC price');
  assert((mktSim.marketplace.speciesDemand[1] ?? 1) < 1, 'Selling carp reduces market demand to prevent exploits');
  console.log('✓ Marketplace selling, carp protection, and supply-demand dampening verified');

  // 12. Configurable Automation Rules (Auto-Seller respects protected & last specimen)
  const autoSim = new SimulationEngine(13579);
  autoSim.startNewGame('classic', false);
  autoSim.dismissTutorial();
  autoSim.unlockEraDebug(3);
  autoSim.addCarpCoinsDebug(50000);
  assert(autoSim.buyStoreItem('pwr_solar').ok && autoSim.installEquipment('pwr_solar').ok, 'Install power for automation');
  assert(autoSim.buyStoreItem('auto_seller').ok && autoSim.installEquipment('auto_seller').ok, 'Install Auto Carp Seller');
  autoSim.spawnCarp(1, true);
  autoSim.spawnCarp(1, true);
  autoSim.spawnCarp(1, true);
  autoSim.toggleCarpProtected(autoSim.carps[0].id);
  autoSim.updateAutomation({ maxPopSellThreshold: 1, sellTargetSpeciesId: 1, allowSellLastSpecimen: false });
  autoSim.stepFixedSteps(30 * 6);
  assert(autoSim.carps.length === 1, 'Auto-Seller trimmed excess carps while preserving final specimen');
  assert(autoSim.carps[0].protected === true, 'Auto-Seller preserved the protected carp');
  console.log('✓ Configurable automation rules and safety guards verified');

  // 13. Aquarium Inspection System
  const inspSim = new SimulationEngine(98765);
  inspSim.startNewGame('classic', false);
  inspSim.dismissTutorial();
  inspSim.spawnCarp(1, true);
  inspSim.spawnCarp(1, true);
  const ccBeforeInsp = inspSim.carpCoins;
  const inspRes = inspSim.runAquariumInspection('pet_shop');
  assert(inspRes.ok && inspRes.report !== undefined, 'Pet Shop inspection executed cleanly');
  assert(inspRes.report!.overallResult === 'Pass', 'Healthy starter tank passes Pet Shop inspection');
  assert(inspSim.carpCoins > ccBeforeInsp, 'Passing inspection awards CarpCoins');
  assert((inspSim.ownedInventory['trophy_golden_pebble'] ?? 0) >= 1, 'Passing inspection unlocks exclusive trophy decoration');
  console.log('✓ Aquarium Inspection evaluation, report generation, and trophy unlock verified');

  // 14. Save Schema v2 Round-Trip AND Legacy v1 Save Safe Migration
  const v2Save = storeSim.serialize('slot2');
  assert(v2Save.version === 2 && validateSaveData(v2Save), 'v2 save validates cleanly');
  const loadedV2 = new SimulationEngine(99);
  assert(loadedV2.loadFromSave(v2Save, false), 'v2 save loads cleanly');
  assert(loadedV2.aquariumTier === storeSim.aquariumTier, 'Aquarium tier preserved in v2 save');
  assert(loadedV2.installedEquipment.length === storeSim.installedEquipment.length, 'Installed equipment preserved in v2 save');
  assert(Math.abs(loadedV2.carpCoins - storeSim.carpCoins) < 1, 'CarpCoins preserved in v2 save');

  // Construct synthetic legacy v1 save with 28 carps (exceeding Starter Tier 1 max of 20)
  const legacyV1: any = {
    ...v2Save,
    version: 1,
    aquariumTier: undefined,
    carpCoins: undefined,
    installedEquipment: undefined,
    ownedInventory: undefined,
    carps: Array.from({ length: 28 }, (_, idx) => ({
      ...storeSim.carps[0],
      id: idx + 1,
      speciesId: 1,
    })),
  };
  assert(validateSaveData(legacyV1), 'Legacy v1 save passes schema validation');
  const migrated = new SimulationEngine(77);
  assert(migrated.loadFromSave(legacyV1, false), 'Legacy v1 save migrates cleanly');
  assert(migrated.aquariumTier >= 2, `Legacy v1 save with 28 carps auto-assigned safe Tier ${migrated.aquariumTier}`);
  assert(!migrated.getOvercrowdingSeverity(), 'Migrated v1 save starts without unfair overcrowding');
  assert(migrated.carpCoins > 0, 'Migrated v1 save receives era-appropriate starter CarpCoins');
  console.log('✓ v2 Save/Load persistence and legacy v1 save migration verified');

  // 15. Sprite Atlas Manifest Validation, Disambiguation, Non-Overlap & Procedural Fallback
  const manifestRes = validateCarpSpriteManifest();
  assert(
    manifestRes.valid,
    `All 50 species sprite mappings valid: ${manifestRes.errors.join('; ')}`
  );
  assert(Object.keys(CARP_ATLAS_SHEETS).length === 11, 'Exactly 11 carp sprite sheets registered');
  assert(Object.keys(CARP_SPRITE_MANIFEST).length === 50, 'All 50 species present in manifest');

  // Verify explicitly disambiguated pairs
  assert(
    CARP_SPRITE_MANIFEST[21].slug === 'kaiju_carp' &&
      CARP_SPRITE_MANIFEST[22].slug === 'godzilla_carp' &&
      CARP_SPRITE_MANIFEST[21].sheet === 'carps_21_25' &&
      CARP_SPRITE_MANIFEST[22].sheet === 'carps_21_25' &&
      CARP_SPRITE_MANIFEST[21].swim[0].y < CARP_SPRITE_MANIFEST[22].swim[0].y,
    '#21 Kaiju Carp and #22 Godzilla Carp mapped to distinct ordered rows'
  );
  assert(
    CARP_SPRITE_MANIFEST[28].slug === 'atomic_bomb_carp' &&
      CARP_SPRITE_MANIFEST[29].slug === 'nuclear_carp' &&
      CARP_SPRITE_MANIFEST[28].sheet === 'carps_26_30' &&
      CARP_SPRITE_MANIFEST[29].sheet === 'carps_26_30' &&
      CARP_SPRITE_MANIFEST[28].swim[0].y < CARP_SPRITE_MANIFEST[29].swim[0].y,
    '#28 Atomic Bomb Carp and #29 Nuclear Carp mapped to distinct ordered rows'
  );
  assert(
    CARP_SPRITE_MANIFEST[43].slug === 'god_carp' &&
      CARP_SPRITE_MANIFEST[50].slug === 'original_carp' &&
      CARP_SPRITE_MANIFEST[43].sheet === 'carps_41_45' &&
      CARP_SPRITE_MANIFEST[50].sheet === 'carps_46_50',
    '#43 God Carp and #50 Original Carp mapped to distinct sheets and slugs'
  );

  // Verify zero AABB overlap among all 200 animation frames on each sheet
  for (const sheet of Object.values(CARP_ATLAS_SHEETS)) {
    const rects: Array<{ label: string; x: number; y: number; w: number; h: number }> = [];
    for (const id of sheet.speciesIds) {
      const entry = CARP_SPRITE_MANIFEST[id];
      assert(entry.slug === SPECIES_MAP[id].slug, `Slug match for #${id}`);
      entry.swim.forEach((f, idx) =>
        rects.push({ label: `#${id}.swim[${idx}]`, x: f.x, y: f.y, w: f.w, h: f.h })
      );
      rects.push({
        label: `#${id}.feed`,
        x: entry.feed.x,
        y: entry.feed.y,
        w: entry.feed.w,
        h: entry.feed.h,
      });
    }
    for (let i = 0; i < rects.length; i++) {
      for (let j = i + 1; j < rects.length; j++) {
        const a = rects[i];
        const b = rects[j];
        const overlap =
          a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
        assert(!overlap, `No animation crop overlap on ${sheet.key}: ${a.label} vs ${b.label}`);
      }
    }
  }

  // Verify crop validator rejects bad rects
  assert(!isValidSpriteFrame({ x: -1, y: 0, w: 50, h: 50, pivotX: 0.5, pivotY: 0.5 }, 1536, 1024), 'Negative x rejected');
  assert(!isValidSpriteFrame({ x: 1500, y: 0, w: 50, h: 50, pivotX: 0.5, pivotY: 0.5 }, 1536, 1024), 'Out-of-bounds crop rejected');
  assert(!isValidSpriteFrame({ x: 0, y: 0, w: 0, h: 50, pivotX: 0.5, pivotY: 0.5 }, 1536, 1024), 'Zero-width crop rejected');

  // Verify missing/unloaded asset gracefully resolves to null (procedural fallback) without throwing
  carpAtlasManager.setSimulatedMissingSheet('carps_01_04', true);
  assert(
    carpAtlasManager.resolveSpeciesFrame(1, 'swim1') === null,
    'Missing sheet returns null for procedural fallback'
  );
  carpAtlasManager.setSimulatedMissingSheet('carps_01_04', false);
  const unsub = carpAtlasManager.subscribeSpeciesAtlas(1, () => {});
  unsub();
  console.log('✓ Sprite atlas manifest (50/50), non-overlapping crops, validation & fallback verified');

  // 16. Data-Driven Visual Builder, Layered Rigs, 3-Path Fallback & Procedural Coverage
  const declaredShapes = new Set(SPECIES.map((s) => s.visual.bodyShape));
  const declaredTails = new Set(SPECIES.map((s) => s.visual.tailStyle));
  const declaredPatterns = new Set(SPECIES.map((s) => s.visual.scalePattern));
  const declaredAccessories = new Set(SPECIES.map((s) => s.visual.accessory));

  assert(
    SUPPORTED_PROCEDURAL_BODY_SHAPES.length === 12 && declaredShapes.size === 12,
    `All 12 body shapes declared (${declaredShapes.size}) and supported (${SUPPORTED_PROCEDURAL_BODY_SHAPES.length})`
  );
  assert(
    SUPPORTED_PROCEDURAL_TAIL_STYLES.length === 6 && declaredTails.size === 6,
    `All 6 tail styles declared (${declaredTails.size}) and supported (${SUPPORTED_PROCEDURAL_TAIL_STYLES.length})`
  );
  assert(
    SUPPORTED_PROCEDURAL_SCALE_PATTERNS.length === 10 && declaredPatterns.size === 10,
    `All 10 scale patterns declared (${declaredPatterns.size}) and supported (${SUPPORTED_PROCEDURAL_SCALE_PATTERNS.length})`
  );
  assert(
    SUPPORTED_PROCEDURAL_ACCESSORIES.length === declaredAccessories.size,
    `All ${declaredAccessories.size} accessories covered by procedural renderer`
  );

  for (const spec of SPECIES) {
    const cov = hasProceduralCoverageForVisual(spec.visual);
    assert(cov.bodyShape, `Procedural bodyShape coverage for #${spec.id} (${spec.visual.bodyShape})`);
    assert(cov.tailStyle, `Procedural tailStyle coverage for #${spec.id} (${spec.visual.tailStyle})`);
    assert(cov.scalePattern, `Procedural scalePattern coverage for #${spec.id} (${spec.visual.scalePattern})`);
    assert(cov.accessory, `Procedural accessory coverage for #${spec.id} (${spec.visual.accessory})`);
    const profile = getCarpVisualProfile(spec.id);
    assert(profile !== null && profile.slug === spec.slug, `Visual profile built for #${spec.id}`);
  }

  // Distinct Time Carp (#40) vs Multiverse Carp (#41) echo variants
  assert(
    getCarpVisualProfile(40)?.echoVariant === 'time_trail' &&
      getCarpVisualProfile(41)?.echoVariant === 'multiverse_split',
    '#40 Time Carp and #41 Multiverse Carp have distinct echo variants'
  );

  // Layered rig manifest validation & negative validation checks
  const rigIds = Object.keys(CARP_LAYERED_RIGS).map(Number);
  assert(rigIds.length >= 6 && manifestRes.layeredRigCount === rigIds.length, 'Verified layered rigs registered and validated');
  for (const id of rigIds) {
    const entry = CARP_SPRITE_MANIFEST[id];
    const sheet = CARP_ATLAS_SHEETS[entry.sheet];
    assert(
      isValidLayeredRig(entry.layeredRig, sheet.width, sheet.height),
      `Layered rig for #${id} (${entry.slug}) passes validation`
    );
  }
  const sampleRig = CARP_LAYERED_RIGS[1]!;
  assert(
    !isValidLayeredRig({ ...sampleRig, torso: { ...sampleRig.torso, w: 0 } }, 1536, 1024),
    'Malformed layered rig with empty torso rejected'
  );
  assert(
    !isValidLayeredRig(
      { ...sampleRig, mouthOpen: { ...sampleRig.mouthOpen, rect: { ...sampleRig.mouthOpen.rect, x: 1600 } } },
      1536,
      1024
    ),
    'Malformed layered rig with out-of-bounds mouth crop rejected'
  );

  // Exercise 3-path selection & fallback chain (layered_rig -> complete_sprite -> procedural)
  const fakeImg = {} as HTMLImageElement;
  for (const sheetKey of Object.keys(CARP_ATLAS_SHEETS) as CarpAtlasSheetKey[]) {
    const def = CARP_ATLAS_SHEETS[sheetKey];
    carpAtlasManager.registerMockSheetForTesting(sheetKey, fakeImg, def.width, def.height);
  }

  assert(resolveCarpRenderPath(1) === 'layered_rig', '#1 Grass Carp selects layered_rig when atlas loaded');
  assert(resolveCarpRenderPath(15) === 'layered_rig', '#15 Communist Carp selects layered_rig when atlas loaded');
  assert(resolveCarpRenderPath(29) === 'layered_rig', '#29 Nuclear Carp selects layered_rig when atlas loaded');
  assert(resolveCarpRenderPath(13) === 'complete_sprite', '#13 Inflation Carp reuses complete_sprite frames');
  assert(resolveCarpRenderPath(1, { lodLow: true }) === 'complete_sprite', 'Low LOD uses single complete_sprite pose');
  assert(resolveCarpRenderPath(1, { preferPortraitPose: true }) === 'complete_sprite', 'Static portrait uses complete_sprite hero pose');

  // Simulated missing/invalid parts fallback: layered_rig -> complete_sprite -> procedural
  carpAtlasManager.setSimulatedInvalidRigSpecies(1, true);
  assert(
    resolveCarpRenderPath(1) === 'complete_sprite',
    'Invalid/incomplete rig parts fall back to complete_sprite preserving #1'
  );
  carpAtlasManager.setSimulatedMissingSheet('carps_01_04', true);
  assert(
    resolveCarpRenderPath(1) === 'procedural',
    'Missing sheet falls back to procedural preserving #1'
  );
  carpAtlasManager.setSimulatedInvalidRigSpecies(1, false);
  carpAtlasManager.setSimulatedMissingSheet('carps_01_04', false);
  assert(resolveCarpRenderPath(1) === 'layered_rig', '#1 recovers back to layered_rig once restored');

  // Mock 2D CanvasRenderingContext2D to verify drawing across all paths, facings, states, and read-only safety
  const drawCalls: Array<{ op: string; args: unknown[] }> = [];
  const noopGrad = { addColorStop: () => {} };
  const mockCtx = {
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    font: '',
    globalCompositeOperation: 'source-over',
    save: () => drawCalls.push({ op: 'save', args: [] }),
    restore: () => drawCalls.push({ op: 'restore', args: [] }),
    translate: (...args: unknown[]) => drawCalls.push({ op: 'translate', args }),
    scale: (...args: unknown[]) => drawCalls.push({ op: 'scale', args }),
    rotate: (...args: unknown[]) => drawCalls.push({ op: 'rotate', args }),
    beginPath: () => {},
    closePath: () => {},
    moveTo: () => {},
    lineTo: () => {},
    quadraticCurveTo: () => {},
    bezierCurveTo: () => {},
    arc: () => {},
    ellipse: () => {},
    rect: () => {},
    clip: () => {},
    fill: () => {},
    stroke: () => {},
    fillRect: () => {},
    strokeRect: () => {},
    clearRect: () => {},
    fillText: () => {},
    setLineDash: () => {},
    createLinearGradient: () => noopGrad,
    createRadialGradient: () => noopGrad,
    drawImage: (...args: unknown[]) => drawCalls.push({ op: 'drawImage', args }),
  } as unknown as CanvasRenderingContext2D;

  const makeAgent = (speciesId: number, overrides: Partial<CarpAgent> = {}): CarpAgent => ({
    id: 100 + speciesId,
    speciesId,
    x: 420,
    y: 260,
    vx: 45,
    vy: -5,
    facing: 1,
    angle: 0.05,
    age: 3,
    health: 100,
    hunger: 30,
    energy: 85,
    reproductionReadiness: 20,
    state: 'exploring',
    stateTimer: 1.5,
    targetNodeId: null,
    targetX: 500,
    targetY: 260,
    stomachBuffer: 1,
    lifetimeConsumed: 2,
    lifetimeProduced: 1,
    offspringCount: 0,
    swimPhase: 1.25,
    mouthOpen: 0.1,
    glowPulse: 0.3,
    inflateScale: 1,
    hurtFlash: 0,
    quipIndex: 0,
    ...overrides,
  });

  // Exercise layered rig species in both directions, feeding, selection, silhouette, dying, low LOD & inflation
  for (const rigId of [1, 14, 15, 29]) {
    for (const facing of [1, -1] as const) {
      const agent = makeAgent(rigId, {
        facing,
        state: facing === 1 ? 'feeding' : 'exploring',
        mouthOpen: facing === 1 ? 0.95 : 0.05,
        inflateScale: rigId === 1 ? 1.32 : 1.0,
      });
      const snapshotBefore = JSON.stringify(agent);
      drawCalls.length = 0;
      drawCarp(mockCtx, agent, { selected: true, timeSec: 2.5 });
      const rigImageCalls = drawCalls.filter((c) => c.op === 'drawImage').length;
      assert(rigImageCalls >= 6, `Layered rig #${rigId} facing ${facing} draws >= 6 independent parts (got ${rigImageCalls})`);
      assert(JSON.stringify(agent) === snapshotBefore, `drawCarp is strictly read-only for layered rig #${rigId}`);

      // Silhouette + Low LOD + Dying fade
      drawCarp(mockCtx, agent, { silhouette: true, timeSec: 2.5 });
      drawCarp(mockCtx, agent, { lodLow: true, timeSec: 2.5 });
      drawCarp(mockCtx, makeAgent(rigId, { facing, state: 'dying', stateTimer: 0.8 }), { timeSec: 2.5 });
    }
  }

  // Verify #13 Inflation Carp inflateScale signal & #40 vs #41 distinct echoes
  const inflated13 = makeAgent(13, { inflateScale: 1.45, state: 'feeding', mouthOpen: 0.9 });
  drawCarp(mockCtx, inflated13, { selected: true, timeSec: 4.0 });
  drawCalls.length = 0;
  drawCarp(mockCtx, makeAgent(40, { facing: 1 }), { timeSec: 3.1 });
  const timeDrawCount = drawCalls.filter((c) => c.op === 'drawImage').length;
  assert(timeDrawCount === 3, `#40 Time Carp renders 2 trailing echoes + main sprite (got ${timeDrawCount})`);

  drawCalls.length = 0;
  drawCarp(mockCtx, makeAgent(41, { facing: -1 }), { timeSec: 3.1 });
  const multiDrawCount = drawCalls.filter((c) => c.op === 'drawImage').length;
  assert(multiDrawCount === 3, `#41 Multiverse Carp renders 2 split echoes + main sprite (got ${multiDrawCount})`);

  // Exercise all 50 species on Path 3 (procedural) to ensure zero runtime errors on every shape & accessory
  for (const spec of SPECIES) {
    const agent = makeAgent(spec.id, {
      facing: spec.id % 2 === 0 ? -1 : 1,
      mouthOpen: spec.id % 3 === 0 ? 0.85 : 0,
      inflateScale: spec.id === 13 ? 1.38 : 1,
      hurtFlash: spec.id % 7 === 0 ? 0.4 : 0,
    });
    const before = JSON.stringify(agent);
    drawCarp(mockCtx, agent, { forceProcedural: true, selected: spec.id === 1, timeSec: 5.2 });
    assert(JSON.stringify(agent) === before, `Procedural drawCarp is strictly read-only for #${spec.id}`);
  }

  carpAtlasManager.clearMockSheetsForTesting();
  console.log('✓ Data-driven 3-path renderer, layered rigs, fallback chain, and 100% procedural trait coverage verified');

  // 17. Aquarium Sprite Atlases (15 sheets / 148 sprites): Exact-ID Coverage, Crop Integrity, & Renderer Integration
  const aqVal = validateAquariumAtlasManifest();
  assert(aqVal.valid, `Aquarium atlas manifest valid (errors: ${aqVal.errors.join('; ')})`);
  assert(aqVal.totalSprites === 148, `Expected 148 aquarium sprites, got ${aqVal.totalSprites}`);
  assert(aqVal.itemCount === STORE_ITEMS.length && STORE_ITEMS.length === 73, 'All 73 STORE_ITEMS mapped by exact ID');
  assert(aqVal.tierCount === AQUARIUM_TIERS.length && AQUARIUM_TIERS.length === 12, 'All 12 AQUARIUM_TIERS mapped by exact ID');
  assert(aqVal.resourceCount === RESOURCES.length && RESOURCES.length === 51, 'All 51 RESOURCES mapped by exact ID');
  assert(aqVal.envCount === 12 && Object.keys(AQUARIUM_ENV_SPRITES).length === 12, 'All 12 E01 environment sprites mapped');
  assert(aqVal.overlappingPairs.length === 0, 'Zero overlapping crops across all 15 aquarium sheets');
  assert(aqVal.outOfBoundsIds.length === 0, 'Zero out-of-bounds crops across all 15 aquarium sheets');

  // Verify items sharing an iconStyle (inspection trophies) each get distinct sprite crops
  const t1 = AQUARIUM_ITEM_SPRITES.trophy_golden_pebble.rect;
  const t2 = AQUARIUM_ITEM_SPRITES.trophy_fiscal_plaque.rect;
  const t3 = AQUARIUM_ITEM_SPRITES.trophy_reality_seal.rect;
  assert(
    t1.x !== t2.x && t2.x !== t3.x && t1.x !== t3.x,
    'All 3 inspection trophies have distinct sprite crops despite sharing iconStyle=trophy'
  );

  // Verify all 5 substrates carry verified interior tile rects
  for (const subId of ['sub_gravel', 'sub_sand', 'sub_aquasoil', 'sub_basalt', 'sub_starlight']) {
    assert(Boolean(AQUARIUM_ITEM_SPRITES[subId]?.substrateTileRect), `Substrate ${subId} has verified interior tile rect`);
  }

  // Verify AquariumAtlasManager resolution when loaded and graceful null fallback when missing
  const fakeAqImg = {} as HTMLImageElement;
  for (const sheetKey of Object.keys(AQUARIUM_ATLAS_SHEETS) as AquariumAtlasSheetKey[]) {
    aquariumAtlasManager.setSheetOverrideForTest(sheetKey, fakeAqImg);
  }
  for (const entry of ALL_AQUARIUM_SPRITES) {
    assert(aquariumAtlasManager.resolveSpriteById(entry.id) !== null, `Sprite ${entry.id} resolves when sheet loaded`);
  }
  assert(aquariumAtlasManager.resolveItemSprite('filter_sponge') !== null, 'filter_sponge resolves');
  assert(aquariumAtlasManager.resolveTierSprite('multiversal_aquarium') !== null, 'multiversal_aquarium resolves');
  assert(aquariumAtlasManager.resolveResourceSprite('buildings') !== null, 'buildings resource resolves');
  assert(aquariumAtlasManager.resolveEnvSprite('soft_caustic_light_rays') !== null, 'E01 caustic rays resolve');

  // Missing sheet gracefully falls back to null
  aquariumAtlasManager.setSheetOverrideForTest('S01_Filtration', null);
  assert(aquariumAtlasManager.resolveItemSprite('filter_sponge') === null, 'Missing S01 falls back cleanly to null');
  aquariumAtlasManager.setSheetOverrideForTest('S01_Filtration', fakeAqImg);

  // Exercise AquariumRenderer end-to-end with Sponge Filter, substrate change, late-era gear, tank upgrade, placement preview, & resource nodes
  const aqSim = new SimulationEngine(5150);
  aqSim.startNewGame('classic', false);
  aqSim.dismissTutorial();
  aqSim.addCarpCoinsDebug(500000000);
  aqSim.unlockEraDebug(6);

  assert(aqSim.buyStoreItem('filter_sponge').ok, 'Buy Sponge Filter');
  const placeRes = aqSim.installEquipment('filter_sponge', 0.3, 0.88);
  assert(placeRes.ok, 'Place Sponge Filter in aquarium');
  assert(aqSim.buyStoreItem('sub_starlight').ok && aqSim.setActiveSubstrate('sub_starlight'), 'Buy and switch substrate to Starlight');
  assert(aqSim.buyStoreItem('filter_reality').ok && aqSim.installEquipment('filter_reality', 0.72, 0.5).ok, 'Buy and install late-era Reality Filter');
  assert(aqSim.upgradeAquariumTier(2).ok && aqSim.aquariumTier === 2, 'Upgrade aquarium tank to Tier 2');
  aqSim.spawnResource('buildings', 30);
  aqSim.spawnResource('glaciers', 20);
  aqSim.spawnResource('missing_textures', 25);
  aqSim.advanceWallTime(0.5);

  const fullMockCtx = {
    ...mockCtx,
    roundRect: () => {},
    transform: () => {},
    createPattern: () => ({}),
    measureText: (t: string) => ({ width: t.length * 7 }),
    textAlign: 'left',
    lineCap: 'butt',
  } as unknown as CanvasRenderingContext2D;

  const renderer = new AquariumRenderer();
  const particles = new ParticleSystem(64);
  drawCalls.length = 0;
  renderer.render(fullMockCtx, 1280, 720, aqSim, particles, 4.2, {
    itemId: 'filter_sponge',
    worldX: 520,
    worldY: 540,
    rotation: 0,
  });
  const aqDrawImages = drawCalls.filter((c) => c.op === 'drawImage').length;
  assert(aqDrawImages >= 12, `AquariumRenderer draws equipment, preview, resources, and E01 scenery sprites (got ${aqDrawImages} drawImage calls)`);

  // Also test procedural fallback render when atlases are unavailable
  aquariumAtlasManager.clearOverridesForTest();
  for (const sheetKey of Object.keys(AQUARIUM_ATLAS_SHEETS) as AquariumAtlasSheetKey[]) {
    aquariumAtlasManager.setSheetOverrideForTest(sheetKey, null);
  }
  renderer.render(fullMockCtx, 1280, 720, aqSim, particles, 4.5, {
    itemId: 'filter_sponge',
    worldX: 520,
    worldY: 540,
  });
  aquariumAtlasManager.clearOverridesForTest();
  assert(Object.keys(AQUARIUM_RESOURCE_SPRITES).length === 51 && Object.keys(AQUARIUM_TIER_SPRITES).length === 12, 'Resource and tier maps complete');
  console.log('✓ Aquarium sprite atlases (15 sheets / 148 sprites), distinct trophy mapping, renderer integration & fallback verified');

  // 18. Viewport & UI Kit Atlas Manifest (6 sheets / 52 sprites), Stationary Tier Frames & Backdrops
  const vpVal = validateViewportUiManifest();
  assert(
    vpVal.valid && vpVal.totalSprites === 52,
    `Viewport & UI manifest valid with 52 sprites (got ${vpVal.totalSprites}, errors: ${vpVal.errors.join('; ')})`
  );
  assert(
    vpVal.frameCount === 12 &&
      vpVal.backdropCount === 4 &&
      vpVal.chromeCount === 16 &&
      vpVal.iconCount === 20 &&
      ALL_VIEWPORT_UI_SPRITES.length === 52,
    'Viewport & UI breakdown: 12 frames, 4 backdrops, 16 HUD chrome, 20 icons'
  );

  // Verify every AQUARIUM_TIERS ID maps cleanly to a transparent frame and interior-cropped backdrop
  for (const tier of AQUARIUM_TIERS) {
    const frameEntry = VIEWPORT_FRAME_SPRITES[tier.id];
    assert(Boolean(frameEntry), `Frame exists for tier ${tier.id}`);
    const bdId = TIER_ID_TO_BACKDROP_ID[tier.id];
    const bdEntry = VIEWPORT_BACKDROP_SPRITES[bdId];
    assert(Boolean(bdEntry), `Backdrop exists for tier ${tier.id}`);
    if (bdEntry.hasPaintedBorder) {
      assert(
        bdEntry.interiorRect.w < bdEntry.rect.w && bdEntry.interiorRect.h < bdEntry.rect.h,
        `Framed backdrop "${bdId}" crops to borderless interiorRect`
      );
    }
  }
  assert(
    Object.keys(HUD_CHROME_SPRITES).length === 16 && Object.keys(HUD_ICON_SPRITES).length === 20,
    'All 16 HUD chrome sprites and 20 HUD/toolbar icons registered'
  );

  // Verify graceful null fallback while unloaded, then load test overrides for all 6 sheets
  viewportUiAtlasManager.resetForTests();
  assert(
    viewportUiAtlasManager.resolveFrameSprite('starter_tank') === null &&
      viewportUiAtlasManager.resolveBackdropForTier('starter_tank') === null,
    'Unloaded Viewport & UI sheets fall back cleanly to null'
  );

  const fakeVpImg = { width: 1774, height: 1122 } as unknown as CanvasImageSource;
  for (const sheetKey of Object.keys(VIEWPORT_UI_SHEETS) as ViewportUiSheetKey[]) {
    viewportUiAtlasManager.setTestImageOverride(sheetKey, fakeVpImg);
  }

  // Verify Starter, Aquaculture Pond, and Multiversal tiers resolve distinct container frames & backdrops,
  // render INSIDE the world camera transform so they scale/pan as the aquarium container itself,
  // and update immediately on tier upgrades or save loads!
  const vpSim = new SimulationEngine(9090);
  vpSim.startNewGame('classic', false);
  vpSim.dismissTutorial();
  vpSim.addCarpCoinsDebug(9e12);
  vpSim.unlockEraDebug(6);

  const vpRenderer = new AquariumRenderer();
  const vpParticles = new ParticleSystem(32);

  // Track transform stack depth & current world->screen transform so we verify the container frame scales with zoom!
  let saveDepth = 0;
  let curScale = 1;
  let curTx = 0;
  let curTy = 0;
  const xformStack: Array<{ scale: number; tx: number; ty: number }> = [];
  const frameDrawLog: Array<{
    depth: number;
    sx: number;
    sy: number;
    dx: number;
    dy: number;
    dw: number;
    dh: number;
    screenX: number;
    screenY: number;
    screenW: number;
    screenH: number;
  }> = [];
  const trackedCtx = {
    ...fullMockCtx,
    save: () => {
      saveDepth++;
      xformStack.push({ scale: curScale, tx: curTx, ty: curTy });
    },
    restore: () => {
      saveDepth--;
      const prev = xformStack.pop();
      if (prev) {
        curScale = prev.scale;
        curTx = prev.tx;
        curTy = prev.ty;
      }
    },
    translate: (x: number, y: number) => {
      curTx += x * curScale;
      curTy += y * curScale;
    },
    scale: (sx: number, _sy: number) => {
      curScale *= sx;
    },
    drawImage: (_img: unknown, sx: number, sy: number, _sw: number, _sh: number, dx: number, dy: number, dw: number, dh: number) => {
      frameDrawLog.push({
        depth: saveDepth,
        sx,
        sy,
        dx,
        dy,
        dw,
        dh,
        screenX: curTx + dx * curScale,
        screenY: curTy + dy * curScale,
        screenW: dw * curScale,
        screenH: dh * curScale,
      });
    },
  } as unknown as CanvasRenderingContext2D;

  const checkTierFrame = (expectedTierId: string, panX: number, panY: number, zoom: number) => {
    assert(vpSim.getCurrentTier().id === expectedTierId, `Active tier is ${expectedTierId}`);
    vpRenderer.camera.x = panX;
    vpRenderer.camera.y = panY;
    vpRenderer.camera.zoom = zoom;
    vpRenderer.camera.targetZoom = zoom;
    frameDrawLog.length = 0;
    saveDepth = 0;
    curScale = 1;
    curTx = 0;
    curTy = 0;
    xformStack.length = 0;
    vpRenderer.render(trackedCtx, 1280, 720, vpSim, vpParticles, 1.5);
    assert(saveDepth === 0, `Balanced ctx save/restore for ${expectedTierId}`);
    // The final 8 drawImage calls are the world-space 8-slice aquarium container frame
    // (depth === 2: outer world camera transform save + drawWorldAquariumContainerFrame save)
    const containerCalls = frameDrawLog.slice(-8);
    const frameEntry = VIEWPORT_FRAME_SPRITES[expectedTierId];
    const layout = vpRenderer.computeWorldContainerFrameLayout(vpSim.getTankBounds(), frameEntry);
    assert(
      containerCalls.length === 8 &&
        containerCalls.every((c) => c.depth === 2) &&
        containerCalls[0].sx === frameEntry.rect.x &&
        containerCalls[0].sy === frameEntry.rect.y &&
        Math.abs(containerCalls[0].dx - layout.outerX) < 0.01 &&
        Math.abs(containerCalls[0].dy - layout.outerY) < 0.01 &&
        Math.abs(containerCalls[1].dw - layout.openW) < 0.01,
      `World-space container frame for "${expectedTierId}" drawn inside camera transform (depth=2) aligned to tank opening`
    );
    // Verify screenToWorld still matches camera transform exactly
    const wCenter = vpRenderer.screenToWorld(640, 360, 1280, 720);
    assert(
      Math.abs(wCenter.x - vpRenderer.camera.x) < 0.01 && Math.abs(wCenter.y - vpRenderer.camera.y) < 0.01,
      `screenToWorld preserved for ${expectedTierId}`
    );
    return containerCalls;
  };

  const starterZoomOut = checkTierFrame('starter_tank', 640, 360, 0.7);
  const starterZoomIn = checkTierFrame('starter_tank', 640, 360, 1.4);
  assert(
    Math.abs(starterZoomIn[1].screenW / starterZoomOut[1].screenW - 2.0) < 0.01 &&
      Math.abs(starterZoomIn[0].screenH / starterZoomOut[0].screenH - 2.0) < 0.01,
    'Aquarium container frame scales 1:1 with camera zoom when zooming in and out'
  );

  // Upgrade to Tier 5 (Aquaculture Pond) and verify immediate frame & outdoor_reserve backdrop switch
  for (let t = 2; t <= 5; t++) {
    assert(vpSim.upgradeAquariumTier(t).ok, `Upgrade to tier ${t}`);
  }
  checkTierFrame('aquaculture_pond', 1100, 550, 0.55);

  // Upgrade to Tier 12 (Multiversal Aquarium), save, reload into a fresh engine, and verify frame immediately matches!
  for (let t = 6; t <= 12; t++) {
    assert(vpSim.upgradeAquariumTier(t).ok, `Upgrade to tier ${t}`);
  }
  checkTierFrame('multiversal_aquarium', 2400, 1200, 0.25);

  const savedTier12 = vpSim.serialize('slot1');
  const reloadedSim = new SimulationEngine(9091);
  assert(reloadedSim.loadFromSave(savedTier12, false), 'Reload Tier 12 save');
  assert(reloadedSim.getCurrentTier().id === 'multiversal_aquarium', 'Reloaded save immediately resolves multiversal_aquarium frame');
  const resolvedReloadFrame = viewportUiAtlasManager.resolveFrameSprite(reloadedSim.getCurrentTier().id);
  assert(resolvedReloadFrame?.entry.id === 'multiversal_aquarium', 'Loaded save immediately resolves multiversal_aquarium frame sprite');

  viewportUiAtlasManager.resetForTests();
  console.log('✓ Viewport & UI kit (6 sheets / 52 sprites), world-space scaling 12-tier container frames, interior backdrops & save reload verified');

  console.log('=== ALL CARPOCALYPSE SIMULATION TESTS PASSED ===');
}

runSuite();
