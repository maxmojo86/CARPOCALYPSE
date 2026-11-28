/**
 * Authoritative CARPOCALYPSE sprite atlas manifest covering all 50 species.
 * All source rectangles, body-torso pivots, and fit bounds were measured directly
 * from the RGBA alpha channels of the 11 sprite sheets in public/assets/carps/.
 *
 * Every animation frame (swim[0..2] + feed) and every selected portrait frame is
 * verified bleed-free with transparent borders and consistent per-species scale.
 */

import { SPECIES, SPECIES_MAP } from './species';

export type CarpAtlasSheetKey =
  | 'carps_01_04'
  | 'carps_05_08'
  | 'carps_09_12'
  | 'carps_13_16'
  | 'carps_17_20'
  | 'carps_21_25'
  | 'carps_26_30'
  | 'carps_31_35'
  | 'carps_36_40'
  | 'carps_41_45'
  | 'carps_46_50';

export interface CarpAtlasSheetDefinition {
  key: CarpAtlasSheetKey;
  path: string;
  width: number;
  height: number;
  speciesIds: readonly number[];
}

export interface SpriteFrameRect {
  /** Source X in atlas pixels */
  x: number;
  /** Source Y in atlas pixels */
  y: number;
  /** Source width in atlas pixels */
  w: number;
  /** Source height in atlas pixels */
  h: number;
  /** Normalized horizontal body pivot within this frame [0..1] */
  pivotX: number;
  /** Normalized vertical body pivot within this frame [0..1] */
  pivotY: number;
}

export interface CarpSpriteFitBounds {
  /** Canonical world-space width at sizeMultiplier = 1 */
  worldWidth: number;
  /** Canonical world-space height at sizeMultiplier = 1 */
  worldHeight: number;
  /** Source pixels per world unit shared across swim & feed frames to prevent scale pumping */
  pixelsPerUnit: number;
  /** Source pixels per world unit for the portrait frame */
  portraitPixelsPerUnit: number;
}

export interface CarpPartAnchor {
  x: number;
  y: number;
}

export interface CarpPartAnchors {
  mouth: CarpPartAnchor;
  eye: CarpPartAnchor;
  tail: CarpPartAnchor;
  dorsal: CarpPartAnchor;
}

export interface CarpRigAnchor {
  /** Local horizontal offset from torso center (0, 0) in world units at sizeMultiplier = 1, facing = +1 */
  x: number;
  /** Local vertical offset from torso center (0, 0) in world units */
  y: number;
  /** Optional relative scale multiplier for this part */
  scale?: number;
  /** Optional static base rotation in radians */
  rotation?: number;
}

export interface CarpRigAccessoryPart {
  id: string;
  rect: SpriteFrameRect;
  anchor: CarpRigAnchor;
  layer: 'behind' | 'front';
  /** Subtle bobbing/sway amplitude in world units or radians */
  swayAmp?: number;
  /** Whether sway rotates (e.g. barbels/tie) or bobs vertically (e.g. cap/reactor) */
  swayMode?: 'rotate' | 'bob';
}

export interface CarpLayeredRigSpec {
  /** Source pixels per world unit for assembling torso and proportional loose parts */
  pixelsPerUnit: number;
  /** Bare scaly/armored torso centered around local pivot (0, 0) */
  torso: SpriteFrameRect;
  /** Independently articulated caudal tail fin */
  tail: {
    rect: SpriteFrameRect;
    anchor: CarpRigAnchor;
    wagAmp?: number;
  };
  /** Dorsal fin rendered behind the torso */
  dorsalFin: {
    rect: SpriteFrameRect;
    anchor: CarpRigAnchor;
    flexAmp?: number;
  };
  /** Pectoral fin rendered in front of the torso */
  pectoralFin: {
    rect: SpriteFrameRect;
    anchor: CarpRigAnchor;
    flutterAmp?: number;
  };
  /** Expressive eye anchored on the head */
  eye: {
    rect: SpriteFrameRect;
    anchor: CarpRigAnchor;
  };
  /** Closed/idle mouth crop */
  mouthClosed: {
    rect: SpriteFrameRect;
    anchor: CarpRigAnchor;
  };
  /** Open/feeding jaw crop */
  mouthOpen: {
    rect: SpriteFrameRect;
    anchor: CarpRigAnchor;
  };
  /** Optional gill plate/slits */
  gill?: {
    rect: SpriteFrameRect;
    anchor: CarpRigAnchor;
  };
  /** Optional verified species accessories (never stray grilles) */
  accessories?: readonly CarpRigAccessoryPart[];
}

export interface CarpSpeciesSpriteEntry {
  speciesId: number;
  slug: string;
  sheet: CarpAtlasSheetKey;
  /**
   * 'hero' uses the large left reference pose when its alpha bounds are 100% isolated.
   * 'swim_idle' uses the crisp bleed-free middle pose when tight 5-row hero poses touch vertically.
   */
  portraitSource: 'hero' | 'swim_idle';
  portrait: SpriteFrameRect;
  /** Three full-body tail-stroke poses cycled via swimPhase (0 -> 1 -> 2 -> 1) */
  swim: readonly [SpriteFrameRect, SpriteFrameRect, SpriteFrameRect];
  /** Full-body open-mouth feeding pose */
  feed: SpriteFrameRect;
  fitBounds: CarpSpriteFitBounds;
  partAnchors: CarpPartAnchors;
  /** Present only for species with verified bleed-free bare torso, compatible face parts, and fins */
  layeredRig?: CarpLayeredRigSpec;
}

export const CARP_ATLAS_SHEETS: Record<CarpAtlasSheetKey, CarpAtlasSheetDefinition> = {
  "carps_01_04": {
    "key": "carps_01_04",
    "path": "/assets/carps/carps_01_04.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      1,
      2,
      3,
      4
    ]
  },
  "carps_05_08": {
    "key": "carps_05_08",
    "path": "/assets/carps/carps_05_08.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      5,
      6,
      7,
      8
    ]
  },
  "carps_09_12": {
    "key": "carps_09_12",
    "path": "/assets/carps/carps_09_12.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      9,
      10,
      11,
      12
    ]
  },
  "carps_13_16": {
    "key": "carps_13_16",
    "path": "/assets/carps/carps_13_16.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      13,
      14,
      15,
      16
    ]
  },
  "carps_17_20": {
    "key": "carps_17_20",
    "path": "/assets/carps/carps_17_20.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      17,
      18,
      19,
      20
    ]
  },
  "carps_21_25": {
    "key": "carps_21_25",
    "path": "/assets/carps/carps_21_25.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      21,
      22,
      23,
      24,
      25
    ]
  },
  "carps_26_30": {
    "key": "carps_26_30",
    "path": "/assets/carps/carps_26_30.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      26,
      27,
      28,
      29,
      30
    ]
  },
  "carps_31_35": {
    "key": "carps_31_35",
    "path": "/assets/carps/carps_31_35.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      31,
      32,
      33,
      34,
      35
    ]
  },
  "carps_36_40": {
    "key": "carps_36_40",
    "path": "/assets/carps/carps_36_40.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      36,
      37,
      38,
      39,
      40
    ]
  },
  "carps_41_45": {
    "key": "carps_41_45",
    "path": "/assets/carps/carps_41_45.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      41,
      42,
      43,
      44,
      45
    ]
  },
  "carps_46_50": {
    "key": "carps_46_50",
    "path": "/assets/carps/carps_46_50.png",
    "width": 1536,
    "height": 1024,
    "speciesIds": [
      46,
      47,
      48,
      49,
      50
    ]
  }
} as const;

