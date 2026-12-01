// player.js — Wren, the shipwrecked keeper. One clear job: movement,
// animation state, health and hunger, and eating.
import { CONFIG } from './config.js';
import { isNight } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0, facing: 1, // 1 right, -1 left
    moving: false, sprinting: false,
    walkPhase: 0, chopTimer: 0, eatTimer: 0, hurtTimer: 0, swingTimer: 0,
    health: 100, hunger: 100, dead: false,
    gatherTarget: null, gatherProgress: 0,
  };
}

export function updatePlayer(p, input, world, t, dt, audio) {
  if (p.dead) return;
  let mx = 0, my = 0;
  if (input.down('KeyW') || input.down('ArrowUp')) my -= 1;
  if (input.down('KeyS') || input.down('ArrowDown')) my += 1;
  if (input.down('KeyA') || input.down('ArrowLeft')) mx -= 1;
  if (input.down('KeyD') || input.down('ArrowRight')) mx += 1;
  const len = Math.hypot(mx, my) || 1;
  p.sprinting = (input.down('ShiftLeft') || input.down('ShiftRight')) && (mx || my) && p.hunger > 2;
  const speed = p.sprinting ? CONFIG.playerSprint : CONFIG.playerSpeed;
  p.moving = !!(mx || my);
  p.vx = (mx / len) * speed; p.vy = (my / len) * speed;
  if (mx) p.facing = mx > 0 ? 1 : -1;
  let nx = p.x + p.vx * dt, ny = p.y + p.vy * dt;
  // Stay on the island, out of the pond, and out of log walls.
  nx = Math.max(70, Math.min(CONFIG.worldW - 70, nx));
  ny = Math.max(70, Math.min(CONFIG.worldH - 70, ny));
  if (Math.hypot(nx - world.pond.x, ny - world.pond.y) < world.pond.r + 14) {
    const a = Math.atan2(ny - world.pond.y, nx - world.pond.x);
    nx = world.pond.x + Math.cos(a) * (world.pond.r + 14);
    ny = world.pond.y + Math.sin(a) * (world.pond.r + 14);
  }
  for (const s of world.structures) {
    if (s.kind !== 'wall') continue;
    const d = Math.hypot(nx - s.x, ny - s.y);
    if (d < 46) { const a = Math.atan2(ny - s.y, nx - s.x); nx = s.x + Math.cos(a) * 46; ny = s.y + Math.sin(a) * 46; }
  }
  p.x = nx; p.y = ny;
  if (p.moving) p.walkPhase += dt * (p.sprinting ? 11 : 8);
  // Hunger drains over time; faster at night and while sprinting.
  let drain = isNight(t) ? CONFIG.hungerDrainNight : CONFIG.hungerDrainDay;
  if (p.sprinting) drain += CONFIG.hungerDrainSprint;
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) p.health = Math.max(0, p.health - CONFIG.starveHealthDrain * dt);
  // Resting by a lit campfire slowly restores health.
  const nearFire = world.structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - p.x, s.y - p.y) < 190);
  if (nearFire && p.health > 0) p.health = Math.min(100, p.health + CONFIG.campfireHeal * dt);
  if (p.health <= 0 && !p.dead) { p.dead = true; audio.death(); }
  for (const k of ['chopTimer', 'eatTimer', 'hurtTimer', 'swingTimer']) {
    if (p[k] > 0) p[k] -= dt;
  }
}

export function hurtPlayer(p, amount) {
  if (p.dead || p.hurtTimer > 0.4) return false;
  p.health = Math.max(0, p.health - amount);
  p.hurtTimer = 0.6;
  if (p.health <= 0) p.dead = true;
  return true;
}

export function eatSelected(p, inv, audio) {
  const slot = inv.selected;
  const item = slot === 5 ? 'meal' : slot === 2 ? 'berries' : null;
  if (!item || (inv[item] || 0) <= 0) return false;
  if (item === 'meal' && p.hunger >= 100) return false;
  inv[item]--;
  p.hunger = Math.min(100, p.hunger + (item === 'meal' ? CONFIG.mealHunger : CONFIG.berryHunger));
  p.eatTimer = 0.55;
  audio.eat();
  return true;
}
