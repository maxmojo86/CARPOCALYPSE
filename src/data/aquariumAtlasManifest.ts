import { AQUARIUM_TIERS, STORE_ITEMS } from './store';
import { RESOURCES } from './resources';

export type AquariumAtlasSheetKey =
  | 'S01_Filtration'
  | 'S02_Aeration_and_Climate'
  | 'S03_Lighting'
  | 'S04_Substrates'
  | 'S05_Decorations_and_Inspection_Awards'
  | 'S06_Automation_and_Research'
  | 'S07_Power_Equipment'
  | 'S08_Disaster_and_Cosmic_Equipment'
  | 'T01_Tank_Upgrades'
  | 'R01_Resource_Nodes'
  | 'R02_Resource_Nodes'
  | 'R03_Resource_Nodes'
  | 'R04_Resource_Nodes'
  | 'R05_Resource_Nodes'
  | 'E01_Aquarium_Environment'
;

export type AquariumSpriteCategory = 'item' | 'tier' | 'resource' | 'environment';
export type AquariumAnchorKind = 'bottom' | 'top' | 'wall' | 'center';
export type PaintedEffectHint = 'bubbles' | 'glow' | 'smoke';

export interface AquariumAtlasSheetMeta {
  key: AquariumAtlasSheetKey;
  file: string;
  src: string;
  width: number;
  height: number;
  rows: number;
  columns: number;
}

export interface AquariumSpriteRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface AquariumSpriteAnchor {
  x: number;
  y: number;
  kind: AquariumAnchorKind;
}

export interface AquariumSpriteEntry {
  id: string;
  name: string;
  sheet: AquariumAtlasSheetKey;
  category: AquariumSpriteCategory;
  row: number;
  column: number;
  rect: AquariumSpriteRect;
  anchor: AquariumSpriteAnchor;
  worldHeight?: number;
  sizeScale?: number;
  substrateTileRect?: AquariumSpriteRect;
  hasPaintedEffects?: PaintedEffectHint;
}

export type AquariumEnvironmentSpriteId =
  | 'smooth_river_pebble_cluster'
  | 'dark_parallax_rock_mound'
  | 'mossy_backdrop_boulder'
  | 'underwater_city_skyline'
  | 'searchlight_fixture'
  | 'submerged_glacier_shelf'
  | 'water_surface_ripple_strip'
  | 'soft_caustic_light_rays'
  | 'transparent_glass_corner_and_frame_segment'
  | 'air_bubble_trail'
  | 'sediment_puff'
  | 'cosmic_reality_glitch_overlay';

export const AQUARIUM_ATLAS_SHEETS: Record<AquariumAtlasSheetKey, AquariumAtlasSheetMeta> = {
  "S01_Filtration": {
    "key": "S01_Filtration",
    "file": "S01_Filtration.png",
    "src": "/assets/aquarium/S01_Filtration.png",
    "width": 1536,
    "height": 1024,
    "rows": 3,
    "columns": 3
  },
  "S02_Aeration_and_Climate": {
    "key": "S02_Aeration_and_Climate",
    "file": "S02_Aeration_and_Climate.png",
    "src": "/assets/aquarium/S02_Aeration_and_Climate.png",
    "width": 1983,
    "height": 793,
    "rows": 2,
    "columns": 5
  },
  "S03_Lighting": {
    "key": "S03_Lighting",
    "file": "S03_Lighting.png",
    "src": "/assets/aquarium/S03_Lighting.png",
    "width": 1774,
    "height": 887,
    "rows": 2,
    "columns": 4
  },
  "S04_Substrates": {
    "key": "S04_Substrates",
    "file": "S04_Substrates.png",
    "src": "/assets/aquarium/S04_Substrates.png",
    "width": 2172,
    "height": 724,
    "rows": 1,
    "columns": 5
  },
  "S05_Decorations_and_Inspection_Awards": {
    "key": "S05_Decorations_and_Inspection_Awards",
    "file": "S05_Decorations_and_Inspection_Awards.png",
    "src": "/assets/aquarium/S05_Decorations_and_Inspection_Awards.png",
    "width": 1619,
    "height": 971,
    "rows": 3,
    "columns": 5
  },
  "S06_Automation_and_Research": {
    "key": "S06_Automation_and_Research",
    "file": "S06_Automation_and_Research.png",
    "src": "/assets/aquarium/S06_Automation_and_Research.png",
    "width": 1619,
    "height": 971,
    "rows": 3,
    "columns": 5
  },
  "S07_Power_Equipment": {
    "key": "S07_Power_Equipment",
    "file": "S07_Power_Equipment.png",
    "src": "/assets/aquarium/S07_Power_Equipment.png",
    "width": 1774,
    "height": 887,
    "rows": 2,
    "columns": 4
  },
  "S08_Disaster_and_Cosmic_Equipment": {
    "key": "S08_Disaster_and_Cosmic_Equipment",
    "file": "S08_Disaster_and_Cosmic_Equipment.png",
    "src": "/assets/aquarium/S08_Disaster_and_Cosmic_Equipment.png",
    "width": 1774,
    "height": 887,
    "rows": 2,
    "columns": 4
  },
  "T01_Tank_Upgrades": {
    "key": "T01_Tank_Upgrades",
    "file": "T01_Tank_Upgrades.png",
    "src": "/assets/aquarium/T01_Tank_Upgrades.png",
    "width": 1448,
    "height": 1086,
    "rows": 3,
    "columns": 4
  },
  "R01_Resource_Nodes": {
    "key": "R01_Resource_Nodes",
    "file": "R01_Resource_Nodes.png",
    "src": "/assets/aquarium/R01_Resource_Nodes.png",
    "width": 1448,
    "height": 1086,
    "rows": 3,
    "columns": 4
  },
  "R02_Resource_Nodes": {
    "key": "R02_Resource_Nodes",
    "file": "R02_Resource_Nodes.png",
    "src": "/assets/aquarium/R02_Resource_Nodes.png",
    "width": 1536,
    "height": 1024,
    "rows": 3,
    "columns": 3
  },
  "R03_Resource_Nodes": {
    "key": "R03_Resource_Nodes",
    "file": "R03_Resource_Nodes.png",
    "src": "/assets/aquarium/R03_Resource_Nodes.png",
    "width": 1983,
    "height": 793,
    "rows": 2,
    "columns": 5
  },
  "R04_Resource_Nodes": {
    "key": "R04_Resource_Nodes",
    "file": "R04_Resource_Nodes.png",
    "src": "/assets/aquarium/R04_Resource_Nodes.png",
    "width": 1983,
    "height": 793,
    "rows": 2,
    "columns": 5
  },
  "R05_Resource_Nodes": {
    "key": "R05_Resource_Nodes",
    "file": "R05_Resource_Nodes.png",
    "src": "/assets/aquarium/R05_Resource_Nodes.png",
    "width": 1983,
    "height": 793,
    "rows": 2,
    "columns": 5
  },
  "E01_Aquarium_Environment": {
    "key": "E01_Aquarium_Environment",
    "file": "E01_Aquarium_Environment.png",
    "src": "/assets/aquarium/E01_Aquarium_Environment.png",
    "width": 1448,
    "height": 1086,
    "rows": 3,
    "columns": 4
  }
};

