// combat.js — axe swings, hit resolution, knockback, damage numbers.
// One job: the one weapon Wren carries and what it does to hounds.
import { CONFIG, dist, angleTo } from './config.js';
import { damageHound, livingHounds } from './creatures.js';
import { sfx } from './audio.js';

export function swingAxe(state) {
  const p = state.player;
  if (p.swingCd > 0 || p.dead) return false;
  p.swingCd = CONFIG.player.axeCooldown;
  p.swingT = 0.28;
  p.swingAnim = 'chop';
  p.animT = 0;
  sfx.swing();
  const range = CONFIG.player.axeRange;
  const halfArc = CONFIG.player.axeArc / 2;
  let hitAny = false;
  for (const h of livingHounds(state)) {
    const d = dist(p.x, p.y, h.x, h.y);
    if (d > range + 30) continue;
    let da = angleTo(p.x, p.y, h.x, h.y) - p.aim;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    if (Math.abs(da) > halfArc) continue;
    // Hit: damage, knockback away from Wren, interrupt the lunge.
    const ka = angleTo(p.x, p.y, h.x, h.y);
    h.x += Math.cos(ka) * 46;
    h.y += Math.sin(ka) * 46;
    h.state = 'stalk';
    h.t = 0;
    damageHound(state, h, CONFIG.player.axeDamage, h.x, h.y);
    hitAny = true;
  }
  if (hitAny) {
    sfx.hit();
    state.shake = Math.max(state.shake, 3);
  }
  return true;
}

export function swingArc(state) {
  // Returns the current swing arc for the renderer, or null.
  const p = state.player;
  if (p.swingT <= 0) return null;
  const progress = 1 - p.swingT / 0.28;
  return { angle: p.aim - 1.1 + progress * 2.2, alpha: 1 - progress * 0.6 };
}
