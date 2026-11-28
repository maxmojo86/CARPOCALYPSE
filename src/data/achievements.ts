import { AchievementDefinition, PrestigeBonus } from '../types/game';

export const ACHIEVEMENTS: AchievementDefinition[] = [
  {
    id: 'it_started_with_poop',
    name: 'It Started With Poop',
    description: 'Discover your first algae bloom caused by Grass Carp waste.',
    era: 1,
    epReward: 15,
  },
  {
    id: 'four_heavenly_carps',
    name: 'The Four Heavenly Carps',
    description: 'Unlock all four ordinary freshwater species (Grass, Silver, Bighead, Common).',
    era: 1,
    epReward: 40,
  },
  {
    id: 'fish_with_a_mortgage',
    name: 'Fish With a Mortgage',
    description: 'Establish underwater civilization with Brick Carp buildings.',
    era: 2,
    epReward: 60,
  },
  {
    id: 'billable_bubbles',
    name: 'Billable Bubbles',
    description: 'Introduce Psychiatrist Carp to treat collective hallucinations.',
    era: 2,
    epReward: 75,
  },
  {
    id: 'fish_and_fiscal_policy',
    name: 'Fish and Fiscal Policy',
    description: 'Stabilize inflation below 15 units after unlocking Inflation Carp.',
    era: 3,
    epReward: 120,
  },
  {
    id: 'too_big_to_fail',
    name: 'Too Big to Fail',
    description: 'Experience a major economic crisis (Hyperinflation or Market Crash).',
    era: 3,
    epReward: 140,
  },
  {
    id: 'the_carp_terminator',
    name: 'The Carp Terminator',
    description: 'Discover and unlock MechaCarp.',
    era: 4,
    epReward: 250,
  },
  {
    id: 'nuclear_family',
    name: 'Nuclear Family',
    description: 'Successfully breed an Atomic Bomb Carp inside the aquarium.',
    era: 4,
    epReward: 320,
  },
  {
    id: 'everything_is_fine',
    name: 'Everything Is Fine',
    description: 'Maintain Water Quality at or above 70% during Era IV or later.',
    era: 4,
    epReward: 350,
  },
  {
    id: 'do_not_tap_glass',
    name: 'Do Not Tap on the Glass',
    description: 'Introduce a Black Hole Carp into your 40-gallon tank.',
    era: 5,
    epReward: 500,
  },
  {
    id: 'schrodingers_carp',
    name: "Schrödinger's Carp",
    description: 'Discover overlapping alternate timelines via Time Carp.',
    era: 5,
    epReward: 600,
  },
  {
    id: 'there_is_no_outside',
    name: 'There Is No Outside',
    description: 'Discover Multiverse Carp while still enclosed in glass walls.',
    era: 6,
    epReward: 750,
  },
  {
    id: 'holy_carp',
    name: 'Holy Carp!',
    description: 'Discover God Carp.',
    era: 6,
    epReward: 850,
  },
  {
    id: 'turn_it_off_and_on',
    name: 'Have You Tried Turning It Off and On?',
    description: 'Discover Debugging Carp.',
    era: 6,
    epReward: 950,
  },
  {
    id: 'here_we_go_again',
    name: 'Here We Go Again',
    description: 'Complete the universe reset and begin New Universe Plus.',
    era: 6,
    epReward: 1500,
  },
  {
    id: 'carpocalypse',
    name: 'CARPOCALYPSE',
    description: 'Discover all 50 species of carp across every era of existence.',
    era: 6,
    epReward: 2500,
  },
];

export const PRESTIGE_BONUSES: PrestigeBonus[] = [
  {
    id: 'ep_multiplier',
    name: 'Evolutionary Momentum',
    description: '+50% Evolution Points earned from feeding, discoveries, and events.',
  },
  {
    id: 'fast_research',
    name: 'Accelerated Peer Review',
    description: 'Evolution Lab research completes 2× faster across all eras.',
  },
  {
    id: 'golden_glass',
    name: 'Reinforced Cosmological Glass',
    description: '+15% Water Quality resilience and gilded brass aquarium trim.',
  },
  {
    id: 'starter_grant',
    name: 'Primordial Endowment',
    description: 'Start each new universe with +150 Evolution Points.',
  },
];
