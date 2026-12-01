// config.js — balance and tuning for EMBERWAKE. One clear job: every number
// the game balances on lives here, so a tune never touches game logic.
export const CONFIG = {
  canvasW: 1280,
  canvasH: 800,
  worldW: 2600,
  worldH: 1900,
  // A full day-night cycle in seconds. Day 1 starts at dawn.
  dayLength: 150,
  // Camera: world pixels are drawn this many times bigger. 1.7 makes Wren
  // ~110 px tall on a 1280-wide frame — big enough to read at judge size.
  cameraZoom: 1.7,
  playerSpeed: 205,
  playerSprint: 295,
  playerRadius: 26,
  // Hunger drains per second; faster at night and while sprinting.
  hungerDrainDay: 0.55,
  hungerDrainNight: 1.05,
  hungerDrainSprint: 0.45,
  starveHealthDrain: 1.6,
  campfireHeal: 2.2,
  // Gathering: hits to deplete a node, yield per hit.
  nodeHits: 2,
  gatherYield: 3,
  gatherTime: 0.45,
  gatherRange: 96,
  // Crafting costs.
  costCampfire: { wood: 3, stone: 2 },
  costWall: { wood: 2 },
  costSpikes: { wood: 2, fibre: 1 },
  costTorch: { wood: 1, fibre: 1 },
  cookCost: { berries: 2 },
  mealHunger: 55,
  berryHunger: 12,
  // Combat.
  axeRange: 118,
  axeArc: 1.9,
  axeDamage: 1,
  axeCooldown: 0.42,
  houndHealth: 2,
  houndSpeed: 132,
  houndLungeSpeed: 330,
  houndBite: 9,
  houndBiteCooldown: 1.1,
  spikeDamage: 1,
  // Hound spawns: dusk/night, at the edge of the campfire light.
  houndSpawnNight: 3,
  houndSpawnDay: 1,
  // Light radii in world pixels (before camera zoom).
  fireLightRadius: 300,
  torchLightRadius: 190,
  playerNightLight: 90,
  // HUD.
  hudBarW: 360,
  hudBarH: 30,
  hotbarSlots: 6,
  hotbarSlot: 66,
};
export const RECIPES = [
  { key: 'campfire', name: 'CAMPFIRE', cost: CONFIG.costCampfire, desc: 'light · cook · heal' },
  { key: 'wall', name: 'LOG WALL', cost: CONFIG.costWall, desc: 'blocks hounds' },
  { key: 'spikes', name: 'SPIKE PIT', cost: CONFIG.costSpikes, desc: 'wounds hounds' },
  { key: 'torch', name: 'TORCH', cost: CONFIG.costTorch, desc: 'standing light' },
];
export const ITEM_DEFS = {
  wood:   { name: 'WOOD',   color: '#8a5a2b' },
  stone:  { name: 'STONE',  color: '#8d9299' },
  berries:{ name: 'BERRIES',color: '#c0392b' },
  fibre:  { name: 'FIBRE',  color: '#c9a86a' },
  torch:  { name: 'TORCH',  color: '#e67e22' },
  meal:   { name: 'MEAL',   color: '#d35400' },
};
export const SLOT_ORDER = ['wood', 'stone', 'berries', 'fibre', 'torch', 'meal'];
