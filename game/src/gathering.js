// gathering.js — harvesting nodes and the inventory. One clear job: turn
// "press E near a node" into resources, floating labels, and a hotbar.
import { CONFIG, SLOT_ORDER } from './config.js';
import { nearestNode, nodeYield, nodeLabel } from './world.js';

export function createInventory() {
  const inv = { wood: 0, stone: 0, berries: 0, fibre: 0, torch: 0, meal: 0, selected: 0 };
  return inv;
}
export function invCount(inv, item) { return inv[item] || 0; }
export function invHas(inv, cost) {
  return Object.entries(cost).every(([k, v]) => (inv[k] || 0) >= v);
}
export function invSpend(inv, cost) {
  if (!invHas(inv, cost)) return false;
  for (const [k, v] of Object.entries(cost)) inv[k] -= v;
  return true;
}

export function createLabels() { return []; }
export function addLabel(labels, x, y, text, color) {
  labels.push({ x, y, text, color: color || '#ffe9a8', t: 0, life: 1.4 });
}
export function updateLabels(labels, dt) {
  for (const l of labels) { l.t += dt; l.y -= 34 * dt; }
  return labels.filter((l) => l.t < l.life);
}

export function updateGathering(G, dt) {
  const p = G.player, input = G.input;
  if (p.dead || G.state !== 'play') return;
  const node = nearestNode(G.world, p.x, p.y, CONFIG.gatherRange);
  G.nearNode = node;
  if (node && (input.down('KeyE'))) {
    if (p.gatherTarget !== node) { p.gatherTarget = node; p.gatherProgress = 0; }
    p.gatherProgress += dt;
    p.chopTimer = Math.max(p.chopTimer, 0.12);
    if (p.gatherProgress >= CONFIG.gatherTime) {
      p.gatherProgress = 0;
      const item = nodeYield(node.type);
      G.inv[item] += CONFIG.gatherYield;
      node.hits++;
      if (node.hits >= node.maxHits) node.depleted = true;
      addLabel(G.labels, node.x, node.y - 70, `+${CONFIG.gatherYield} ${item.toUpperCase()}`, '#ffe9a8');
      G.audio.chop();
      G.stats.gathered++;
    }
  } else {
    p.gatherTarget = null; p.gatherProgress = 0;
  }
  // Mouse click on a node walks the chop too (click = gather when close).
  if (input.clicked && node && !G.buildMode) {
    p.gatherTarget = node; p.gatherProgress = CONFIG.gatherTime * 0.4;
  }
}

export function gatherHint(node) {
  if (!node) return '';
  return `E — GATHER ${nodeLabel(node.type)}`;
}
