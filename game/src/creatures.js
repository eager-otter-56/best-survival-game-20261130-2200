// creatures.js — the two threats of Ashen Isle, built to be told apart at a glance:
// the GLOOM HOUND (charcoal wolf, ember-red eyes, stalks the firelight and lunges)
// and the TUSK BOAR (rust-red, tusks, paws the ground then charges in a straight line).

import { HOUND, BOAR } from './config.js';
import { hurtPlayer } from './player.js';
import { addLabel, burst } from './effects.js';

export function createHound(x, y) {
  return {
    kind: 'hound', x, y, vx: 0, vy: 0,
    health: HOUND.health, state: 'stalk', timer: 0,
    facing: -1, flash: 0, biteCooldown: 0, dead: false, animTime: Math.random() * 6,
  };
}

export function createBoar(x, y) {
  return {
    kind: 'boar', x, y, vx: 0, vy: 0,
    health: BOAR.health, state: 'graze', timer: 0,
    facing: -1, flash: 0, chargeDirX: 0, chargeDirY: 0, dead: false, animTime: Math.random() * 6,
  };
}

function firelightRadiusAt(state, x, y) {
  let r = 0;
  for (const s of state.world.structures) {
    if (s.kind === 'campfire') r = Math.max(r, 190 - Math.hypot(s.x - x, s.y - y));
    if (s.kind === 'torchpost') r = Math.max(r, 110 - Math.hypot(s.x - x, s.y - y));
  }
  if (state.player.hasTorch) r = Math.max(r, 130 - Math.hypot(state.player.x - x, state.player.y - y));
  return r;
}

function stepHound(state, h, dt) {
  const p = state.player;
  const dx = p.x - h.x;
  const dy = p.y - h.y;
  const dist = Math.hypot(dx, dy) || 1;
  h.facing = dx >= 0 ? 1 : -1;
  h.biteCooldown = Math.max(0, h.biteCooldown - dt);
  const inLight = firelightRadiusAt(state, h.x, h.y) > 26;

  if (h.state === 'stalk') {
    // circle at the edge of the light; only a dark camp invites the lunge
    const wantDist = inLight ? 150 : 96;
    const radial = (dist - wantDist) / Math.max(dist, 1);
    const tx = (dx * radial + -dy * 0.45) ;
    const ty = (dy * radial + dx * 0.45);
    const tl = Math.hypot(tx, ty) || 1;
    h.vx = (tx / tl) * HOUND.speed;
    h.vy = (ty / tl) * HOUND.speed;
    h.timer += dt;
    if (h.timer > 1.6 && dist < 240) { h.state = 'crouch'; h.timer = 0; state.audio.growl(); }
  } else if (h.state === 'crouch') {
    h.vx = 0; h.vy = 0;
    h.timer += dt;
    if (h.timer > 0.55) { h.state = 'lunge'; h.timer = 0; h.vx = (dx / dist) * HOUND.lungeSpeed; h.vy = (dy / dist) * HOUND.lungeSpeed; }
  } else if (h.state === 'lunge') {
    h.timer += dt;
    if (h.timer > 0.42) { h.state = 'stalk'; h.timer = 0; }
  }
  h.x += h.vx * dt;
  h.y += h.vy * dt;

  // spikes are the crafted answer: a hound that crosses them pays for it
  for (const s of state.world.structures) {
    if (s.kind === 'spikes' && Math.hypot(s.x - h.x, s.y - h.y) < 30 && h.state !== 'hurt') {
      damageCreature(state, h, 7, -h.facing);
    }
    if (s.kind === 'wall' && Math.hypot(s.x - h.x, s.y - h.y) < 34) {
      h.x -= h.vx * dt * 1.2; h.y -= h.vy * dt * 1.2; h.state = 'stalk'; h.timer = 0;
    }
  }

  if (dist < 40 && h.biteCooldown <= 0 && !p.dead) {
    hurtPlayer(p, HOUND.biteDamage);
    h.biteCooldown = 1.1;
    burst(state.fx, p.x, p.y - 30, { count: 8, color: '#ff5a4a', speed: 110, size: 3, life: 0.4 });
    state.audio.bite();
  }
}

