// player.js — Wren, the shipwrecked keeper: movement, facing, animation state and
// the two numbers that keep her alive — health and hunger.

import { PLAYER, WORLD_W, WORLD_H } from './config.js';
import { isNight, nearestCampfire } from './world.js';

export function createPlayer(x, y) {
  return {
    x, y,
    vx: 0, vy: 0,
    facing: 1, // 1 = right, -1 = left
    aimAngle: 0,
    health: PLAYER.maxHealth,
    hunger: PLAYER.maxHunger,
    ghostHealth: PLAYER.maxHealth, // the pale delayed bar that drains after a hit
    anim: 'idle',
    animTime: 0,
    swingTime: 0, // >0 while the axe arc is live
    gatherTime: 0,
    eatTime: 0,
    hurtTime: 0,
    dead: false,
    hasTorch: false,
  };
}

export function stepPlayer(p, world, input, dt) {
  if (p.dead) return;
  const sprint = input.sprint && (input.mx !== 0 || input.my !== 0);
  const speed = sprint ? PLAYER.sprintSpeed : PLAYER.walkSpeed;
  p.vx = input.mx * speed;
  p.vy = input.my * speed;
  if (input.mx !== 0) p.facing = input.mx > 0 ? 1 : -1;
  p.x = Math.min(WORLD_W - 40, Math.max(40, p.x + p.vx * dt));
  p.y = Math.min(WORLD_H - 40, Math.max(40, p.y + p.vy * dt));

  // hunger always drains; night and sprinting drain it faster
  let drain = PLAYER.hungerPerSecond;
  if (isNight(world)) drain *= PLAYER.hungerNightMultiplier;
  if (sprint) drain *= PLAYER.hungerSprintMultiplier;
  p.hunger = Math.max(0, p.hunger - drain * dt);
  if (p.hunger <= 0) p.health = Math.max(0, p.health - PLAYER.starveHealthPerSecond * dt);

  // a lit campfire is shelter: stand close and health creeps back
  const near = nearestCampfire(world, p.x, p.y);
  if (near && near.dist < 105 && p.hunger > 10) {
    p.health = Math.min(PLAYER.maxHealth, p.health + PLAYER.fireHealPerSecond * dt);
  }

  // the ghost bar trails the real one, so damage stays readable a moment longer
  if (p.ghostHealth > p.health) p.ghostHealth = Math.max(p.health, p.ghostHealth - 26 * dt);
  else p.ghostHealth = p.health;

  p.swingTime = Math.max(0, p.swingTime - dt);
  p.gatherTime = Math.max(0, p.gatherTime - dt);
  p.eatTime = Math.max(0, p.eatTime - dt);
  p.hurtTime = Math.max(0, p.hurtTime - dt);
  p.animTime += dt;
  if (p.swingTime > 0) p.anim = 'swing';
  else if (p.eatTime > 0) p.anim = 'eat';
  else if (p.gatherTime > 0) p.anim = 'gather';
  else if (p.vx !== 0 || p.vy !== 0) p.anim = 'walk';
  else p.anim = 'idle';
  if (p.health <= 0) p.dead = true;
}

export function hurtPlayer(p, damage) {
  if (p.dead) return;
  p.health = Math.max(0, p.health - damage);
  p.hurtTime = 0.35;
  if (p.health <= 0) p.dead = true;
}

export function feedPlayer(p, amount) {
  const before = p.hunger;
  p.hunger = Math.min(PLAYER.maxHunger, p.hunger + amount);
  p.eatTime = 0.6;
  return p.hunger - before;
}