export const CARP_SPRITE_MANIFEST: Record<number, CarpSpeciesSpriteEntry> = {
  "1": {
    "speciesId": 1,
    "slug": "grass_carp",
    "sheet": "carps_01_04",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 60,
      "w": 359,
      "h": 199,
      "pivotX": 0.578,
      "pivotY": 0.532
    },
    "swim": [
      {
        "x": 373,
        "y": 129,
        "w": 146,
        "h": 88,
        "pivotX": 0.573,
        "pivotY": 0.5274
      },
      {
        "x": 524,
        "y": 133,
        "w": 156,
        "h": 87,
        "pivotX": 0.5747,
        "pivotY": 0.4914
      },
      {
        "x": 681,
        "y": 125,
        "w": 161,
        "h": 91,
        "pivotX": 0.5779,
        "pivotY": 0.5465
      }
    ],
    "feed": {
      "x": 846,
      "y": 124,
      "w": 162,
      "h": 97,
      "pivotX": 0.5754,
      "pivotY": 0.5252
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 37.4,
      "pixelsPerUnit": 2.409,
      "portraitPixelsPerUnit": 5.439
    },
    "partAnchors": {
      "mouth": {
        "x": 25,
        "y": 2.5
      },
      "eye": {
        "x": 14.9,
        "y": -5.2
      },
      "tail": {
        "x": -31.9,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -15.7
      }
    }
  },
  "2": {
    "speciesId": 2,
    "slug": "silver_carp",
    "sheet": "carps_01_04",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 310,
      "w": 363,
      "h": 193,
      "pivotX": 0.5753,
      "pivotY": 0.5302
    },
    "swim": [
      {
        "x": 372,
        "y": 376,
        "w": 152,
        "h": 87,
        "pivotX": 0.5717,
        "pivotY": 0.5408
      },
      {
        "x": 524,
        "y": 384,
        "w": 158,
        "h": 82,
        "pivotX": 0.5712,
        "pivotY": 0.487
      },
      {
        "x": 683,
        "y": 374,
        "w": 163,
        "h": 87,
        "pivotX": 0.576,
        "pivotY": 0.5608
      }
    ],
    "feed": {
      "x": 847,
      "y": 376,
      "w": 162,
      "h": 89,
      "pivotX": 0.5751,
      "pivotY": 0.529
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 35.9,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 5.5
    },
    "partAnchors": {
      "mouth": {
        "x": 25,
        "y": 2.5
      },
      "eye": {
        "x": 15.1,
        "y": -5
      },
      "tail": {
        "x": -31.7,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -15.1
      }
    }
  },
  "3": {
    "speciesId": 3,
    "slug": "bighead_carp",
    "sheet": "carps_01_04",
    "portraitSource": "hero",
    "portrait": {
      "x": 7,
      "y": 542,
      "w": 359,
      "h": 201,
      "pivotX": 0.5822,
      "pivotY": 0.5204
    },
    "swim": [
      {
        "x": 374,
        "y": 616,
        "w": 151,
        "h": 87,
        "pivotX": 0.5748,
        "pivotY": 0.5365
      },
      {
        "x": 526,
        "y": 622,
        "w": 155,
        "h": 88,
        "pivotX": 0.5748,
        "pivotY": 0.4736
      },
      {
        "x": 682,
        "y": 612,
        "w": 166,
        "h": 92,
        "pivotX": 0.5775,
        "pivotY": 0.5523
      }
    ],
    "feed": {
      "x": 849,
      "y": 612,
      "w": 161,
      "h": 103,
      "pivotX": 0.5755,
      "pivotY": 0.4961
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 37.6,
      "pixelsPerUnit": 2.394,
      "portraitPixelsPerUnit": 5.439
    },
    "partAnchors": {
      "mouth": {
        "x": 25,
        "y": 2.5
      },
      "eye": {
        "x": 14.9,
        "y": -5.3
      },
      "tail": {
        "x": -31.9,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -15.8
      }
    }
  },
  "4": {
    "speciesId": 4,
    "slug": "common_carp",
    "sheet": "carps_01_04",
    "portraitSource": "hero",
    "portrait": {
      "x": 9,
      "y": 778,
      "w": 353,
      "h": 217,
      "pivotX": 0.573,
      "pivotY": 0.4979
    },
    "swim": [
      {
        "x": 369,
        "y": 850,
        "w": 153,
        "h": 98,
        "pivotX": 0.5722,
        "pivotY": 0.5158
      },
      {
        "x": 523,
        "y": 854,
        "w": 160,
        "h": 99,
        "pivotX": 0.5711,
        "pivotY": 0.477
      },
      {
        "x": 683,
        "y": 848,
        "w": 167,
        "h": 98,
        "pivotX": 0.5752,
        "pivotY": 0.5331
      }
    ],
    "feed": {
      "x": 850,
      "y": 846,
      "w": 158,
      "h": 105,
      "pivotX": 0.5701,
      "pivotY": 0.5162
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 41.1,
      "pixelsPerUnit": 2.409,
      "portraitPixelsPerUnit": 5.348
    },
    "partAnchors": {
      "mouth": {
        "x": 25.4,
        "y": 2.5
      },
      "eye": {
        "x": 15.1,
        "y": -5.8
      },
      "tail": {
        "x": -31.7,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.3
      }
    }
  },
  "5": {
    "speciesId": 5,
    "slug": "vacuum_carp",
    "sheet": "carps_05_08",
    "portraitSource": "hero",
    "portrait": {
      "x": 8,
      "y": 11,
      "w": 330,
      "h": 230,
      "pivotX": 0.5748,
      "pivotY": 0.5982
    },
    "swim": [
      {
        "x": 352,
        "y": 98,
        "w": 150,
        "h": 107,
        "pivotX": 0.5695,
        "pivotY": 0.5824
      },
      {
        "x": 508,
        "y": 95,
        "w": 159,
        "h": 112,
        "pivotX": 0.5684,
        "pivotY": 0.5809
      },
      {
        "x": 670,
        "y": 95,
        "w": 160,
        "h": 111,
        "pivotX": 0.5712,
        "pivotY": 0.5844
      }
    ],
    "feed": {
      "x": 840,
      "y": 94,
      "w": 169,
      "h": 111,
      "pivotX": 0.5729,
      "pivotY": 0.5944
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 45.8,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 5
    },
    "partAnchors": {
      "mouth": {
        "x": 25.2,
        "y": 2.5
      },
      "eye": {
        "x": 15.3,
        "y": -6.4
      },
      "tail": {
        "x": -31.5,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -19.2
      }
    }
  },
  "6": {
    "speciesId": 6,
    "slug": "brick_carp",
    "sheet": "carps_05_08",
    "portraitSource": "hero",
    "portrait": {
      "x": 7,
      "y": 262,
      "w": 322,
      "h": 241,
      "pivotX": 0.5838,
      "pivotY": 0.5768
    },
    "swim": [
      {
        "x": 347,
        "y": 343,
        "w": 148,
        "h": 115,
        "pivotX": 0.5792,
        "pivotY": 0.5834
      },
      {
        "x": 502,
        "y": 337,
        "w": 161,
        "h": 129,
        "pivotX": 0.578,
        "pivotY": 0.5691
      },
      {
        "x": 671,
        "y": 328,
        "w": 163,
        "h": 142,
        "pivotX": 0.5759,
        "pivotY": 0.5836
      }
    ],
    "feed": {
      "x": 838,
      "y": 328,
      "w": 163,
      "h": 143,
      "pivotX": 0.5775,
      "pivotY": 0.5769
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 55.4,
      "pixelsPerUnit": 2.455,
      "portraitPixelsPerUnit": 4.879
    },
    "partAnchors": {
      "mouth": {
        "x": 24.9,
        "y": 2.5
      },
      "eye": {
        "x": 14.7,
        "y": -7.8
      },
      "tail": {
        "x": -32.1,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -23.3
      }
    }
  },
  "7": {
    "speciesId": 7,
    "slug": "termite_carp",
    "sheet": "carps_05_08",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 524,
      "w": 336,
      "h": 220,
      "pivotX": 0.5704,
      "pivotY": 0.5586
    },
    "swim": [
      {
        "x": 347,
        "y": 589,
        "w": 158,
        "h": 109,
        "pivotX": 0.5657,
        "pivotY": 0.5424
      },
      {
        "x": 508,
        "y": 590,
        "w": 165,
        "h": 111,
        "pivotX": 0.5671,
        "pivotY": 0.533
      },
      {
        "x": 675,
        "y": 590,
        "w": 165,
        "h": 116,
        "pivotX": 0.5681,
        "pivotY": 0.5153
      }
    ],
    "feed": {
      "x": 848,
      "y": 591,
      "w": 165,
      "h": 114,
      "pivotX": 0.5721,
      "pivotY": 0.5176
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 45.2,
      "pixelsPerUnit": 2.5,
      "portraitPixelsPerUnit": 5.091
    },
    "partAnchors": {
      "mouth": {
        "x": 25.2,
        "y": 2.5
      },
      "eye": {
        "x": 15.4,
        "y": -6.3
      },
      "tail": {
        "x": -31.4,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -19
      }
    }
  },
  "8": {
    "speciesId": 8,
    "slug": "fungal_carp",
    "sheet": "carps_05_08",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 752,
      "w": 343,
      "h": 254,
      "pivotX": 0.5847,
      "pivotY": 0.5144
    },
    "swim": [
      {
        "x": 352,
        "y": 839,
        "w": 155,
        "h": 106,
        "pivotX": 0.5791,
        "pivotY": 0.4989
      },
      {
        "x": 512,
        "y": 843,
        "w": 152,
        "h": 103,
        "pivotX": 0.5763,
        "pivotY": 0.4838
      },
      {
        "x": 669,
        "y": 839,
        "w": 170,
        "h": 108,
        "pivotX": 0.5814,
        "pivotY": 0.4926
      }
    ],
    "feed": {
      "x": 843,
      "y": 831,
      "w": 163,
      "h": 119,
      "pivotX": 0.5763,
      "pivotY": 0.5132
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 44.4,
      "pixelsPerUnit": 2.409,
      "portraitPixelsPerUnit": 5.197
    },
    "partAnchors": {
      "mouth": {
        "x": 25,
        "y": 2.5
      },
      "eye": {
        "x": 14.8,
        "y": -6.2
      },
      "tail": {
        "x": -32,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -18.6
      }
    }
  },
  "9": {
    "speciesId": 9,
    "slug": "mushroom_carp",
    "sheet": "carps_09_12",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 3,
      "w": 329,
      "h": 247,
      "pivotX": 0.5861,
      "pivotY": 0.5556
    },
    "swim": [
      {
        "x": 338,
        "y": 91,
        "w": 161,
        "h": 122,
        "pivotX": 0.5844,
        "pivotY": 0.5278
      },
      {
        "x": 500,
        "y": 91,
        "w": 160,
        "h": 123,
        "pivotX": 0.5787,
        "pivotY": 0.5258
      },
      {
        "x": 660,
        "y": 89,
        "w": 163,
        "h": 116,
        "pivotX": 0.5845,
        "pivotY": 0.5642
      }
    ],
    "feed": {
      "x": 823,
      "y": 89,
      "w": 176,
      "h": 123,
      "pivotX": 0.5786,
      "pivotY": 0.5405
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 50.1,
      "pixelsPerUnit": 2.455,
      "portraitPixelsPerUnit": 4.985
    },
    "partAnchors": {
      "mouth": {
        "x": 24.8,
        "y": 2.5
      },
      "eye": {
        "x": 14.6,
        "y": -7
      },
      "tail": {
        "x": -32.2,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -21
      }
    }
  },
  "10": {
    "speciesId": 10,
    "slug": "psychedelic_carp",
    "sheet": "carps_09_12",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 261,
      "w": 331,
      "h": 248,
      "pivotX": 0.5889,
      "pivotY": 0.566
    },
    "swim": [
      {
        "x": 343,
        "y": 338,
        "w": 157,
        "h": 118,
        "pivotX": 0.5917,
        "pivotY": 0.5636
      },
      {
        "x": 506,
        "y": 340,
        "w": 158,
        "h": 116,
        "pivotX": 0.5915,
        "pivotY": 0.5535
      },
      {
        "x": 666,
        "y": 338,
        "w": 162,
        "h": 115,
        "pivotX": 0.5921,
        "pivotY": 0.5762
      }
    ],
    "feed": {
      "x": 832,
      "y": 335,
      "w": 171,
      "h": 128,
      "pivotX": 0.5794,
      "pivotY": 0.5407
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 48.3,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 5.015
    },
    "partAnchors": {
      "mouth": {
        "x": 24.8,
        "y": 2.5
      },
      "eye": {
        "x": 13.8,
        "y": -6.8
      },
      "tail": {
        "x": -33,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -20.3
      }
    }
  },
  "11": {
    "speciesId": 11,
    "slug": "psychiatrist_carp",
    "sheet": "carps_09_12",
    "portraitSource": "hero",
    "portrait": {
      "x": 5,
      "y": 521,
      "w": 333,
      "h": 241,
      "pivotX": 0.5767,
      "pivotY": 0.4952
    },
    "swim": [
      {
        "x": 341,
        "y": 595,
        "w": 161,
        "h": 112,
        "pivotX": 0.5806,
        "pivotY": 0.5051
      },
      {
        "x": 502,
        "y": 594,
        "w": 162,
        "h": 113,
        "pivotX": 0.5803,
        "pivotY": 0.5094
      },
      {
        "x": 664,
        "y": 593,
        "w": 165,
        "h": 113,
        "pivotX": 0.5817,
        "pivotY": 0.5169
      }
    ],
    "feed": {
      "x": 829,
      "y": 594,
      "w": 174,
      "h": 114,
      "pivotX": 0.5809,
      "pivotY": 0.5047
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 45.5,
      "pixelsPerUnit": 2.485,
      "portraitPixelsPerUnit": 5.045
    },
    "partAnchors": {
      "mouth": {
        "x": 24.7,
        "y": 2.5
      },
      "eye": {
        "x": 14.5,
        "y": -6.4
      },
      "tail": {
        "x": -32.3,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -19.1
      }
    }
  },
  "12": {
    "speciesId": 12,
    "slug": "money_carp",
    "sheet": "carps_09_12",
    "portraitSource": "hero",
    "portrait": {
      "x": 8,
      "y": 761,
      "w": 327,
      "h": 254,
      "pivotX": 0.5883,
      "pivotY": 0.4986
    },
    "swim": [
      {
        "x": 340,
        "y": 830,
        "w": 157,
        "h": 125,
        "pivotX": 0.5869,
        "pivotY": 0.5307
      },
      {
        "x": 500,
        "y": 832,
        "w": 160,
        "h": 121,
        "pivotX": 0.5849,
        "pivotY": 0.5366
      },
      {
        "x": 663,
        "y": 832,
        "w": 159,
        "h": 116,
        "pivotX": 0.5912,
        "pivotY": 0.5584
      }
    ],
    "feed": {
      "x": 826,
      "y": 830,
      "w": 167,
      "h": 125,
      "pivotX": 0.5885,
      "pivotY": 0.5334
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 50.7,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 4.955
    },
    "partAnchors": {
      "mouth": {
        "x": 24.2,
        "y": 2.5
      },
      "eye": {
        "x": 14.2,
        "y": -7.1
      },
      "tail": {
        "x": -32.6,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -21.3
      }
    }
  },
  "13": {
    "speciesId": 13,
    "slug": "inflation_carp",
    "sheet": "carps_13_16",
    "portraitSource": "hero",
    "portrait": {
      "x": 8,
      "y": 4,
      "w": 304,
      "h": 265,
      "pivotX": 0.5691,
      "pivotY": 0.5525
    },
    "swim": [
      {
        "x": 332,
        "y": 98,
        "w": 148,
        "h": 133,
        "pivotX": 0.5659,
        "pivotY": 0.5882
      },
      {
        "x": 485,
        "y": 98,
        "w": 157,
        "h": 135,
        "pivotX": 0.5702,
        "pivotY": 0.58
      },
      {
        "x": 653,
        "y": 97,
        "w": 160,
        "h": 138,
        "pivotX": 0.5704,
        "pivotY": 0.5771
      }
    ],
    "feed": {
      "x": 822,
      "y": 97,
      "w": 160,
      "h": 138,
      "pivotX": 0.5693,
      "pivotY": 0.577
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 56.9,
      "pixelsPerUnit": 2.409,
      "portraitPixelsPerUnit": 4.606
    },
    "partAnchors": {
      "mouth": {
        "x": 25.4,
        "y": 2.5
      },
      "eye": {
        "x": 15.2,
        "y": -8
      },
      "tail": {
        "x": -31.6,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -23.9
      }
    }
  },
  "14": {
    "speciesId": 14,
    "slug": "recession_carp",
    "sheet": "carps_13_16",
    "portraitSource": "hero",
    "portrait": {
      "x": 8,
      "y": 298,
      "w": 314,
      "h": 205,
      "pivotX": 0.5814,
      "pivotY": 0.5031
    },
    "swim": [
      {
        "x": 337,
        "y": 355,
        "w": 150,
        "h": 111,
        "pivotX": 0.5752,
        "pivotY": 0.4749
      },
      {
        "x": 494,
        "y": 353,
        "w": 157,
        "h": 116,
        "pivotX": 0.5713,
        "pivotY": 0.4679
      },
      {
        "x": 655,
        "y": 355,
        "w": 161,
        "h": 108,
        "pivotX": 0.5775,
        "pivotY": 0.4893
      }
    ],
    "feed": {
      "x": 822,
      "y": 356,
      "w": 161,
      "h": 113,
      "pivotX": 0.5718,
      "pivotY": 0.4539
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 46.5,
      "pixelsPerUnit": 2.409,
      "portraitPixelsPerUnit": 4.758
    },
    "partAnchors": {
      "mouth": {
        "x": 25.3,
        "y": 2.5
      },
      "eye": {
        "x": 15.1,
        "y": -6.5
      },
      "tail": {
        "x": -31.7,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -19.5
      }
    }
  },
  "15": {
    "speciesId": 15,
    "slug": "communist_carp",
    "sheet": "carps_13_16",
    "portraitSource": "hero",
    "portrait": {
      "x": 8,
      "y": 524,
      "w": 312,
      "h": 214,
      "pivotX": 0.5875,
      "pivotY": 0.5306
    },
    "swim": [
      {
        "x": 333,
        "y": 597,
        "w": 158,
        "h": 105,
        "pivotX": 0.5805,
        "pivotY": 0.5364
      },
      {
        "x": 496,
        "y": 601,
        "w": 157,
        "h": 107,
        "pivotX": 0.579,
        "pivotY": 0.4932
      },
      {
        "x": 656,
        "y": 594,
        "w": 160,
        "h": 114,
        "pivotX": 0.578,
        "pivotY": 0.5196
      }
    ],
    "feed": {
      "x": 823,
      "y": 594,
      "w": 159,
      "h": 111,
      "pivotX": 0.5822,
      "pivotY": 0.5339
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 45.2,
      "pixelsPerUnit": 2.409,
      "portraitPixelsPerUnit": 4.727
    },
    "partAnchors": {
      "mouth": {
        "x": 24.6,
        "y": 2.5
      },
      "eye": {
        "x": 14.6,
        "y": -6.3
      },
      "tail": {
        "x": -32.2,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -19
      }
    }
  },
  "16": {
    "speciesId": 16,
    "slug": "bureaucracy_carp",
    "sheet": "carps_13_16",
    "portraitSource": "hero",
    "portrait": {
      "x": 8,
      "y": 743,
      "w": 312,
      "h": 268,
      "pivotX": 0.5744,
      "pivotY": 0.5353
    },
    "swim": [
      {
        "x": 331,
        "y": 824,
        "w": 156,
        "h": 126,
        "pivotX": 0.5724,
        "pivotY": 0.5894
      },
      {
        "x": 493,
        "y": 824,
        "w": 153,
        "h": 130,
        "pivotX": 0.5741,
        "pivotY": 0.5725
      },
      {
        "x": 654,
        "y": 824,
        "w": 162,
        "h": 134,
        "pivotX": 0.5747,
        "pivotY": 0.5577
      }
    ],
    "feed": {
      "x": 824,
      "y": 823,
      "w": 159,
      "h": 130,
      "pivotX": 0.5731,
      "pivotY": 0.5805
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 54.3,
      "pixelsPerUnit": 2.394,
      "portraitPixelsPerUnit": 4.727
    },
    "partAnchors": {
      "mouth": {
        "x": 25.2,
        "y": 2.5
      },
      "eye": {
        "x": 14.9,
        "y": -7.6
      },
      "tail": {
        "x": -31.9,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -22.8
      }
    }
  },
  "17": {
    "speciesId": 17,
    "slug": "entrepreneur_carp",
    "sheet": "carps_17_20",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 18,
      "w": 343,
      "h": 237,
      "pivotX": 0.5967,
      "pivotY": 0.5448
    },
    "swim": [
      {
        "x": 362,
        "y": 111,
        "w": 150,
        "h": 115,
        "pivotX": 0.5834,
        "pivotY": 0.5163
      },
      {
        "x": 522,
        "y": 111,
        "w": 160,
        "h": 113,
        "pivotX": 0.5889,
        "pivotY": 0.5272
      },
      {
        "x": 688,
        "y": 109,
        "w": 159,
        "h": 116,
        "pivotX": 0.5958,
        "pivotY": 0.5272
      }
    ],
    "feed": {
      "x": 856,
      "y": 110,
      "w": 160,
      "h": 116,
      "pivotX": 0.5868,
      "pivotY": 0.5212
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 47.9,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 5.197
    },
    "partAnchors": {
      "mouth": {
        "x": 24.3,
        "y": 2.5
      },
      "eye": {
        "x": 13.9,
        "y": -6.7
      },
      "tail": {
        "x": -32.9,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -20.1
      }
    }
  },
  "18": {
    "speciesId": 18,
    "slug": "plastic_carp",
    "sheet": "carps_17_20",
    "portraitSource": "hero",
    "portrait": {
      "x": 11,
      "y": 285,
      "w": 342,
      "h": 227,
      "pivotX": 0.5919,
      "pivotY": 0.5255
    },
    "swim": [
      {
        "x": 358,
        "y": 360,
        "w": 160,
        "h": 107,
        "pivotX": 0.5865,
        "pivotY": 0.5353
      },
      {
        "x": 520,
        "y": 362,
        "w": 162,
        "h": 103,
        "pivotX": 0.5901,
        "pivotY": 0.5385
      },
      {
        "x": 684,
        "y": 362,
        "w": 169,
        "h": 105,
        "pivotX": 0.5962,
        "pivotY": 0.5297
      }
    ],
    "feed": {
      "x": 855,
      "y": 361,
      "w": 161,
      "h": 107,
      "pivotX": 0.5825,
      "pivotY": 0.5294
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 43.2,
      "pixelsPerUnit": 2.455,
      "portraitPixelsPerUnit": 5.182
    },
    "partAnchors": {
      "mouth": {
        "x": 24.6,
        "y": 2.5
      },
      "eye": {
        "x": 13.9,
        "y": -6
      },
      "tail": {
        "x": -32.9,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -18.1
      }
    }
  },
  "19": {
    "speciesId": 19,
    "slug": "microplastic_carp",
    "sheet": "carps_17_20",
    "portraitSource": "hero",
    "portrait": {
      "x": 3,
      "y": 531,
      "w": 349,
      "h": 220,
      "pivotX": 0.5915,
      "pivotY": 0.5061
    },
    "swim": [
      {
        "x": 357,
        "y": 607,
        "w": 163,
        "h": 104,
        "pivotX": 0.5892,
        "pivotY": 0.5217
      },
      {
        "x": 522,
        "y": 610,
        "w": 167,
        "h": 102,
        "pivotX": 0.592,
        "pivotY": 0.5063
      },
      {
        "x": 691,
        "y": 608,
        "w": 163,
        "h": 104,
        "pivotX": 0.5882,
        "pivotY": 0.5129
      }
    ],
    "feed": {
      "x": 858,
      "y": 608,
      "w": 160,
      "h": 102,
      "pivotX": 0.585,
      "pivotY": 0.5252
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 41.7,
      "pixelsPerUnit": 2.47,
      "portraitPixelsPerUnit": 5.288
    },
    "partAnchors": {
      "mouth": {
        "x": 24.4,
        "y": 2.5
      },
      "eye": {
        "x": 13.7,
        "y": -5.8
      },
      "tail": {
        "x": -33.1,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.5
      }
    }
  },
  "20": {
    "speciesId": 20,
    "slug": "mutant_carp",
    "sheet": "carps_17_20",
    "portraitSource": "hero",
    "portrait": {
      "x": 5,
      "y": 774,
      "w": 351,
      "h": 227,
      "pivotX": 0.5899,
      "pivotY": 0.4784
    },
    "swim": [
      {
        "x": 358,
        "y": 861,
        "w": 162,
        "h": 98,
        "pivotX": 0.5825,
        "pivotY": 0.509
      },
      {
        "x": 522,
        "y": 863,
        "w": 164,
        "h": 97,
        "pivotX": 0.588,
        "pivotY": 0.4995
      },
      {
        "x": 687,
        "y": 863,
        "w": 166,
        "h": 98,
        "pivotX": 0.5916,
        "pivotY": 0.4952
      }
    ],
    "feed": {
      "x": 854,
      "y": 862,
      "w": 155,
      "h": 98,
      "pivotX": 0.5848,
      "pivotY": 0.504
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 39.7,
      "pixelsPerUnit": 2.47,
      "portraitPixelsPerUnit": 5.318
    },
    "partAnchors": {
      "mouth": {
        "x": 24.4,
        "y": 2.5
      },
      "eye": {
        "x": 14,
        "y": -5.6
      },
      "tail": {
        "x": -32.8,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -16.7
      }
    }
  },
  "21": {
    "speciesId": 21,
    "slug": "kaiju_carp",
    "sheet": "carps_21_25",
    "portraitSource": "hero",
    "portrait": {
      "x": 8,
      "y": 6,
      "w": 337,
      "h": 219,
      "pivotX": 0.5854,
      "pivotY": 0.5195
    },
    "swim": [
      {
        "x": 349,
        "y": 92,
        "w": 158,
        "h": 99,
        "pivotX": 0.5802,
        "pivotY": 0.5264
      },
      {
        "x": 514,
        "y": 92,
        "w": 159,
        "h": 98,
        "pivotX": 0.5814,
        "pivotY": 0.5305
      },
      {
        "x": 681,
        "y": 89,
        "w": 163,
        "h": 99,
        "pivotX": 0.584,
        "pivotY": 0.5492
      }
    ],
    "feed": {
      "x": 851,
      "y": 90,
      "w": 160,
      "h": 103,
      "pivotX": 0.5868,
      "pivotY": 0.524
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 40.8,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 5.106
    },
    "partAnchors": {
      "mouth": {
        "x": 24.3,
        "y": 2.5
      },
      "eye": {
        "x": 14.4,
        "y": -5.7
      },
      "tail": {
        "x": -32.4,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.1
      }
    }
  },
  "22": {
    "speciesId": 22,
    "slug": "godzilla_carp",
    "sheet": "carps_21_25",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 353,
      "y": 307,
      "w": 160,
      "h": 98,
      "pivotX": 0.5785,
      "pivotY": 0.5154
    },
    "swim": [
      {
        "x": 353,
        "y": 307,
        "w": 160,
        "h": 98,
        "pivotX": 0.5785,
        "pivotY": 0.5154
      },
      {
        "x": 520,
        "y": 305,
        "w": 155,
        "h": 100,
        "pivotX": 0.5772,
        "pivotY": 0.524
      },
      {
        "x": 681,
        "y": 303,
        "w": 165,
        "h": 101,
        "pivotX": 0.5836,
        "pivotY": 0.5327
      }
    ],
    "feed": {
      "x": 852,
      "y": 302,
      "w": 159,
      "h": 106,
      "pivotX": 0.5855,
      "pivotY": 0.52
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 41.7,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 2.424
    },
    "partAnchors": {
      "mouth": {
        "x": 24.4,
        "y": 2.5
      },
      "eye": {
        "x": 14.7,
        "y": -5.8
      },
      "tail": {
        "x": -32.1,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.5
      }
    }
  },
  "23": {
    "speciesId": 23,
    "slug": "military_carp",
    "sheet": "carps_21_25",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 349,
      "y": 503,
      "w": 158,
      "h": 111,
      "pivotX": 0.5742,
      "pivotY": 0.5585
    },
    "swim": [
      {
        "x": 349,
        "y": 503,
        "w": 158,
        "h": 111,
        "pivotX": 0.5742,
        "pivotY": 0.5585
      },
      {
        "x": 513,
        "y": 505,
        "w": 159,
        "h": 107,
        "pivotX": 0.5779,
        "pivotY": 0.5595
      },
      {
        "x": 677,
        "y": 503,
        "w": 167,
        "h": 108,
        "pivotX": 0.5858,
        "pivotY": 0.5698
      }
    ],
    "feed": {
      "x": 851,
      "y": 499,
      "w": 160,
      "h": 116,
      "pivotX": 0.5838,
      "pivotY": 0.5663
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 45.4,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 2.394
    },
    "partAnchors": {
      "mouth": {
        "x": 24.5,
        "y": 2.5
      },
      "eye": {
        "x": 14.7,
        "y": -6.4
      },
      "tail": {
        "x": -32.1,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -19.1
      }
    }
  },
  "24": {
    "speciesId": 24,
    "slug": "mecha_carp",
    "sheet": "carps_21_25",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 348,
      "y": 706,
      "w": 159,
      "h": 87,
      "pivotX": 0.5817,
      "pivotY": 0.5116
    },
    "swim": [
      {
        "x": 348,
        "y": 706,
        "w": 159,
        "h": 87,
        "pivotX": 0.5817,
        "pivotY": 0.5116
      },
      {
        "x": 514,
        "y": 707,
        "w": 159,
        "h": 85,
        "pivotX": 0.5842,
        "pivotY": 0.5112
      },
      {
        "x": 681,
        "y": 704,
        "w": 163,
        "h": 86,
        "pivotX": 0.5859,
        "pivotY": 0.5312
      }
    ],
    "feed": {
      "x": 849,
      "y": 704,
      "w": 160,
      "h": 92,
      "pivotX": 0.5895,
      "pivotY": 0.5068
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 35.9,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 2.409
    },
    "partAnchors": {
      "mouth": {
        "x": 24.1,
        "y": 2.5
      },
      "eye": {
        "x": 14.2,
        "y": -5
      },
      "tail": {
        "x": -32.6,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -15.1
      }
    }
  },
  "25": {
    "speciesId": 25,
    "slug": "ai_carp",
    "sheet": "carps_21_25",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 825,
      "w": 330,
      "h": 194,
      "pivotX": 0.5863,
      "pivotY": 0.5681
    },
    "swim": [
      {
        "x": 344,
        "y": 884,
        "w": 162,
        "h": 104,
        "pivotX": 0.578,
        "pivotY": 0.5672
      },
      {
        "x": 510,
        "y": 882,
        "w": 161,
        "h": 104,
        "pivotX": 0.5773,
        "pivotY": 0.5823
      },
      {
        "x": 677,
        "y": 882,
        "w": 167,
        "h": 107,
        "pivotX": 0.5855,
        "pivotY": 0.5625
      }
    ],
    "feed": {
      "x": 848,
      "y": 880,
      "w": 162,
      "h": 109,
      "pivotX": 0.5882,
      "pivotY": 0.5776
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 43.2,
      "pixelsPerUnit": 2.455,
      "portraitPixelsPerUnit": 5
    },
    "partAnchors": {
      "mouth": {
        "x": 24.2,
        "y": 2.5
      },
      "eye": {
        "x": 14.7,
        "y": -6
      },
      "tail": {
        "x": -32.1,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -18.1
      }
    }
  },
  "26": {
    "speciesId": 26,
    "slug": "fact_checker_carp",
    "sheet": "carps_26_30",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 3,
      "w": 323,
      "h": 232,
      "pivotX": 0.5943,
      "pivotY": 0.5293
    },
    "swim": [
      {
        "x": 339,
        "y": 95,
        "w": 154,
        "h": 100,
        "pivotX": 0.583,
        "pivotY": 0.5373
      },
      {
        "x": 500,
        "y": 94,
        "w": 158,
        "h": 101,
        "pivotX": 0.5783,
        "pivotY": 0.5424
      },
      {
        "x": 663,
        "y": 95,
        "w": 164,
        "h": 100,
        "pivotX": 0.5816,
        "pivotY": 0.5372
      }
    ],
    "feed": {
      "x": 831,
      "y": 91,
      "w": 169,
      "h": 104,
      "pivotX": 0.5878,
      "pivotY": 0.5514
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 41.4,
      "pixelsPerUnit": 2.439,
      "portraitPixelsPerUnit": 4.894
    },
    "partAnchors": {
      "mouth": {
        "x": 24.2,
        "y": 2.5
      },
      "eye": {
        "x": 14.6,
        "y": -5.8
      },
      "tail": {
        "x": -32.2,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.4
      }
    }
  },
  "27": {
    "speciesId": 27,
    "slug": "diplomat_carp",
    "sheet": "carps_26_30",
    "portraitSource": "hero",
    "portrait": {
      "x": 1,
      "y": 240,
      "w": 333,
      "h": 207,
      "pivotX": 0.596,
      "pivotY": 0.5186
    },
    "swim": [
      {
        "x": 336,
        "y": 309,
        "w": 159,
        "h": 107,
        "pivotX": 0.5977,
        "pivotY": 0.5121
      },
      {
        "x": 502,
        "y": 308,
        "w": 150,
        "h": 108,
        "pivotX": 0.5967,
        "pivotY": 0.515
      },
      {
        "x": 660,
        "y": 305,
        "w": 159,
        "h": 111,
        "pivotX": 0.5936,
        "pivotY": 0.5248
      }
    ],
    "feed": {
      "x": 824,
      "y": 305,
      "w": 169,
      "h": 111,
      "pivotX": 0.5878,
      "pivotY": 0.5242
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 45.7,
      "pixelsPerUnit": 2.409,
      "portraitPixelsPerUnit": 5.045
    },
    "partAnchors": {
      "mouth": {
        "x": 24.2,
        "y": 2.5
      },
      "eye": {
        "x": 13.4,
        "y": -6.4
      },
      "tail": {
        "x": -33.4,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -19.2
      }
    }
  },
  "28": {
    "speciesId": 28,
    "slug": "atomic_bomb_carp",
    "sheet": "carps_26_30",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 345,
      "y": 511,
      "w": 153,
      "h": 101,
      "pivotX": 0.5881,
      "pivotY": 0.5142
    },
    "swim": [
      {
        "x": 345,
        "y": 511,
        "w": 153,
        "h": 101,
        "pivotX": 0.5881,
        "pivotY": 0.5142
      },
      {
        "x": 504,
        "y": 514,
        "w": 154,
        "h": 98,
        "pivotX": 0.588,
        "pivotY": 0.505
      },
      {
        "x": 660,
        "y": 509,
        "w": 163,
        "h": 103,
        "pivotX": 0.5893,
        "pivotY": 0.5219
      }
    ],
    "feed": {
      "x": 830,
      "y": 509,
      "w": 155,
      "h": 103,
      "pivotX": 0.5862,
      "pivotY": 0.5216
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 43.4,
      "pixelsPerUnit": 2.348,
      "portraitPixelsPerUnit": 2.318
    },
    "partAnchors": {
      "mouth": {
        "x": 24.3,
        "y": 2.5
      },
      "eye": {
        "x": 14,
        "y": -6.1
      },
      "tail": {
        "x": -32.8,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -18.2
      }
    }
  },
  "29": {
    "speciesId": 29,
    "slug": "nuclear_carp",
    "sheet": "carps_26_30",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 346,
      "y": 695,
      "w": 154,
      "h": 99,
      "pivotX": 0.5788,
      "pivotY": 0.5452
    },
    "swim": [
      {
        "x": 346,
        "y": 695,
        "w": 154,
        "h": 99,
        "pivotX": 0.5788,
        "pivotY": 0.5452
      },
      {
        "x": 507,
        "y": 695,
        "w": 154,
        "h": 101,
        "pivotX": 0.5795,
        "pivotY": 0.5347
      },
      {
        "x": 664,
        "y": 695,
        "w": 158,
        "h": 101,
        "pivotX": 0.5795,
        "pivotY": 0.5342
      }
    ],
    "feed": {
      "x": 825,
      "y": 695,
      "w": 161,
      "h": 103,
      "pivotX": 0.5789,
      "pivotY": 0.5279
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 42.7,
      "pixelsPerUnit": 2.364,
      "portraitPixelsPerUnit": 2.333
    },
    "partAnchors": {
      "mouth": {
        "x": 24.8,
        "y": 2.5
      },
      "eye": {
        "x": 14.6,
        "y": -6
      },
      "tail": {
        "x": -32.2,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.9
      }
    }
  },
  "30": {
    "speciesId": 30,
    "slug": "blackout_carp",
    "sheet": "carps_26_30",
    "portraitSource": "hero",
    "portrait": {
      "x": 12,
      "y": 839,
      "w": 328,
      "h": 179,
      "pivotX": 0.5828,
      "pivotY": 0.4748
    },
    "swim": [
      {
        "x": 348,
        "y": 882,
        "w": 152,
        "h": 97,
        "pivotX": 0.5746,
        "pivotY": 0.4958
      },
      {
        "x": 509,
        "y": 883,
        "w": 153,
        "h": 93,
        "pivotX": 0.5781,
        "pivotY": 0.5068
      },
      {
        "x": 666,
        "y": 882,
        "w": 157,
        "h": 97,
        "pivotX": 0.5819,
        "pivotY": 0.4981
      }
    ],
    "feed": {
      "x": 828,
      "y": 882,
      "w": 157,
      "h": 100,
      "pivotX": 0.5811,
      "pivotY": 0.485
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 41.3,
      "pixelsPerUnit": 2.348,
      "portraitPixelsPerUnit": 4.97
    },
    "partAnchors": {
      "mouth": {
        "x": 24.6,
        "y": 2.5
      },
      "eye": {
        "x": 14.6,
        "y": -5.8
      },
      "tail": {
        "x": -32.2,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.3
      }
    }
  },
  "31": {
    "speciesId": 31,
    "slug": "climate_carp",
    "sheet": "carps_31_35",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 0,
      "w": 340,
      "h": 218,
      "pivotX": 0.5797,
      "pivotY": 0.5455
    },
    "swim": [
      {
        "x": 346,
        "y": 78,
        "w": 149,
        "h": 110,
        "pivotX": 0.5723,
        "pivotY": 0.5329
      },
      {
        "x": 498,
        "y": 74,
        "w": 162,
        "h": 115,
        "pivotX": 0.5718,
        "pivotY": 0.542
      },
      {
        "x": 663,
        "y": 76,
        "w": 159,
        "h": 111,
        "pivotX": 0.576,
        "pivotY": 0.5418
      }
    ],
    "feed": {
      "x": 826,
      "y": 69,
      "w": 167,
      "h": 120,
      "pivotX": 0.5744,
      "pivotY": 0.5568
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 46.3,
      "pixelsPerUnit": 2.439,
      "portraitPixelsPerUnit": 5.152
    },
    "partAnchors": {
      "mouth": {
        "x": 25.1,
        "y": 2.5
      },
      "eye": {
        "x": 15.1,
        "y": -6.5
      },
      "tail": {
        "x": -31.7,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -19.4
      }
    }
  },
  "32": {
    "speciesId": 32,
    "slug": "ice_carp",
    "sheet": "carps_31_35",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 347,
      "y": 296,
      "w": 153,
      "h": 98,
      "pivotX": 0.5863,
      "pivotY": 0.4754
    },
    "swim": [
      {
        "x": 347,
        "y": 296,
        "w": 153,
        "h": 98,
        "pivotX": 0.5863,
        "pivotY": 0.4754
      },
      {
        "x": 503,
        "y": 290,
        "w": 159,
        "h": 105,
        "pivotX": 0.5854,
        "pivotY": 0.4966
      },
      {
        "x": 665,
        "y": 291,
        "w": 160,
        "h": 103,
        "pivotX": 0.5859,
        "pivotY": 0.4944
      }
    ],
    "feed": {
      "x": 832,
      "y": 285,
      "w": 168,
      "h": 113,
      "pivotX": 0.5845,
      "pivotY": 0.5014
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 42.9,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 2.318
    },
    "partAnchors": {
      "mouth": {
        "x": 24.4,
        "y": 2.5
      },
      "eye": {
        "x": 14.2,
        "y": -6
      },
      "tail": {
        "x": -32.6,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -18
      }
    }
  },
  "33": {
    "speciesId": 33,
    "slug": "ocean_carp",
    "sheet": "carps_31_35",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 346,
      "y": 493,
      "w": 155,
      "h": 107,
      "pivotX": 0.5796,
      "pivotY": 0.5094
    },
    "swim": [
      {
        "x": 346,
        "y": 493,
        "w": 155,
        "h": 107,
        "pivotX": 0.5796,
        "pivotY": 0.5094
      },
      {
        "x": 501,
        "y": 495,
        "w": 163,
        "h": 106,
        "pivotX": 0.5809,
        "pivotY": 0.4972
      },
      {
        "x": 666,
        "y": 494,
        "w": 163,
        "h": 106,
        "pivotX": 0.5822,
        "pivotY": 0.5068
      }
    ],
    "feed": {
      "x": 832,
      "y": 489,
      "w": 166,
      "h": 113,
      "pivotX": 0.5819,
      "pivotY": 0.5138
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 43.3,
      "pixelsPerUnit": 2.47,
      "portraitPixelsPerUnit": 2.348
    },
    "partAnchors": {
      "mouth": {
        "x": 24.6,
        "y": 2.5
      },
      "eye": {
        "x": 14.5,
        "y": -6.1
      },
      "tail": {
        "x": -32.3,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -18.2
      }
    }
  },
  "34": {
    "speciesId": 34,
    "slug": "desert_carp",
    "sheet": "carps_31_35",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 344,
      "y": 689,
      "w": 154,
      "h": 97,
      "pivotX": 0.5933,
      "pivotY": 0.5119
    },
    "swim": [
      {
        "x": 344,
        "y": 689,
        "w": 154,
        "h": 97,
        "pivotX": 0.5933,
        "pivotY": 0.5119
      },
      {
        "x": 500,
        "y": 689,
        "w": 158,
        "h": 97,
        "pivotX": 0.5947,
        "pivotY": 0.5125
      },
      {
        "x": 661,
        "y": 689,
        "w": 164,
        "h": 97,
        "pivotX": 0.5985,
        "pivotY": 0.5081
      }
    ],
    "feed": {
      "x": 832,
      "y": 682,
      "w": 165,
      "h": 105,
      "pivotX": 0.5898,
      "pivotY": 0.5289
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 39.8,
      "pixelsPerUnit": 2.439,
      "portraitPixelsPerUnit": 2.333
    },
    "partAnchors": {
      "mouth": {
        "x": 24.1,
        "y": 2.5
      },
      "eye": {
        "x": 13.5,
        "y": -5.6
      },
      "tail": {
        "x": -33.3,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -16.7
      }
    }
  },
  "35": {
    "speciesId": 35,
    "slug": "atmosphere_carp",
    "sheet": "carps_31_35",
    "portraitSource": "hero",
    "portrait": {
      "x": 5,
      "y": 825,
      "w": 336,
      "h": 194,
      "pivotX": 0.5834,
      "pivotY": 0.4853
    },
    "swim": [
      {
        "x": 345,
        "y": 875,
        "w": 156,
        "h": 102,
        "pivotX": 0.5797,
        "pivotY": 0.499
      },
      {
        "x": 502,
        "y": 880,
        "w": 159,
        "h": 96,
        "pivotX": 0.5826,
        "pivotY": 0.479
      },
      {
        "x": 664,
        "y": 875,
        "w": 163,
        "h": 102,
        "pivotX": 0.5851,
        "pivotY": 0.498
      }
    ],
    "feed": {
      "x": 829,
      "y": 872,
      "w": 168,
      "h": 106,
      "pivotX": 0.582,
      "pivotY": 0.5053
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 41.8,
      "pixelsPerUnit": 2.439,
      "portraitPixelsPerUnit": 5.091
    },
    "partAnchors": {
      "mouth": {
        "x": 24.6,
        "y": 2.5
      },
      "eye": {
        "x": 14.3,
        "y": -5.9
      },
      "tail": {
        "x": -32.5,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.6
      }
    }
  },
  "36": {
    "speciesId": 36,
    "slug": "oxygen_carp",
    "sheet": "carps_36_40",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 5,
      "w": 338,
      "h": 209,
      "pivotX": 0.5846,
      "pivotY": 0.5184
    },
    "swim": [
      {
        "x": 353,
        "y": 87,
        "w": 148,
        "h": 89,
        "pivotX": 0.5811,
        "pivotY": 0.5443
      },
      {
        "x": 513,
        "y": 86,
        "w": 161,
        "h": 98,
        "pivotX": 0.5784,
        "pivotY": 0.5126
      },
      {
        "x": 680,
        "y": 85,
        "w": 160,
        "h": 99,
        "pivotX": 0.5783,
        "pivotY": 0.515
      }
    ],
    "feed": {
      "x": 845,
      "y": 85,
      "w": 164,
      "h": 95,
      "pivotX": 0.5827,
      "pivotY": 0.5348
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 39.8,
      "pixelsPerUnit": 2.439,
      "portraitPixelsPerUnit": 5.121
    },
    "partAnchors": {
      "mouth": {
        "x": 24.5,
        "y": 2.5
      },
      "eye": {
        "x": 14.6,
        "y": -5.6
      },
      "tail": {
        "x": -32.2,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -16.7
      }
    }
  },
  "37": {
    "speciesId": 37,
    "slug": "planet_carp",
    "sheet": "carps_36_40",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 351,
      "y": 304,
      "w": 155,
      "h": 94,
      "pivotX": 0.5779,
      "pivotY": 0.533
    },
    "swim": [
      {
        "x": 351,
        "y": 304,
        "w": 155,
        "h": 94,
        "pivotX": 0.5779,
        "pivotY": 0.533
      },
      {
        "x": 513,
        "y": 305,
        "w": 161,
        "h": 99,
        "pivotX": 0.5754,
        "pivotY": 0.5022
      },
      {
        "x": 680,
        "y": 305,
        "w": 160,
        "h": 98,
        "pivotX": 0.5755,
        "pivotY": 0.5097
      }
    ],
    "feed": {
      "x": 844,
      "y": 302,
      "w": 163,
      "h": 102,
      "pivotX": 0.5753,
      "pivotY": 0.5139
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 40.6,
      "pixelsPerUnit": 2.439,
      "portraitPixelsPerUnit": 2.348
    },
    "partAnchors": {
      "mouth": {
        "x": 25,
        "y": 2.5
      },
      "eye": {
        "x": 14.8,
        "y": -5.7
      },
      "tail": {
        "x": -32,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.1
      }
    }
  },
  "38": {
    "speciesId": 38,
    "slug": "gravity_carp",
    "sheet": "carps_36_40",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 353,
      "y": 506,
      "w": 154,
      "h": 90,
      "pivotX": 0.5847,
      "pivotY": 0.5382
    },
    "swim": [
      {
        "x": 353,
        "y": 506,
        "w": 154,
        "h": 90,
        "pivotX": 0.5847,
        "pivotY": 0.5382
      },
      {
        "x": 513,
        "y": 506,
        "w": 161,
        "h": 97,
        "pivotX": 0.5815,
        "pivotY": 0.5058
      },
      {
        "x": 681,
        "y": 507,
        "w": 159,
        "h": 96,
        "pivotX": 0.5782,
        "pivotY": 0.5005
      }
    ],
    "feed": {
      "x": 845,
      "y": 502,
      "w": 166,
      "h": 101,
      "pivotX": 0.5791,
      "pivotY": 0.5182
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 40,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 2.333
    },
    "partAnchors": {
      "mouth": {
        "x": 24.8,
        "y": 2.5
      },
      "eye": {
        "x": 14.4,
        "y": -5.6
      },
      "tail": {
        "x": -32.4,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -16.8
      }
    }
  },
  "39": {
    "speciesId": 39,
    "slug": "black_hole_carp",
    "sheet": "carps_36_40",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 356,
      "y": 694,
      "w": 151,
      "h": 88,
      "pivotX": 0.5804,
      "pivotY": 0.4922
    },
    "swim": [
      {
        "x": 356,
        "y": 694,
        "w": 151,
        "h": 88,
        "pivotX": 0.5804,
        "pivotY": 0.4922
      },
      {
        "x": 516,
        "y": 696,
        "w": 158,
        "h": 89,
        "pivotX": 0.5787,
        "pivotY": 0.4696
      },
      {
        "x": 680,
        "y": 694,
        "w": 161,
        "h": 94,
        "pivotX": 0.5844,
        "pivotY": 0.4654
      }
    ],
    "feed": {
      "x": 846,
      "y": 691,
      "w": 167,
      "h": 92,
      "pivotX": 0.5849,
      "pivotY": 0.5036
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 37.5,
      "pixelsPerUnit": 2.424,
      "portraitPixelsPerUnit": 2.288
    },
    "partAnchors": {
      "mouth": {
        "x": 24.4,
        "y": 2.5
      },
      "eye": {
        "x": 14.6,
        "y": -5.3
      },
      "tail": {
        "x": -32.2,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -15.8
      }
    }
  },
  "40": {
    "speciesId": 40,
    "slug": "time_carp",
    "sheet": "carps_36_40",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 352,
      "y": 871,
      "w": 154,
      "h": 102,
      "pivotX": 0.5821,
      "pivotY": 0.5253
    },
    "swim": [
      {
        "x": 352,
        "y": 871,
        "w": 154,
        "h": 102,
        "pivotX": 0.5821,
        "pivotY": 0.5253
      },
      {
        "x": 513,
        "y": 877,
        "w": 161,
        "h": 98,
        "pivotX": 0.5795,
        "pivotY": 0.4918
      },
      {
        "x": 679,
        "y": 875,
        "w": 161,
        "h": 100,
        "pivotX": 0.5794,
        "pivotY": 0.5012
      }
    ],
    "feed": {
      "x": 844,
      "y": 876,
      "w": 167,
      "h": 101,
      "pivotX": 0.5795,
      "pivotY": 0.4884
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 41.4,
      "pixelsPerUnit": 2.439,
      "portraitPixelsPerUnit": 2.333
    },
    "partAnchors": {
      "mouth": {
        "x": 24.8,
        "y": 2.5
      },
      "eye": {
        "x": 14.6,
        "y": -5.8
      },
      "tail": {
        "x": -32.2,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.4
      }
    }
  },
  "41": {
    "speciesId": 41,
    "slug": "multiverse_carp",
    "sheet": "carps_41_45",
    "portraitSource": "hero",
    "portrait": {
      "x": 9,
      "y": 6,
      "w": 327,
      "h": 197,
      "pivotX": 0.5851,
      "pivotY": 0.501
    },
    "swim": [
      {
        "x": 342,
        "y": 75,
        "w": 148,
        "h": 92,
        "pivotX": 0.5809,
        "pivotY": 0.4989
      },
      {
        "x": 497,
        "y": 67,
        "w": 154,
        "h": 100,
        "pivotX": 0.5774,
        "pivotY": 0.5314
      },
      {
        "x": 654,
        "y": 66,
        "w": 166,
        "h": 100,
        "pivotX": 0.5838,
        "pivotY": 0.538
      }
    ],
    "feed": {
      "x": 824,
      "y": 67,
      "w": 163,
      "h": 102,
      "pivotX": 0.578,
      "pivotY": 0.5171
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 41.5,
      "pixelsPerUnit": 2.409,
      "portraitPixelsPerUnit": 4.955
    },
    "partAnchors": {
      "mouth": {
        "x": 24.9,
        "y": 2.5
      },
      "eye": {
        "x": 14.7,
        "y": -5.8
      },
      "tail": {
        "x": -32.1,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.4
      }
    }
  },
  "42": {
    "speciesId": 42,
    "slug": "eldritch_carp",
    "sheet": "carps_41_45",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 344,
      "y": 272,
      "w": 159,
      "h": 102,
      "pivotX": 0.5854,
      "pivotY": 0.4577
    },
    "swim": [
      {
        "x": 344,
        "y": 272,
        "w": 159,
        "h": 102,
        "pivotX": 0.5854,
        "pivotY": 0.4577
      },
      {
        "x": 507,
        "y": 270,
        "w": 157,
        "h": 101,
        "pivotX": 0.5842,
        "pivotY": 0.4745
      },
      {
        "x": 665,
        "y": 263,
        "w": 163,
        "h": 110,
        "pivotX": 0.5861,
        "pivotY": 0.4991
      }
    ],
    "feed": {
      "x": 829,
      "y": 264,
      "w": 162,
      "h": 104,
      "pivotX": 0.5868,
      "pivotY": 0.5095
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 42.2,
      "pixelsPerUnit": 2.439,
      "portraitPixelsPerUnit": 2.409
    },
    "partAnchors": {
      "mouth": {
        "x": 24.3,
        "y": 2.5
      },
      "eye": {
        "x": 14.2,
        "y": -5.9
      },
      "tail": {
        "x": -32.6,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.7
      }
    }
  },
  "43": {
    "speciesId": 43,
    "slug": "god_carp",
    "sheet": "carps_41_45",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 347,
      "y": 465,
      "w": 150,
      "h": 107,
      "pivotX": 0.6049,
      "pivotY": 0.5565
    },
    "swim": [
      {
        "x": 347,
        "y": 465,
        "w": 150,
        "h": 107,
        "pivotX": 0.6049,
        "pivotY": 0.5565
      },
      {
        "x": 502,
        "y": 462,
        "w": 161,
        "h": 110,
        "pivotX": 0.5982,
        "pivotY": 0.5626
      },
      {
        "x": 667,
        "y": 464,
        "w": 159,
        "h": 107,
        "pivotX": 0.6043,
        "pivotY": 0.5637
      }
    ],
    "feed": {
      "x": 829,
      "y": 462,
      "w": 157,
      "h": 109,
      "pivotX": 0.5976,
      "pivotY": 0.5671
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 45.1,
      "pixelsPerUnit": 2.394,
      "portraitPixelsPerUnit": 2.273
    },
    "partAnchors": {
      "mouth": {
        "x": 23.6,
        "y": 2.5
      },
      "eye": {
        "x": 13.3,
        "y": -6.3
      },
      "tail": {
        "x": -33.5,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -18.9
      }
    }
  },
  "44": {
    "speciesId": 44,
    "slug": "developer_carp",
    "sheet": "carps_41_45",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 347,
      "y": 663,
      "w": 155,
      "h": 92,
      "pivotX": 0.585,
      "pivotY": 0.5015
    },
    "swim": [
      {
        "x": 347,
        "y": 663,
        "w": 155,
        "h": 92,
        "pivotX": 0.585,
        "pivotY": 0.5015
      },
      {
        "x": 502,
        "y": 662,
        "w": 161,
        "h": 94,
        "pivotX": 0.5845,
        "pivotY": 0.4993
      },
      {
        "x": 664,
        "y": 661,
        "w": 162,
        "h": 94,
        "pivotX": 0.5866,
        "pivotY": 0.5099
      }
    ],
    "feed": {
      "x": 829,
      "y": 661,
      "w": 162,
      "h": 94,
      "pivotX": 0.5833,
      "pivotY": 0.5092
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 38.3,
      "pixelsPerUnit": 2.455,
      "portraitPixelsPerUnit": 2.348
    },
    "partAnchors": {
      "mouth": {
        "x": 24.5,
        "y": 2.5
      },
      "eye": {
        "x": 14.2,
        "y": -5.4
      },
      "tail": {
        "x": -32.6,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -16.1
      }
    }
  },
  "45": {
    "speciesId": 45,
    "slug": "debugging_carp",
    "sheet": "carps_41_45",
    "portraitSource": "hero",
    "portrait": {
      "x": 6,
      "y": 808,
      "w": 339,
      "h": 195,
      "pivotX": 0.5963,
      "pivotY": 0.4838
    },
    "swim": [
      {
        "x": 351,
        "y": 856,
        "w": 150,
        "h": 96,
        "pivotX": 0.5917,
        "pivotY": 0.506
      },
      {
        "x": 503,
        "y": 854,
        "w": 163,
        "h": 97,
        "pivotX": 0.595,
        "pivotY": 0.5184
      },
      {
        "x": 672,
        "y": 857,
        "w": 154,
        "h": 93,
        "pivotX": 0.5954,
        "pivotY": 0.5091
      }
    ],
    "feed": {
      "x": 826,
      "y": 851,
      "w": 162,
      "h": 101,
      "pivotX": 0.5891,
      "pivotY": 0.5256
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 40.5,
      "pixelsPerUnit": 2.394,
      "portraitPixelsPerUnit": 5.136
    },
    "partAnchors": {
      "mouth": {
        "x": 24.1,
        "y": 2.5
      },
      "eye": {
        "x": 13.5,
        "y": -5.7
      },
      "tail": {
        "x": -33.3,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17
      }
    }
  },
  "46": {
    "speciesId": 46,
    "slug": "rendering_carp",
    "sheet": "carps_46_50",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 341,
      "y": 95,
      "w": 158,
      "h": 101,
      "pivotX": 0.5822,
      "pivotY": 0.5063
    },
    "swim": [
      {
        "x": 341,
        "y": 95,
        "w": 158,
        "h": 101,
        "pivotX": 0.5822,
        "pivotY": 0.5063
      },
      {
        "x": 507,
        "y": 95,
        "w": 155,
        "h": 103,
        "pivotX": 0.5802,
        "pivotY": 0.4977
      },
      {
        "x": 669,
        "y": 94,
        "w": 158,
        "h": 102,
        "pivotX": 0.5833,
        "pivotY": 0.5102
      }
    ],
    "feed": {
      "x": 843,
      "y": 94,
      "w": 160,
      "h": 102,
      "pivotX": 0.5828,
      "pivotY": 0.5105
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 42.6,
      "pixelsPerUnit": 2.394,
      "portraitPixelsPerUnit": 2.394
    },
    "partAnchors": {
      "mouth": {
        "x": 24.5,
        "y": 2.5
      },
      "eye": {
        "x": 14.5,
        "y": -6
      },
      "tail": {
        "x": -32.3,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -17.9
      }
    }
  },
  "47": {
    "speciesId": 47,
    "slug": "optimization_carp",
    "sheet": "carps_46_50",
    "portraitSource": "hero",
    "portrait": {
      "x": 4,
      "y": 240,
      "w": 330,
      "h": 223,
      "pivotX": 0.5797,
      "pivotY": 0.5058
    },
    "swim": [
      {
        "x": 340,
        "y": 318,
        "w": 159,
        "h": 105,
        "pivotX": 0.5783,
        "pivotY": 0.5295
      },
      {
        "x": 502,
        "y": 323,
        "w": 159,
        "h": 105,
        "pivotX": 0.5793,
        "pivotY": 0.4946
      },
      {
        "x": 662,
        "y": 317,
        "w": 166,
        "h": 106,
        "pivotX": 0.5805,
        "pivotY": 0.529
      }
    ],
    "feed": {
      "x": 829,
      "y": 312,
      "w": 166,
      "h": 119,
      "pivotX": 0.5784,
      "pivotY": 0.5192
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 42.9,
      "pixelsPerUnit": 2.47,
      "portraitPixelsPerUnit": 5
    },
    "partAnchors": {
      "mouth": {
        "x": 24.8,
        "y": 2.5
      },
      "eye": {
        "x": 14.6,
        "y": -6
      },
      "tail": {
        "x": -32.2,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -18
      }
    }
  },
  "48": {
    "speciesId": 48,
    "slug": "copyright_carp",
    "sheet": "carps_46_50",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 345,
      "y": 512,
      "w": 154,
      "h": 89,
      "pivotX": 0.5846,
      "pivotY": 0.4915
    },
    "swim": [
      {
        "x": 345,
        "y": 512,
        "w": 154,
        "h": 89,
        "pivotX": 0.5846,
        "pivotY": 0.4915
      },
      {
        "x": 508,
        "y": 511,
        "w": 157,
        "h": 91,
        "pivotX": 0.5836,
        "pivotY": 0.4896
      },
      {
        "x": 673,
        "y": 511,
        "w": 158,
        "h": 92,
        "pivotX": 0.5847,
        "pivotY": 0.4891
      }
    ],
    "feed": {
      "x": 841,
      "y": 507,
      "w": 155,
      "h": 95,
      "pivotX": 0.5852,
      "pivotY": 0.5081
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 38.9,
      "pixelsPerUnit": 2.364,
      "portraitPixelsPerUnit": 2.333
    },
    "partAnchors": {
      "mouth": {
        "x": 24.4,
        "y": 2.5
      },
      "eye": {
        "x": 14.3,
        "y": -5.4
      },
      "tail": {
        "x": -32.5,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -16.3
      }
    }
  },
  "49": {
    "speciesId": 49,
    "slug": "creator_carp",
    "sheet": "carps_46_50",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 345,
      "y": 697,
      "w": 160,
      "h": 94,
      "pivotX": 0.5905,
      "pivotY": 0.5133
    },
    "swim": [
      {
        "x": 345,
        "y": 697,
        "w": 160,
        "h": 94,
        "pivotX": 0.5905,
        "pivotY": 0.5133
      },
      {
        "x": 510,
        "y": 701,
        "w": 160,
        "h": 92,
        "pivotX": 0.5919,
        "pivotY": 0.4876
      },
      {
        "x": 677,
        "y": 699,
        "w": 158,
        "h": 92,
        "pivotX": 0.5869,
        "pivotY": 0.5035
      }
    ],
    "feed": {
      "x": 846,
      "y": 695,
      "w": 155,
      "h": 98,
      "pivotX": 0.5864,
      "pivotY": 0.5111
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 38.6,
      "pixelsPerUnit": 2.409,
      "portraitPixelsPerUnit": 2.424
    },
    "partAnchors": {
      "mouth": {
        "x": 24.3,
        "y": 2.5
      },
      "eye": {
        "x": 13.7,
        "y": -5.4
      },
      "tail": {
        "x": -33.1,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -16.2
      }
    }
  },
  "50": {
    "speciesId": 50,
    "slug": "original_carp",
    "sheet": "carps_46_50",
    "portraitSource": "swim_idle",
    "portrait": {
      "x": 344,
      "y": 877,
      "w": 156,
      "h": 98,
      "pivotX": 0.6047,
      "pivotY": 0.4983
    },
    "swim": [
      {
        "x": 344,
        "y": 877,
        "w": 156,
        "h": 98,
        "pivotX": 0.6047,
        "pivotY": 0.4983
      },
      {
        "x": 507,
        "y": 879,
        "w": 161,
        "h": 96,
        "pivotX": 0.6035,
        "pivotY": 0.4927
      },
      {
        "x": 671,
        "y": 875,
        "w": 161,
        "h": 98,
        "pivotX": 0.6,
        "pivotY": 0.5145
      }
    ],
    "feed": {
      "x": 841,
      "y": 872,
      "w": 161,
      "h": 104,
      "pivotX": 0.5916,
      "pivotY": 0.5128
    },
    "fitBounds": {
      "worldWidth": 66,
      "worldHeight": 40.2,
      "pixelsPerUnit": 2.439,
      "portraitPixelsPerUnit": 2.364
    },
    "partAnchors": {
      "mouth": {
        "x": 24,
        "y": 2.5
      },
      "eye": {
        "x": 13,
        "y": -5.6
      },
      "tail": {
        "x": -33.8,
        "y": 0
      },
      "dorsal": {
        "x": -2,
        "y": -16.9
      }
    }
  }
};

