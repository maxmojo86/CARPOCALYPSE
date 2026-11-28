import {
  InspectionAuthorityDefinition,
  InspectionLineItem,
  InspectionReport,
  SimulationSnapshot,
} from '../types/game';

export const INSPECTION_AUTHORITIES: InspectionAuthorityDefinition[] = [
  {
    id: 'pet_shop',
    name: 'Pet Shop Inspector',
    era: 1,
    rewardCC: 450,
    rewardEP: 30,
    trophyItemId: 'trophy_golden_pebble',
    description: 'Evaluates basic freshwater clarity, oxygen levels, and healthy carp.',
  },
  {
    id: 'fisheries_dept',
    name: 'Fisheries Department',
    era: 1,
    rewardCC: 1200,
    rewardEP: 60,
    trophyItemId: 'trophy_golden_pebble',
    description: 'Audits sustainable carp population counts and aquarium biomass compliance.',
  },
  {
    id: 'municipal_council',
    name: 'Municipal Council',
    era: 2,
    rewardCC: 4500,
    rewardEP: 120,
    trophyItemId: 'trophy_golden_pebble',
    description: 'Inspects benthic waste containment and underwater residential zoning.',
  },
  {
    id: 'central_bank',
    name: 'Central Bank',
    era: 3,
    rewardCC: 28000,
    rewardEP: 260,
    trophyItemId: 'trophy_fiscal_plaque',
    description: 'Reviews underwater inflation, employment rates, and responsible monetary velocity.',
  },
  {
    id: 'env_agency',
    name: 'Environmental Agency',
    era: 3,
    rewardCC: 65000,
    rewardEP: 380,
    trophyItemId: 'trophy_fiscal_plaque',
    description: 'Audits industrial smog, microplastics, and mutagenic compliance.',
  },
  {
    id: 'nrc',
    name: 'Nuclear Regulatory Commission',
    era: 4,
    rewardCC: 420000,
    rewardEP: 750,
    trophyItemId: 'trophy_fiscal_plaque',
    description: 'Checks radiation containment, cartoon warheads, and Godzilla deterrence.',
  },
  {
    id: 'galactic_council',
    name: 'Galactic Council',
    era: 5,
    rewardCC: 4500000,
    rewardEP: 1800,
    trophyItemId: 'trophy_reality_seal',
    description: 'Audits orbital stability, gravitational compliance, and number of suns.',
  },
  {
    id: 'dept_of_reality',
    name: 'Department of Reality',
    era: 6,
    rewardCC: 25000000,
    rewardEP: 4500,
    trophyItemId: 'trophy_reality_seal',
    description: 'Confirms continued existence of the aquarium across primary timelines.',
  },
];

