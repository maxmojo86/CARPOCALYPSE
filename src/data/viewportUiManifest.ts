import { AQUARIUM_TIERS } from './store';

export type ViewportUiSheetKey =
  | 'viewport_frames_01'
  | 'viewport_frames_02'
  | 'viewport_frames_03'
  | 'viewport_backdrops'
  | 'hud_panels_and_controls'
  | 'toolbar_and_hud_icons';

export type ViewportUiCategory = 'frame' | 'backdrop' | 'chrome' | 'icon';

export interface PixelRect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface NormalizedOpeningInsets {
  /** Normalized inset from left edge of cropped frame rect to transparent interior opening */
  left: number;
  /** Normalized inset from top edge of cropped frame rect to transparent interior opening */
  top: number;
  /** Normalized inset from right edge of cropped frame rect to transparent interior opening */
  right: number;
  /** Normalized inset from bottom edge of cropped frame rect to transparent interior opening */
  bottom: number;
}

export interface NineSliceInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
  /** Display border width (px) used for CSS border-image-width */
  borderWidth: [number, number, number, number];
}

export interface ViewportUiSheetDef {
  key: ViewportUiSheetKey;
  filename: string;
  path: string;
  width: number;
  height: number;
  category: ViewportUiCategory;
}

export type BackdropId = 'freshwater' | 'outdoor_reserve' | 'industrial' | 'galactic';

export type HudChromeId =
  | 'top_hud'
  | 'bottom_toolbar'
  | 'dialog'
  | 'store_card'
  | 'button_default'
  | 'button_hover'
  | 'button_pressed'
  | 'button_disabled'
  | 'tab_idle'
  | 'tab_selected'
  | 'meter_track'
  | 'meter_filled_reference'
  | 'warning_toast'
  | 'tooltip'
  | 'icon_socket'
  | 'price_capsule';

export type HudIconId =
  | 'aquarium'
  | 'introduce'
  | 'store'
  | 'lab'
  | 'carpedia'
  | 'ecosystem'
  | 'events'
  | 'stats'
  | 'settings'
  | 'inspection'
  | 'carp_coin'
  | 'evolution'
  | 'population'
  | 'water_quality'
  | 'oxygen'
  | 'pause'
  | 'play'
  | 'fast_forward'
  | 'zoom_in'
  | 'zoom_out';

export interface ViewportFrameSpriteEntry {
  id: string;
  name: string;
  category: 'frame';
  sheet: 'viewport_frames_01' | 'viewport_frames_02' | 'viewport_frames_03';
  row: number;
  column: number;
  rect: PixelRect;
  opening: NormalizedOpeningInsets;
}

export interface ViewportBackdropSpriteEntry {
  id: BackdropId;
  name: string;
  category: 'backdrop';
  sheet: 'viewport_backdrops';
  row: number;
  column: number;
  /** Full quadrant rect (may include painted outer borders on framed scenes) */
  rect: PixelRect;
  /** Clean borderless interior crop used when combined with a separate tier frame */
  interiorRect: PixelRect;
  hasPaintedBorder: boolean;
}

export interface HudChromeSpriteEntry {
  id: HudChromeId;
  name: string;
  category: 'chrome';
  sheet: 'hud_panels_and_controls';
  row: number;
  column: number;
  rect: PixelRect;
  nineSlice: NineSliceInsets;
}

export interface HudIconSpriteEntry {
  id: HudIconId;
  name: string;
  category: 'icon';
  sheet: 'toolbar_and_hud_icons';
  row: number;
  column: number;
  rect: PixelRect;
}

export type AnyViewportUiSpriteEntry =
  | ViewportFrameSpriteEntry
  | ViewportBackdropSpriteEntry
  | HudChromeSpriteEntry
  | HudIconSpriteEntry;