/**
 * Verified layered sprite rigs for species whose loose parts in the sprite sheets
 * provide a clean, bleed-free bare torso, matching fins, compatible organic face parts
 * (zero stray Vacuum Carp grilles), and matching accessories.
 * All other species cleanly reuse their complete animated sprite frames.
 */
export const CARP_LAYERED_RIGS: Partial<Record<number, CarpLayeredRigSpec>> = {
  1: {
    pixelsPerUnit: 2.85,
    torso: { x: 1022, y: 125, w: 134, h: 72, pivotX: 0.5, pivotY: 0.5 },
    tail: {
      rect: { x: 1017, y: 31, w: 78, h: 86, pivotX: 0.88, pivotY: 0.5 },
      anchor: { x: -19.5, y: 0.2, scale: 0.92 },
      wagAmp: 0.25,
    },
    dorsalFin: {
      rect: { x: 1270, y: 29, w: 90, h: 49, pivotX: 0.52, pivotY: 0.92 },
      anchor: { x: -3.5, y: -10.8, scale: 0.78 },
      flexAmp: 0.08,
    },
    pectoralFin: {
      rect: { x: 1297, y: 82, w: 72, h: 44, pivotX: 0.82, pivotY: 0.32 },
      anchor: { x: 6.2, y: 7.4, scale: 0.72, rotation: -0.18 },
      flutterAmp: 0.26,
    },
    gill: {
      rect: { x: 1243, y: 200, w: 60, h: 41, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 7.2, y: 0.5, scale: 0.44 },
    },
    eye: {
      rect: { x: 1172, y: 130, w: 39, h: 37, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 15.2, y: -3.2, scale: 0.62 },
    },
    mouthClosed: {
      rect: { x: 1027, y: 211, w: 49, h: 29, pivotX: 0.35, pivotY: 0.5 },
      anchor: { x: 20.8, y: 2.0, scale: 0.5 },
    },
    mouthOpen: {
      rect: { x: 1182, y: 195, w: 48, h: 55, pivotX: 0.32, pivotY: 0.48 },
      anchor: { x: 20.6, y: 2.4, scale: 0.56 },
    },
    accessories: [
      {
        id: 'barbels',
        rect: { x: 1330, y: 138, w: 33, h: 53, pivotX: 0.5, pivotY: 0.08 },
        anchor: { x: 19.2, y: 3.4, scale: 0.58, rotation: -0.12 },
        layer: 'front',
        swayAmp: 0.14,
        swayMode: 'rotate',
      },
    ],
  },
  2: {
    pixelsPerUnit: 2.85,
    torso: { x: 1023, y: 375, w: 133, h: 72, pivotX: 0.5, pivotY: 0.5 },
    tail: {
      rect: { x: 1015, y: 280, w: 78, h: 90, pivotX: 0.88, pivotY: 0.5 },
      anchor: { x: -19.5, y: 0.2, scale: 0.92 },
      wagAmp: 0.26,
    },
    dorsalFin: {
      rect: { x: 1272, y: 282, w: 92, h: 48, pivotX: 0.52, pivotY: 0.92 },
      anchor: { x: -3.0, y: -10.6, scale: 0.78 },
      flexAmp: 0.08,
    },
    pectoralFin: {
      rect: { x: 1383, y: 339, w: 67, h: 37, pivotX: 0.82, pivotY: 0.32 },
      anchor: { x: 6.0, y: 7.2, scale: 0.74, rotation: -0.18 },
      flutterAmp: 0.28,
    },
    gill: {
      rect: { x: 1246, y: 451, w: 57, h: 40, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 7.4, y: 0.6, scale: 0.44 },
    },
    eye: {
      rect: { x: 1175, y: 384, w: 39, h: 38, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 15.4, y: -2.8, scale: 0.62 },
    },
    mouthClosed: {
      rect: { x: 1025, y: 461, w: 51, h: 29, pivotX: 0.35, pivotY: 0.5 },
      anchor: { x: 20.8, y: 1.8, scale: 0.48 },
    },
    mouthOpen: {
      rect: { x: 1185, y: 447, w: 48, h: 50, pivotX: 0.32, pivotY: 0.48 },
      anchor: { x: 20.6, y: 2.2, scale: 0.56 },
    },
  },
  3: {
    pixelsPerUnit: 2.88,
    torso: { x: 1023, y: 621, w: 142, h: 72, pivotX: 0.5, pivotY: 0.5 },
    tail: {
      rect: { x: 1017, y: 526, w: 81, h: 94, pivotX: 0.88, pivotY: 0.5 },
      anchor: { x: -20.5, y: 0.2, scale: 0.9 },
      wagAmp: 0.22,
    },
    dorsalFin: {
      rect: { x: 1268, y: 528, w: 92, h: 49, pivotX: 0.52, pivotY: 0.92 },
      anchor: { x: -4.2, y: -10.8, scale: 0.76 },
      flexAmp: 0.07,
    },
    pectoralFin: {
      rect: { x: 1297, y: 583, w: 78, h: 40, pivotX: 0.82, pivotY: 0.32 },
      anchor: { x: 5.5, y: 7.4, scale: 0.74, rotation: -0.18 },
      flutterAmp: 0.24,
    },
    gill: {
      rect: { x: 1262, y: 696, w: 55, h: 39, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 6.4, y: 0.5, scale: 0.46 },
    },
    eye: {
      rect: { x: 1178, y: 629, w: 38, h: 39, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 14.5, y: -3.5, scale: 0.68 },
    },
    mouthClosed: {
      rect: { x: 1030, y: 705, w: 54, h: 31, pivotX: 0.35, pivotY: 0.5 },
      anchor: { x: 21.4, y: 2.0, scale: 0.54 },
    },
    mouthOpen: {
      rect: { x: 1199, y: 688, w: 51, h: 54, pivotX: 0.32, pivotY: 0.48 },
      anchor: { x: 21.0, y: 2.4, scale: 0.62 },
    },
  },
  14: {
    pixelsPerUnit: 2.75,
    torso: { x: 1001, y: 417, w: 127, h: 84, pivotX: 0.5, pivotY: 0.5 },
    tail: {
      rect: { x: 1030, y: 284, w: 74, h: 92, pivotX: 0.88, pivotY: 0.5 },
      anchor: { x: -19.2, y: 0.0, scale: 0.92 },
      wagAmp: 0.24,
    },
    dorsalFin: {
      rect: { x: 1290, y: 293, w: 66, h: 42, pivotX: 0.52, pivotY: 0.92 },
      anchor: { x: -3.2, y: -12.6, scale: 0.84 },
      flexAmp: 0.07,
    },
    pectoralFin: {
      rect: { x: 1305, y: 338, w: 62, h: 40, pivotX: 0.8, pivotY: 0.3 },
      anchor: { x: 6.2, y: 8.6, scale: 0.72, rotation: -0.16 },
      flutterAmp: 0.22,
    },
    eye: {
      rect: { x: 1102, y: 381, w: 35, h: 33, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 14.2, y: -4.2, scale: 0.68 },
    },
    mouthClosed: {
      rect: { x: 1230, y: 425, w: 42, h: 29, pivotX: 0.35, pivotY: 0.5 },
      anchor: { x: 20.6, y: 1.6, scale: 0.56 },
    },
    mouthOpen: {
      rect: { x: 1134, y: 423, w: 40, h: 38, pivotX: 0.32, pivotY: 0.48 },
      anchor: { x: 20.6, y: 1.8, scale: 0.62 },
    },
    accessories: [
      {
        id: 'tie',
        rect: { x: 1338, y: 450, w: 61, h: 63, pivotX: 0.5, pivotY: 0.12 },
        anchor: { x: 11.4, y: 9.2, scale: 0.62, rotation: -0.06 },
        layer: 'front',
        swayAmp: 0.1,
        swayMode: 'rotate',
      },
      {
        id: 'briefcase',
        rect: { x: 1248, y: 455, w: 75, h: 57, pivotX: 0.5, pivotY: 0.18 },
        anchor: { x: -1.8, y: 10.6, scale: 0.66 },
        layer: 'front',
        swayAmp: 0.08,
        swayMode: 'rotate',
      },
    ],
  },
  15: {
    pixelsPerUnit: 2.65,
    torso: { x: 996, y: 671, w: 123, h: 75, pivotX: 0.5, pivotY: 0.5 },
    tail: {
      rect: { x: 1013, y: 538, w: 74, h: 97, pivotX: 0.88, pivotY: 0.5 },
      anchor: { x: -19.2, y: 0.0, scale: 0.9 },
      wagAmp: 0.25,
    },
    dorsalFin: {
      rect: { x: 1271, y: 541, w: 77, h: 48, pivotX: 0.52, pivotY: 0.92 },
      anchor: { x: -5.5, y: -11.4, scale: 0.72 },
      flexAmp: 0.07,
    },
    pectoralFin: {
      rect: { x: 1358, y: 592, w: 80, h: 39, pivotX: 0.82, pivotY: 0.34 },
      anchor: { x: 4.5, y: 7.8, scale: 0.7, rotation: -0.15 },
      flutterAmp: 0.24,
    },
    gill: {
      rect: { x: 1314, y: 640, w: 40, h: 36, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 6.5, y: 0.8, scale: 0.48 },
    },
    eye: {
      rect: { x: 1078, y: 638, w: 34, h: 33, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 13.8, y: -3.2, scale: 0.68 },
    },
    mouthClosed: {
      rect: { x: 1183, y: 697, w: 45, h: 34, pivotX: 0.35, pivotY: 0.5 },
      anchor: { x: 20.4, y: 1.8, scale: 0.54 },
    },
    mouthOpen: {
      rect: { x: 1130, y: 691, w: 47, h: 42, pivotX: 0.32, pivotY: 0.48 },
      anchor: { x: 20.4, y: 2.0, scale: 0.6 },
    },
    accessories: [
      {
        id: 'red_star_cap',
        rect: { x: 1237, y: 685, w: 97, h: 60, pivotX: 0.5, pivotY: 0.85 },
        anchor: { x: 7.0, y: -11.4, scale: 0.84, rotation: 0.08 },
        layer: 'front',
        swayAmp: 0.4,
        swayMode: 'bob',
      },
    ],
  },
  29: {
    pixelsPerUnit: 2.6,
    torso: { x: 997, y: 764, w: 120, h: 65, pivotX: 0.5, pivotY: 0.5 },
    tail: {
      rect: { x: 1007, y: 666, w: 83, h: 91, pivotX: 0.86, pivotY: 0.5 },
      anchor: { x: -19.2, y: 0.0, scale: 0.9 },
      wagAmp: 0.22,
    },
    dorsalFin: {
      rect: { x: 1279, y: 681, w: 72, h: 35, pivotX: 0.52, pivotY: 0.92 },
      anchor: { x: -7.5, y: -10.5, scale: 0.68 },
      flexAmp: 0.07,
    },
    pectoralFin: {
      rect: { x: 1296, y: 719, w: 70, h: 33, pivotX: 0.82, pivotY: 0.34 },
      anchor: { x: 4.5, y: 7.4, scale: 0.72, rotation: -0.16 },
      flutterAmp: 0.24,
    },
    eye: {
      rect: { x: 1184, y: 758, w: 32, h: 29, pivotX: 0.5, pivotY: 0.5 },
      anchor: { x: 14.4, y: -3.2, scale: 0.68 },
    },
    mouthClosed: {
      rect: { x: 1269, y: 797, w: 34, h: 22, pivotX: 0.35, pivotY: 0.5 },
      anchor: { x: 20.8, y: 1.6, scale: 0.58 },
    },
    mouthOpen: {
      rect: { x: 1186, y: 796, w: 33, h: 24, pivotX: 0.32, pivotY: 0.48 },
      anchor: { x: 20.6, y: 2.0, scale: 0.68 },
    },
    accessories: [
      {
        id: 'reactor_core',
        rect: { x: 1315, y: 755, w: 96, h: 76, pivotX: 0.5, pivotY: 0.9 },
        anchor: { x: -1.2, y: -9.8, scale: 0.72 },
        layer: 'front',
        swayAmp: 0.3,
        swayMode: 'bob',
      },
    ],
  },
};

