// combat.js — the axe swing. One clear job: swing, arc, hit, knockback,
// and the floating damage numbers that make a hit read instantly.
import { CONFIG } from './config.js';
import { damageHound } from './creatures.js';
import { addLabel } from './gathering.js';

export function createCombat() {
  return { cooldown: 0, swingT: 0, swingAngle: 0, hits: 0 };
}

export function updateCombat(G, dt) {
  const c = G.combat, p = G.player, input = G.input;
  if (c.cooldown > 0) c.cooldown -= dt;
  if (c.swingT > 0) c.swingT -= dt;
  if (G.state !== 'play' || p.dead) return;
  const wantSwing = input.clicked || input.pressed('Space');
  // A click in build mode places structures, never swings.
  if (wantSwing && !G.buildMode && c.cooldown <= 0) {
    c.cooldown = CONFIG.axeCooldown;
    c.swingT = 0.28;
    p.swingTimer = 0.28;
    const ang = Math.atan2(input.mouseWorldY - p.y, input.mouseWorldX - p.x);
    c.swingAngle = ang;
    G.audio.swing();
    // Hit every hound inside the arc.
    let hitAny = false;
    for (const h of G.hounds) {
      if (h.dead) continue;
      const d = Math.hypot(h.x - p.x, h.y - p.y);
      if (d > CONFIG.axeRange + 30) continue;
      const ha = Math.atan2(h.y - p.y, h.x - p.x);
      let diff = Math.abs(ha - ang);
      if (diff > Math.PI) diff = Math.PI * 2 - diff;
      if (diff < CONFIG.axeArc) {
        damageHound(h, CONFIG.axeDamage, p);
        addLabel(G.labels, h.x, h.y - 64, '-1', '#ff6b5e');
        hitAny = true;
        c.hits++;
        if (h.dead) addLabel(G.labels, h.x, h.y - 96, 'HOUND DOWN', '#ffd76a');
      }
    }
    if (hitAny) G.audio.hit();
  }
}