export const VIEWPORT_UI_SHEETS: Record<ViewportUiSheetKey, ViewportUiSheetDef> = {
  viewport_frames_01: {
    key: 'viewport_frames_01',
    filename: 'viewport_frames_01.png',
    path: '/assets/viewport-ui/viewport_frames_01.png',
    width: 1536,
    height: 1024,
    category: 'frame',
  },
  viewport_frames_02: {
    key: 'viewport_frames_02',
    filename: 'viewport_frames_02.png',
    path: '/assets/viewport-ui/viewport_frames_02.png',
    width: 1774,
    height: 887,
    category: 'frame',
  },
  viewport_frames_03: {
    key: 'viewport_frames_03',
    filename: 'viewport_frames_03.png',
    path: '/assets/viewport-ui/viewport_frames_03.png',
    width: 1774,
    height: 887,
    category: 'frame',
  },
  viewport_backdrops: {
    key: 'viewport_backdrops',
    filename: 'viewport_backdrops.png',
    path: '/assets/viewport-ui/viewport_backdrops.png',
    width: 1536,
    height: 1024,
    category: 'backdrop',
  },
  hud_panels_and_controls: {
    key: 'hud_panels_and_controls',
    filename: 'hud_panels_and_controls.png',
    path: '/assets/viewport-ui/hud_panels_and_controls.png',
    width: 1536,
    height: 1024,
    category: 'chrome',
  },
  toolbar_and_hud_icons: {
    key: 'toolbar_and_hud_icons',
    filename: 'toolbar_and_hud_icons.png',
    path: '/assets/viewport-ui/toolbar_and_hud_icons.png',
    width: 1402,
    height: 1122,
    category: 'icon',
  },
};

/**
 * All 12 transparent viewport frames keyed by exact IDs from AQUARIUM_TIERS in src/data/store.ts.
 * Rectangles are measured directly from alpha channel bounds with safe padding and verified
 * transparent center openings.
 */
export const VIEWPORT_FRAME_SPRITES: Record<string, ViewportFrameSpriteEntry> = {
  starter_tank: {
    id: 'starter_tank',
    name: 'Starter Glass Tank Frame',
    category: 'frame',
    sheet: 'viewport_frames_01',
    row: 1,
    column: 1,
    rect: { x: 77, y: 55, w: 609, h: 384 },
    opening: { left: 0.0509, top: 0.2865, right: 0.0509, bottom: 0.1432 },
  },
  family_aquarium: {
    id: 'family_aquarium',
    name: 'Family Aquarium Frame',
    category: 'frame',
    sheet: 'viewport_frames_01',
    row: 1,
    column: 2,
    rect: { x: 784, y: 45, w: 673, h: 407 },
    opening: { left: 0.0624, top: 0.2801, right: 0.0639, bottom: 0.258 },
  },
  deluxe_aquarium: {
    id: 'deluxe_aquarium',
    name: 'Deluxe Aquarium Frame',
    category: 'frame',
    sheet: 'viewport_frames_01',
    row: 2,
    column: 1,
    rect: { x: 48, y: 535, w: 658, h: 435 },
    opening: { left: 0.0623, top: 0.2598, right: 0.0593, bottom: 0.1954 },
  },
  giant_aquarium: {
    id: 'giant_aquarium',
    name: 'Giant Living Room Tank Frame',
    category: 'frame',
    sheet: 'viewport_frames_01',
    row: 2,
    column: 2,
    rect: { x: 729, y: 490, w: 782, h: 476 },
    opening: { left: 0.124, top: 0.3088, right: 0.124, bottom: 0.1807 },
  },
  aquaculture_pond: {
    id: 'aquaculture_pond',
    name: 'Aquaculture Pond Frame',
    category: 'frame',
    sheet: 'viewport_frames_02',
    row: 1,
    column: 1,
    rect: { x: 15, y: 62, w: 857, h: 347 },
    opening: { left: 0.1657, top: 0.1527, right: 0.154, bottom: 0.1095 },
  },
  commercial_fish_farm: {
    id: 'commercial_fish_farm',
    name: 'Commercial Fish Farm Frame',
    category: 'frame',
    sheet: 'viewport_frames_02',
    row: 1,
    column: 2,
    rect: { x: 896, y: 17, w: 850, h: 400 },
    opening: { left: 0.0882, top: 0.325, right: 0.0894, bottom: 0.185 },
  },
  national_reserve: {
    id: 'national_reserve',
    name: 'National Aquatic Reserve Frame',
    category: 'frame',
    sheet: 'viewport_frames_02',
    row: 2,
    column: 1,
    rect: { x: 16, y: 471, w: 852, h: 382 },
    opening: { left: 0.1068, top: 0.3037, right: 0.0904, bottom: 0.1309 },
  },
  continental_aquarium: {
    id: 'continental_aquarium',
    name: 'Continental Mega-Aquarium Frame',
    category: 'frame',
    sheet: 'viewport_frames_02',
    row: 2,
    column: 2,
    rect: { x: 895, y: 477, w: 853, h: 370 },
    opening: { left: 0.1665, top: 0.2973, right: 0.1665, bottom: 0.2811 },
  },
  planetary_aquarium: {
    id: 'planetary_aquarium',
    name: 'Planetary Aquarium Frame',
    category: 'frame',
    sheet: 'viewport_frames_03',
    row: 1,
    column: 1,
    rect: { x: 22, y: 3, w: 843, h: 419 },
    opening: { left: 0.0973, top: 0.3819, right: 0.0973, bottom: 0.1289 },
  },
  solar_system_aquarium: {
    id: 'solar_system_aquarium',
    name: 'Solar System Aquarium Frame',
    category: 'frame',
    sheet: 'viewport_frames_03',
    row: 1,
    column: 2,
    rect: { x: 893, y: 0, w: 868, h: 422 },
    opening: { left: 0.1094, top: 0.3768, right: 0.1037, bottom: 0.1256 },
  },
  galactic_aquarium: {
    id: 'galactic_aquarium',
    name: 'Galactic Aquarium Frame',
    category: 'frame',
    sheet: 'viewport_frames_03',
    row: 2,
    column: 1,
    rect: { x: 15, y: 436, w: 857, h: 434 },
    opening: { left: 0.0875, top: 0.3917, right: 0.0887, bottom: 0.1843 },
  },
  multiversal_aquarium: {
    id: 'multiversal_aquarium',
    name: 'Multiversal Aquarium Frame',
    category: 'frame',
    sheet: 'viewport_frames_03',
    row: 2,
    column: 2,
    rect: { x: 901, y: 435, w: 854, h: 438 },
    opening: { left: 0.1054, top: 0.3881, right: 0.103, bottom: 0.1895 },
  },
};

