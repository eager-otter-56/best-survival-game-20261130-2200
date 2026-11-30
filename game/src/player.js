// player.js — Wren: movement, animation states, health and hunger.
// One job: everything about the one character the player controls.
import { CONFIG, clamp, hungerDrainRate, phaseAt } from './config.js';
import { campfireNear } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y, vx: 0, vy: 0,
    face: 1, // -1 left, 1 right
    aim: 0, // radians toward the mouse
    anim: 'idle', // idle | walk | chop | mine | eat | hurt | build
    animT: 0,
    walkCycle: 0,
    health: 100,
    hunger: 100,
    selected: 0,
    swingT: 0,
    swingCd: 0,
    gatherCd: 0,
    eatCd: 0,
    hurtT: 0,
    invulnT: 0,
    sprinting: false,
    moving: false,
    dead: false,
  };
}

export function updatePlayer(state, input, dt) {
  const p = state.player;
  const w = state.world;
  if (p.dead) return;
  p.swingCd = Math.max(0, p.swingCd - dt);
  p.gatherCd = Math.max(0, p.gatherCd - dt);
  p.eatCd = Math.max(0, p.eatCd - dt);
  p.hurtT = Math.max(0, p.hurtT - dt);
  p.invulnT = Math.max(0, p.invulnT - dt);
  p.animT += dt;

  // Movement.
  let ax = input.axisX();
  let ay = input.axisY();
  const len = Math.hypot(ax, ay);
  if (len > 0) { ax /= len; ay /= len; }
  p.sprinting = input.sprinting() && len > 0 && p.hunger > 1;
  const speed = p.sprinting ? CONFIG.player.sprintSpeed : CONFIG.player.walkSpeed;
  p.vx = ax * speed;
  p.vy = ay * speed;
  p.moving = len > 0;
  p.x = clamp(p.x + p.vx * dt, 60, w.width - 60);
  p.y = clamp(p.y + p.vy * dt, 60, w.height - 60);
  if (ax !== 0) p.face = ax > 0 ? 1 : -1;
  if (p.moving) p.walkCycle += dt * (p.sprinting ? 11 : 8);
  // Aim follows the mouse in world space.
  const cam = state.camera;
  const mx = cam.x + input.mouseX, my = cam.y + input.mouseY;
  p.aim = Math.atan2(my - p.y, mx - p.x);

  // Animation state (hurt overrides, then swing/chop/eat, then walk/idle).
  if (p.hurtT > 0) p.anim = 'hurt';
  else if (p.swingT > 0) p.anim = p.swingAnim || 'chop';
  else if (p.eatT > 0) p.anim = 'eat';
  else p.anim = p.moving ? 'walk' : 'idle';
  if (p.swingT > 0) p.swingT -= dt;
  if (p.eatT > 0) p.eatT -= dt;

  // Hunger drains with the clock; sprinting and night cost more.
  let drain = hungerDrainRate(w.time);
  if (p.sprinting) drain += CONFIG.player.sprintHungerPerSec;
  p.hunger = clamp(p.hunger - drain * dt, 0, 100);
  // Starving hurts; resting by a lit campfire heals.
  if (p.hunger <= 0) {
    p.health = clamp(p.health - CONFIG.survival.starveHealthPerSec * dt, 0, 100);
  } else if (campfireNear(w, p.x, p.y, CONFIG.survival.campfireRegenRadius)) {
    p.health = clamp(p.health + CONFIG.survival.campfireRegenPerSec * dt, 0, 100);
  }
  if (p.health <= 0 && !p.dead) {
    p.dead = true;
    p.anim = 'hurt';
  }
}

export function hurtPlayer(state, amount) {
  const p = state.player;
  if (p.dead || p.invulnT > 0) return false;
  p.health = clamp(p.health - amount, 0, 100);
  p.hurtT = 0.45;
  p.invulnT = 0.7;
  state.flash = 0.85;
  state.shake = 7;
  if (p.health <= 0) p.dead = true;
  return true;
}

export function eatSelected(state) {
  const p = state.player;
  if (p.eatCd > 0 || p.dead) return false;
  const slot = CONFIG.inventorySlots[p.selected];
  if (slot === 'berries' && state.inv.berries > 0) {
    state.inv.berries -= 1;
    p.hunger = clamp(p.hunger + CONFIG.survival.berryHunger, 0, 100);
  } else if (slot === 'meal' && state.inv.meal > 0) {
    state.inv.meal -= 1;
    p.hunger = clamp(p.hunger + CONFIG.survival.mealHunger, 0, 100);
    p.health = clamp(p.health + CONFIG.survival.mealHealth, 0, 100);
  } else {
    return false;
  }
  p.eatCd = CONFIG.player.eatCooldown;
  p.eatT = 0.6;
  p.animT = 0;
  state.labels.push({ x: p.x, y: p.y - 70, text: '+HUNGER', color: '#ffd94a', t: 0 });
  return true;
}

export function cookMeal(state) {
  const p = state.player;
  if (state.inv.berries < CONFIG.cookCostBerries) return false;
  state.inv.berries -= CONFIG.cookCostBerries;
  state.inv.meal += 1;
  state.labels.push({ x: p.x, y: p.y - 70, text: '+1 COOKED MEAL', color: '#ffb347', t: 0 });
  return true;
}

export function phaseLabel(world) {
  return `DAY ${world.day} — ${phaseAt(world.time).name}`;
}