// Attach verified layered rigs directly onto CARP_SPRITE_MANIFEST entries
for (const [idStr, rig] of Object.entries(CARP_LAYERED_RIGS)) {
  const entry = CARP_SPRITE_MANIFEST[Number(idStr)];
  if (entry && rig) {
    entry.layeredRig = rig;
  }
}

export interface SpriteManifestValidationResult {
  valid: boolean;
  errors: string[];
  layeredRigCount: number;
}

/**
 * Validates that a single frame rectangle fits strictly inside its sheet dimensions
 * with positive area and normalized pivots.
 */
export function isValidSpriteFrame(
  frame: SpriteFrameRect | undefined,
  sheetWidth: number,
  sheetHeight: number
): boolean {
  if (!frame) return false;
  if (
    !Number.isFinite(frame.x) ||
    !Number.isFinite(frame.y) ||
    !Number.isFinite(frame.w) ||
    !Number.isFinite(frame.h) ||
    !Number.isFinite(frame.pivotX) ||
    !Number.isFinite(frame.pivotY)
  ) {
    return false;
  }
  if (frame.w <= 0 || frame.h <= 0) return false;
  if (frame.x < 0 || frame.y < 0) return false;
  if (frame.x + frame.w > sheetWidth || frame.y + frame.h > sheetHeight) return false;
  if (frame.pivotX < 0 || frame.pivotX > 1 || frame.pivotY < 0 || frame.pivotY > 1) return false;
  return true;
}

