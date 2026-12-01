// world.js — the island itself: its shape, its resource nodes, the structures the
// player has built on it, and the day/night clock that rules everything.

import { WORLD_W, WORLD_H, CYCLE_SECONDS, PHASES } from './config.js';
import { makeRng, randRange } from './random.js';

export const NODE_KINDS = {
  pine: { item: 'wood', amount: 3, label: 'WOOD', hits: 3 },
  berry: { item: 'berry', amount: 2, label: 'BERRY', hits: 2 },
  rock: { item: 'stone', amount: 2, label: 'STONE', hits: 2 },
  reed: { item: 'fibre', amount: 2, label: 'FIBRE', hits: 2 },
};

export function createWorld(seed) {
  const rng = makeRng(seed * 7919 + 13);
  const nodes = [];
  const addNodes = (kind, count, minR) => {
    for (let i = 0; i < count; i += 1) {
      const x = randRange(rng, 170, WORLD_W - 170);
      const y = randRange(rng, 170, WORLD_H - 170);
      if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < minR) continue; // keep the spawn clearing readable
      nodes.push({ kind, x, y, hits: NODE_KINDS[kind].hits, maxHits: NODE_KINDS[kind].hits, sway: rng() * 6.28 });
    }
  };
  addNodes('pine', 46, 190);
  addNodes('berry', 20, 150);
  addNodes('rock', 18, 150);
  addNodes('reed', 16, 260);
  return {
    seed,
    w: WORLD_W,
    h: WORLD_H,
    nodes,
    structures: [], // {kind:'campfire'|'wall'|'spikes'|'torchpost', x, y, hp}
    clock: 0, // seconds into the current cycle
    day: 1,
    nightsSurvived: 0,
    rng,
  };
}

export function clockFraction(world) {
  return (world.clock % CYCLE_SECONDS) / CYCLE_SECONDS;
}

export function phaseAt(world) {
  const f = clockFraction(world);
  for (const p of PHASES) if (f < p.until) return p;
  return PHASES[PHASES.length - 1];
}

export function isNight(world) {
  return phaseAt(world).id === 'night';
}

export function isDuskOrNight(world) {
  const id = phaseAt(world).id;
  return id === 'dusk' || id === 'night';
}

/** 0 at deep night, 1 at full day — drives sky colour, light and visibility. */
export function daylight(world) {
  const f = clockFraction(world);
  if (f < 0.10) return 0.55 + f * 4.5; // dawn ramp
  if (f < 0.52) return 1;
  if (f < 0.66) return 1 - (f - 0.52) * 5.2; // dusk fall
  if (f < 0.94) return 0.06;
  return 0.06 + (f - 0.94) * 9; // pre-dawn lift
}

/** Advance the clock; returns 'newDay' when a night has been survived. */
export function stepClock(world, dt) {
  const before = world.clock;
  world.clock += dt;
  if (Math.floor(world.clock / CYCLE_SECONDS) > Math.floor(before / CYCLE_SECONDS)) {
    world.day += 1;
    world.nightsSurvived += 1;
    for (const n of world.nodes) n.hits = n.maxHits; // the isle regrows at dawn
    return 'newDay';
  }
  return null;
}

export function addStructure(world, kind, x, y) {
  const s = { kind, x, y, hp: kind === 'wall' ? 60 : 9999, flicker: Math.random() * 6.28 };
  world.structures.push(s);
  return s;
}

export function nearestNode(world, x, y, range) {
  let best = null;
  let bestD = range;
  for (const n of world.nodes) {
    if (n.hits <= 0) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function nearestCampfire(world, x, y) {
  let best = null;
  let bestD = Infinity;
  for (const s of world.structures) {
    if (s.kind !== 'campfire') continue;
    const d = Math.hypot(s.x - x, s.y - y);
    if (d < bestD) { bestD = d; best = s; }
  }
  return best ? { fire: best, dist: bestD } : null;
}