/**
 * Four viewport backdrops from viewport_backdrops.png.
 * `interiorRect` crops inside painted outer borders on freshwater, industrial, and galactic
 * so they combine seamlessly with the separate transparent tier frame without double-framing.
 */
export const VIEWPORT_BACKDROP_SPRITES: Record<BackdropId, ViewportBackdropSpriteEntry> = {
  freshwater: {
    id: 'freshwater',
    name: 'Freshwater Aquarium Backdrop',
    category: 'backdrop',
    sheet: 'viewport_backdrops',
    row: 1,
    column: 1,
    rect: { x: 0, y: 0, w: 768, h: 512 },
    interiorRect: { x: 42, y: 82, w: 684, h: 366 },
    hasPaintedBorder: true,
  },
  outdoor_reserve: {
    id: 'outdoor_reserve',
    name: 'Outdoor Reserve Backdrop',
    category: 'backdrop',
    sheet: 'viewport_backdrops',
    row: 1,
    column: 2,
    rect: { x: 768, y: 0, w: 768, h: 512 },
    interiorRect: { x: 776, y: 8, w: 752, h: 496 },
    hasPaintedBorder: false,
  },
  industrial: {
    id: 'industrial',
    name: 'Industrial Facility Backdrop',
    category: 'backdrop',
    sheet: 'viewport_backdrops',
    row: 2,
    column: 1,
    rect: { x: 0, y: 512, w: 768, h: 512 },
    interiorRect: { x: 54, y: 566, w: 660, h: 378 },
    hasPaintedBorder: true,
  },
  galactic: {
    id: 'galactic',
    name: 'Galactic Cosmos Backdrop',
    category: 'backdrop',
    sheet: 'viewport_backdrops',
    row: 2,
    column: 2,
    rect: { x: 768, y: 512, w: 768, h: 512 },
    interiorRect: { x: 792, y: 586, w: 720, h: 346 },
    hasPaintedBorder: true,
  },
};

export const TIER_ID_TO_BACKDROP_ID: Record<string, BackdropId> = {
  starter_tank: 'freshwater',
  family_aquarium: 'freshwater',
  deluxe_aquarium: 'freshwater',
  giant_aquarium: 'freshwater',
  aquaculture_pond: 'outdoor_reserve',
  commercial_fish_farm: 'industrial',
  national_reserve: 'outdoor_reserve',
  continental_aquarium: 'industrial',
  planetary_aquarium: 'galactic',
  solar_system_aquarium: 'galactic',
  galactic_aquarium: 'galactic',
  multiversal_aquarium: 'galactic',
};