export function evaluateAquariumInspection(
  authority: InspectionAuthorityDefinition,
  snap: SimulationSnapshot,
  reportId: number
): InspectionReport {
  const lines: InspectionLineItem[] = [];

  const wqPass = snap.waterQuality >= 65;
  lines.push({
    label: 'Water quality',
    rating: snap.waterQuality >= 82 ? 'Excellent.' : wqPass ? 'Satisfactory.' : 'Suspiciously opaque.',
    passed: wqPass,
  });

  const popPass = !snap.overcrowded && snap.totalPopulation >= 2;
  lines.push({
    label: 'Population & biomass management',
    rating: snap.overcrowded
      ? 'Overcrowded.'
      : snap.totalPopulation < 2
      ? 'Suspiciously empty.'
      : 'Satisfactory.',
    passed: popPass,
  });

  if (authority.id === 'pet_shop') {
    const o2Pass = snap.oxygen >= 70;
    lines.push({
      label: 'Oxygen aeration',
      rating: o2Pass ? 'Refreshing.' : 'Gasping slightly.',
      passed: o2Pass,
    });
  } else if (authority.id === 'fisheries_dept') {
    const divPass = Object.values(snap.speciesPopulations).filter((n) => n > 0).length >= 2;
    lines.push({
      label: 'Ecological diversity',
      rating: divPass ? 'Commendable.' : 'Monoculture detected.',
      passed: divPass,
    });
  } else if (authority.id === 'municipal_council') {
    const sludge = snap.resources.organic_sludge?.amount ?? 0;
    const wastePass = sludge < 65;
    lines.push({
      label: 'Benthic waste & zoning',
      rating: wastePass ? 'Up to code.' : 'Unpermitted sludge mounds.',
      passed: wastePass,
    });
  } else if (authority.id === 'central_bank') {
    const inf = snap.resources.inflation?.amount ?? 0;
    const unemp = snap.resources.unemployment?.amount ?? 0;
    const infPass = inf < 55;
    const empPass = unemp < 55;
    lines.push({
      label: 'Inflation',
      rating: infPass ? 'Under control.' : 'Fish flakes cost a fortune.',
      passed: infPass,
    });
    lines.push({
      label: 'Employment stability',
      rating: empPass ? 'Healthy.' : 'Restless crustaceans.',
      passed: empPass,
    });
  } else if (authority.id === 'env_agency') {
    const poll = snap.resources.industrial_pollution?.amount ?? 0;
    const micro = snap.resources.microplastics?.amount ?? 0;
    const pollPass = poll < 55 && micro < 55;
    lines.push({
      label: 'Industrial & polymer emissions',
      rating: pollPass ? 'Within guidelines.' : 'Requires immediate filtration.',
      passed: pollPass,
    });
  } else if (authority.id === 'nrc') {
    const rad = snap.resources.radioactive_waste?.amount ?? 0;
    const kaiju = snap.resources.reptilian_kaiju?.amount ?? 0;
    const radPass = rad < 55;
    lines.push({
      label: 'Radiation containment',
      rating: radPass ? 'Politely contained.' : 'Excessively glowing.',
      passed: radPass,
    });
    lines.push({
      label: 'Godzilla infestation',
      rating: kaiju < 50 ? 'Acceptable.' : 'Exceeds municipal quota.',
      passed: kaiju < 50,
    });
  } else if (authority.id === 'galactic_council') {
    const grav = snap.resources.gravitational_instability?.amount ?? 0;
    const sunInstalled = snap.installedEquipment.some(
      (e) => e.enabled && (e.itemId === 'light_sun' || e.itemId === 'light_stellar' || e.itemId === 'light_supernova')
    );
    const gravPass = grav < 55;
    lines.push({
      label: 'Planetary & orbital stability',
      rating: gravPass ? 'Kepler-compliant.' : 'Driftwood entering orbit.',
      passed: gravPass,
    });
    lines.push({
      label: 'Number of suns',
      rating: sunInstalled ? 'Excessive (noted).' : 'Standard.',
      passed: true,
    });
  } else if (authority.id === 'dept_of_reality') {
    const inf = snap.resources.inflation?.amount ?? 0;
    const kaiju = snap.resources.reptilian_kaiju?.amount ?? 0;
    const realityPass = snap.realityStability >= 55;
    lines.push({
      label: 'Inflation',
      rating: inf < 65 ? 'Under control.' : 'Interdimensionally volatile.',
      passed: inf < 65,
    });
    lines.push({
      label: 'Godzilla infestation',
      rating: kaiju < 65 ? 'Acceptable.' : 'Enthusiastic.',
      passed: kaiju < 65,
    });
    lines.push({
      label: 'Number of suns',
      rating: snap.installedEquipment.some((e) => e.itemId.startsWith('light_s'))
        ? 'Excessive.'
        : 'Within allowance.',
      passed: true,
    });
    lines.push({
      label: 'Existence of aquarium',
      rating: realityPass ? 'Unconfirmed (provisionally valid).' : 'Currently missing.',
      passed: realityPass,
    });
  }

  const passedCount = lines.filter((l) => l.passed).length;
  const ratio = passedCount / Math.max(1, lines.length);

  let overallResult: InspectionReport['overallResult'] = 'Fail';
  if (ratio >= 0.99) {
    overallResult = authority.id === 'dept_of_reality' ? 'Conditional Pass' : 'Pass';
  } else if (ratio >= 0.65) {
    overallResult = 'Conditional Pass';
  }

  const rewardMult = overallResult === 'Pass' ? 1.0 : overallResult === 'Conditional Pass' ? 0.65 : 0;
  const rewardCC = Math.round(authority.rewardCC * rewardMult);
  const rewardEP = Math.round(authority.rewardEP * rewardMult);

  return {
    id: reportId,
    authorityId: authority.id,
    authorityName: authority.name,
    day: snap.day,
    overallResult,
    lines,
    rewardCC,
    rewardEP,
    unlockedTrophyId: overallResult !== 'Fail' ? authority.trophyItemId : undefined,
  };
}
