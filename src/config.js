// config.js — every balance number, cost table and colour for EMBERWAKE lives here,
// so the rest of the game reads like rules instead of magic numbers.

export const VIEW_W = 1280;
export const VIEW_H = 800;
export const ZOOM = 1.62; // world units -> screen px; Wren ends up ~110 px tall on screen
export const WORLD_W = 2500;
export const WORLD_H = 1900;

export const CYCLE_SECONDS = 150; // one full day: dawn -> day -> dusk -> night -> dawn
export const DAY_START = 0.04; // clock fraction where a fresh game begins (just after dawn)

export const PHASES = [
  { id: 'dawn', label: 'DAWN', until: 0.14 },
  { id: 'day', label: 'DAY', until: 0.52 },
  { id: 'dusk', label: 'DUSK', until: 0.66 },
  { id: 'night', label: 'NIGHT', until: 1.01 },
];

export const PLAYER = {
  radius: 17,
  height: 68, // world units; x ZOOM = ~110 screen px
  walkSpeed: 168,
  sprintSpeed: 258,
  maxHealth: 100,
  maxHunger: 100,
  hungerPerSecond: 0.34,
  hungerNightMultiplier: 1.8,
  hungerSprintMultiplier: 1.7,
  starveHealthPerSecond: 2.4,
  fireHealPerSecond: 3.2,
  gatherRange: 74,
  gatherSeconds: 0.55,
};

export const ITEMS = [
  { id: 'wood', label: 'WOOD', slot: 1 },
  { id: 'stone', label: 'STONE', slot: 2 },
  { id: 'berry', label: 'BERRY', slot: 3 },
  { id: 'fibre', label: 'FIBRE', slot: 4 },
  { id: 'torch', label: 'TORCH', slot: 5 },
  { id: 'meal', label: 'MEAL', slot: 6 },
];
export const MEAL_SLOT = 6; // the cooked meal lives in slot 6 — eating checks THIS slot
export const BERRY_HUNGER = 14;
export const MEAL_HUNGER = 46;
export const COOK_COST = { berry: 2 };

export const BUILDINGS = [
  { id: 'campfire', label: 'CAMPFIRE', cost: { wood: 3, stone: 2 }, key: 'campfire' },
  { id: 'wall', label: 'LOG WALL', cost: { wood: 2 }, key: 'wall' },
  { id: 'spikes', label: 'SPIKE PIT', cost: { wood: 2, fibre: 1 }, key: 'spikes' },
  { id: 'torchpost', label: 'TORCH', cost: { wood: 1, fibre: 1 }, key: 'torchpost' },
];

export const HOUND = {
  radius: 20,
  length: 64,
  speed: 96,
  lungeSpeed: 340,
  biteDamage: 9,
  health: 30,
  keepAwayFromFire: 120, // hounds stalk the edge of campfire light instead of entering it
};

export const BOAR = {
  radius: 22,
  length: 70,
  speed: 62,
  chargeSpeed: 385,
  chargeDamage: 13,
  health: 44,
  telegraphSeconds: 0.8, // it paws the ground and snorts before it charges — readable danger
};

export const WEATHER = {
  squallSeconds: 26, // how long a rain squall lasts once it rolls in
  clearSeconds: 40,
  rainStreaks: 130,
};

export const COLORS = {
  grassDay: '#69a84f',
  grassDusk: '#7d8a44',
  grassNight: '#2c4a3e',
  sand: '#d9bd7f',
  water: '#3f7f9e',
  waterNight: '#274b63',
  pine: '#2e6b34',
  pineDark: '#1d4a26',
  rock: '#8d9299',
  berryBush: '#3f7d3a',
  berry: '#c93b57',
  reed: '#b5a642',
  cape: '#e0a81c', // Wren's mustard rain-cape
  scarf: '#1fa8a0',
  houndBody: '#454e63', // lifted from near-black so the silhouette reads at night
  houndEye: '#ff4b26',
  boarBody: '#a03d21', // rust-red — a different animal at a glance
  boarTusk: '#f3e5c3',
  fireCore: '#ffd23e',
  fireEdge: '#ff7b24',
  woodPanel: '#5b4028',
  woodPanelEdge: '#8a6238',
  parchment: '#f5e6bd',
};