/**
 * 16 HUD panel & control sprites measured via connected-component alpha bounds on
 * hud_panels_and_controls.png (zero neighbor bleed) with tuned 9-slice insets.
 */
export const HUD_CHROME_SPRITES: Record<HudChromeId, HudChromeSpriteEntry> = {
  top_hud: {
    id: 'top_hud',
    name: 'Top HUD Housing',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 1,
    column: 1,
    rect: { x: 15, y: 104, w: 425, h: 187 },
    nineSlice: { top: 68, right: 62, bottom: 44, left: 62, borderWidth: [14, 18, 12, 18] },
  },
  bottom_toolbar: {
    id: 'bottom_toolbar',
    name: 'Bottom Toolbar Housing',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 1,
    column: 2,
    rect: { x: 442, y: 217, w: 393, h: 110 },
    nineSlice: { top: 28, right: 56, bottom: 38, left: 56, borderWidth: [10, 18, 12, 18] },
  },
  dialog: {
    id: 'dialog',
    name: 'Modal Dialog Frame',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 1,
    column: 3,
    rect: { x: 843, y: 75, w: 416, h: 250 },
    nineSlice: { top: 66, right: 64, bottom: 54, left: 64, borderWidth: [18, 18, 16, 18] },
  },
  store_card: {
    id: 'store_card',
    name: 'Store Card Frame',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 1,
    column: 4,
    rect: { x: 1293, y: 69, w: 196, h: 258 },
    nineSlice: { top: 64, right: 42, bottom: 46, left: 42, borderWidth: [14, 12, 12, 12] },
  },
  button_default: {
    id: 'button_default',
    name: 'Button Default',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 2,
    column: 1,
    rect: { x: 31, y: 412, w: 327, h: 124 },
    nineSlice: { top: 38, right: 54, bottom: 38, left: 54, borderWidth: [10, 14, 10, 14] },
  },
  button_hover: {
    id: 'button_hover',
    name: 'Button Hover',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 2,
    column: 2,
    rect: { x: 416, y: 412, w: 325, h: 124 },
    nineSlice: { top: 38, right: 54, bottom: 38, left: 54, borderWidth: [10, 14, 10, 14] },
  },
  button_pressed: {
    id: 'button_pressed',
    name: 'Button Pressed',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 2,
    column: 3,
    rect: { x: 800, y: 412, w: 322, h: 124 },
    nineSlice: { top: 38, right: 54, bottom: 38, left: 54, borderWidth: [10, 14, 10, 14] },
  },
  button_disabled: {
    id: 'button_disabled',
    name: 'Button Disabled',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 2,
    column: 4,
    rect: { x: 1182, y: 412, w: 327, h: 124 },
    nineSlice: { top: 38, right: 54, bottom: 38, left: 54, borderWidth: [10, 14, 10, 14] },
  },
  tab_idle: {
    id: 'tab_idle',
    name: 'Tab Idle',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 3,
    column: 1,
    rect: { x: 15, y: 620, w: 359, h: 109 },
    nineSlice: { top: 26, right: 72, bottom: 24, left: 72, borderWidth: [8, 18, 7, 18] },
  },
  tab_selected: {
    id: 'tab_selected',
    name: 'Tab Selected',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 3,
    column: 2,
    rect: { x: 397, y: 620, w: 360, h: 109 },
    nineSlice: { top: 26, right: 72, bottom: 24, left: 72, borderWidth: [8, 18, 7, 18] },
  },
  meter_track: {
    id: 'meter_track',
    name: 'Meter Track',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 3,
    column: 3,
    rect: { x: 775, y: 643, w: 365, h: 73 },
    nineSlice: { top: 24, right: 42, bottom: 22, left: 42, borderWidth: [5, 10, 5, 10] },
  },
  meter_filled_reference: {
    id: 'meter_filled_reference',
    name: 'Meter Filled Reference',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 3,
    column: 4,
    rect: { x: 1159, y: 643, w: 365, h: 73 },
    nineSlice: { top: 24, right: 42, bottom: 22, left: 42, borderWidth: [5, 10, 5, 10] },
  },
  warning_toast: {
    id: 'warning_toast',
    name: 'Warning Toast Frame',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 4,
    column: 1,
    rect: { x: 20, y: 822, w: 412, h: 147 },
    nineSlice: { top: 38, right: 64, bottom: 38, left: 64, borderWidth: [11, 18, 11, 18] },
  },
  tooltip: {
    id: 'tooltip',
    name: 'Tooltip Callout Frame',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 4,
    column: 2,
    rect: { x: 465, y: 811, w: 352, h: 174 },
    nineSlice: { top: 34, right: 42, bottom: 54, left: 42, borderWidth: [10, 12, 16, 12] },
  },
  icon_socket: {
    id: 'icon_socket',
    name: 'Circular Icon Socket',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 4,
    column: 3,
    rect: { x: 888, y: 792, w: 205, h: 205 },
    nineSlice: { top: 44, right: 44, bottom: 44, left: 44, borderWidth: [8, 8, 8, 8] },
  },
  price_capsule: {
    id: 'price_capsule',
    name: 'Price Capsule',
    category: 'chrome',
    sheet: 'hud_panels_and_controls',
    row: 4,
    column: 4,
    rect: { x: 1184, y: 839, w: 307, h: 112 },
    nineSlice: { top: 32, right: 60, bottom: 32, left: 60, borderWidth: [8, 15, 8, 15] },
  },
};

