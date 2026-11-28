import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Cpu,
  Flame,
  Lock,
  MapPin,
  Power,
  RotateCw,
  Search,
  Shield,
  ShieldAlert,
  ShoppingBag,
  Sparkles,
  Store,
  Sun,
  Trash2,
  Wrench,
  X,
  Zap,
} from 'lucide-react';
import { SimulationEngine } from '../engine/SimulationEngine';
import {
  EquipmentStatus,
  SimulationSnapshot,
  StoreCategory,
  StoreItemDefinition,
} from '../types/game';
import {
  AQUARIUM_TIERS,
  AQUARIUM_TIER_MAP,
  STORE_CATEGORY_LABELS,
  STORE_ITEMS,
  STORE_ITEM_MAP,
  getSpeciesBiomass,
} from '../data/store';
import { SPECIES, SPECIES_MAP } from '../data/species';
import { RESOURCES } from '../data/resources';
import { INSPECTION_AUTHORITIES } from '../data/inspections';
import { AquariumTierThumbnail, ItemThumbnail } from './ItemThumbnail';
import { ShopkeeperBanner } from './ShopkeeperBanner';
import {
  UiButton,
  UiIcon,
  UiMeter,
  UiNineSlicePanel,
  UiPriceCapsule,
  UiTab,
} from './UiKit';

type StoreSubTab = 'shop' | 'inventory' | 'marketplace' | 'automation' | 'inspections';
type ShopFilter = 'all' | 'affordable' | 'unlocked' | 'owned';

interface StorePanelProps {
  engine: SimulationEngine;
  snapshot: SimulationSnapshot;
  onClose: () => void;
  onStartPlacement: (itemId: string) => void;
  onRefresh: () => void;
}

const ALL_CATEGORIES: StoreCategory[] = [
  'aquariums',
  'filtration',
  'aeration',
  'lighting',
  'substrate',
  'decorations',
  'automation',
  'research',
  'industrial',
  'disaster',
  'cosmic',
];

const LIGHTING_PRESETS = [
  { label: 'Fresh Daylight', hex: '#e0f2fe' },
  { label: 'Warm Sunbeam', hex: '#fef3c7' },
  { label: 'Plant Grow', hex: '#d9f99d' },
  { label: 'Deep Ocean', hex: '#38bdf8' },
  { label: 'Neon Reef', hex: '#e879f9' },
  { label: 'Amber Dusk', hex: '#fdba74' },
];

function formatCC(n: number): string {
  if (n >= 1e9) return `${(n / 1e9).toFixed(2)}B`;
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e4) return `${(n / 1e3).toFixed(1)}k`;
  return Math.round(n).toLocaleString();
}

function formatLiters(l: number): string {
  if (l >= 1e9) return `${(l / 1e9).toFixed(1)}B L`;
  if (l >= 1e6) return `${(l / 1e6).toFixed(1)}M L`;
  if (l >= 1e3) return `${(l / 1e3).toFixed(1)}k L`;
  return `${l} L`;
}

function statusMeta(status: EquipmentStatus): { label: string; color: string } {
  switch (status) {
    case 'operational':
      return { label: 'Operational', color: 'text-emerald-400' };
    case 'disabled':
      return { label: 'Disabled', color: 'text-slate-400' };
    case 'no_energy':
      return { label: 'Insufficient Energy', color: 'text-rose-400' };
    case 'maintenance':
      return { label: 'Maintenance Needed', color: 'text-amber-400' };
    case 'overloaded':
      return { label: 'Overloaded', color: 'text-orange-400' };
    case 'malfunctioning':
      return { label: 'Malfunctioning', color: 'text-rose-400' };
  }
}

