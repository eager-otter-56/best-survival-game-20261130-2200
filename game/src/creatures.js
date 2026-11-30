// creatures.js — Gloom Hound AI: stalk, telegraph, lunge, bite, and the day lurker.
// One job: every threat on the island and how it hunts.
import { CONFIG, dist, angleTo, clamp } from './config.js';
import { litLightSources } from './world.js';
import { hurtPlayer } from './player.js';
import { sfx } from './audio.js';

export function createHound(x, y, lurker) {
  return {
    x, y, vx: 0, vy: 0,
    hp: CONFIG.hound.hp,
    state: lurker ? 'lurk' : 'stalk', // stalk | telegraph | lunge | bite | lurk | dead
    t: 0,
    angle: 0,
    biteCd: 0,
    lurker: !!lurker,
    alert: false,
    walkCycle: Math.random() * 6,
  };
}

export function spawnHound(state, x, y, lurker) {
  const h = createHound(x, y, lurker);
  state.hounds.push(h);
  return h;
}

export function spawnNightHounds(state, count) {
  const p = state.player;
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const r = 520 + Math.random() * 160;
    const x = clamp(p.x + Math.cos(a) * r, 80, state.world.width - 80);
    const y = clamp(p.y + Math.sin(a) * r, 80, state.world.height - 80);
    spawnHound(state, x, y, false);
  }
}

function nearestLightEdge(state, x, y) {
  // Hounds shy away from lit ground: return true when inside a light radius.
  for (const l of litLightSources(state.world)) {
    if (dist(x, y, l.x, l.y) < l.r * 0.8) return true;
  }
  return false;
}

function wallBlocks(state, x, y) {
  for (const s of state.world.structures) {
    if (s.kind === 'wall' && dist(x, y, s.x, s.y) < 46) return s;
  }
  return null;
}

export function updateHounds(state, dt) {
  const p = state.player;
  const phase = state.phaseName;
  for (const h of state.hounds) {
    if (h.state === 'dead') continue;
    h.t += dt;
    h.biteCd = Math.max(0, h.biteCd - dt);
    h.walkCycle += dt * 7;
    const d = dist(h.x, h.y, p.x, p.y);
    const ang = angleTo(h.x, h.y, p.x, p.y);
    h.angle = ang;

    if (h.lurker) {
      // Day lurker: paces the treeline, keeps its distance, never quite leaves.
      if (d < 240) {
        h.x -= Math.cos(ang) * 60 * dt;
        h.y -= Math.sin(ang) * 60 * dt;
      } else if (d > 420) {
        h.x += Math.cos(ang) * 40 * dt;
        h.y += Math.sin(ang) * 40 * dt;
      } else {
        h.x += Math.cos(ang + 1.2) * 45 * dt;
        h.y += Math.sin(ang + 1.2) * 45 * dt;
      }
      h.alert = d < 320;
      if (phase === 'DUSK' || phase === 'NIGHT') h.lurker = false;
      continue;
    }

    if (h.state === 'stalk') {
      const speed = CONFIG.hound.stalkSpeed;
      let mx = Math.cos(ang), my = Math.sin(ang);
      if (nearestLightEdge(state, h.x, h.y)) {
        // Circle the light instead of walking into it.
        mx = Math.cos(ang + 1.35); my = Math.sin(ang + 1.35);
      }
      const nx = h.x + mx * speed * dt, ny = h.y + my * speed * dt;
      if (!wallBlocks(state, nx, ny)) { h.x = nx; h.y = ny; }
      if (d < 210 && !nearestLightEdge(state, h.x, h.y) && !p.dead) {
        h.state = 'telegraph';
        h.t = 0;
        sfx.growl();
      }
    } else if (h.state === 'telegraph') {
      // Crouch, eyes flare, then lunge.
      if (h.t >= CONFIG.hound.telegraphSeconds) {
        h.state = 'lunge';
        h.t = 0;
        h.vx = Math.cos(ang) * CONFIG.hound.lungeSpeed;
        h.vy = Math.sin(ang) * CONFIG.hound.lungeSpeed;
      }
    } else if (h.state === 'lunge') {
      const nx = h.x + h.vx * dt, ny = h.y + h.vy * dt;
      const wall = wallBlocks(state, nx, ny);
      if (wall) {
        wall.hp -= 25;
        h.state = 'stalk'; h.t = 0;
        h.x -= h.vx * dt * 2; h.y -= h.vy * dt * 2;
      } else {
        h.x = nx; h.y = ny;
      }
      // Spike pits punish a hound that crosses them.
      for (const s of state.world.structures) {
        if (s.kind === 'spikes' && dist(h.x, h.y, s.x, s.y) < 42) {
          damageHound(state, h, 22, h.x, h.y);
          s.hp -= 10;
          h.state = 'stalk'; h.t = 0;
        }
      }
      if (h.t > 0.55) { h.state = 'stalk'; h.t = 0; }
    }
    // Bite when close, whatever the state (except dead).
    if (h.state !== 'dead' && d < CONFIG.hound.biteRange && h.biteCd <= 0 && !p.dead) {
      if (hurtPlayer(state, CONFIG.hound.biteDamage)) {
        sfx.bite();
        h.biteCd = CONFIG.hound.biteCooldown;
        h.state = 'stalk';
        h.t = 0;
      }
    }
    h.x = clamp(h.x, 50, state.world.width - 50);
    h.y = clamp(h.y, 50, state.world.height - 50);
  }
  // Walls that took enough damage collapse.
  state.world.structures = state.world.structures.filter((s) => s.hp > 0);
}

export function damageHound(state, h, amount, hx, hy) {
  if (h.state === 'dead') return;
  h.hp -= amount;
  state.dmgNums.push({ x: hx, y: hy - 30, text: `-${amount}`, color: '#ffe9a8', t: 0 });
  if (h.hp <= 0) {
    h.state = 'dead';
    sfx.houndDie();
    state.world.relics.push({ x: h.x, y: h.y, kind: 'collar' });
    for (let i = 0; i < 10; i++) {
      state.particles.push({
        x: h.x, y: h.y, vx: (Math.random() - 0.5) * 160, vy: (Math.random() - 0.5) * 160,
        t: 0, life: 0.5, color: '#ff4a1f', size: 3 + Math.random() * 4,
      });
    }
  }
}

export function livingHounds(state) {
  return state.hounds.filter((h) => h.state !== 'dead');
}