/**
 * 20 toolbar & HUD icons measured from alpha bounds on toolbar_and_hud_icons.png.
 */
export const HUD_ICON_SPRITES: Record<HudIconId, HudIconSpriteEntry> = {
  aquarium: {
    id: 'aquarium',
    name: 'Aquarium',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 1,
    column: 1,
    rect: { x: 35, y: 43, w: 277, h: 246 },
  },
  introduce: {
    id: 'introduce',
    name: 'Introduce Carp',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 1,
    column: 2,
    rect: { x: 331, y: 77, w: 237, h: 205 },
  },
  store: {
    id: 'store',
    name: 'Aquarium Store',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 1,
    column: 3,
    rect: { x: 583, y: 44, w: 258, h: 238 },
  },
  lab: {
    id: 'lab',
    name: 'Evolution Lab',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 1,
    column: 4,
    rect: { x: 885, y: 46, w: 204, h: 243 },
  },
  carpedia: {
    id: 'carpedia',
    name: 'Carpedia',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 1,
    column: 5,
    rect: { x: 1117, y: 47, w: 248, h: 250 },
  },
  ecosystem: {
    id: 'ecosystem',
    name: 'Ecosystem Web',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 2,
    column: 1,
    rect: { x: 25, y: 322, w: 283, h: 253 },
  },
  events: {
    id: 'events',
    name: 'World Events',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 2,
    column: 2,
    rect: { x: 319, y: 329, w: 250, h: 231 },
  },
  stats: {
    id: 'stats',
    name: 'Statistics',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 2,
    column: 3,
    rect: { x: 586, y: 335, w: 252, h: 230 },
  },
  settings: {
    id: 'settings',
    name: 'Settings',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 2,
    column: 4,
    rect: { x: 859, y: 329, w: 245, h: 238 },
  },
  inspection: {
    id: 'inspection',
    name: 'Inspection',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 2,
    column: 5,
    rect: { x: 1122, y: 313, w: 259, h: 269 },
  },
  carp_coin: {
    id: 'carp_coin',
    name: 'CarpCoins',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 3,
    column: 1,
    rect: { x: 41, y: 606, w: 250, h: 246 },
  },
  evolution: {
    id: 'evolution',
    name: 'Evolution Points',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 3,
    column: 2,
    rect: { x: 354, y: 604, w: 166, h: 243 },
  },
  population: {
    id: 'population',
    name: 'Population',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 3,
    column: 3,
    rect: { x: 568, y: 611, w: 282, h: 222 },
  },
  water_quality: {
    id: 'water_quality',
    name: 'Water Quality',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 3,
    column: 4,
    rect: { x: 882, y: 605, w: 196, h: 240 },
  },
  oxygen: {
    id: 'oxygen',
    name: 'Oxygen',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 3,
    column: 5,
    rect: { x: 1138, y: 612, w: 217, h: 223 },
  },
  pause: {
    id: 'pause',
    name: 'Pause',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 4,
    column: 1,
    rect: { x: 72, y: 889, w: 180, h: 191 },
  },
  play: {
    id: 'play',
    name: 'Play',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 4,
    column: 2,
    rect: { x: 343, y: 885, w: 177, h: 201 },
  },
  fast_forward: {
    id: 'fast_forward',
    name: 'Fast Forward',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 4,
    column: 3,
    rect: { x: 593, y: 896, w: 215, h: 181 },
  },
  zoom_in: {
    id: 'zoom_in',
    name: 'Zoom In',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 4,
    column: 4,
    rect: { x: 858, y: 870, w: 231, h: 231 },
  },
  zoom_out: {
    id: 'zoom_out',
    name: 'Zoom Out',
    category: 'icon',
    sheet: 'toolbar_and_hud_icons',
    row: 4,
    column: 5,
    rect: { x: 1133, y: 868, w: 234, h: 233 },
  },
};