export const StorePanel: React.FC<StorePanelProps> = ({
  engine,
  snapshot,
  onClose,
  onStartPlacement,
  onRefresh,
}) => {
  const [subTab, setSubTab] = useState<StoreSubTab>('shop');
  const [category, setCategory] = useState<StoreCategory>('aquariums');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<ShopFilter>('all');
  const [feedback, setFeedback] = useState<{ text: string; tone: 'ok' | 'err' } | null>(null);

  const unlockedSet = useMemo(() => new Set(snapshot.speciesUnlocked), [snapshot.speciesUnlocked]);
  const currentTierDef = AQUARIUM_TIER_MAP[snapshot.aquariumTier] ?? AQUARIUM_TIERS[0];

  const notify = (text: string, tone: 'ok' | 'err' = 'ok') => {
    setFeedback({ text, tone });
    onRefresh();
  };

  // Progressive visibility so early eras stay charming and surprise-preserving
  const visibleCategories = useMemo(() => {
    if (snapshot.mode === 'sandbox') return ALL_CATEGORIES;
    return ALL_CATEGORIES.filter((cat) => {
      if (cat === 'cosmic') return snapshot.era >= 4;
      if (cat === 'disaster') return snapshot.era >= 2;
      if (cat === 'industrial') return snapshot.era >= 2;
      return true;
    });
  }, [snapshot.era, snapshot.mode]);

  const installedCountByItem = useMemo(() => {
    const map: Record<string, number> = {};
    for (const eq of snapshot.installedEquipment) {
      map[eq.itemId] = (map[eq.itemId] ?? 0) + 1;
    }
    return map;
  }, [snapshot.installedEquipment]);

  const isItemUnlocked = (item: StoreItemDefinition): boolean => {
    if (snapshot.mode === 'sandbox') return true;
    if (item.requiredSpeciesId && !unlockedSet.has(item.requiredSpeciesId)) return false;
    if (item.requiredTier && snapshot.aquariumTier < item.requiredTier) return false;
    return true;
  };

  const filteredItems = useMemo(() => {
    const q = search.trim().toLowerCase();
    const maxVisibleEra = snapshot.mode === 'sandbox' ? 6 : Math.min(6, snapshot.era + 1);
    return STORE_ITEMS.filter((item) => {
      if (item.isExclusiveReward) return false;
      if (item.category !== category) return false;
      if (item.era > maxVisibleEra) return false;
      if (
        q &&
        !item.name.toLowerCase().includes(q) &&
        !item.description.toLowerCase().includes(q) &&
        !item.benefitsText.toLowerCase().includes(q)
      ) {
        return false;
      }
      const unlocked = isItemUnlocked(item);
      const owned = (snapshot.ownedInventory[item.id] ?? 0) > 0;
      const affordable = snapshot.mode === 'sandbox' || snapshot.carpCoins >= item.priceCC;
      if (filter === 'unlocked' && !unlocked) return false;
      if (filter === 'affordable' && (!unlocked || !affordable)) return false;
      if (filter === 'owned' && !owned) return false;
      return true;
    });
  }, [category, search, filter, snapshot.era, snapshot.mode, snapshot.carpCoins, snapshot.ownedInventory, unlockedSet, snapshot.aquariumTier]);

  const visibleTiers = useMemo(() => {
    if (snapshot.mode === 'sandbox') return AQUARIUM_TIERS;
    const capTier = Math.min(12, Math.max(snapshot.aquariumTier + 3, snapshot.era * 2 + 1));
    return AQUARIUM_TIERS.filter((t) => t.tier <= capTier);
  }, [snapshot.aquariumTier, snapshot.era, snapshot.mode]);

  const uninstalledItems = useMemo(() => {
    const list: Array<{ def: StoreItemDefinition; spare: number; owned: number }> = [];
    for (const [itemId, owned] of Object.entries(snapshot.ownedInventory)) {
      const def = STORE_ITEM_MAP[itemId];
      if (!def || def.isSubstrate) continue;
      const installed = installedCountByItem[itemId] ?? 0;
      const spare = owned - installed;
      if (spare > 0) list.push({ def, spare, owned });
    }
    return list;
  }, [snapshot.ownedInventory, installedCountByItem]);

  const ownedSubstrates = useMemo(() => {
    return STORE_ITEMS.filter(
      (i) => i.isSubstrate && ((snapshot.ownedInventory[i.id] ?? 0) > 0 || snapshot.mode === 'sandbox')
    );
  }, [snapshot.ownedInventory, snapshot.mode]);

  const sellableResources = useMemo(() => {
    return RESOURCES.filter((r) => (snapshot.resources[r.id]?.amount ?? 0) >= 5);
  }, [snapshot.resources]);

  const activeAutoKeys = useMemo(() => {
    const keys = new Set<string>();
    for (const eq of snapshot.installedEquipment) {
      if (!eq.enabled || eq.status === 'no_energy') continue;
      const def = STORE_ITEM_MAP[eq.itemId];
      if (def?.effects.automationKey) keys.add(def.effects.automationKey);
    }
    return keys;
  }, [snapshot.installedEquipment]);

  const totalRepairCost = useMemo(() => {
    return snapshot.installedEquipment.reduce((sum, eq) => sum + engine.getRepairCost(eq), 0);
  }, [snapshot.installedEquipment, engine]);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/70 backdrop-blur-sm p-2 sm:p-4">
      <UiNineSlicePanel
        chrome="dialog"
        borderScale={0.92}
        fallbackClassName="rounded-2xl bg-slate-950/95 border border-cyan-400/25 shadow-2xl"
        className="w-full max-w-6xl h-[90vh] max-h-[820px] flex flex-col overflow-hidden"
      >
        {/* Top Store Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 border-b border-cyan-200/15 bg-slate-950/35">
          <div className="flex items-center gap-2.5 min-w-0">
            <UiIcon
              id="store"
              size={26}
              fallback={<Store className="w-5 h-5 text-emerald-400 shrink-0" />}
            />
            <h2 className="text-base sm:text-lg font-bold text-slate-50 truncate">
              Aquarium Store &amp; Management
            </h2>
            <span className="hidden md:inline text-xs text-slate-300">
              Tier {snapshot.aquariumTier}: {currentTierDef.name}
            </span>
          </div>

          <div className="flex items-center gap-3 text-xs sm:text-sm font-mono-num">
            <UiPriceCapsule>
              <UiIcon
                id="carp_coin"
                size={16}
                fallback={<Coins className="w-4 h-4 text-amber-400" />}
              />
              <span>{formatCC(snapshot.carpCoins)} CC</span>
              <span className={`text-xs ${snapshot.ccIncomePerSec >= 0 ? 'text-emerald-300' : 'text-rose-300'}`}>
                ({snapshot.ccIncomePerSec >= 0 ? '+' : ''}
                {snapshot.ccIncomePerSec.toFixed(1)}/s)
              </span>
            </UiPriceCapsule>
            <div className="hidden sm:flex items-center gap-1.5 text-cyan-200">
              <Zap className={`w-4 h-4 ${snapshot.energyConsumed > snapshot.energyProduced ? 'text-rose-400' : 'text-cyan-400'}`} />
              <span>
                {snapshot.energyConsumed}/{snapshot.energyProduced}W
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800/80 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cyan-300"
              aria-label="Close Store"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Shopkeeper Banner + Sub-navigation */}
        <div className="px-4 pt-2.5 pb-2 space-y-2 border-b border-cyan-200/12 bg-slate-950/30">
          <ShopkeeperBanner snapshot={snapshot} />

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['shop', 'Store Catalog', ShoppingBag, 'store'],
                  ['inventory', `Equipment & Lighting (${snapshot.installedEquipment.length})`, Wrench, null],
                  ['marketplace', 'Carp Marketplace', Coins, 'carp_coin'],
                  ['automation', 'Automation Rules', Cpu, null],
                  ['inspections', 'Aquarium Inspection', Shield, 'inspection'],
                ] as const
              ).map(([id, label, Icon, uiIconId]) => (
                <UiTab
                  key={id}
                  type="button"
                  selected={subTab === id}
                  onClick={() => setSubTab(id)}
                  className="text-xs sm:text-sm"
                >
                  {uiIconId ? (
                    <UiIcon id={uiIconId} size={16} fallback={<Icon className="w-4 h-4" />} />
                  ) : (
                    <Icon className="w-4 h-4" />
                  )}
                  <span>{label}</span>
                </UiTab>
              ))}
            </div>

            {feedback && (
              <div
                className={`text-xs font-medium px-2.5 py-1.5 rounded-lg ${
                  feedback.tone === 'ok'
                    ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                    : 'bg-rose-500/15 text-rose-300 border border-rose-500/30'
                }`}
              >
                {feedback.text}
              </div>
            )}
          </div>
        </div>

        {/* Main Content Body */}
        <div className="flex-1 overflow-y-auto p-4">
          {/* ==================== TAB 1: STORE CATALOG ==================== */}
          {subTab === 'shop' && (
            <div className="flex flex-col lg:flex-row gap-4 h-full">
              {/* Category Sidebar */}
              <div className="lg:w-52 shrink-0 flex lg:flex-col gap-1 overflow-x-auto lg:overflow-x-visible pb-1 lg:pb-0">
                {visibleCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setCategory(cat)}
                    className={`px-3 py-2 rounded-lg text-left text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      category === cat
                        ? 'bg-emerald-500/20 text-emerald-200 border border-emerald-400/35'
                        : 'text-slate-300 hover:bg-slate-800/70 border border-transparent'
                    }`}
                  >
                    {STORE_CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              {/* Product Listing */}
              <div className="flex-1 min-w-0 space-y-3">
                {category !== 'aquariums' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[200px]">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search equipment, benefits, or side effects..."
                        className="w-full pl-9 pr-3 py-2 rounded-lg bg-slate-900 border border-slate-700/80 text-xs sm:text-sm text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-cyan-400/60"
                      />
                    </div>
                    <div className="flex items-center gap-1">
                      {(['all', 'affordable', 'unlocked', 'owned'] as ShopFilter[]).map((f) => (
                        <button
                          key={f}
                          onClick={() => setFilter(f)}
                          className={`px-2.5 py-2 rounded-lg text-xs capitalize whitespace-nowrap cursor-pointer transition-colors ${
                            filter === f
                              ? 'bg-cyan-500/20 text-cyan-200 border border-cyan-400/40'
                              : 'bg-slate-900 text-slate-400 hover:text-slate-200 border border-slate-800'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* AQUARIUMS EXPANSION TIERS VIEW */}
                {category === 'aquariums' ? (
                  <div className="space-y-3">
                    <div className="rounded-xl bg-slate-900/80 border border-cyan-500/25 p-3.5 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex items-center gap-3.5 min-w-0">
                        <AquariumTierThumbnail tier={currentTierDef} size={56} />
                        <div className="min-w-0">
                          <div className="text-xs text-cyan-300 font-medium">Current Enclosure</div>
                          <div className="text-base font-bold text-slate-100">
                            Tier {currentTierDef.tier} — {currentTierDef.name}
                          </div>
                          <div className="text-xs text-slate-400 mt-0.5 font-mono-num">
                            Pop {snapshot.totalPopulation.toLocaleString()}/{currentTierDef.maxPopulation.toLocaleString()} · Biomass {snapshot.currentBiomass}/{currentTierDef.maxBiomass} · Volume {formatLiters(currentTierDef.waterVolumeLiters)} · Slots {currentTierDef.equipmentSlots} Gear / {currentTierDef.decorationSlots} Decor
                          </div>
                        </div>
                      </div>
                      {snapshot.overcrowded && (
                        <div className="text-xs font-semibold text-amber-300 bg-amber-500/15 border border-amber-400/30 rounded-lg px-3 py-1.5">
                          Overcrowded! Upgrade aquarium or sell surplus carps.
                        </div>
                      )}
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {visibleTiers.map((t) => {
                        const owned = t.tier <= snapshot.aquariumTier;
                        const isNext = t.tier === snapshot.aquariumTier + 1 || snapshot.mode === 'sandbox';
                        const reqSpec = t.requiredSpeciesId ? SPECIES_MAP[t.requiredSpeciesId] : null;
                        const milestoneMet = !t.requiredSpeciesId || unlockedSet.has(t.requiredSpeciesId) || snapshot.mode === 'sandbox';
                        const affordable = snapshot.mode === 'sandbox' || snapshot.carpCoins >= t.priceCC;
                        const canUpgrade = !owned && isNext && milestoneMet && affordable;

                        return (
                          <UiNineSlicePanel
                            key={t.id}
                            chrome="store_card"
                            borderScale={0.68}
                            fallbackClassName={`rounded-xl border ${
                              t.tier === snapshot.aquariumTier
                                ? 'bg-cyan-950/35 border-cyan-400/45'
                                : 'bg-slate-900/75 border-slate-800'
                            }`}
                            className={`p-2.5 flex flex-col justify-between gap-3 ${
                              t.tier === snapshot.aquariumTier ? 'ring-2 ring-cyan-300/60 rounded-xl' : ''
                            }`}
                          >
                            <div className="flex gap-3">
                              <AquariumTierThumbnail tier={t} size={64} />
                              <div className="min-w-0 flex-1">
                                <div className="flex items-center justify-between gap-2">
                                  <h4 className="text-sm font-semibold text-slate-50 truncate">
                                    Tier {t.tier}: {t.name}
                                  </h4>
                                  <UiPriceCapsule className="shrink-0">
                                    <UiIcon id="carp_coin" size={13} />
                                    <span>{t.priceCC === 0 ? 'Free' : `${formatCC(t.priceCC)} CC`}</span>
                                  </UiPriceCapsule>
                                </div>
                                <p className="text-xs text-slate-300 mt-1 leading-relaxed">{t.description}</p>
                              </div>
                            </div>

                            <div className="text-xs text-slate-200 font-mono-num space-y-1 border-t border-cyan-200/15 pt-2">
                              <div className="flex flex-wrap gap-x-2.5 gap-y-0.5">
                                <span>Max Pop: <strong className="text-cyan-200">{t.maxPopulation.toLocaleString()}</strong></span>
                                <span>· Biomass: <strong className="text-cyan-200">{t.maxBiomass.toLocaleString()}</strong></span>
                                <span>· Volume: <strong className="text-cyan-200">{formatLiters(t.waterVolumeLiters)}</strong></span>
                              </div>
                              <div className="flex flex-wrap gap-x-2.5 gap-y-0.5 text-slate-300">
                                <span>Slots: {t.equipmentSlots} gear / {t.decorationSlots} decor</span>
                                <span>· Resource Cap: {t.resourceCapacityMultiplier}x</span>
                                {t.maintenancePerDayCC > 0 && (
                                  <span>· Upkeep: {formatCC(t.maintenancePerDayCC)} CC/day</span>
                                )}
                              </div>
                              {reqSpec && !owned && (
                                <div className={milestoneMet ? 'text-emerald-300' : 'text-amber-300'}>
                                  {milestoneMet ? 'Milestone met: ' : 'Requires species: '}
                                  {reqSpec.name}
                                </div>
                              )}
                            </div>

                            <div className="flex items-center justify-between gap-2 pt-1">
                              <span className="text-xs text-slate-300">
                                {t.tier === snapshot.aquariumTier
                                  ? 'Currently Installed'
                                  : owned
                                  ? 'Previously Upgraded'
                                  : !isNext
                                  ? `Unlock Tier ${snapshot.aquariumTier + 1} first`
                                  : !milestoneMet
                                  ? 'Locked by milestone'
                                  : !affordable
                                  ? `Need ${formatCC(t.priceCC - snapshot.carpCoins)} more CC`
                                  : 'Preserves all carps & items'}
                              </span>

                              {!owned ? (
                                <UiButton
                                  type="button"
                                  variant="accent"
                                  disabled={!canUpgrade}
                                  onClick={() => {
                                    const res = engine.upgradeAquariumTier(t.tier);
                                    if (res.ok) notify(`Expanded to ${t.name}!`, 'ok');
                                    else notify(res.reason ?? 'Cannot upgrade.', 'err');
                                  }}
                                  className="text-xs whitespace-nowrap"
                                >
                                  Upgrade Tank
                                </UiButton>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-300">
                                  <CheckCircle2 className="w-4 h-4" />
                                  Owned
                                </span>
                              )}
                            </div>
                          </UiNineSlicePanel>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* REGULAR EQUIPMENT / SUPPLIES GRID */
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {filteredItems.length === 0 && (
                      <div className="col-span-full text-center py-10 text-sm text-slate-400">
                        No items match this filter yet. Advance to later eras or clear your search filter.
                      </div>
                    )}
                    {filteredItems.map((item) => {
                      const unlocked = isItemUnlocked(item);
                      const owned = snapshot.ownedInventory[item.id] ?? 0;
                      const installed = installedCountByItem[item.id] ?? 0;
                      const affordable = snapshot.mode === 'sandbox' || snapshot.carpCoins >= item.priceCC;
                      const canBuy = unlocked && affordable;
                      const reqSpec = item.requiredSpeciesId ? SPECIES_MAP[item.requiredSpeciesId] : null;
                      const reqTier = item.requiredTier ? AQUARIUM_TIER_MAP[item.requiredTier] : null;
                      const isActiveSub = item.isSubstrate && snapshot.activeSubstrateId === item.id;

                      return (
                        <UiNineSlicePanel
                          key={item.id}
                          chrome="store_card"
                          borderScale={0.68}
                          fallbackClassName="rounded-xl bg-slate-900/80 border border-slate-800 hover:border-slate-700"
                          className="p-2.5 flex flex-col justify-between gap-2.5"
                        >
                          <div className="flex gap-3">
                            <ItemThumbnail item={item} size={56} />
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center justify-between gap-2">
                                <h4 className="text-sm font-semibold text-slate-50 truncate">
                                  {item.name}
                                </h4>
                                <UiPriceCapsule className="shrink-0">
                                  <UiIcon id="carp_coin" size={13} />
                                  <span>{item.priceCC === 0 ? 'Free' : `${formatCC(item.priceCC)} CC`}</span>
                                </UiPriceCapsule>
                              </div>
                              <p className="text-xs text-slate-300 mt-0.5 italic leading-relaxed">
                                {item.description}
                              </p>
                            </div>
                          </div>

                          <div className="text-xs space-y-1 border-t border-cyan-200/15 pt-2">
                            <div className="text-emerald-300">
                              <span className="text-slate-300/80">Effect: </span>
                              {item.benefitsText}
                            </div>
                            <div className="text-amber-200/95">
                              <span className="text-slate-300/80">Trade-off: </span>
                              {item.disadvantagesText}
                            </div>
                            <div className="text-slate-300 font-mono-num flex flex-wrap gap-x-2">
                              {item.energyDemand > 0 && <span>Power: {item.energyDemand}W</span>}
                              {(item.effects.energyGenerated ?? 0) > 0 && (
                                <span className="text-cyan-300">Generates: +{item.effects.energyGenerated}W</span>
                              )}
                              {item.maintenanceCostCC > 0 && (
                                <span>· Repair: up to {formatCC(item.maintenanceCostCC)} CC</span>
                              )}
                              {item.maxInstalled && <span>· Limit: {item.maxInstalled}</span>}
                            </div>
                            {!unlocked && (
                              <div className="text-rose-300 flex items-center gap-1">
                                <Lock className="w-3.5 h-3.5" />
                                <span>
                                  Requires{' '}
                                  {[
                                    reqSpec ? reqSpec.name : null,
                                    reqTier ? reqTier.name : null,
                                  ]
                                    .filter(Boolean)
                                    .join(' & ')}
                                </span>
                              </div>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                            <div className="text-xs text-slate-300 font-mono-num">
                              {item.isSubstrate ? (
                                isActiveSub ? (
                                  <span className="text-emerald-300 font-semibold">Active Substrate</span>
                                ) : owned > 0 ? (
                                  <span>Owned</span>
                                ) : (
                                  <span>Not Owned</span>
                                )
                              ) : (
                                <span>
                                  Owned: {owned} · Installed: {installed}
                                </span>
                              )}
                            </div>

                            <div className="flex items-center gap-1.5">
                              {item.isSubstrate && owned > 0 && !isActiveSub && (
                                <UiButton
                                  type="button"
                                  variant="compact"
                                  onClick={() => {
                                    engine.setActiveSubstrate(item.id);
                                    notify(`Applied ${item.name} substrate.`);
                                  }}
                                  className="text-xs whitespace-nowrap"
                                >
                                  Equip
                                </UiButton>
                              )}

                              {!item.isSubstrate && owned > installed && (
                                <>
                                  <UiButton
                                    type="button"
                                    variant="compact"
                                    onClick={() => {
                                      onStartPlacement(item.id);
                                      onClose();
                                    }}
                                    title="Click inside the aquarium to place manually"
                                    className="text-xs whitespace-nowrap"
                                  >
                                    <MapPin className="w-3.5 h-3.5" />
                                    Place
                                  </UiButton>
                                  <UiButton
                                    type="button"
                                    variant="compact"
                                    onClick={() => {
                                      const res = engine.installEquipment(item.id);
                                      if (res.ok) notify(`Installed ${item.name} into aquarium.`);
                                      else notify(res.reason ?? 'Could not install.', 'err');
                                    }}
                                    className="text-xs whitespace-nowrap"
                                  >
                                    Install
                                  </UiButton>
                                </>
                              )}

                              {(!item.isSubstrate || owned === 0) && (
                                <UiButton
                                  type="button"
                                  variant="accent"
                                  disabled={!canBuy}
                                  onClick={() => {
                                    const res = engine.buyStoreItem(item.id);
                                    if (res.ok) notify(`Purchased ${item.name}!`);
                                    else notify(res.reason ?? 'Purchase failed.', 'err');
                                  }}
                                  className="text-xs whitespace-nowrap"
                                >
                                  {unlocked
                                    ? affordable
                                      ? 'Buy'
                                      : 'Need CC'
                                    : 'Locked'}
                                </UiButton>
                              )}
                            </div>
                          </div>
                        </UiNineSlicePanel>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 2: INVENTORY, EQUIPMENT & LIGHTING ==================== */}
          {subTab === 'inventory' && (
            <div className="space-y-5">
              {/* Summary Bar */}
              <div className="rounded-xl bg-slate-900/80 border border-slate-800 p-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="text-xs sm:text-sm text-slate-200 font-mono-num flex flex-wrap gap-x-4 gap-y-1">
                  <span>
                    Equipment Slots: <strong className="text-cyan-300">{snapshot.equipmentSlotsUsed}/{snapshot.equipmentSlotsMax}</strong>
                  </span>
                  <span>
                    Decoration Slots: <strong className="text-emerald-300">{snapshot.decorationSlotsUsed}/{snapshot.decorationSlotsMax}</strong>
                  </span>
                  <span>
                    Power Grid:{' '}
                    <strong className={snapshot.energyConsumed > snapshot.energyProduced ? 'text-rose-400' : 'text-cyan-300'}>
                      {snapshot.energyConsumed}W / {snapshot.energyProduced}W
                    </strong>
                  </span>
                </div>
                {totalRepairCost > 0 && (
                  <button
                    onClick={() => {
                      const count = engine.repairAllEquipment();
                      notify(count > 0 ? `Repaired ${count} item(s).` : 'Not enough CarpCoins to repair.', count > 0 ? 'ok' : 'err');
                    }}
                    className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer whitespace-nowrap"
                  >
                    Repair All ({formatCC(totalRepairCost)} CC)
                  </button>
                )}
              </div>

              {/* Lighting & Substrate Customization */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-semibold text-slate-100 flex items-center gap-1.5">
                      <Sun className="w-4 h-4 text-amber-300" />
                      Aquarium Lighting Controls
                    </h4>
                    <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={snapshot.lighting.dayNightCycle}
                        onChange={(e) => {
                          engine.updateLighting({ dayNightCycle: e.target.checked });
                          onRefresh();
                        }}
                        className="accent-cyan-400"
                      />
                      Day / Night Cycle
                    </label>
                  </div>

                  <div className="flex flex-wrap gap-1.5">
                    {LIGHTING_PRESETS.map((p) => (
                      <button
                        key={p.hex}
                        onClick={() => {
                          engine.updateLighting({ colorTint: p.hex });
                          onRefresh();
                        }}
                        className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs cursor-pointer border ${
                          snapshot.lighting.colorTint === p.hex
                            ? 'bg-slate-800 border-cyan-400/60 text-white'
                            : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                        }`}
                      >
                        <span className="w-3 h-3 rounded-full border border-white/30" style={{ backgroundColor: p.hex }} />
                        <span>{p.label}</span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 text-xs text-slate-300">
                    <span className="whitespace-nowrap">Brightness</span>
                    <input
                      type="range"
                      min={0.35}
                      max={1.4}
                      step={0.05}
                      value={snapshot.lighting.brightness}
                      onChange={(e) => {
                        engine.updateLighting({ brightness: Number(e.target.value) });
                        onRefresh();
                      }}
                      className="flex-1 accent-cyan-400"
                    />
                    <span className="font-mono-num w-10 text-right">{Math.round(snapshot.lighting.brightness * 100)}%</span>
                  </div>
                </div>

                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-2.5">
                  <h4 className="text-sm font-semibold text-slate-100">Active Substrate</h4>
                  <div className="flex flex-wrap gap-2">
                    {ownedSubstrates.map((sub) => {
                      const active = snapshot.activeSubstrateId === sub.id;
                      return (
                        <button
                          key={sub.id}
                          onClick={() => {
                            engine.setActiveSubstrate(sub.id);
                            notify(`Switched substrate to ${sub.name}.`);
                          }}
                          className={`pl-1.5 pr-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer border transition-colors flex items-center gap-2 ${
                            active
                              ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-200'
                              : 'bg-slate-950/60 border-slate-800 text-slate-300 hover:border-slate-700'
                          }`}
                        >
                          <ItemThumbnail item={sub} size={32} />
                          <span>{sub.name}</span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-xs text-slate-400">
                    {STORE_ITEM_MAP[snapshot.activeSubstrateId]?.benefitsText}
                  </p>
                </div>
              </div>

              {/* Uninstalled Storage */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-slate-200">
                  Storage Inventory ({uninstalledItems.length})
                </h4>
                {uninstalledItems.length === 0 ? (
                  <p className="text-xs text-slate-400 rounded-xl bg-slate-900/50 border border-slate-800/80 p-4">
                    No uninstalled equipment in storage. Purchase gear from the Store Catalog or earn trophies from Inspections.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {uninstalledItems.map(({ def, spare }) => (
                      <div
                        key={def.id}
                        className="rounded-xl p-3 bg-slate-900/80 border border-slate-800 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <ItemThumbnail item={def} size={44} />
                          <div className="min-w-0">
                            <div className="text-sm font-semibold text-slate-100 truncate">
                              {def.name} <span className="text-cyan-300 font-mono-num">×{spare}</span>
                            </div>
                            <div className="text-xs text-slate-400 truncate">{def.benefitsText}</div>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5 shrink-0">
                          <button
                            onClick={() => {
                              onStartPlacement(def.id);
                              onClose();
                            }}
                            title="Click anywhere inside the aquarium to place"
                            className="px-2.5 py-1.5 rounded-lg text-xs font-medium bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-200 border border-cyan-400/40 cursor-pointer flex items-center gap-1"
                          >
                            <MapPin className="w-3.5 h-3.5" />
                            Place
                          </button>
                          <button
                            onClick={() => {
                              const res = engine.installEquipment(def.id);
                              if (res.ok) notify(`Installed ${def.name}.`);
                              else notify(res.reason ?? 'Failed to install.', 'err');
                            }}
                            className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-emerald-500 hover:bg-emerald-400 text-slate-950 cursor-pointer"
                          >
                            Auto
                          </button>
                          {def.priceCC > 0 && (
                            <button
                              onClick={() => {
                                const res = engine.sellInventoryItem(def.id);
                                if (res.ok) notify(`Sold 1 ${def.name} for ${formatCC(res.refundCC)} CC.`);
                              }}
                              title="Resell for 50% CarpCoins"
                              className="px-2 py-1.5 rounded-lg text-xs text-amber-300 hover:bg-slate-800 cursor-pointer"
                            >
                              Sell
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Installed Active Equipment */}
              <div className="space-y-2">
                <h4 className="text-sm font-semibold text-slate-200">
                  Installed Equipment &amp; Decorations ({snapshot.installedEquipment.length})
                </h4>
                {snapshot.installedEquipment.length === 0 ? (
                  <p className="text-xs text-slate-400 rounded-xl bg-slate-900/50 border border-slate-800/80 p-4">
                    Nothing installed in the tank yet.
                  </p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {snapshot.installedEquipment.map((eq) => {
                      const def = STORE_ITEM_MAP[eq.itemId];
                      if (!def) return null;
                      const st = statusMeta(eq.status);
                      const repairCost = engine.getRepairCost(eq);
                      const disaster = def.effects.disasterAction;

                      return (
                        <div
                          key={eq.uid}
                          className="rounded-xl p-3 bg-slate-900/85 border border-slate-800 space-y-2.5"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <ItemThumbnail item={def} size={42} />
                              <div className="min-w-0">
                                <div className="text-sm font-semibold text-slate-100 truncate">{def.name}</div>
                                <div className="text-xs font-mono-num flex flex-wrap gap-x-2">
                                  <span className={st.color}>{st.label}</span>
                                  {def.energyDemand > 0 && <span className="text-slate-400">· {def.energyDemand}W</span>}
                                  {(def.effects.energyGenerated ?? 0) > 0 && (
                                    <span className="text-cyan-300">· +{def.effects.energyGenerated}W</span>
                                  )}
                                  {def.maintenanceCostCC > 0 && (
                                    <span className="text-slate-400">· Condition {Math.round(eq.condition)}%</span>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>

                          {def.maintenanceCostCC > 0 && (
                            <UiMeter
                              value={Math.max(2, eq.condition)}
                              color={
                                eq.condition > 55
                                  ? '#34d399'
                                  : eq.condition > 25
                                  ? '#fbbf24'
                                  : '#fb7185'
                              }
                              height={12}
                              ariaLabel={`${def.name} condition`}
                            />
                          )}

                          <div className="flex flex-wrap items-center gap-1.5">
                            <button
                              onClick={() => {
                                engine.toggleEquipment(eq.uid);
                                onRefresh();
                              }}
                              className={`px-2.5 py-1.5 rounded-lg text-xs font-medium cursor-pointer flex items-center gap-1 border ${
                                eq.enabled
                                  ? 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
                                  : 'bg-slate-800 border-slate-700 text-slate-400'
                              }`}
                            >
                              <Power className="w-3.5 h-3.5" />
                              {eq.enabled ? 'On' : 'Off'}
                            </button>

                            <button
                              onClick={() => {
                                engine.rotateEquipment(eq.uid);
                                onRefresh();
                              }}
                              className="px-2.5 py-1.5 rounded-lg text-xs text-slate-300 bg-slate-800/80 hover:bg-slate-700 cursor-pointer flex items-center gap-1"
                            >
                              <RotateCw className="w-3.5 h-3.5" />
                              Flip
                            </button>

                            {repairCost > 0 && (
                              <button
                                onClick={() => {
                                  if (engine.repairEquipment(eq.uid)) notify(`Repaired ${def.name}.`);
                                  else notify('Insufficient CarpCoins to repair.', 'err');
                                }}
                                className="px-2.5 py-1.5 rounded-lg text-xs font-semibold bg-amber-500/20 hover:bg-amber-500/30 text-amber-200 border border-amber-400/35 cursor-pointer"
                              >
                                Repair ({formatCC(repairCost)} CC)
                              </button>
                            )}

                            {disaster && (
                              <button
                                disabled={eq.cooldownRemaining > 0 || eq.chargesRemaining <= 0 || !eq.enabled}
                                onClick={() => {
                                  const res = engine.triggerDisasterEquipment(eq.uid);
                                  notify(res.message, res.ok ? 'ok' : 'err');
                                }}
                                className={`px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
                                  eq.cooldownRemaining <= 0 && eq.chargesRemaining > 0 && eq.enabled
                                    ? 'bg-rose-500 hover:bg-rose-400 text-white cursor-pointer'
                                    : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                                }`}
                              >
                                <Flame className="w-3.5 h-3.5" />
                                {eq.cooldownRemaining > 0
                                  ? `${Math.ceil(eq.cooldownRemaining)}s`
                                  : `Activate (${eq.chargesRemaining})`}
                              </button>
                            )}

                            <button
                              onClick={() => {
                                engine.uninstallEquipment(eq.uid);
                                notify(`Moved ${def.name} to storage.`);
                              }}
                              className="ml-auto px-2 py-1.5 rounded-lg text-xs text-slate-400 hover:text-rose-300 hover:bg-slate-800 cursor-pointer flex items-center gap-1"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Store
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ==================== TAB 3: CARP MARKETPLACE ==================== */}
          {subTab === 'marketplace' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-900/80 border border-amber-500/25 p-3.5 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs text-amber-300 font-semibold">Aquatic Market Wire</div>
                  <div className="text-sm text-slate-100 mt-0.5">{snapshot.marketplace.lastHeadline}</div>
                </div>
                <div className="text-xs font-mono-num text-slate-400">
                  Lifetime Sales: <strong className="text-amber-300">{formatCC(snapshot.marketplace.totalSalesCC)} CC</strong> · Carps Sold: {snapshot.marketplace.totalCarpsSold.toLocaleString()}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {/* Sell Surplus Carps */}
                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-2.5">
                  <h4 className="text-sm font-semibold text-slate-100">
                    Sell Surplus Carps (Supply &amp; Demand Pricing)
                  </h4>
                  <p className="text-xs text-slate-400">
                    Selling removes actual carps and temporarily softens demand for that species. Protected carps cannot be sold.
                  </p>

                  {/* Aggregated Bulk Schools */}
                  {Object.entries(snapshot.aggregatedBySpecies).filter(([, c]) => c > 0).length > 0 && (
                    <div className="space-y-1.5 border-b border-slate-800 pb-2.5">
                      <div className="text-xs font-semibold text-cyan-300">Large-Scale Shoals</div>
                      {Object.entries(snapshot.aggregatedBySpecies)
                        .filter(([, count]) => count > 0)
                        .map(([spIdStr, count]) => {
                          const spId = Number(spIdStr);
                          const spec = SPECIES_MAP[spId];
                          const unitPrice = engine.getSpeciesSellPrice(spId);
                          return (
                            <div
                              key={spId}
                              className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-3 py-2 text-xs"
                            >
                              <div>
                                <span className="font-semibold text-slate-100">{spec?.name}</span>
                                <span className="text-slate-400 font-mono-num ml-2">
                                  ×{count.toLocaleString()} · {formatCC(unitPrice)} CC ea
                                </span>
                              </div>
                              <div className="flex items-center gap-1">
                                {[1, 10, 100].map((amt) => (
                                  <button
                                    key={amt}
                                    disabled={count < amt}
                                    onClick={() => {
                                      const res = engine.sellAggregatedCarps(spId, amt);
                                      if (res.ok) notify(`Sold ${res.sold} ${spec?.name} for ${formatCC(res.earnedCC)} CC.`);
                                    }}
                                    className={`px-2 py-1 rounded text-xs font-mono-num ${
                                      count >= amt
                                        ? 'bg-amber-500/20 hover:bg-amber-500/35 text-amber-200 cursor-pointer'
                                        : 'bg-slate-800 text-slate-600 cursor-not-allowed'
                                    }`}
                                  >
                                    -{amt}
                                  </button>
                                ))}
                              </div>
                            </div>
                          );
                        })}
                    </div>
                  )}

                  {/* Individual Carps */}
                  <div className="max-h-72 overflow-y-auto space-y-1.5 pr-1">
                    {engine.carps.length === 0 && (
                      <div className="text-xs text-slate-500 py-4 text-center">No individual carps to sell.</div>
                    )}
                    {engine.carps.slice(0, 40).map((c) => {
                      const spec = SPECIES_MAP[c.speciesId];
                      const price = engine.getCarpSellPrice(c.id);
                      const demand = Math.round((snapshot.marketplace.speciesDemand[c.speciesId] ?? 1) * 100);
                      return (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-100 truncate">
                              {spec?.name} #{c.id}
                              {c.protected && <span className="text-cyan-300 ml-1.5">(Protected)</span>}
                            </div>
                            <div className="text-slate-400 font-mono-num">
                              Biomass {getSpeciesBiomass(c.speciesId)} · Health {Math.round(c.health)}% · Demand {demand}%
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => {
                                engine.toggleCarpProtected(c.id);
                                onRefresh();
                              }}
                              className={`px-2 py-1 rounded text-xs cursor-pointer ${
                                c.protected
                                  ? 'bg-cyan-500/25 text-cyan-200'
                                  : 'bg-slate-800 text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {c.protected ? 'Protected' : 'Protect'}
                            </button>
                            <button
                              disabled={c.protected}
                              onClick={() => {
                                const res = engine.sellCarp(c.id);
                                if (res.ok) notify(`Sold ${spec?.name} for ${formatCC(res.earnedCC)} CC.`);
                                else notify(res.reason ?? 'Cannot sell.', 'err');
                              }}
                              className={`px-2.5 py-1 rounded text-xs font-semibold font-mono-num ${
                                c.protected
                                  ? 'bg-slate-800 text-slate-600 cursor-not-allowed'
                                  : 'bg-amber-500 hover:bg-amber-400 text-slate-950 cursor-pointer'
                              }`}
                            >
                              Sell {formatCC(price)} CC
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Sell Surplus Resources */}
                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-3.5 space-y-2.5">
                  <h4 className="text-sm font-semibold text-slate-100">Export Excess Aquarium Resources</h4>
                  <p className="text-xs text-slate-400">
                    Package excess aquatic grass, bricks, or dubious late-game byproducts for bulk export.
                  </p>
                  <div className="max-h-80 overflow-y-auto space-y-1.5 pr-1">
                    {sellableResources.length === 0 && (
                      <div className="text-xs text-slate-500 py-4 text-center">
                        Accumulate at least 5 units of a resource to export surplus stock.
                      </div>
                    )}
                    {sellableResources.map((r) => {
                      const amt = snapshot.resources[r.id]?.amount ?? 0;
                      const unitPrice = engine.getResourceSellPricePerUnit(r.id);
                      const quarter = Math.max(1, Math.floor(amt * 0.25));
                      const half = Math.max(1, Math.floor(amt * 0.5));
                      return (
                        <div
                          key={r.id}
                          className="flex items-center justify-between gap-2 rounded-lg bg-slate-950/70 px-3 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <div className="font-medium text-slate-100 truncate">{r.name}</div>
                            <div className="text-slate-400 font-mono-num">
                              Stock: {Math.round(amt)} {r.unit} · {formatCC(unitPrice)} CC/{r.unit}
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              onClick={() => {
                                const res = engine.sellResource(r.id, quarter);
                                if (res.ok) notify(`Exported ${Math.round(res.sold)} ${r.name} (+${formatCC(res.earnedCC)} CC).`);
                              }}
                              className="px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-amber-200 font-mono-num cursor-pointer"
                            >
                              25% ({formatCC(quarter * unitPrice)})
                            </button>
                            <button
                              onClick={() => {
                                const res = engine.sellResource(r.id, half);
                                if (res.ok) notify(`Exported ${Math.round(res.sold)} ${r.name} (+${formatCC(res.earnedCC)} CC).`);
                              }}
                              className="px-2.5 py-1 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold font-mono-num cursor-pointer"
                            >
                              50% ({formatCC(half * unitPrice)})
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 4: AUTOMATION RULES ==================== */}
          {subTab === 'automation' && (
            <div className="space-y-4">
              <div className="rounded-xl bg-slate-900/80 border border-cyan-500/25 p-3.5">
                <div className="text-sm font-semibold text-slate-100">Active Automation Modules</div>
                <p className="text-xs text-slate-400 mt-1">
                  {activeAutoKeys.size === 0
                    ? 'No automation equipment is currently powered and active. Purchase Auto Feeder, Water Quality Sensor, Auto Carp Seller, or Disaster Computer in the Store.'
                    : `Online modules: ${Array.from(activeAutoKeys).join(' · ')}`}
                </p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 text-xs sm:text-sm">
                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-4 space-y-3">
                  <h4 className="font-semibold text-cyan-200">Population &amp; Feeding Rules</h4>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-300">Minimum Grass Carp population (Auto Feeder)</span>
                    <input
                      type="number"
                      min={0}
                      max={50}
                      value={snapshot.automation.minGrassCarps}
                      onChange={(e) => {
                        engine.updateAutomation({ minGrassCarps: Math.max(0, Number(e.target.value)) });
                        onRefresh();
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono-num text-slate-100"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs text-slate-300">Auto-Sell when total population exceeds (0 = Disabled)</span>
                    <input
                      type="number"
                      min={0}
                      max={100000}
                      value={snapshot.automation.maxPopSellThreshold}
                      onChange={(e) => {
                        engine.updateAutomation({ maxPopSellThreshold: Math.max(0, Number(e.target.value)) });
                        onRefresh();
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono-num text-slate-100"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs text-slate-300">Preferred species for Auto-Sell</span>
                    <select
                      value={snapshot.automation.sellTargetSpeciesId}
                      onChange={(e) => {
                        engine.updateAutomation({ sellTargetSpeciesId: Number(e.target.value) });
                        onRefresh();
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 text-slate-100"
                    >
                      {SPECIES.filter((s) => unlockedSet.has(s.id)).map((s) => (
                        <option key={s.id} value={s.id}>
                          #{s.id} {s.name}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer pt-1">
                    <input
                      type="checkbox"
                      checked={snapshot.automation.allowSellLastSpecimen}
                      onChange={(e) => {
                        engine.updateAutomation({ allowSellLastSpecimen: e.target.checked });
                        onRefresh();
                      }}
                      className="accent-amber-400"
                    />
                    Allow selling final specimen of a species (Off by default for safety)
                  </label>
                </div>

                <div className="rounded-xl bg-slate-900/75 border border-slate-800 p-4 space-y-3">
                  <h4 className="font-semibold text-cyan-200">Sensors, Maintenance &amp; Disasters</h4>
                  <label className="block space-y-1">
                    <span className="text-xs text-slate-300">Enable filters when Suspended Sediment reaches</span>
                    <input
                      type="number"
                      min={5}
                      max={200}
                      value={snapshot.automation.autoFilterTurbidityThreshold}
                      onChange={(e) => {
                        engine.updateAutomation({ autoFilterTurbidityThreshold: Math.max(5, Number(e.target.value)) });
                        onRefresh();
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono-num text-slate-100"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs text-slate-300">Enable cooling when temperature exceeds (°C)</span>
                    <input
                      type="number"
                      min={15}
                      max={80}
                      value={snapshot.automation.autoCoolTempThreshold}
                      onChange={(e) => {
                        engine.updateAutomation({ autoCoolTempThreshold: Number(e.target.value) });
                        onRefresh();
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono-num text-slate-100"
                    />
                  </label>

                  <label className="block space-y-1">
                    <span className="text-xs text-slate-300">Minimum CarpCoin Reserve for Auto-Maintenance</span>
                    <input
                      type="number"
                      min={0}
                      max={100000000}
                      value={snapshot.automation.minCarpCoinReserve}
                      onChange={(e) => {
                        engine.updateAutomation({ minCarpCoinReserve: Math.max(0, Number(e.target.value)) });
                        onRefresh();
                      }}
                      className="w-full px-3 py-2 rounded-lg bg-slate-950 border border-slate-700 font-mono-num text-slate-100"
                    />
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={snapshot.automation.autoMaintenance}
                      onChange={(e) => {
                        engine.updateAutomation({ autoMaintenance: e.target.checked });
                        onRefresh();
                      }}
                      className="accent-emerald-400"
                    />
                    Auto-repair worn equipment below 35% condition
                  </label>

                  <label className="flex items-center gap-2 text-xs text-slate-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={snapshot.automation.autoTriggerDisasters}
                      onChange={(e) => {
                        engine.updateAutomation({ autoTriggerDisasters: e.target.checked });
                        onRefresh();
                      }}
                      className="accent-rose-400"
                    />
                    Auto-activate disaster defenses during crises (Disaster Computer / AI)
                  </label>
                </div>
              </div>
            </div>
          )}

          {/* ==================== TAB 5: AQUARIUM INSPECTIONS ==================== */}
          {subTab === 'inspections' && (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
              {/* Authorities List */}
              <div className="lg:col-span-3 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-sm font-semibold text-slate-100">Regulatory Inspection Authorities</h4>
                  {snapshot.inspectionCooldownSec > 0 && snapshot.mode !== 'sandbox' && (
                    <span className="text-xs font-mono-num text-amber-300">
                      Cooldown: {snapshot.inspectionCooldownSec}s
                    </span>
                  )}
                </div>

                {INSPECTION_AUTHORITIES.filter(
                  (a) => snapshot.mode === 'sandbox' || a.era <= snapshot.era + 1
                ).map((auth) => {
                  const unlocked = snapshot.era >= auth.era || snapshot.mode === 'sandbox';
                  const passed = snapshot.passedInspections.includes(auth.id);
                  const ready = unlocked && (snapshot.inspectionCooldownSec <= 0 || snapshot.mode === 'sandbox');
                  const trophyDef = STORE_ITEM_MAP[auth.trophyItemId];

                  return (
                    <div
                      key={auth.id}
                      className="rounded-xl p-3.5 bg-slate-900/80 border border-slate-800 flex flex-wrap items-center justify-between gap-3"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        {trophyDef && <ItemThumbnail item={trophyDef} size={48} />}
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <h5 className="text-sm font-semibold text-slate-100">{auth.name}</h5>
                            {passed && (
                              <span className="text-xs font-medium text-emerald-400 inline-flex items-center gap-1">
                                <CheckCircle2 className="w-3.5 h-3.5" /> Certified
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-slate-400 mt-0.5">{auth.description}</p>
                          <div className="text-xs font-mono-num text-slate-300 mt-1">
                            Reward: <span className="text-amber-300">+{formatCC(auth.rewardCC)} CC</span> ·{' '}
                            <span className="text-cyan-300">+{auth.rewardEP} EP</span>
                            {trophyDef && <span className="text-emerald-300"> · Trophy: {trophyDef.name}</span>}
                          </div>
                        </div>
                      </div>
                      <button
                        disabled={!ready}
                        onClick={() => {
                          const res = engine.runAquariumInspection(auth.id);
                          if (res.ok && res.report) {
                            notify(
                              `${auth.name}: ${res.report.overallResult}`,
                              res.report.overallResult === 'Fail' ? 'err' : 'ok'
                            );
                          } else {
                            notify(res.reason ?? 'Inspection unavailable.', 'err');
                          }
                        }}
                        className={`px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap ${
                          ready
                            ? 'bg-cyan-500 hover:bg-cyan-400 text-slate-950 cursor-pointer'
                            : 'bg-slate-800 text-slate-500 cursor-not-allowed'
                        }`}
                      >
                        {!unlocked ? `Era ${auth.era}` : 'Request Inspection'}
                      </button>
                    </div>
                  );
                })}
              </div>

              {/* Latest Inspection Report Clipboard */}
              <div className="lg:col-span-2 space-y-3">
                <div className="rounded-xl bg-slate-900/90 border border-cyan-400/30 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-300" />
                      <h4 className="text-sm font-bold text-slate-100">Official Inspection Report</h4>
                    </div>
                    {snapshot.latestInspection && (
                      <span className="text-xs font-mono-num text-slate-400">
                        Day {snapshot.latestInspection.day}
                      </span>
                    )}
                  </div>

                  {!snapshot.latestInspection ? (
                    <p className="text-xs text-slate-400 leading-relaxed py-6 text-center">
                      No inspections filed yet. Request an inspection from an available authority to receive an official compliance rating, CarpCoins, and exclusive trophy decorations.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      <div className="text-xs text-cyan-300 font-semibold">
                        Inspector: {snapshot.latestInspection.authorityName}
                      </div>

                      <div className="space-y-1.5 font-mono-num text-xs">
                        {snapshot.latestInspection.lines.map((line, idx) => (
                          <div key={idx} className="flex items-start justify-between gap-2 py-1 border-b border-slate-800/70">
                            <span className="text-slate-300">{line.label}:</span>
                            <span className={`text-right font-medium ${line.passed ? 'text-emerald-300' : 'text-rose-300'}`}>
                              {line.rating}
                            </span>
                          </div>
                        ))}
                      </div>

                      <div className="rounded-lg bg-slate-950/80 border border-slate-800 p-3 flex items-center justify-between">
                        <span className="text-xs text-slate-400">Overall Result</span>
                        <span
                          className={`text-sm font-bold ${
                            snapshot.latestInspection.overallResult === 'Pass'
                              ? 'text-emerald-400'
                              : snapshot.latestInspection.overallResult === 'Conditional Pass'
                              ? 'text-amber-300'
                              : 'text-rose-400'
                          }`}
                        >
                          {snapshot.latestInspection.overallResult}
                        </span>
                      </div>

                      {snapshot.latestInspection.overallResult !== 'Fail' && (
                        <div className="text-xs text-emerald-300 font-mono-num flex items-center gap-1.5">
                          <ShieldAlert className="w-4 h-4 shrink-0" />
                          <span>
                            Disbursed +{formatCC(snapshot.latestInspection.rewardCC)} CC &amp; +
                            {snapshot.latestInspection.rewardEP} EP.
                          </span>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </UiNineSlicePanel>
    </div>
  );
};