export const AQUARIUM_ITEM_SPRITES: Record<string, AquariumSpriteEntry> = {
  "filter_sponge": {
    "id": "filter_sponge",
    "name": "Sponge Filter",
    "sheet": "S01_Filtration",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 148,
      "y": 7,
      "w": 282,
      "h": 339
    },
    "category": "item",
    "anchor": {
      "x": 0.458,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 68,
    "hasPaintedEffects": "bubbles"
  },
  "filter_hob": {
    "id": "filter_hob",
    "name": "Hang-on-Back Filter",
    "sheet": "S01_Filtration",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 588,
      "y": 17,
      "w": 344,
      "h": 323
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.112,
      "kind": "top"
    },
    "worldHeight": 70
  },
  "filter_canister": {
    "id": "filter_canister",
    "name": "Canister Filter",
    "sheet": "S01_Filtration",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 1110,
      "y": 10,
      "w": 333,
      "h": 330
    },
    "category": "item",
    "anchor": {
      "x": 0.498,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 74
  },
  "filter_industrial": {
    "id": "filter_industrial",
    "name": "Industrial Filter",
    "sheet": "S01_Filtration",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 43,
      "y": 363,
      "w": 465,
      "h": 293
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 74
  },
  "filter_nano": {
    "id": "filter_nano",
    "name": "Nano Filter",
    "sheet": "S01_Filtration",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 645,
      "y": 356,
      "w": 240,
      "h": 301
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 74
  },
  "filter_molecular": {
    "id": "filter_molecular",
    "name": "Molecular Filter",
    "sheet": "S01_Filtration",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 1097,
      "y": 360,
      "w": 363,
      "h": 297
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 74
  },
  "filter_radiation": {
    "id": "filter_radiation",
    "name": "Radiation Filter",
    "sheet": "S01_Filtration",
    "row": 3,
    "column": 1,
    "rect": {
      "x": 42,
      "y": 698,
      "w": 449,
      "h": 299
    },
    "category": "item",
    "anchor": {
      "x": 0.486,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 74
  },
  "filter_quantum": {
    "id": "filter_quantum",
    "name": "Quantum Filter",
    "sheet": "S01_Filtration",
    "row": 3,
    "column": 2,
    "rect": {
      "x": 549,
      "y": 680,
      "w": 445,
      "h": 317
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "worldHeight": 82
  },
  "filter_reality": {
    "id": "filter_reality",
    "name": "Reality Filter",
    "sheet": "S01_Filtration",
    "row": 3,
    "column": 3,
    "rect": {
      "x": 1058,
      "y": 667,
      "w": 442,
      "h": 331
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "worldHeight": 82,
    "hasPaintedEffects": "glow"
  },
  "air_stone": {
    "id": "air_stone",
    "name": "Air Stone",
    "sheet": "S02_Aeration_and_Climate",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 54,
      "y": 20,
      "w": 304,
      "h": 371
    },
    "category": "item",
    "anchor": {
      "x": 0.46,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 46,
    "hasPaintedEffects": "bubbles"
  },
  "bubble_wall": {
    "id": "bubble_wall",
    "name": "Bubble Wall",
    "sheet": "S02_Aeration_and_Climate",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 414,
      "y": 42,
      "w": 379,
      "h": 340
    },
    "category": "item",
    "anchor": {
      "x": 0.498,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 56,
    "hasPaintedEffects": "bubbles"
  },
  "water_heater": {
    "id": "water_heater",
    "name": "Water Heater",
    "sheet": "S02_Aeration_and_Climate",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 934,
      "y": 12,
      "w": 139,
      "h": 378
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 78
  },
  "aquarium_chiller": {
    "id": "aquarium_chiller",
    "name": "Aquarium Chiller",
    "sheet": "S02_Aeration_and_Climate",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1176,
      "y": 70,
      "w": 382,
      "h": 285
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 66
  },
  "circulation_pump": {
    "id": "circulation_pump",
    "name": "Circulation Pump",
    "sheet": "S02_Aeration_and_Climate",
    "row": 1,
    "column": 5,
    "rect": {
      "x": 1615,
      "y": 85,
      "w": 368,
      "h": 253
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 66
  },
  "industrial_o2_pump": {
    "id": "industrial_o2_pump",
    "name": "Industrial Oxygen Pump",
    "sheet": "S02_Aeration_and_Climate",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 13,
      "y": 419,
      "w": 361,
      "h": 353
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 66
  },
  "atmospheric_gen": {
    "id": "atmospheric_gen",
    "name": "Atmospheric Generator",
    "sheet": "S02_Aeration_and_Climate",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 407,
      "y": 406,
      "w": 362,
      "h": 362
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.111,
      "kind": "top"
    },
    "worldHeight": 66
  },
  "climate_controller": {
    "id": "climate_controller",
    "name": "Climate Controller",
    "sheet": "S02_Aeration_and_Climate",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 794,
      "y": 441,
      "w": 393,
      "h": 329
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.112,
      "kind": "top"
    },
    "worldHeight": 66
  },
  "gravity_stabilizer": {
    "id": "gravity_stabilizer",
    "name": "Gravity Stabilizer",
    "sheet": "S02_Aeration_and_Climate",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 1218,
      "y": 416,
      "w": 336,
      "h": 350
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "worldHeight": 66
  },
  "reality_anchor": {
    "id": "reality_anchor",
    "name": "Reality Anchor",
    "sheet": "S02_Aeration_and_Climate",
    "row": 2,
    "column": 5,
    "rect": {
      "x": 1598,
      "y": 403,
      "w": 371,
      "h": 366
    },
    "category": "item",
    "anchor": {
      "x": 0.497,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 82,
    "hasPaintedEffects": "glow"
  },
  "light_basic": {
    "id": "light_basic",
    "name": "Basic Aquarium Lamp",
    "sheet": "S03_Lighting",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 25,
      "y": 113,
      "w": 390,
      "h": 247
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.116,
      "kind": "top"
    },
    "worldHeight": 46
  },
  "light_led": {
    "id": "light_led",
    "name": "Full-Spectrum LED",
    "sheet": "S03_Lighting",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 461,
      "y": 123,
      "w": 404,
      "h": 236
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.117,
      "kind": "top"
    },
    "worldHeight": 46
  },
  "light_plant": {
    "id": "light_plant",
    "name": "Plant Growth Lamp",
    "sheet": "S03_Lighting",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 909,
      "y": 78,
      "w": 395,
      "h": 283
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.114,
      "kind": "top"
    },
    "worldHeight": 46
  },
  "light_moonlight": {
    "id": "light_moonlight",
    "name": "Moonlight Lamp",
    "sheet": "S03_Lighting",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1350,
      "y": 119,
      "w": 401,
      "h": 239
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.117,
      "kind": "top"
    },
    "worldHeight": 62
  },
  "light_floodlight": {
    "id": "light_floodlight",
    "name": "Industrial Floodlight",
    "sheet": "S03_Lighting",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 25,
      "y": 485,
      "w": 382,
      "h": 351
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.111,
      "kind": "top"
    },
    "worldHeight": 62
  },
  "light_sun": {
    "id": "light_sun",
    "name": "Artificial Sun",
    "sheet": "S03_Lighting",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 461,
      "y": 466,
      "w": 399,
      "h": 368
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.44,
      "kind": "top"
    },
    "worldHeight": 72,
    "hasPaintedEffects": "glow"
  },
  "light_stellar": {
    "id": "light_stellar",
    "name": "Miniature Stellar Generator",
    "sheet": "S03_Lighting",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 919,
      "y": 473,
      "w": 378,
      "h": 359
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.44,
      "kind": "top"
    },
    "worldHeight": 72,
    "hasPaintedEffects": "glow"
  },
  "light_supernova": {
    "id": "light_supernova",
    "name": "Supernova Lighting System",
    "sheet": "S03_Lighting",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 1336,
      "y": 448,
      "w": 420,
      "h": 384
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.44,
      "kind": "top"
    },
    "worldHeight": 82,
    "hasPaintedEffects": "glow"
  },
  "sub_gravel": {
    "id": "sub_gravel",
    "name": "Natural River Gravel",
    "sheet": "S04_Substrates",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 34,
      "y": 298,
      "w": 406,
      "h": 151
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.973,
      "kind": "bottom"
    },
    "worldHeight": 44,
    "substrateTileRect": {
      "x": 84,
      "y": 344,
      "w": 306,
      "h": 86
    }
  },
  "sub_sand": {
    "id": "sub_sand",
    "name": "Fine Golden Sand",
    "sheet": "S04_Substrates",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 460,
      "y": 309,
      "w": 404,
      "h": 140
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.971,
      "kind": "bottom"
    },
    "worldHeight": 44,
    "substrateTileRect": {
      "x": 510,
      "y": 350,
      "w": 304,
      "h": 80
    }
  },
  "sub_aquasoil": {
    "id": "sub_aquasoil",
    "name": "Nutrient Aquasoil",
    "sheet": "S04_Substrates",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 884,
      "y": 255,
      "w": 403,
      "h": 192
    },
    "category": "item",
    "anchor": {
      "x": 0.503,
      "y": 0.979,
      "kind": "bottom"
    },
    "worldHeight": 44,
    "substrateTileRect": {
      "x": 934,
      "y": 344,
      "w": 304,
      "h": 84
    }
  },
  "sub_basalt": {
    "id": "sub_basalt",
    "name": "Industrial Basalt Bed",
    "sheet": "S04_Substrates",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1308,
      "y": 299,
      "w": 404,
      "h": 148
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.973,
      "kind": "bottom"
    },
    "worldHeight": 44,
    "substrateTileRect": {
      "x": 1358,
      "y": 346,
      "w": 304,
      "h": 82
    }
  },
  "sub_starlight": {
    "id": "sub_starlight",
    "name": "Starlight Regolith",
    "sheet": "S04_Substrates",
    "row": 1,
    "column": 5,
    "rect": {
      "x": 1733,
      "y": 270,
      "w": 408,
      "h": 177
    },
    "category": "item",
    "anchor": {
      "x": 0.485,
      "y": 0.977,
      "kind": "bottom"
    },
    "worldHeight": 44,
    "substrateTileRect": {
      "x": 1784,
      "y": 346,
      "w": 306,
      "h": 82
    }
  },
  "dec_driftwood": {
    "id": "dec_driftwood",
    "name": "Sculpted Driftwood",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 13,
      "y": 46,
      "w": 319,
      "h": 248
    },
    "category": "item",
    "anchor": {
      "x": 0.491,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 78
  },
  "dec_cave": {
    "id": "dec_cave",
    "name": "Decorative Stone Cave",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 340,
      "y": 85,
      "w": 308,
      "h": 206
    },
    "category": "item",
    "anchor": {
      "x": 0.504,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 88
  },
  "dec_plants": {
    "id": "dec_plants",
    "name": "Lush Botanical Cluster",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 655,
      "y": 22,
      "w": 308,
      "h": 273
    },
    "category": "item",
    "anchor": {
      "x": 0.503,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 84
  },
  "dec_ruins": {
    "id": "dec_ruins",
    "name": "Moss-Covered Ruins",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 972,
      "y": 51,
      "w": 305,
      "h": 242
    },
    "category": "item",
    "anchor": {
      "x": 0.485,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 88
  },
  "dec_apartments": {
    "id": "dec_apartments",
    "name": "Fish Apartments",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 1,
    "column": 5,
    "rect": {
      "x": 1291,
      "y": 20,
      "w": 316,
      "h": 273
    },
    "category": "item",
    "anchor": {
      "x": 0.512,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 98
  },
  "dec_bank": {
    "id": "dec_bank",
    "name": "First National Fish Bank",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 11,
      "y": 345,
      "w": 317,
      "h": 267
    },
    "category": "item",
    "anchor": {
      "x": 0.502,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 98
  },
  "dec_factory": {
    "id": "dec_factory",
    "name": "Miniature Kelp Factory",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 339,
      "y": 336,
      "w": 306,
      "h": 275
    },
    "category": "item",
    "anchor": {
      "x": 0.504,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 98,
    "hasPaintedEffects": "smoke"
  },
  "dec_bunker": {
    "id": "dec_bunker",
    "name": "Reinforced Military Bunker",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 647,
      "y": 350,
      "w": 324,
      "h": 254
    },
    "category": "item",
    "anchor": {
      "x": 0.481,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 84
  },
  "dec_dyson": {
    "id": "dec_dyson",
    "name": "Miniature Dyson Sphere",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 975,
      "y": 347,
      "w": 302,
      "h": 259
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "worldHeight": 104,
    "hasPaintedEffects": "glow"
  },
  "dec_universe_edge": {
    "id": "dec_universe_edge",
    "name": "Edge of the Observable Universe",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 2,
    "column": 5,
    "rect": {
      "x": 1285,
      "y": 351,
      "w": 326,
      "h": 252
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "worldHeight": 104,
    "hasPaintedEffects": "glow"
  },
  "trophy_golden_pebble": {
    "id": "trophy_golden_pebble",
    "name": "Golden Pebble Award",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 3,
    "column": 1,
    "rect": {
      "x": 19,
      "y": 665,
      "w": 306,
      "h": 277
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 64
  },
  "trophy_fiscal_plaque": {
    "id": "trophy_fiscal_plaque",
    "name": "Central Bank Plaque of Solvency",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 3,
    "column": 2,
    "rect": {
      "x": 342,
      "y": 658,
      "w": 303,
      "h": 275
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 64
  },
  "trophy_reality_seal": {
    "id": "trophy_reality_seal",
    "name": "Department of Reality Seal of Existence",
    "sheet": "S05_Decorations_and_Inspection_Awards",
    "row": 3,
    "column": 3,
    "rect": {
      "x": 670,
      "y": 651,
      "w": 277,
      "h": 306
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "worldHeight": 64
  },
  "auto_feeder": {
    "id": "auto_feeder",
    "name": "Automatic Feeder",
    "sheet": "S06_Automation_and_Research",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 42,
      "y": 26,
      "w": 262,
      "h": 262
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.115,
      "kind": "top"
    },
    "worldHeight": 62
  },
  "auto_pop_monitor": {
    "id": "auto_pop_monitor",
    "name": "Population Monitor",
    "sheet": "S06_Automation_and_Research",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 353,
      "y": 36,
      "w": 275,
      "h": 252
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 68
  },
  "auto_water_sensor": {
    "id": "auto_water_sensor",
    "name": "Water Quality Sensor",
    "sheet": "S06_Automation_and_Research",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 678,
      "y": 35,
      "w": 253,
      "h": 251
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 68
  },
  "auto_sludge": {
    "id": "auto_sludge",
    "name": "Automatic Sludge Collector",
    "sheet": "S06_Automation_and_Research",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 977,
      "y": 53,
      "w": 303,
      "h": 236
    },
    "category": "item",
    "anchor": {
      "x": 0.571,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 58
  },
  "auto_seller": {
    "id": "auto_seller",
    "name": "Auto-Seller Terminal",
    "sheet": "S06_Automation_and_Research",
    "row": 1,
    "column": 5,
    "rect": {
      "x": 1328,
      "y": 32,
      "w": 263,
      "h": 253
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 68
  },
  "auto_disaster_cpu": {
    "id": "auto_disaster_cpu",
    "name": "Disaster Response Computer",
    "sheet": "S06_Automation_and_Research",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 16,
      "y": 338,
      "w": 300,
      "h": 265
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 68
  },
  "auto_universal_ai": {
    "id": "auto_universal_ai",
    "name": "Universal Aquarium AI",
    "sheet": "S06_Automation_and_Research",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 349,
      "y": 347,
      "w": 287,
      "h": 256
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 68
  },
  "res_microscope": {
    "id": "res_microscope",
    "name": "Basic Microscope",
    "sheet": "S06_Automation_and_Research",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 690,
      "y": 338,
      "w": 226,
      "h": 267
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 68
  },
  "res_water_lab": {
    "id": "res_water_lab",
    "name": "Water Testing Laboratory",
    "sheet": "S06_Automation_and_Research",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 966,
      "y": 339,
      "w": 321,
      "h": 264
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 68
  },
  "res_genetics": {
    "id": "res_genetics",
    "name": "Genetics Laboratory",
    "sheet": "S06_Automation_and_Research",
    "row": 2,
    "column": 5,
    "rect": {
      "x": 1302,
      "y": 352,
      "w": 301,
      "h": 250
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 68
  },
  "res_nuclear_lab": {
    "id": "res_nuclear_lab",
    "name": "Nuclear Research Facility",
    "sheet": "S06_Automation_and_Research",
    "row": 3,
    "column": 1,
    "rect": {
      "x": 14,
      "y": 653,
      "w": 311,
      "h": 270
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 68
  },
  "res_quantum_obs": {
    "id": "res_quantum_obs",
    "name": "Quantum Observatory",
    "sheet": "S06_Automation_and_Research",
    "row": 3,
    "column": 2,
    "rect": {
      "x": 344,
      "y": 667,
      "w": 298,
      "h": 257
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.116,
      "kind": "top"
    },
    "worldHeight": 68
  },
  "res_omniscience": {
    "id": "res_omniscience",
    "name": "Omniscience Machine",
    "sheet": "S06_Automation_and_Research",
    "row": 3,
    "column": 3,
    "rect": {
      "x": 650,
      "y": 646,
      "w": 316,
      "h": 278
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "worldHeight": 84
  },
  "pwr_basic": {
    "id": "pwr_basic",
    "name": "Basic Power Supply",
    "sheet": "S07_Power_Equipment",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 29,
      "y": 96,
      "w": 403,
      "h": 317
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 72
  },
  "pwr_solar": {
    "id": "pwr_solar",
    "name": "Solar Panel Array",
    "sheet": "S07_Power_Equipment",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 447,
      "y": 119,
      "w": 430,
      "h": 290
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.114,
      "kind": "top"
    },
    "worldHeight": 62
  },
  "pwr_hydro": {
    "id": "pwr_hydro",
    "name": "Hydroelectric Generator",
    "sheet": "S07_Power_Equipment",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 901,
      "y": 54,
      "w": 423,
      "h": 355
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 72
  },
  "pwr_industrial": {
    "id": "pwr_industrial",
    "name": "Industrial Generator",
    "sheet": "S07_Power_Equipment",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1344,
      "y": 38,
      "w": 417,
      "h": 370
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 72,
    "hasPaintedEffects": "smoke"
  },
  "pwr_nuclear": {
    "id": "pwr_nuclear",
    "name": "Compact Nuclear Reactor",
    "sheet": "S07_Power_Equipment",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 8,
      "y": 494,
      "w": 432,
      "h": 356
    },
    "category": "item",
    "anchor": {
      "x": 0.497,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 84
  },
  "pwr_fusion": {
    "id": "pwr_fusion",
    "name": "Fusion Reactor",
    "sheet": "S07_Power_Equipment",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 454,
      "y": 487,
      "w": 423,
      "h": 365
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 84,
    "hasPaintedEffects": "glow"
  },
  "pwr_zeropoint": {
    "id": "pwr_zeropoint",
    "name": "Zero-Point Energy Generator",
    "sheet": "S07_Power_Equipment",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 913,
      "y": 490,
      "w": 404,
      "h": 364
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "worldHeight": 84,
    "hasPaintedEffects": "glow"
  },
  "dis_o2_tank": {
    "id": "dis_o2_tank",
    "name": "Emergency Oxygen Tank",
    "sheet": "S08_Disaster_and_Cosmic_Equipment",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 9,
      "y": 50,
      "w": 415,
      "h": 357
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 72
  },
  "dis_bailout": {
    "id": "dis_bailout",
    "name": "Economic Bailout Fund",
    "sheet": "S08_Disaster_and_Cosmic_Equipment",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 450,
      "y": 66,
      "w": 417,
      "h": 340
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 72
  },
  "dis_kaiju_barrier": {
    "id": "dis_kaiju_barrier",
    "name": "Anti-Kaiju Defense System",
    "sheet": "S08_Disaster_and_Cosmic_Equipment",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 886,
      "y": 89,
      "w": 445,
      "h": 317
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 72
  },
  "dis_nuclear_dome": {
    "id": "dis_nuclear_dome",
    "name": "Nuclear Containment Dome",
    "sheet": "S08_Disaster_and_Cosmic_Equipment",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1335,
      "y": 50,
      "w": 437,
      "h": 356
    },
    "category": "item",
    "anchor": {
      "x": 0.498,
      "y": 0.98,
      "kind": "bottom"
    },
    "worldHeight": 84
  },
  "dis_blackhole_field": {
    "id": "dis_blackhole_field",
    "name": "Black Hole Containment Field",
    "sheet": "S08_Disaster_and_Cosmic_Equipment",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 19,
      "y": 464,
      "w": 406,
      "h": 377
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "worldHeight": 84,
    "hasPaintedEffects": "glow"
  },
  "dis_universe_reset": {
    "id": "dis_universe_reset",
    "name": "Emergency Universe Reset Button",
    "sheet": "S08_Disaster_and_Cosmic_Equipment",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 443,
      "y": 469,
      "w": 433,
      "h": 387
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 64
  },
  "cos_warranty": {
    "id": "cos_warranty",
    "name": "Three-Universe Extended Warranty",
    "sheet": "S08_Disaster_and_Cosmic_Equipment",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 891,
      "y": 492,
      "w": 401,
      "h": 368
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 78
  },
  "cos_tachyon_cond": {
    "id": "cos_tachyon_cond",
    "name": "Tachyon Water Conditioner",
    "sheet": "S08_Disaster_and_Cosmic_Equipment",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 1328,
      "y": 496,
      "w": 440,
      "h": 344
    },
    "category": "item",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "wall"
    },
    "worldHeight": 78
  }
};

export const AQUARIUM_TIER_SPRITES: Record<string, AquariumSpriteEntry> = {
  "starter_tank": {
    "id": "starter_tank",
    "name": "Starter Fish Tank",
    "sheet": "T01_Tank_Upgrades",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 72,
      "y": 120,
      "w": 238,
      "h": 210
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "family_aquarium": {
    "id": "family_aquarium",
    "name": "Family Aquarium",
    "sheet": "T01_Tank_Upgrades",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 391,
      "y": 112,
      "w": 312,
      "h": 218
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "deluxe_aquarium": {
    "id": "deluxe_aquarium",
    "name": "Deluxe Aquarium",
    "sheet": "T01_Tank_Upgrades",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 735,
      "y": 78,
      "w": 320,
      "h": 251
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "giant_aquarium": {
    "id": "giant_aquarium",
    "name": "Giant Aquarium",
    "sheet": "T01_Tank_Upgrades",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1070,
      "y": 51,
      "w": 366,
      "h": 279
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "aquaculture_pond": {
    "id": "aquaculture_pond",
    "name": "Aquaculture Pond",
    "sheet": "T01_Tank_Upgrades",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 1,
      "y": 448,
      "w": 360,
      "h": 218
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "commercial_fish_farm": {
    "id": "commercial_fish_farm",
    "name": "Commercial Fish Farm",
    "sheet": "T01_Tank_Upgrades",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 361,
      "y": 446,
      "w": 353,
      "h": 219
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "national_reserve": {
    "id": "national_reserve",
    "name": "National Aquatic Reserve",
    "sheet": "T01_Tank_Upgrades",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 723,
      "y": 444,
      "w": 343,
      "h": 217
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "continental_aquarium": {
    "id": "continental_aquarium",
    "name": "Continental Aquarium",
    "sheet": "T01_Tank_Upgrades",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 1073,
      "y": 431,
      "w": 371,
      "h": 228
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "planetary_aquarium": {
    "id": "planetary_aquarium",
    "name": "Planetary Aquarium",
    "sheet": "T01_Tank_Upgrades",
    "row": 3,
    "column": 1,
    "rect": {
      "x": 15,
      "y": 762,
      "w": 334,
      "h": 260
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "solar_system_aquarium": {
    "id": "solar_system_aquarium",
    "name": "Solar System Aquarium",
    "sheet": "T01_Tank_Upgrades",
    "row": 3,
    "column": 2,
    "rect": {
      "x": 356,
      "y": 759,
      "w": 363,
      "h": 263
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "galactic_aquarium": {
    "id": "galactic_aquarium",
    "name": "Galactic Aquarium",
    "sheet": "T01_Tank_Upgrades",
    "row": 3,
    "column": 3,
    "rect": {
      "x": 720,
      "y": 738,
      "w": 352,
      "h": 287
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "multiversal_aquarium": {
    "id": "multiversal_aquarium",
    "name": "Multiversal Aquarium",
    "sheet": "T01_Tank_Upgrades",
    "row": 3,
    "column": 4,
    "rect": {
      "x": 1076,
      "y": 728,
      "w": 372,
      "h": 298
    },
    "category": "tier",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  }
};

export const AQUARIUM_RESOURCE_SPRITES: Record<string, AquariumSpriteEntry> = {
  "aquatic_grass": {
    "id": "aquatic_grass",
    "name": "Aquatic Grass",
    "sheet": "R01_Resource_Nodes",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 35,
      "y": 39,
      "w": 319,
      "h": 291
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "algae": {
    "id": "algae",
    "name": "Algae Bloom",
    "sheet": "R01_Resource_Nodes",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 385,
      "y": 80,
      "w": 320,
      "h": 243
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "water_fleas": {
    "id": "water_fleas",
    "name": "Water Fleas",
    "sheet": "R01_Resource_Nodes",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 743,
      "y": 41,
      "w": 323,
      "h": 285
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "organic_sludge": {
    "id": "organic_sludge",
    "name": "Organic Sludge",
    "sheet": "R01_Resource_Nodes",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1092,
      "y": 67,
      "w": 340,
      "h": 252
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "suspended_sediment": {
    "id": "suspended_sediment",
    "name": "Suspended Sediment",
    "sheet": "R01_Resource_Nodes",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 32,
      "y": 392,
      "w": 322,
      "h": 286
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "mud_bricks": {
    "id": "mud_bricks",
    "name": "Compressed Mud Bricks",
    "sheet": "R01_Resource_Nodes",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 371,
      "y": 415,
      "w": 342,
      "h": 243
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "buildings": {
    "id": "buildings",
    "name": "Underwater Buildings",
    "sheet": "R01_Resource_Nodes",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 727,
      "y": 391,
      "w": 347,
      "h": 275
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.05
  },
  "wood_particles": {
    "id": "wood_particles",
    "name": "Wood Particles",
    "sheet": "R01_Resource_Nodes",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 1098,
      "y": 399,
      "w": 321,
      "h": 268
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "toxic_mushrooms": {
    "id": "toxic_mushrooms",
    "name": "Toxic Mushrooms",
    "sheet": "R01_Resource_Nodes",
    "row": 3,
    "column": 1,
    "rect": {
      "x": 20,
      "y": 745,
      "w": 338,
      "h": 286
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "hallucinogens": {
    "id": "hallucinogens",
    "name": "Hallucinogenic Spores",
    "sheet": "R01_Resource_Nodes",
    "row": 3,
    "column": 2,
    "rect": {
      "x": 369,
      "y": 734,
      "w": 334,
      "h": 290
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "hallucinations": {
    "id": "hallucinations",
    "name": "Collective Hallucinations",
    "sheet": "R01_Resource_Nodes",
    "row": 3,
    "column": 3,
    "rect": {
      "x": 709,
      "y": 723,
      "w": 375,
      "h": 301
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "consultation_bills": {
    "id": "consultation_bills",
    "name": "Consultation Bills",
    "sheet": "R01_Resource_Nodes",
    "row": 3,
    "column": 4,
    "rect": {
      "x": 1090,
      "y": 732,
      "w": 341,
      "h": 309
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "money_supply": {
    "id": "money_supply",
    "name": "Excessive Money Supply",
    "sheet": "R02_Resource_Nodes",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 24,
      "y": 9,
      "w": 471,
      "h": 322
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "inflation": {
    "id": "inflation",
    "name": "Inflation",
    "sheet": "R02_Resource_Nodes",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 564,
      "y": 11,
      "w": 414,
      "h": 320
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "recession": {
    "id": "recession",
    "name": "Recession",
    "sheet": "R02_Resource_Nodes",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 1073,
      "y": 65,
      "w": 418,
      "h": 271
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "monopolies": {
    "id": "monopolies",
    "name": "Corporate Monopolies",
    "sheet": "R02_Resource_Nodes",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 25,
      "y": 341,
      "w": 467,
      "h": 330
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.3
  },
  "bureaucracy": {
    "id": "bureaucracy",
    "name": "Bureaucracy",
    "sheet": "R02_Resource_Nodes",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 530,
      "y": 350,
      "w": 472,
      "h": 320
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "unemployment": {
    "id": "unemployment",
    "name": "Unemployment",
    "sheet": "R02_Resource_Nodes",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 1058,
      "y": 349,
      "w": 440,
      "h": 325
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "industrial_pollution": {
    "id": "industrial_pollution",
    "name": "Industrial Pollution",
    "sheet": "R02_Resource_Nodes",
    "row": 3,
    "column": 1,
    "rect": {
      "x": 21,
      "y": 681,
      "w": 473,
      "h": 327
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "microplastics": {
    "id": "microplastics",
    "name": "Microplastics",
    "sheet": "R02_Resource_Nodes",
    "row": 3,
    "column": 2,
    "rect": {
      "x": 534,
      "y": 871,
      "w": 469,
      "h": 125
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "mutagens": {
    "id": "mutagens",
    "name": "Mutagenic Chemicals",
    "sheet": "R02_Resource_Nodes",
    "row": 3,
    "column": 3,
    "rect": {
      "x": 1035,
      "y": 687,
      "w": 473,
      "h": 314
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "radioactive_mutants": {
    "id": "radioactive_mutants",
    "name": "Giant Radioactive Mutants",
    "sheet": "R03_Resource_Nodes",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 16,
      "y": 55,
      "w": 378,
      "h": 294
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "reptilian_kaiju": {
    "id": "reptilian_kaiju",
    "name": "Giant Reptilian Kaiju",
    "sheet": "R03_Resource_Nodes",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 406,
      "y": 49,
      "w": 366,
      "h": 299
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "military_equipment": {
    "id": "military_equipment",
    "name": "Military Intervention",
    "sheet": "R03_Resource_Nodes",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 792,
      "y": 48,
      "w": 391,
      "h": 302
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "autonomous_robots": {
    "id": "autonomous_robots",
    "name": "Autonomous Robots",
    "sheet": "R03_Resource_Nodes",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1208,
      "y": 31,
      "w": 371,
      "h": 323
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "rogue_ai": {
    "id": "rogue_ai",
    "name": "Rogue Artificial Intelligence",
    "sheet": "R03_Resource_Nodes",
    "row": 1,
    "column": 5,
    "rect": {
      "x": 1594,
      "y": 48,
      "w": 376,
      "h": 306
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "misinformation": {
    "id": "misinformation",
    "name": "Misinformation",
    "sheet": "R03_Resource_Nodes",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 15,
      "y": 449,
      "w": 373,
      "h": 302
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "political_outrage": {
    "id": "political_outrage",
    "name": "Political Outrage",
    "sheet": "R03_Resource_Nodes",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 404,
      "y": 439,
      "w": 376,
      "h": 323
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "atomic_bombs": {
    "id": "atomic_bombs",
    "name": "Arms Race / Atomic Bombs",
    "sheet": "R03_Resource_Nodes",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 803,
      "y": 419,
      "w": 362,
      "h": 343
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "radioactive_waste": {
    "id": "radioactive_waste",
    "name": "Radioactive Waste",
    "sheet": "R03_Resource_Nodes",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 1194,
      "y": 467,
      "w": 385,
      "h": 295
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "excess_energy": {
    "id": "excess_energy",
    "name": "Excess Energy",
    "sheet": "R03_Resource_Nodes",
    "row": 2,
    "column": 5,
    "rect": {
      "x": 1599,
      "y": 420,
      "w": 373,
      "h": 332
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "extreme_heat": {
    "id": "extreme_heat",
    "name": "Extreme Heat",
    "sheet": "R04_Resource_Nodes",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 12,
      "y": 23,
      "w": 368,
      "h": 352
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "glaciers": {
    "id": "glaciers",
    "name": "Global Freezing / Glaciers",
    "sheet": "R04_Resource_Nodes",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 412,
      "y": 39,
      "w": 368,
      "h": 336
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "excess_seawater": {
    "id": "excess_seawater",
    "name": "Rising Water Levels",
    "sheet": "R04_Resource_Nodes",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 804,
      "y": 32,
      "w": 378,
      "h": 343
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "deserts": {
    "id": "deserts",
    "name": "Continental Drought & Deserts",
    "sheet": "R04_Resource_Nodes",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1203,
      "y": 113,
      "w": 369,
      "h": 262
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "dust_storms": {
    "id": "dust_storms",
    "name": "Dust Storms",
    "sheet": "R04_Resource_Nodes",
    "row": 1,
    "column": 5,
    "rect": {
      "x": 1596,
      "y": 22,
      "w": 381,
      "h": 352
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "oxygen_shortages": {
    "id": "oxygen_shortages",
    "name": "Atmospheric Depletion",
    "sheet": "R04_Resource_Nodes",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 9,
      "y": 443,
      "w": 366,
      "h": 306
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "atmospheric_overpressure": {
    "id": "atmospheric_overpressure",
    "name": "Atmospheric Overpressure",
    "sheet": "R04_Resource_Nodes",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 405,
      "y": 446,
      "w": 374,
      "h": 304
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "gravitational_instability": {
    "id": "gravitational_instability",
    "name": "Gravitational Instability",
    "sheet": "R04_Resource_Nodes",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 801,
      "y": 436,
      "w": 374,
      "h": 314
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "black_holes": {
    "id": "black_holes",
    "name": "Black Holes",
    "sheet": "R04_Resource_Nodes",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 1195,
      "y": 438,
      "w": 377,
      "h": 319
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.75
  },
  "temporal_anomalies": {
    "id": "temporal_anomalies",
    "name": "Distorted Time",
    "sheet": "R04_Resource_Nodes",
    "row": 2,
    "column": 5,
    "rect": {
      "x": 1594,
      "y": 434,
      "w": 378,
      "h": 323
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "alternate_timelines": {
    "id": "alternate_timelines",
    "name": "Alternate Timelines",
    "sheet": "R05_Resource_Nodes",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 14,
      "y": 14,
      "w": 403,
      "h": 352
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "existential_paradoxes": {
    "id": "existential_paradoxes",
    "name": "Existential Paradoxes",
    "sheet": "R05_Resource_Nodes",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 427,
      "y": 26,
      "w": 366,
      "h": 346
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "cosmic_madness": {
    "id": "cosmic_madness",
    "name": "Cosmic Horrors",
    "sheet": "R05_Resource_Nodes",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 804,
      "y": 10,
      "w": 386,
      "h": 369
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "religious_schisms": {
    "id": "religious_schisms",
    "name": "Conflicting Rules of Reality",
    "sheet": "R05_Resource_Nodes",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1195,
      "y": 15,
      "w": 383,
      "h": 349
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "software_bugs": {
    "id": "software_bugs",
    "name": "Software Bugs",
    "sheet": "R05_Resource_Nodes",
    "row": 1,
    "column": 5,
    "rect": {
      "x": 1591,
      "y": 59,
      "w": 377,
      "h": 298
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "missing_textures": {
    "id": "missing_textures",
    "name": "Missing Textures",
    "sheet": "R05_Resource_Nodes",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 10,
      "y": 428,
      "w": 379,
      "h": 330
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  },
  "gpu_overheating": {
    "id": "gpu_overheating",
    "name": "Performance Problems",
    "sheet": "R05_Resource_Nodes",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 397,
      "y": 411,
      "w": 401,
      "h": 360
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "infringing_content": {
    "id": "infringing_content",
    "name": "Deleted Reality / IP Claims",
    "sheet": "R05_Resource_Nodes",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 815,
      "y": 418,
      "w": 367,
      "h": 349
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "empty_universes": {
    "id": "empty_universes",
    "name": "Nothingness",
    "sheet": "R05_Resource_Nodes",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 1192,
      "y": 418,
      "w": 383,
      "h": 348
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    },
    "sizeScale": 2.35
  },
  "primordial_grass": {
    "id": "primordial_grass",
    "name": "Primordial Aquatic Grass",
    "sheet": "R05_Resource_Nodes",
    "row": 2,
    "column": 5,
    "rect": {
      "x": 1580,
      "y": 416,
      "w": 395,
      "h": 335
    },
    "category": "resource",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    },
    "sizeScale": 2.35
  }
};

export const AQUARIUM_ENV_SPRITES: Record<AquariumEnvironmentSpriteId, AquariumSpriteEntry> = {
  "smooth_river_pebble_cluster": {
    "id": "smooth_river_pebble_cluster",
    "name": "Smooth river pebble cluster",
    "sheet": "E01_Aquarium_Environment",
    "row": 1,
    "column": 1,
    "rect": {
      "x": 14,
      "y": 158,
      "w": 331,
      "h": 137
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    }
  },
  "dark_parallax_rock_mound": {
    "id": "dark_parallax_rock_mound",
    "name": "Dark parallax rock mound",
    "sheet": "E01_Aquarium_Environment",
    "row": 1,
    "column": 2,
    "rect": {
      "x": 370,
      "y": 63,
      "w": 345,
      "h": 233
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    }
  },
  "mossy_backdrop_boulder": {
    "id": "mossy_backdrop_boulder",
    "name": "Mossy backdrop boulder",
    "sheet": "E01_Aquarium_Environment",
    "row": 1,
    "column": 3,
    "rect": {
      "x": 734,
      "y": 74,
      "w": 343,
      "h": 222
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    }
  },
  "underwater_city_skyline": {
    "id": "underwater_city_skyline",
    "name": "Underwater city skyline",
    "sheet": "E01_Aquarium_Environment",
    "row": 1,
    "column": 4,
    "rect": {
      "x": 1092,
      "y": 42,
      "w": 346,
      "h": 254
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    }
  },
  "searchlight_fixture": {
    "id": "searchlight_fixture",
    "name": "Searchlight fixture",
    "sheet": "E01_Aquarium_Environment",
    "row": 2,
    "column": 1,
    "rect": {
      "x": 28,
      "y": 398,
      "w": 297,
      "h": 289
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.96,
      "kind": "bottom"
    }
  },
  "submerged_glacier_shelf": {
    "id": "submerged_glacier_shelf",
    "name": "Submerged glacier shelf",
    "sheet": "E01_Aquarium_Environment",
    "row": 2,
    "column": 2,
    "rect": {
      "x": 362,
      "y": 428,
      "w": 352,
      "h": 240
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.06,
      "kind": "top"
    }
  },
  "water_surface_ripple_strip": {
    "id": "water_surface_ripple_strip",
    "name": "Water-surface ripple strip",
    "sheet": "E01_Aquarium_Environment",
    "row": 2,
    "column": 3,
    "rect": {
      "x": 726,
      "y": 492,
      "w": 355,
      "h": 110
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.06,
      "kind": "top"
    }
  },
  "soft_caustic_light_rays": {
    "id": "soft_caustic_light_rays",
    "name": "Soft caustic light rays",
    "sheet": "E01_Aquarium_Environment",
    "row": 2,
    "column": 4,
    "rect": {
      "x": 1095,
      "y": 378,
      "w": 341,
      "h": 326
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.06,
      "kind": "top"
    }
  },
  "transparent_glass_corner_and_frame_segment": {
    "id": "transparent_glass_corner_and_frame_segment",
    "name": "Transparent glass corner and frame segment",
    "sheet": "E01_Aquarium_Environment",
    "row": 3,
    "column": 1,
    "rect": {
      "x": 14,
      "y": 753,
      "w": 333,
      "h": 308
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.06,
      "kind": "top"
    }
  },
  "air_bubble_trail": {
    "id": "air_bubble_trail",
    "name": "Air bubble trail",
    "sheet": "E01_Aquarium_Environment",
    "row": 3,
    "column": 2,
    "rect": {
      "x": 481,
      "y": 741,
      "w": 126,
      "h": 315
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "sediment_puff": {
    "id": "sediment_puff",
    "name": "Sediment puff",
    "sheet": "E01_Aquarium_Environment",
    "row": 3,
    "column": 3,
    "rect": {
      "x": 733,
      "y": 807,
      "w": 337,
      "h": 237
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  },
  "cosmic_reality_glitch_overlay": {
    "id": "cosmic_reality_glitch_overlay",
    "name": "Cosmic reality glitch overlay",
    "sheet": "E01_Aquarium_Environment",
    "row": 3,
    "column": 4,
    "rect": {
      "x": 1091,
      "y": 734,
      "w": 347,
      "h": 307
    },
    "category": "environment",
    "anchor": {
      "x": 0.5,
      "y": 0.5,
      "kind": "center"
    }
  }
};

export const ALL_AQUARIUM_SPRITES: AquariumSpriteEntry[] = [
  ...Object.values(AQUARIUM_ITEM_SPRITES),
  ...Object.values(AQUARIUM_TIER_SPRITES),
  ...Object.values(AQUARIUM_RESOURCE_SPRITES),
  ...Object.values(AQUARIUM_ENV_SPRITES),
];

export const AQUARIUM_SPRITE_BY_ID: Record<string, AquariumSpriteEntry> = Object.fromEntries(
  ALL_AQUARIUM_SPRITES.map((entry) => [entry.id, entry])
);

export interface AquariumManifestValidationResult {
  valid: boolean;
  totalSprites: number;
  itemCount: number;
  tierCount: number;
  resourceCount: number;
  envCount: number;
  missingItemIds: string[];
  missingTierIds: string[];
  missingResourceIds: string[];
  outOfBoundsIds: string[];
  overlappingPairs: string[];
  errors: string[];
}

function rectsOverlap(a: AquariumSpriteRect, b: AquariumSpriteRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function validateAquariumAtlasManifest(): AquariumManifestValidationResult {
  const errors: string[] = [];
  const missingItemIds: string[] = [];
  const missingTierIds: string[] = [];
  const missingResourceIds: string[] = [];
  const outOfBoundsIds: string[] = [];
  const overlappingPairs: string[] = [];

  for (const item of STORE_ITEMS) {
    if (!AQUARIUM_ITEM_SPRITES[item.id]) {
      missingItemIds.push(item.id);
      errors.push('Missing store item sprite: ' + item.id);
    }
  }
  for (const tier of AQUARIUM_TIERS) {
    if (!AQUARIUM_TIER_SPRITES[tier.id]) {
      missingTierIds.push(tier.id);
      errors.push('Missing aquarium tier sprite: ' + tier.id);
    }
  }
  for (const res of RESOURCES) {
    if (!AQUARIUM_RESOURCE_SPRITES[res.id]) {
      missingResourceIds.push(res.id);
      errors.push('Missing resource sprite: ' + res.id);
    }
  }

  const bySheet = new Map<AquariumAtlasSheetKey, AquariumSpriteEntry[]>();
  for (const entry of ALL_AQUARIUM_SPRITES) {
    const meta = AQUARIUM_ATLAS_SHEETS[entry.sheet];
    if (!meta) {
      errors.push('Unknown sheet ' + entry.sheet + ' on ' + entry.id);
      continue;
    }
    const { x, y, w, h } = entry.rect;
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > meta.width || y + h > meta.height) {
      outOfBoundsIds.push(entry.id);
      errors.push('Crop out of bounds on ' + entry.id + ': ' + x + ',' + y + ',' + w + 'x' + h);
    }
    if (entry.substrateTileRect) {
      const tr = entry.substrateTileRect;
      if (tr.x < 0 || tr.y < 0 || tr.w <= 0 || tr.h <= 0 || tr.x + tr.w > meta.width || tr.y + tr.h > meta.height) {
        outOfBoundsIds.push(entry.id + ':tile');
        errors.push('Substrate tile rect out of bounds on ' + entry.id);
      }
    }
    const list = bySheet.get(entry.sheet) ?? [];
    list.push(entry);
    bySheet.set(entry.sheet, list);
  }

  for (const [sheetKey, list] of bySheet.entries()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (rectsOverlap(list[i].rect, list[j].rect)) {
          const pair = sheetKey + ': ' + list[i].id + ' <-> ' + list[j].id;
          overlappingPairs.push(pair);
          errors.push('Overlapping crops in ' + pair);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    totalSprites: ALL_AQUARIUM_SPRITES.length,
    itemCount: Object.keys(AQUARIUM_ITEM_SPRITES).length,
    tierCount: Object.keys(AQUARIUM_TIER_SPRITES).length,
    resourceCount: Object.keys(AQUARIUM_RESOURCE_SPRITES).length,
    envCount: Object.keys(AQUARIUM_ENV_SPRITES).length,
    missingItemIds,
    missingTierIds,
    missingResourceIds,
    outOfBoundsIds,
    overlappingPairs,
    errors,
  };
}