export const ALL_VIEWPORT_UI_SPRITES: AnyViewportUiSpriteEntry[] = [
  ...Object.values(VIEWPORT_FRAME_SPRITES),
  ...Object.values(VIEWPORT_BACKDROP_SPRITES),
  ...Object.values(HUD_CHROME_SPRITES),
  ...Object.values(HUD_ICON_SPRITES),
];

export interface ViewportUiManifestValidation {
  valid: boolean;
  totalSprites: number;
  frameCount: number;
  backdropCount: number;
  chromeCount: number;
  iconCount: number;
  errors: string[];
}

function rectsOverlap(a: PixelRect, b: PixelRect): boolean {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

export function validateViewportUiManifest(): ViewportUiManifestValidation {
  const errors: string[] = [];

  // 1. Every AQUARIUM_TIERS entry must map to a transparent frame and a backdrop
  for (const tier of AQUARIUM_TIERS) {
    if (!VIEWPORT_FRAME_SPRITES[tier.id]) {
      errors.push(`Missing viewport frame sprite for aquarium tier "${tier.id}"`);
    }
    const bdId = TIER_ID_TO_BACKDROP_ID[tier.id];
    if (!bdId || !VIEWPORT_BACKDROP_SPRITES[bdId]) {
      errors.push(`Missing backdrop mapping for aquarium tier "${tier.id}"`);
    }
  }

  // 2. Bounds checks & interior/opening sanity
  const bySheet = new Map<ViewportUiSheetKey, AnyViewportUiSpriteEntry[]>();
  for (const entry of ALL_VIEWPORT_UI_SPRITES) {
    const sheet = VIEWPORT_UI_SHEETS[entry.sheet];
    if (!sheet) {
      errors.push(`Sprite "${entry.id}" references unknown sheet "${entry.sheet}"`);
      continue;
    }
    const { x, y, w, h } = entry.rect;
    if (x < 0 || y < 0 || w <= 0 || h <= 0 || x + w > sheet.width || y + h > sheet.height) {
      errors.push(
        `Sprite "${entry.id}" rect (${x},${y},${w}x${h}) exceeds sheet ${sheet.filename} (${sheet.width}x${sheet.height})`
      );
    }
    if (entry.category === 'frame') {
      const op = entry.opening;
      if (op.left + op.right >= 0.85 || op.top + op.bottom >= 0.85) {
        errors.push(`Frame "${entry.id}" opening insets leave no playable window`);
      }
    }
    if (entry.category === 'backdrop') {
      const ir = entry.interiorRect;
      if (
        ir.x < x ||
        ir.y < y ||
        ir.x + ir.w > x + w ||
        ir.y + ir.h > y + h ||
        ir.w <= 0 ||
        ir.h <= 0
      ) {
        errors.push(`Backdrop "${entry.id}" interiorRect is outside its full quadrant rect`);
      }
    }
    const list = bySheet.get(entry.sheet) ?? [];
    list.push(entry);
    bySheet.set(entry.sheet, list);
  }

  // 3. Zero overlaps on every sheet
  for (const [sheetKey, list] of bySheet.entries()) {
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (rectsOverlap(list[i].rect, list[j].rect)) {
          errors.push(
            `Overlap on ${sheetKey} between "${list[i].id}" and "${list[j].id}"`
          );
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    totalSprites: ALL_VIEWPORT_UI_SPRITES.length,
    frameCount: Object.keys(VIEWPORT_FRAME_SPRITES).length,
    backdropCount: Object.keys(VIEWPORT_BACKDROP_SPRITES).length,
    chromeCount: Object.keys(HUD_CHROME_SPRITES).length,
    iconCount: Object.keys(HUD_ICON_SPRITES).length,
    errors,
  };
}
