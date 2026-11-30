// gathering.js — node harvesting, pickup labels, inventory counts.
// One job: turning trees, bushes, rocks and reeds into inventory.
import { CONFIG, dist } from './config.js';
import { nearestNode } from './world.js';
import { sfx } from './audio.js';

export function tryGather(state) {
  const p = state.player;
  if (p.gatherCd > 0 || p.dead) return false;
  const node = nearestNode(state.world, p.x, p.y, CONFIG.player.gatherRange + 40);
  if (!node) return false;
  const def = CONFIG.nodes[node.type];
  node.hp -= 1;
  p.gatherCd = CONFIG.player.gatherCooldown;
  p.swingT = 0.35;
  p.swingAnim = node.type === 'rock' ? 'mine' : 'chop';
  p.animT = 0;
  p.aim = Math.atan2(node.y - p.y, node.x - p.x);
  state.inv[def.yield] += def.perHit;
  state.labels.push({
    x: node.x, y: node.y - 40,
    text: `+${def.perHit} ${def.label}`, color: '#ffe9a8', t: 0,
  });
  for (let i = 0; i < 7; i++) {
    state.particles.push({
      x: node.x, y: node.y - 10, vx: (Math.random() - 0.5) * 140,
      vy: -40 - Math.random() * 90, t: 0, life: 0.6,
      color: node.type === 'pine' ? '#8a6a3b' : node.type === 'berry' ? '#e84a5f' : '#b8b8c0',
      size: 3 + Math.random() * 3,
    });
  }
  if (node.type === 'rock') sfx.mine(); else sfx.chop();
  sfx.pickup();
  return true;
}

export function updateLabels(state, dt) {
  for (const l of state.labels) { l.t += dt; l.y -= 26 * dt; }
  state.labels = state.labels.filter((l) => l.t < 1.4);
  for (const d of state.dmgNums) { d.t += dt; d.y -= 34 * dt; }
  state.dmgNums = state.dmgNums.filter((d) => d.t < 0.9);
  for (const pt of state.particles) {
    pt.t += dt;
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 160 * dt;
  }
  state.particles = state.particles.filter((pt) => pt.t < pt.life);
}

export function inventoryTotal(inv) {
  return inv.wood + inv.stone + inv.berries + inv.fibre + inv.torch + inv.meal;
}
