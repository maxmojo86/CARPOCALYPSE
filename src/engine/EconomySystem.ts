import { EconomyMetrics, ResourceState } from '../types/game';
import { sanitizeNumber } from './ResourceSystem';

export function createInitialEconomy(): EconomyMetrics {
  return {
    gdp: 0,
    inflationRate: 0,
    unemploymentRate: 0,
    taxRate: 12,
    stockIndex: 100,
    happiness: 92,
    unlocked: false,
  };
}

/**
 * Satirical underwater macroeconomy coupled to Era II/III resources and fish populations.
 */
export function stepEconomy(
  economy: EconomyMetrics,
  resources: Record<string, ResourceState>,
  totalCarps: number,
  waterQuality: number,
  dt: number
): void {
  const buildings = resources.buildings?.amount ?? 0;
  const moneySupply = resources.money_supply?.amount ?? 0;
  const inflation = resources.inflation?.amount ?? 0;
  const recession = resources.recession?.amount ?? 0;
  const monopolies = resources.monopolies?.amount ?? 0;
  const bureaucracy = resources.bureaucracy?.amount ?? 0;
  const unemployment = resources.unemployment?.amount ?? 0;
  const pollution = resources.industrial_pollution?.amount ?? 0;

  if (!economy.unlocked && (buildings >= 5 || moneySupply >= 3 || inflation >= 2)) {
    economy.unlocked = true;
  }

  if (!economy.unlocked) return;

  const targetGdp = Math.max(
    120,
    buildings * 42 + moneySupply * 28 + monopolies * 65 + totalCarps * 18 - recession * 22
  );
  economy.gdp = sanitizeNumber(economy.gdp + (targetGdp - economy.gdp) * Math.min(1, dt * 0.6), 0, 1e9);

  const targetInflation = 1.8 + inflation * 1.9 + moneySupply * 0.28;
  economy.inflationRate = sanitizeNumber(
    economy.inflationRate + (targetInflation - economy.inflationRate) * Math.min(1, dt * 0.8),
    -15,
    9999
  );

  const targetUnemp = 3.2 + unemployment * 0.72 + bureaucracy * 0.25 + recession * 0.35;
  economy.unemploymentRate = sanitizeNumber(
    economy.unemploymentRate + (targetUnemp - economy.unemploymentRate) * Math.min(1, dt * 0.7),
    0,
    99
  );

  economy.taxRate = sanitizeNumber(12 + bureaucracy * 0.45, 5, 88);

  const targetStock = Math.max(
    15,
    100 + economy.gdp * 0.08 + monopolies * 4.5 - recession * 3.8 - inflation * 1.1
  );
  economy.stockIndex = sanitizeNumber(
    economy.stockIndex + (targetStock - economy.stockIndex) * Math.min(1, dt * 0.9),
    5,
    1e6
  );

  // Deadpan satire: high GDP & monopolies + bureaucracy make fish less happy
  const targetHappiness =
    waterQuality * 0.55 +
    45 -
    inflation * 0.22 -
    unemployment * 0.3 -
    bureaucracy * 0.24 -
    pollution * 0.28;
  economy.happiness = sanitizeNumber(
    economy.happiness + (targetHappiness - economy.happiness) * Math.min(1, dt * 0.5),
    4,
    100
  );
}