function isValidAnchor(anchor: CarpRigAnchor | undefined): boolean {
  if (!anchor) return false;
  if (!Number.isFinite(anchor.x) || !Number.isFinite(anchor.y)) return false;
  if (anchor.scale !== undefined && (!Number.isFinite(anchor.scale) || anchor.scale <= 0)) {
    return false;
  }
  if (anchor.rotation !== undefined && !Number.isFinite(anchor.rotation)) {
    return false;
  }
  return true;
}

/**
 * Validates that a layered sprite rig has a bare torso, independently moving fins,
 * compatible face parts (eye + closed/open mouths), and valid optional gill/accessories,
 * all fitting strictly within the decoded atlas dimensions.
 */
export function isValidLayeredRig(
  rig: CarpLayeredRigSpec | undefined,
  sheetWidth: number,
  sheetHeight: number
): boolean {
  if (!rig) return false;
  if (!Number.isFinite(rig.pixelsPerUnit) || rig.pixelsPerUnit <= 0) return false;
  if (!isValidSpriteFrame(rig.torso, sheetWidth, sheetHeight)) return false;

  const requiredParts = [
    rig.tail,
    rig.dorsalFin,
    rig.pectoralFin,
    rig.eye,
    rig.mouthClosed,
    rig.mouthOpen,
  ];
  for (const part of requiredParts) {
    if (!part || !isValidSpriteFrame(part.rect, sheetWidth, sheetHeight) || !isValidAnchor(part.anchor)) {
      return false;
    }
  }

  if (rig.gill) {
    if (!isValidSpriteFrame(rig.gill.rect, sheetWidth, sheetHeight) || !isValidAnchor(rig.gill.anchor)) {
      return false;
    }
  }

  if (rig.accessories) {
    for (const acc of rig.accessories) {
      if (
        !acc ||
        !isValidSpriteFrame(acc.rect, sheetWidth, sheetHeight) ||
        !isValidAnchor(acc.anchor) ||
        (acc.layer !== 'behind' && acc.layer !== 'front')
      ) {
        return false;
      }
    }
  }

  return true;
}

