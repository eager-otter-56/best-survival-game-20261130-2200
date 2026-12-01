// combat.js — the axe: one swing, a bright arc, sparks where it lands and a damage
// number that floats away. Hits read instantly or they do not read at all.

import { damageCreature } from './creatures.js';
import { burst } from './effects.js';

export const SWING_SECONDS = 0.28;
export const SWING_RANGE = 86;
export const SWING_DAMAGE = 12;

export function startSwing(state) {
  const p = state.player;
  if (p.swingTime > 0 || p.dead) return false;
  p.swingTime = SWING_SECONDS;
  p.facing = Math.cos(p.aimAngle) >= 0 ? 1 : -1;
  state.audio.swing();
  // resolve the hit at the arc's peak feel: everything inside range and the aim cone
  let hitAny = false;
  for (const c of state.creatures) {
    if (c.dead) continue;
    const dx = c.x - p.x;
    const dy = c.y - p.y;
    const dist = Math.hypot(dx, dy);
    if (dist > SWING_RANGE + 18) continue;
    let diff = Math.atan2(dy, dx) - p.aimAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    if (Math.abs(diff) < 1.15) {
      damageCreature(state, c, SWING_DAMAGE, Math.sign(dx) || 1);
      hitAny = true;
    }
  }
  // the arc itself throws sparks even on a miss, so the swing is visible in a still
  const tipX = p.x + Math.cos(p.aimAngle) * SWING_RANGE * 0.8;
  const tipY = p.y + Math.sin(p.aimAngle) * SWING_RANGE * 0.8;
  burst(state.fx, tipX, tipY, { count: hitAny ? 14 : 7, color: '#ffe9a8', speed: 210, size: 3, life: 0.32 });
  return true;
}
