// config.js — balance, costs, spawn tables and colours for EMBERWAKE.
// One job: every tunable number lives here so the other files stay logic-only.
export const CONFIG = {
  canvasWidth: 1280,
  canvasHeight: 800,
  worldWidth: 2600,
  worldHeight: 1900,
  cycleSeconds: 150,
  // Phase boundaries inside one 150 s cycle (seconds from cycle start).
  phases: [
    { name: 'DAWN', start: 0, end: 20 },
    { name: 'DAY', start: 20, end: 80 },
    { name: 'DUSK', start: 80, end: 105 },
    { name: 'NIGHT', start: 105, end: 150 },
  ],
  player: {
    radius: 26,
    walkSpeed: 175,
    sprintSpeed: 265,
    sprintHungerPerSec: 0.45,
    axeRange: 100,
    axeArc: 1.9,
    axeDamage: 34,
    axeCooldown: 0.45,
    gatherRange: 95,
    gatherCooldown: 0.5,
    eatCooldown: 0.8,
  },
  survival: {
    hungerDrainDay: 0.5,
    hungerDrainNight: 1.05,
    hungerDrainDusk: 0.7,
    starveHealthPerSec: 2.5,
    campfireRegenPerSec: 2.0,
    campfireRegenRadius: 150,
    berryHunger: 14,
    mealHunger: 55,
    mealHealth: 8,
  },
  nodes: {
    pine: { yield: 'wood', perHit: 3, hits: 3, label: 'WOOD' },
    berry: { yield: 'berries', perHit: 2, hits: 3, label: 'BERRIES' },
    rock: { yield: 'stone', perHit: 2, hits: 3, label: 'STONE' },
    reeds: { yield: 'fibre', perHit: 2, hits: 2, label: 'FIBRE' },
  },
  recipes: [
    { id: 'campfire', name: 'CAMPFIRE', cost: { wood: 3, stone: 2 }, key: '1' },
    { id: 'wall', name: 'LOG WALL', cost: { wood: 2 }, key: '2' },
    { id: 'spikes', name: 'SPIKE PIT', cost: { wood: 2, fibre: 1 }, key: '3' },
    { id: 'torch', name: 'TORCH', cost: { wood: 1, fibre: 1 }, key: '4' },
  ],
  cookCostBerries: 2,
  hound: {
    hp: 60,
    stalkSpeed: 72,
    lungeSpeed: 390,
    biteDamage: 12,
    biteRange: 46,
    biteCooldown: 1.2,
    telegraphSeconds: 0.7,
    maxNight: 5,
    duskSpawn: 2,
    nightSpawnInterval: 25,
    lightRepelRadius: 170,
  },
  colours: {
    grass: '#5d8a46',
    grassDark: '#4f7a3c',
    grassLight: '#6b9a52',
    sand: '#d9c184',
    water: '#3f7fa8',
    waterDeep: '#2f6488',
    pine: '#2e5d33',
    pineDark: '#234a28',
    trunk: '#6b4a2b',
    berryBush: '#3f7a35',
    rock: '#8d8d94',
    rockDark: '#6f6f76',
    cape: '#d9a521',
    capeDark: '#b8891a',
    scarf: '#1f7a78',
    skin: '#f0c8a0',
    hair: '#4a2f1d',
    hound: '#2b2b30',
    houndBelly: '#3d3d44',
    emberEye: '#ff4a1f',
    fire: '#ff9a2a',
    fireCore: '#ffd94a',
    nightOverlay: 'rgba(10,16,48,0.62)',
    duskOverlay: 'rgba(64,32,16,0.28)',
    dawnOverlay: 'rgba(255,150,90,0.10)',
  },
  inventorySlots: ['wood', 'stone', 'berries', 'fibre', 'torch', 'meal'],
  slotLabels: {
    wood: 'WOOD', stone: 'STONE', berries: 'BERRIES',
    fibre: 'FIBRE', torch: 'TORCH', meal: 'MEAL',
  },
};

export function phaseAt(time) {
  for (const p of CONFIG.phases) {
    if (time >= p.start && time < p.end) return p;
  }
  return CONFIG.phases[1];
}

export function isNight(time) {
  return phaseAt(time).name === 'NIGHT';
}

export function hungerDrainRate(time) {
  const name = phaseAt(time).name;
  if (name === 'NIGHT') return CONFIG.survival.hungerDrainNight;
  if (name === 'DUSK') return CONFIG.survival.hungerDrainDusk;
  return CONFIG.survival.hungerDrainDay;
}

// Deterministic seeded RNG (mulberry32) so ?shot= scenes stage identically.
export function makeRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return v < lo ? lo : v > hi ? hi : v;
}

export function dist(ax, ay, bx, by) {
  const dx = ax - bx, dy = ay - by;
  return Math.sqrt(dx * dx + dy * dy);
}

export function angleTo(ax, ay, bx, by) {
  return Math.atan2(by - ay, bx - ax);
}
