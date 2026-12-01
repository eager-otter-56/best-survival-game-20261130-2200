// creatures.js — the Gloom Hounds. One clear job: hound AI — stalk the
// light's edge, telegraph a lunge (crouch + eye flare + growl), lunge, bite.
import { CONFIG } from './config.js';

export function createHound(x, y) {
  return {
    x, y, vx: 0, vy: 0, hp: CONFIG.houndHealth, state: 'stalk',
    stateT: 0, facing: -1, lungeDx: 0, lungeDy: 0, biteCd: 0, growled: false,
    walkPhase: Math.random() * 6, flash: 0, dead: false, deadT: 0,
  };
}

export function spawnHounds(world, player, count, rng) {
  const out = [];
  for (let i = 0; i < count; i++) {
    const a = rng() * Math.PI * 2;
    const d = 560 + rng() * 260;
    let x = player.x + Math.cos(a) * d, y = player.y + Math.sin(a) * d;
    x = Math.max(90, Math.min(CONFIG.worldW - 90, x));
    y = Math.max(90, Math.min(CONFIG.worldH - 90, y));
    out.push(createHound(x, y));
  }
  return out;
}

export function updateHounds(hounds, player, world, dt, audio) {
  const fire = world.structures.find((s) => s.kind === 'campfire');
  for (const h of hounds) {
    if (h.dead) { h.deadT += dt; continue; }
    if (h.flash > 0) h.flash -= dt;
    if (h.biteCd > 0) h.biteCd -= dt;
    h.stateT += dt;
    const dx = player.x - h.x, dy = player.y - h.y;
    const dist = Math.hypot(dx, dy) || 1;
    h.facing = dx >= 0 ? 1 : -1;
    // Campfires keep hounds back: they will not cross into the warm pool.
    const fireDist = fire ? Math.hypot(h.x - fire.x, h.y - fire.y) : 1e9;
    const heldBack = fire && fireDist < 215 && dist > 120;
    if (h.state === 'stalk') {
      const sp = CONFIG.houndSpeed * (heldBack ? 0.4 : 1);
      const tx = heldBack ? h.x + (h.x - fire.x) * 0.01 : player.x;
      const ty = heldBack ? h.y + (h.y - fire.y) * 0.01 : player.y;
      const ax = tx - h.x, ay = ty - h.y, ad = Math.hypot(ax, ay) || 1;
      h.x += (ax / ad) * sp * dt; h.y += (ay / ad) * sp * dt;
      h.walkPhase += dt * 9;
      if (dist < 200 && !heldBack) { h.state = 'crouch'; h.stateT = 0; if (!h.growled) { audio.growl(); h.growled = true; } }
    } else if (h.state === 'crouch') {
      // Telegraph: crouch low, eyes flare. Then lunge.
      if (h.stateT > 0.65) {
        h.state = 'lunge'; h.stateT = 0;
        h.lungeDx = dx / dist; h.lungeDy = dy / dist;
        audio.swing();
      }
    } else if (h.state === 'lunge') {
      h.x += h.lungeDx * CONFIG.houndLungeSpeed * dt;
      h.y += h.lungeDy * CONFIG.houndLungeSpeed * dt;
      if (h.stateT > 0.5) { h.state = 'stalk'; h.stateT = 0; h.growled = false; }
    }
    // Spike pits wound hounds that cross them.
    for (const s of world.structures) {
      if (s.kind === 'spikes' && Math.hypot(h.x - s.x, h.y - s.y) < 42 && h.flash <= 0) {
        damageHound(h, CONFIG.spikeDamage, player);
      }
    }
    // Bite when close.
    if (dist < 52 && h.biteCd <= 0 && h.state !== 'lunge') {
      h.biteCd = CONFIG.houndBiteCooldown;
      if (player.hurtTimer <= 0) {
        player.health = Math.max(0, player.health - CONFIG.houndBite);
        player.hurtTimer = 0.6;
        audio.bite();
        if (player.health <= 0) player.dead = true;
      }
    }
    // Walls block hounds.
    for (const s of world.structures) {
      if (s.kind !== 'wall') continue;
      const d = Math.hypot(h.x - s.x, h.y - s.y);
      if (d < 48) { const a = Math.atan2(h.y - s.y, h.x - s.x); h.x = s.x + Math.cos(a) * 48; h.y = s.y + Math.sin(a) * 48; }
    }
    h.x = Math.max(60, Math.min(CONFIG.worldW - 60, h.x));
    h.y = Math.max(60, Math.min(CONFIG.worldH - 60, h.y));
  }
  return hounds.filter((h) => !h.dead || h.deadT < 1.2);
}

export function damageHound(h, amount, player) {
  if (h.dead) return;
  h.hp -= amount;
  h.flash = 0.18;
  const dx = h.x - player.x, dy = h.y - player.y, d = Math.hypot(dx, dy) || 1;
  h.x += (dx / d) * 46; h.y += (dy / d) * 46;
  if (h.hp <= 0) { h.dead = true; h.deadT = 0; }
}
