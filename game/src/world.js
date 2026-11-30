// world.js — island generation, resource nodes, placed structures, day/night clock.
// One job: build the island and own everything that sits on it.
import { CONFIG, makeRng, clamp, dist } from './config.js';

export function createWorld(seed) {
  const rng = makeRng(seed || 1);
  const world = {
    seed: seed || 1,
    width: CONFIG.worldWidth,
    height: CONFIG.worldHeight,
    nodes: [],
    structures: [],
    relics: [],
    clouds: [],
    rain: { active: false, t: 0, nextIn: 18 + rng() * 20 },
    fireflies: [],
    groundDots: [],
    time: 0,
    day: 1,
  };
  // Pond, roughly north-west of centre.
  world.pond = { x: 780, y: 620, rx: 210, ry: 140 };
  // Ground texture dots, precomputed so the render stays cheap.
  for (let i = 0; i < 900; i++) {
    world.groundDots.push({
      x: rng() * world.width, y: rng() * world.height,
      r: 2 + rng() * 7, shade: rng(),
    });
  }
  // Pine forest (north + east), berry thickets (south), rocks (west), reeds (shore).
  const place = (type, cx, cy, spread, count) => {
    for (let i = 0; i < count; i++) {
      const x = clamp(cx + (rng() - 0.5) * spread, 90, world.width - 90);
      const y = clamp(cy + (rng() - 0.5) * spread, 90, world.height - 90);
      if (dist(x, y, world.pond.x, world.pond.y) < 260) continue;
      world.nodes.push(makeNode(world, type, x, y, rng));
    }
  };
  place('pine', 1900, 500, 900, 26);
  place('pine', 700, 1500, 800, 14);
  place('berry', 1500, 1450, 700, 12);
  place('berry', 500, 1100, 500, 6);
  place('rock', 420, 700, 600, 12);
  place('rock', 2100, 1300, 600, 8);
  place('reeds', 300, 1600, 500, 8);
  place('reeds', 2200, 350, 500, 6);
  // A few lone pines near the camp clearing so the cover has one to chop.
  world.nodes.push(makeNode(world, 'pine', 1330, 880, rng));
  world.nodes.push(makeNode(world, 'pine', 1450, 760, rng));
  world.nodes.push(makeNode(world, 'berry', 1620, 980, rng));
  // Clouds drift across the sky.
  for (let i = 0; i < 9; i++) {
    world.clouds.push({ x: rng() * world.width, y: rng() * 500 + 40, s: 60 + rng() * 90, v: 6 + rng() * 10 });
  }
  // Fireflies sleep until night.
  for (let i = 0; i < 40; i++) {
    world.fireflies.push({ x: rng() * world.width, y: rng() * world.height, ph: rng() * 6.28, v: 8 + rng() * 14 });
  }
  return world;
}

export function makeNode(world, type, x, y, rng) {
  const def = CONFIG.nodes[type];
  return {
    id: world.nodes.length + 1, type, x, y,
    hp: def.hits, maxHp: def.hits,
    sway: rng ? rng() * 6.28 : 0,
    regrow: 0,
  };
}

export function regrowNodes(world, dt) {
  for (const n of world.nodes) {
    if (n.hp <= 0) {
      n.regrow += dt;
      if (n.regrow > 60) { n.hp = n.maxHp; n.regrow = 0; }
    }
  }
}

export function nearestNode(world, x, y, range) {
  let best = null, bestD = range;
  for (const n of world.nodes) {
    if (n.hp <= 0) continue;
    const d = dist(x, y, n.x, n.y);
    if (d < bestD) { bestD = d; best = n; }
  }
  return best;
}

export function addStructure(world, kind, x, y) {
  const s = { kind, x, y, hp: kind === 'wall' ? 120 : 100, lit: kind === 'campfire', t: Math.random() * 6 };
  world.structures.push(s);
  return s;
}

export function structureAt(world, x, y, radius) {
  for (const s of world.structures) {
    if (dist(x, y, s.x, s.y) < radius) return s;
  }
  return null;
}

export function campfireNear(world, x, y, radius) {
  for (const s of world.structures) {
    if (s.kind === 'campfire' && s.lit && dist(x, y, s.x, s.y) < radius) return s;
  }
  return null;
}

export function litLightSources(world) {
  const out = [];
  for (const s of world.structures) {
    if (s.kind === 'campfire' && s.lit) out.push({ x: s.x, y: s.y, r: 260 });
    if (s.kind === 'torch') out.push({ x: s.x, y: s.y, r: 130 });
  }
  return out;
}

export function countStructures(world, kind) {
  let n = 0;
  for (const s of world.structures) if (s.kind === kind) n++;
  return n;
}

// Clock: advance world time; returns 'dawn' when a new day begins.
export function advanceClock(world, dt) {
  world.time += dt;
  if (world.time >= CONFIG.cycleSeconds) {
    world.time -= CONFIG.cycleSeconds;
    world.day += 1;
    return true;
  }
  return false;
}

export function updateWeather(world, dt, phaseName) {
  for (const c of world.clouds) {
    c.x += c.v * dt;
    if (c.x - c.s > world.width) c.x = -c.s;
  }
  world.rain.nextIn -= dt;
  if (!world.rain.active && world.rain.nextIn <= 0 && (phaseName === 'DAY' || phaseName === 'DUSK')) {
    world.rain.active = true;
    world.rain.t = 6 + Math.random() * 5;
  }
  if (world.rain.active) {
    world.rain.t -= dt;
    if (world.rain.t <= 0) {
      world.rain.active = false;
      world.rain.nextIn = 25 + Math.random() * 30;
    }
  }
}

export function updateFireflies(world, dt, night) {
  if (!night) return;
  for (const f of world.fireflies) {
    f.ph += dt;
    f.x += Math.sin(f.ph * 0.7) * f.v * dt;
    f.y += Math.cos(f.ph * 0.5) * f.v * dt * 0.6;
  }
}