/**
 * Validates all 50 species entries (and any verified layered rigs) against the authoritative
 * SPECIES / SPECIES_MAP catalog.
 */
export function validateCarpSpriteManifest(): SpriteManifestValidationResult {
  const errors: string[] = [];
  let layeredRigCount = 0;

  for (const spec of SPECIES) {
    const entry = CARP_SPRITE_MANIFEST[spec.id];
    if (!entry) {
      errors.push(`Missing sprite manifest entry for species #${spec.id} (${spec.slug})`);
      continue;
    }
    if (entry.speciesId !== spec.id) {
      errors.push(`Manifest speciesId mismatch for #${spec.id}: got ${entry.speciesId}`);
    }
    if (entry.slug !== spec.slug) {
      errors.push(`Manifest slug mismatch for #${spec.id}: expected "${spec.slug}", got "${entry.slug}"`);
    }
    const sheet = CARP_ATLAS_SHEETS[entry.sheet];
    if (!sheet) {
      errors.push(`Unknown sheet "${entry.sheet}" for species #${spec.id}`);
      continue;
    }
    if (!sheet.speciesIds.includes(spec.id)) {
      errors.push(`Species #${spec.id} not listed in sheet "${entry.sheet}"`);
    }
    if (!isValidSpriteFrame(entry.portrait, sheet.width, sheet.height)) {
      errors.push(`Invalid portrait frame for species #${spec.id} (${spec.slug})`);
    }
    if (entry.swim.length !== 3) {
      errors.push(`Species #${spec.id} must define 3 swim frames`);
    } else {
      entry.swim.forEach((f, idx) => {
        if (!isValidSpriteFrame(f, sheet.width, sheet.height)) {
          errors.push(`Invalid swim[${idx}] frame for species #${spec.id} (${spec.slug})`);
        }
      });
    }
    if (!isValidSpriteFrame(entry.feed, sheet.width, sheet.height)) {
      errors.push(`Invalid feed frame for species #${spec.id} (${spec.slug})`);
    }
    if (
      !Number.isFinite(entry.fitBounds.pixelsPerUnit) ||
      entry.fitBounds.pixelsPerUnit <= 0 ||
      !Number.isFinite(entry.fitBounds.portraitPixelsPerUnit) ||
      entry.fitBounds.portraitPixelsPerUnit <= 0
    ) {
      errors.push(`Invalid fitBounds scale for species #${spec.id} (${spec.slug})`);
    }
    if (entry.layeredRig) {
      if (!isValidLayeredRig(entry.layeredRig, sheet.width, sheet.height)) {
        errors.push(`Invalid layered rig for species #${spec.id} (${spec.slug})`);
      } else {
        layeredRigCount++;
      }
    }
  }

  // Ensure no orphan IDs outside SPECIES_MAP
  for (const key of Object.keys(CARP_SPRITE_MANIFEST)) {
    const id = Number(key);
    if (!SPECIES_MAP[id]) {
      errors.push(`Manifest contains unknown species ID ${id}`);
    }
  }

  return { valid: errors.length === 0, errors, layeredRigCount };
}