function stepBoar(state, b, dt) {
  const p = state.player;
  const dx = p.x - b.x;
  const dy = p.y - b.y;
  const dist = Math.hypot(dx, dy) || 1;
  if (b.state !== 'charge') b.facing = dx >= 0 ? 1 : -1;

  if (b.state === 'graze') {
    b.vx = Math.sin(b.animTime * 0.7) * BOAR.speed * 0.4;
    b.vy = Math.cos(b.animTime * 0.5) * BOAR.speed * 0.3;
    if (dist < 250 && !p.dead) { b.state = 'telegraph'; b.timer = 0; state.audio.snort(); }
  } else if (b.state === 'telegraph') {
    b.vx = 0; b.vy = 0; // paws the ground, head down — the charge is being announced
    b.timer += dt;
    if (b.timer > BOAR.telegraphSeconds) {
      b.state = 'charge'; b.timer = 0;
      b.chargeDirX = dx / dist; b.chargeDirY = dy / dist;
      b.facing = b.chargeDirX >= 0 ? 1 : -1;
    }
  } else if (b.state === 'charge') {
    b.vx = b.chargeDirX * BOAR.chargeSpeed;
    b.vy = b.chargeDirY * BOAR.chargeSpeed;
    b.timer += dt;
    if (dist < 44 && !p.dead && b.timer > 0.05) {
      hurtPlayer(p, BOAR.chargeDamage);
      addLabel(state.fx, p.x, p.y - 80, `-${BOAR.chargeDamage} HP`, '#ff7a5c');
      state.audio.bite();
      b.state = 'graze'; b.timer = 0;
    }
    if (b.timer > 0.85) { b.state = 'graze'; b.timer = 0; }
  }
  b.x += b.vx * dt;
  b.y += b.vy * dt;
  for (const s of state.world.structures) {
    if (s.kind === 'wall' && Math.hypot(s.x - b.x, s.y - b.y) < 36) {
      b.x -= b.vx * dt * 1.3; b.y -= b.vy * dt * 1.3;
      if (b.state === 'charge') { b.state = 'graze'; damageCreature(state, b, 5, -b.facing); }
    }
  }
}

export function stepCreatures(state, dt) {
  for (const c of state.creatures) {
    if (c.dead) continue;
    c.animTime += dt;
    c.flash = Math.max(0, c.flash - dt * 2.5);
    if (c.kind === 'hound') stepHound(state, c, dt);
    else stepBoar(state, c, dt);
  }
  state.creatures = state.creatures.filter((c) => !c.dead || c.flash > -1.2);
}

export function damageCreature(state, c, damage, knockDir) {
  c.health -= damage;
  c.flash = 1;
  c.x += (knockDir || 0) * 15;
  burst(state.fx, c.x, c.y - 16, { count: 9, color: '#ffd23e', speed: 170, size: 3.2, life: 0.4 });
  addLabel(state.fx, c.x, c.y - 52, `-${damage}`, '#ffd23e');
  state.audio.hit();
  if (c.health <= 0 && !c.dead) {
    c.dead = true;
    c.flash = -0.01;
    burst(state.fx, c.x, c.y - 10, { count: 18, color: c.kind === 'boar' ? '#c95f38' : '#8b96ad', speed: 150, size: 4, life: 0.6 });
    addLabel(state.fx, c.x, c.y - 60, c.kind === 'boar' ? 'BOAR DOWN!' : 'HOUND DOWN!', '#ffffff');
    state.audio.kill();
  }
}

/** Night brings hounds to the treeline; one boar keeps the day shift. */
export function spawnDirector(state, dt) {
  const world = state.world;
  state.spawnTimer -= dt;
  const hounds = state.creatures.filter((c) => c.kind === 'hound' && !c.dead).length;
  const boars = state.creatures.filter((c) => c.kind === 'boar' && !c.dead).length;
  if (boars === 0 && state.spawnTimer <= 0) {
    const a = Math.random() * 6.28;
    state.creatures.push(createBoar(state.player.x + Math.cos(a) * 520, state.player.y + Math.sin(a) * 420));
    state.spawnTimer = 6;
  }
  const phase = world.clock % 150;
  const nightFrac = phase / 150;
  if (nightFrac > 0.64 && hounds < 3 && state.spawnTimer <= 0) {
    const a = Math.random() * 6.28;
    state.creatures.push(createHound(state.player.x + Math.cos(a) * 470, state.player.y + Math.sin(a) * 380));
    state.spawnTimer = 4;
  }
}
