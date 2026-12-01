// world.js — the island, its clock, and everything placed on it. One clear
// job: generate the island (seeded), hold nodes and structures, tell the
// time of day and how dark it is.
import { CONFIG } from './config.js';
import { mulberry32, pick, range, rangeInt } from './random.js';

export function phaseName(t) {
  // t: 0..1 across one day. Dawn 0, noon .25, dusk .5, midnight .75.
  if (t < 0.08) return 'DAWN';
  if (t < 0.38) return 'DAY';
  if (t < 0.52) return 'DUSK';
  if (t < 0.92) return 'NIGHT';
  return 'DAWN';
}
export function isNight(t) { const p = phaseName(t); return p === 'NIGHT' || p === 'DUSK'; }
export function daylight(t) {
  // 1 = full daylight, 0 = deep night.
  if (t < 0.08) return 0.35 + (t / 0.08) * 0.65;
  if (t < 0.38) return 1;
  if (t < 0.52) return 1 - ((t - 0.38) / 0.14) * 0.95;
  if (t < 0.92) return 0.05;
  return 0.05 + ((t - 0.92) / 0.08) * 0.3;
}

export function createWorld(seed) {
  const rng = mulberry32(seed);
  const W = { seed, nodes: [], structures: [], decor: [], pond: null, clouds: [], rain: [], fireflies: [] };
  const cx = CONFIG.worldW / 2, cy = CONFIG.worldH / 2;
  // The pond: one modest pool with a reed fringe, never a dead blob.
  W.pond = { x: cx + 620, y: cy - 380, r: 130 };
  // Decor: grass tufts, flowers, mushrooms — dense, so no flat empty field.
  for (let i = 0; i < 520; i++) {
    const x = range(rng, 80, CONFIG.worldW - 80), y = range(rng, 80, CONFIG.worldH - 80);
    if (Math.hypot(x - W.pond.x, y - W.pond.y) < W.pond.r + 30) continue;
    const kind = pick(rng, ['tuft', 'tuft', 'tuft', 'flower', 'flower', 'mushroom', 'pebble']);
    W.decor.push({ kind, x, y, s: range(rng, 0.7, 1.4), hue: rangeInt(rng, 0, 3), ph: rng() * 6.28 });
  }
  // Shore ring: sand + shells near the island edge.
  for (let i = 0; i < 130; i++) {
    const a = rng() * Math.PI * 2;
    const rx = CONFIG.worldW / 2 - 60, ry = CONFIG.worldH / 2 - 60;
    W.decor.push({ kind: 'shell', x: cx + Math.cos(a) * rx * range(rng, 0.92, 1.0), y: cy + Math.sin(a) * ry * range(rng, 0.92, 1.0), s: range(rng, 0.7, 1.2), hue: 0, ph: rng() * 6.28 });
  }
  // Pine forest clusters in the north and east, with varied tree shapes.
  const clusters = [
    { x: cx - 700, y: cy - 520, n: 16, r: 320 },
    { x: cx + 780, y: cy + 260, n: 13, r: 280 },
    { x: cx - 820, y: cy + 430, n: 11, r: 240 },
    { x: cx + 300, y: cy - 640, n: 10, r: 220 },
  ];
  for (const c of clusters) {
    for (let i = 0; i < c.n; i++) {
      const a = rng() * Math.PI * 2, d = Math.sqrt(rng()) * c.r;
      const x = c.x + Math.cos(a) * d, y = c.y + Math.sin(a) * d * 0.8;
      if (Math.hypot(x - W.pond.x, y - W.pond.y) < W.pond.r + 60) continue;
      W.nodes.push(makeNode(rng, 'pine', x, y));
    }
  }
  // Berry thickets, rock outcrops and shore reeds, spread near the centre.
  const spots = [
    ['berry', 14], ['rock', 12], ['reed', 10],
  ];
  for (const [type, n] of spots) {
    for (let i = 0; i < n; i++) {
      let x, y, tries = 0;
      do {
        x = range(rng, 220, CONFIG.worldW - 220);
        y = range(rng, 220, CONFIG.worldH - 220);
        tries++;
      } while (tries < 20 && (Math.hypot(x - W.pond.x, y - W.pond.y) < W.pond.r + 50 || Math.hypot(x - cx, y - cy) < 190));
      W.nodes.push(makeNode(rng, type, x, y));
    }
  }
  // A few lone pines near the camp clearing so the cover has trees in frame.
  for (let i = 0; i < 6; i++) {
    const a = rng() * Math.PI * 2, d = range(rng, 260, 420);
    W.nodes.push(makeNode(rng, 'pine', cx + Math.cos(a) * d, cy + Math.sin(a) * d));
  }
  // Clouds drift across the sky by day; rain squalls come and go.
  for (let i = 0; i < 7; i++) W.clouds.push({ x: rng() * CONFIG.worldW, y: range(rng, 0, 700), s: range(rng, 0.8, 1.8), v: range(rng, 6, 14) });
  for (let i = 0; i < 90; i++) W.fireflies.push({ x: rng() * CONFIG.worldW, y: rng() * CONFIG.worldH, ph: rng() * 6.28, s: range(rng, 0.8, 1.6) });
  return W;
}

function makeNode(rng, type, x, y) {
  const base = { type, x, y, hits: 0, maxHits: CONFIG.nodeHits, depleted: false, sway: rng() * 6.28 };
  if (type === 'pine') { base.kind = pick(rng, ['pine', 'pine', 'oak', 'birch']); base.size = range(rng, 0.85, 1.35); }
  if (type === 'berry') { base.size = range(rng, 0.9, 1.25); }
  if (type === 'rock') { base.size = range(rng, 0.9, 1.4); }
  if (type === 'reed') { base.size = range(rng, 0.9, 1.2); }
  return base;
}

export function nodeYield(type) {
  return { pine: 'wood', berry: 'berries', rock: 'stone', reed: 'fibre' }[type];
}
export function nodeLabel(type) {
  return { pine: 'PINE', berry: 'BERRY THICKET', rock: 'ROCK', reed: 'SHORE REEDS' }[type];
}
export function nearestNode(world, x, y, rangePx) {
  let best = null, bd = rangePx;
  for (const n of world.nodes) {
    if (n.depleted) continue;
    const d = Math.hypot(n.x - x, n.y - y);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}
export function regrowNodes(world, rng) {
  for (const n of world.nodes) if (n.depleted && rng() < 0.5) { n.depleted = false; n.hits = 0; }
}
export function addStructure(world, kind, x, y) {
  const s = { kind, x, y, hp: kind === 'wall' ? 3 : 1, lit: kind === 'campfire' || kind === 'torch', flicker: Math.random() * 6.28 };
  world.structures.push(s);
  return s;
}
export function structuresNear(world, x, y, r, kind) {
  return world.structures.filter((s) => (!kind || s.kind === kind) && Math.hypot(s.x - x, s.y - y) < r);
}
export function campfireLit(world) { return world.structures.some((s) => s.kind === 'campfire'); }
