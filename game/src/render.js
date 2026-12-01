// render.js — everything the eye gets: the island, its nodes, the built camp, Wren,
// both creatures, firelight with flicker and long shadows, ember particles, rain.
// Drawn in world space under a camera transform; the HUD lives in hud.js.

import { ZOOM, VIEW_W, VIEW_H, COLORS } from './config.js';
import { daylight } from './world.js';
import { currentBuilding } from './building.js';

const lightCanvas = document.createElement('canvas');
lightCanvas.width = VIEW_W; lightCanvas.height = VIEW_H;

export function makeCamera() {
  return { x: 0, y: 0 };
}

export function updateCamera(cam, target) {
  cam.x += (target.x - cam.x) * 0.12;
  cam.y += (target.y - cam.y) * 0.12;
}

function lerpColor(a, b, t) {
  const pa = [1, 3, 5].map((i) => parseInt(a.substr(i, 2), 16));
  const pb = [1, 3, 5].map((i) => parseInt(b.substr(i, 2), 16));
  return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * t)).join(',')})`;
}

export function drawWorld(ctx, state) {
  const { world } = state;
  const dl = daylight(world);
  const cam = state.camera;
  ctx.save();
  ctx.translate(VIEW_W / 2, VIEW_H / 2);
  ctx.scale(ZOOM, ZOOM);
  ctx.translate(-cam.x, -cam.y);

  // sea, then the island as a big sand-rimmed grass ellipse
  ctx.fillStyle = lerpColor(COLORS.waterNight, COLORS.water, dl);
  ctx.fillRect(cam.x - VIEW_W / ZOOM, cam.y - VIEW_H / ZOOM, VIEW_W / ZOOM * 2, VIEW_H / ZOOM * 2);
  ctx.fillStyle = COLORS.sand;
  ctx.beginPath(); ctx.ellipse(world.w / 2, world.h / 2, world.w / 2 + 60, world.h / 2 + 60, 0, 0, 6.29); ctx.fill();
  ctx.fillStyle = lerpColor('#274435', COLORS.grassDay, dl);
  ctx.beginPath(); ctx.ellipse(world.w / 2, world.h / 2, world.w / 2 - 30, world.h / 2 - 30, 0, 0, 6.29); ctx.fill();
  // grass patches + a pond, deterministic from the seed positions baked in world gen order
  ctx.fillStyle = 'rgba(0,0,0,0.07)';
  for (let i = 0; i < 26; i += 1) {
    const px = ((i * 379) % (world.w - 300)) + 150;
    const py = ((i * 541) % (world.h - 300)) + 150;
    ctx.beginPath(); ctx.ellipse(px, py, 60 + (i % 5) * 16, 30 + (i % 3) * 12, i, 0, 6.29); ctx.fill();
  }
  ctx.fillStyle = lerpColor(COLORS.waterNight, '#57a7c4', dl);
  ctx.beginPath(); ctx.ellipse(world.w * 0.78, world.h * 0.24, 190, 110, 0.4, 0, 6.29); ctx.fill();

  drawNodes(ctx, state);
  drawStructures(ctx, state);
  if (state.build.open) drawBuildGhost(ctx, state);
  drawLongShadows(ctx, state);
  // creatures and player sorted by y so feet overlap honestly
  const actors = [...state.creatures.filter((c) => !c.dead), state.player].sort((a, b) => a.y - b.y);
  for (const a of actors) {
    if (a === state.player) drawPlayer(ctx, state);
    else if (a.kind === 'hound') drawHound(ctx, state, a);
    else drawBoar(ctx, state, a);
  }
  for (const c of state.creatures) if (c.dead) drawDowned(ctx, c);
  drawEffectsWorld(ctx, state);
  ctx.restore();

  drawLighting(ctx, state, dl);
  if (state.weather.mode === 'rain') drawRain(ctx, state);
  if (state.player.hurtTime > 0) {
    ctx.fillStyle = `rgba(200,30,20,${state.player.hurtTime * 0.35})`;
    ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  }
}

function drawNodes(ctx, state) {
  for (const n of state.world.nodes) {
    const sway = Math.sin(state.time * 1.4 + n.sway) * 2;
    if (n.kind === 'pine') {
      ctx.fillStyle = '#6b4a26';
      ctx.fillRect(n.x - 5, n.y - 8, 10, 18);
      if (n.hits <= 0) continue;
      ctx.fillStyle = COLORS.pineDark;
      ctx.beginPath(); ctx.moveTo(n.x - 30, n.y - 6); ctx.lineTo(n.x + sway, n.y - 78); ctx.lineTo(n.x + 30, n.y - 6); ctx.closePath(); ctx.fill();
      ctx.fillStyle = COLORS.pine;
      ctx.beginPath(); ctx.moveTo(n.x - 23, n.y - 34); ctx.lineTo(n.x + sway, n.y - 96); ctx.lineTo(n.x + 23, n.y - 34); ctx.closePath(); ctx.fill();
    } else if (n.kind === 'berry') {
      ctx.fillStyle = COLORS.berryBush;
      ctx.beginPath(); ctx.ellipse(n.x, n.y - 10, 30, 20, 0, 0, 6.29); ctx.fill();
      if (n.hits > 0) {
        ctx.fillStyle = COLORS.berry;
        for (let i = 0; i < 7; i += 1) {
          ctx.beginPath(); ctx.arc(n.x - 18 + (i * 37) % 36, n.y - 20 + (i * 23) % 18, 4.4, 0, 6.29); ctx.fill();
        }
      }
    } else if (n.kind === 'rock') {
      ctx.fillStyle = n.hits < n.maxHits ? '#767c85' : COLORS.rock;
      ctx.beginPath(); ctx.ellipse(n.x, n.y - 8, 28, 18, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.25)';
      ctx.beginPath(); ctx.ellipse(n.x - 8, n.y - 16, 10, 6, -0.4, 0, 6.29); ctx.fill();
    } else {
      ctx.strokeStyle = COLORS.reed; ctx.lineWidth = 4; ctx.lineCap = 'round';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath(); ctx.moveTo(n.x + i * 8, n.y + 6);
        ctx.quadraticCurveTo(n.x + i * 8 + sway, n.y - 22, n.x + i * 10 + sway * 1.6, n.y - 40 - Math.abs(i) * -3); ctx.stroke();
      }
    }
  }
}

function drawStructures(ctx, state) {
  for (const s of state.world.structures) {
    if (s.kind === 'campfire') {
      ctx.fillStyle = '#7a7f87';
      for (let i = 0; i < 6; i += 1) { const a = (i / 6) * 6.28; ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * 24, s.y + Math.sin(a) * 13, 6, 0, 6.29); ctx.fill(); }
      ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x - 16, s.y + 6); ctx.lineTo(s.x + 16, s.y - 4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(s.x - 16, s.y - 4); ctx.lineTo(s.x + 16, s.y + 6); ctx.stroke();
      const fl = 1 + Math.sin(state.time * 11 + s.flicker) * 0.16 + Math.sin(state.time * 23 + s.flicker * 2) * 0.08;
      ctx.fillStyle = COLORS.fireEdge;
      ctx.beginPath(); ctx.ellipse(s.x, s.y - 10 * fl, 11, 19 * fl, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = COLORS.fireCore;
      ctx.beginPath(); ctx.ellipse(s.x, s.y - 6 * fl, 6, 11 * fl, 0, 0, 6.29); ctx.fill();
    } else if (s.kind === 'wall') {
      ctx.fillStyle = '#7d5a30';
      ctx.fillRect(s.x - 34, s.y - 20, 68, 13);
      ctx.fillStyle = '#966e3a';
      ctx.fillRect(s.x - 34, s.y - 8, 68, 13);
      ctx.fillStyle = '#5f4423';
      ctx.fillRect(s.x - 36, s.y - 26, 7, 34); ctx.fillRect(s.x + 29, s.y - 26, 7, 34);
    } else if (s.kind === 'spikes') {
      ctx.fillStyle = '#3a2f22';
      ctx.beginPath(); ctx.ellipse(s.x, s.y, 34, 17, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = '#c9ccd4';
      for (let i = -2; i <= 2; i += 1) {
        ctx.beginPath(); ctx.moveTo(s.x + i * 13 - 6, s.y + 4); ctx.lineTo(s.x + i * 13, s.y - 20); ctx.lineTo(s.x + i * 13 + 6, s.y + 4); ctx.closePath(); ctx.fill();
      }
    } else if (s.kind === 'torchpost') {
      ctx.strokeStyle = '#6b4a26'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s.x, s.y + 8); ctx.lineTo(s.x, s.y - 34); ctx.stroke();
      const fl = 1 + Math.sin(state.time * 12 + s.flicker) * 0.2;
      ctx.fillStyle = COLORS.fireEdge;
      ctx.beginPath(); ctx.ellipse(s.x, s.y - 44 * fl, 7, 13 * fl, 0, 0, 6.29); ctx.fill();
      ctx.fillStyle = COLORS.fireCore;
      ctx.beginPath(); ctx.ellipse(s.x, s.y - 41 * fl, 3.6, 7 * fl, 0, 0, 6.29); ctx.fill();
    } else if (s.kind === 'sign') {
      ctx.fillStyle = '#6b4a26'; ctx.fillRect(s.x - 4, s.y - 34, 8, 38);
      ctx.fillStyle = '#8a6238'; ctx.fillRect(s.x - 52, s.y - 62, 104, 32);
      ctx.fillStyle = '#f5e6bd'; ctx.font = 'bold 17px Georgia, serif'; ctx.textAlign = 'center';
      ctx.fillText('EMBERWAKE', s.x, s.y - 40);
    }
  }
}

function drawBuildGhost(ctx, state) {
  // the not-yet-built structure, translucent at the mouse, so a still frame can
  // show the act of building and not just its results
  const b = currentBuilding(state.build);
  const x = state.build.ghostX;
  const y = state.build.ghostY;
  ctx.save();
  ctx.globalAlpha = 0.55;
  if (b.id === 'wall') {
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(x - 34, y - 20, 68, 13);
    ctx.fillRect(x - 34, y - 8, 68, 13);
  } else if (b.id === 'campfire') {
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.ellipse(x, y, 24, 14, 0, 0, 6.29); ctx.fill();
  } else if (b.id === 'spikes') {
    ctx.fillStyle = '#e8ecf4';
    for (let i = -2; i <= 2; i += 1) {
      ctx.beginPath(); ctx.moveTo(x + i * 13 - 6, y + 4); ctx.lineTo(x + i * 13, y - 20); ctx.lineTo(x + i * 13 + 6, y + 4); ctx.closePath(); ctx.fill();
    }
  } else {
    ctx.fillStyle = '#c9a86a';
    ctx.fillRect(x - 3, y - 34, 6, 42);
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = state.build.ghostValid ? '#ffd23e' : '#ff5a3c';
  ctx.lineWidth = 2.5;
  ctx.setLineDash([7, 5]);
  ctx.beginPath(); ctx.ellipse(x, y - 4, 42, 26, 0, 0, 6.29); ctx.stroke();
  ctx.setLineDash([]);
  ctx.font = 'bold 15px sans-serif'; ctx.textAlign = 'center';
  ctx.lineWidth = 4; ctx.strokeStyle = 'rgba(20,16,8,0.85)';
  const label = state.build.ghostValid ? 'CLICK TO PLACE' : 'TOO FAR / TOO COSTLY';
  ctx.strokeText(label, x, y - 40);
  ctx.fillStyle = state.build.ghostValid ? '#ffd23e' : '#ff8a70';
  ctx.fillText(label, x, y - 40);
  ctx.restore();
}

function drawLongShadows(ctx, state) {
  // every fire throws the actors' shadows away from itself — long at night
  const dl = daylight(state.world);
  if (dl > 0.75) return;
  const fires = state.world.structures.filter((s) => s.kind === 'campfire' || s.kind === 'torchpost');
  ctx.fillStyle = `rgba(6,8,20,${0.34 * (1 - dl)})`;
  const casters = [...state.creatures.filter((c) => !c.dead), state.player];
  for (const f of fires) {
    for (const a of casters) {
      const dx = a.x - f.x; const dy = a.y - f.y;
      const d = Math.hypot(dx, dy);
      if (d > 300 || d < 12) continue;
      const len = 46 + (1 - d / 300) * 60;
      ctx.beginPath();
      ctx.ellipse(a.x + (dx / d) * len * 0.55, a.y + (dy / d) * len * 0.3 + 8, len * 0.55, 10, Math.atan2(dy, dx) * 0.3, 0, 6.29);
      ctx.fill();
    }
  }
}

export function drawPlayer(ctx, state) {
  const p = state.player;
  const bob = p.anim === 'walk' ? Math.sin(p.animTime * 11) * 3 : Math.sin(p.animTime * 2.2) * 1.2;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(p.x, p.y + 8, 20, 7, 0, 0, 6.29); ctx.fill();
  // legs
  ctx.fillStyle = '#4a3a28';
  const legSwing = p.anim === 'walk' ? Math.sin(p.animTime * 11) * 8 : 0;
  ctx.fillRect(p.x - 11, p.y - 16 + Math.max(0, legSwing), 8, 18);
  ctx.fillRect(p.x + 3, p.y - 16 + Math.max(0, -legSwing), 8, 18);
  // mustard cape — the big readable silhouette
  ctx.fillStyle = COLORS.cape;
  ctx.beginPath();
  ctx.moveTo(p.x - 19, p.y - 44 + bob);
  ctx.quadraticCurveTo(p.x - 23, p.y - 6, p.x - 13, p.y - 2);
  ctx.lineTo(p.x + 13, p.y - 2);
  ctx.quadraticCurveTo(p.x + 23, p.y - 6, p.x + 19, p.y - 44 + bob);
  ctx.quadraticCurveTo(p.x, p.y - 54 + bob, p.x - 19, p.y - 44 + bob);
  ctx.fill();
  // head + hair + teal scarf
  ctx.fillStyle = '#f0c08a';
  ctx.beginPath(); ctx.arc(p.x, p.y - 56 + bob, 12.5, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#5a3a22';
  ctx.beginPath(); ctx.arc(p.x, p.y - 61 + bob, 12.5, 3.4, 6.0); ctx.fill();
  ctx.fillStyle = COLORS.scarf;
  ctx.fillRect(p.x - 12, p.y - 47 + bob, 24, 7);
  ctx.fillRect(p.x + p.facing * 8, p.y - 47 + bob, 6, 14);
  // arms + axe
  const raising = p.anim === 'gather' || p.swingTime > 0;
  const ax = p.x + p.facing * 18;
  const ay = p.y - 34 + bob + (raising ? -8 : 2);
  ctx.strokeStyle = '#f0c08a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(p.x + p.facing * 8, p.y - 40 + bob); ctx.lineTo(ax, ay); ctx.stroke();
  ctx.save();
  ctx.translate(ax, ay);
  ctx.rotate(p.facing * (raising ? -0.7 : 0.5));
  ctx.strokeStyle = '#7d5a30'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(p.facing * 20, -8); ctx.stroke();
  ctx.fillStyle = '#d7dde6';
  ctx.beginPath(); ctx.moveTo(p.facing * 20, -16); ctx.lineTo(p.facing * 31, -8); ctx.lineTo(p.facing * 20, -1); ctx.closePath(); ctx.fill();
  ctx.restore();
  // the swing arc: a bright wedge that a still frame can still read
  if (p.swingTime > 0) {
    const t = 1 - p.swingTime / 0.28;
    ctx.strokeStyle = `rgba(255,240,190,${0.85 * (1 - t * 0.5)})`;
    ctx.lineWidth = 9;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 30, 62, p.aimAngle - 1.05 + t * 0.7, p.aimAngle + 0.35 + t * 0.7);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(p.x, p.y - 30, 70, p.aimAngle - 0.9 + t * 0.7, p.aimAngle + 0.3 + t * 0.7);
    ctx.stroke();
  }
  if (p.eatTime > 0) {
    ctx.fillStyle = '#c93b57';
    ctx.beginPath(); ctx.arc(p.x + p.facing * 13, p.y - 46 + bob, 6, 0, 6.29); ctx.fill();
  }
}

function drawHound(ctx, state, h) {
  const crouch = h.state === 'crouch' ? 6 : 0;
  const lungeStretch = h.state === 'lunge' ? 10 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(h.x, h.y + 8, 30, 8, 0, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.translate(h.x, h.y);
  ctx.scale(h.facing, 1);
  ctx.fillStyle = h.flash > 0 ? '#e8ecf4' : COLORS.houndBody;
  ctx.beginPath(); ctx.ellipse(0, -18 + crouch, 34 + lungeStretch, 15, 0, 0, 6.29); ctx.fill(); // body
  ctx.beginPath(); ctx.arc(32 + lungeStretch, -28 + crouch, 13, 0, 6.29); ctx.fill(); // head
  ctx.beginPath(); ctx.moveTo(24, -38 + crouch); ctx.lineTo(29, -50 + crouch); ctx.lineTo(34, -38 + crouch); ctx.closePath(); ctx.fill(); // ear
  ctx.beginPath(); ctx.moveTo(38, -36 + crouch); ctx.lineTo(44, -47 + crouch); ctx.lineTo(47, -34 + crouch); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = h.flash > 0 ? '#e8ecf4' : COLORS.houndBody; ctx.lineWidth = 6; ctx.lineCap = 'round';
  const wag = Math.sin(h.animTime * 6) * 4;
  ctx.beginPath(); ctx.moveTo(-32, -24 + crouch); ctx.quadraticCurveTo(-46, -30 + wag, -50, -18 + wag); ctx.stroke(); // tail
  ctx.lineWidth = 5;
  for (const lx of [-20, -6, 14, 26]) { ctx.beginPath(); ctx.moveTo(lx, -8); ctx.lineTo(lx + (h.state === 'lunge' ? 6 : 0), 6); ctx.stroke(); }
  ctx.restore();
  // ember eyes glow through the dark — the threat reads before the body does
  ctx.save();
  ctx.shadowColor = COLORS.houndEye; ctx.shadowBlur = 12;
  ctx.fillStyle = COLORS.houndEye;
  const ex = h.x + h.facing * 38;
  ctx.beginPath(); ctx.arc(ex, h.y - 30 + crouch, 3.6, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(ex - h.facing * 8, h.y - 29 + crouch, 2.8, 0, 6.29); ctx.fill();
  ctx.restore();
  if (h.state === 'crouch') {
    ctx.fillStyle = '#ff5a3c'; ctx.font = 'bold 26px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!', h.x, h.y - 58);
  }
  if (h.health < 30) healthPip(ctx, h.x, h.y - 56, h.health / 30);
}

function drawBoar(ctx, state, b) {
  const pawing = b.state === 'telegraph';
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(b.x, b.y + 9, 34, 9, 0, 0, 6.29); ctx.fill();
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(b.facing, 1);
  ctx.fillStyle = b.flash > 0 ? '#f2d8cc' : COLORS.boarBody;
  ctx.beginPath(); ctx.ellipse(0, -20, 38, 19, 0, 0, 6.29); ctx.fill(); // bulky rust body
  ctx.fillStyle = b.flash > 0 ? '#e8c8ba' : '#6e2413';
  ctx.beginPath(); ctx.ellipse(-4, -34, 26, 9, -0.15, 0, 6.29); ctx.fill(); // dark mane ridge
  ctx.fillStyle = b.flash > 0 ? '#f2d8cc' : COLORS.boarBody;
  ctx.beginPath(); ctx.arc(36, -22 + (pawing ? 5 : 0), 14, 0, 6.29); ctx.fill(); // head, down when telegraphing
  ctx.fillStyle = '#7c2d18';
  ctx.beginPath(); ctx.ellipse(48, -18 + (pawing ? 5 : 0), 7, 6, 0, 0, 6.29); ctx.fill(); // snout
  ctx.strokeStyle = COLORS.boarTusk; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(42, -14 + (pawing ? 5 : 0)); ctx.quadraticCurveTo(50, -8, 54, -14); ctx.stroke(); // tusk
  ctx.beginPath(); ctx.moveTo(34, -13 + (pawing ? 5 : 0)); ctx.quadraticCurveTo(40, -6, 45, -11); ctx.stroke();
  ctx.strokeStyle = b.flash > 0 ? '#f2d8cc' : '#7c2d18'; ctx.lineWidth = 6;
  for (const lx of [-24, -10, 12, 24]) { ctx.beginPath(); ctx.moveTo(lx, -6); ctx.lineTo(lx, 7); ctx.stroke(); }
  ctx.restore();
  ctx.fillStyle = '#ffd9c9';
  ctx.beginPath(); ctx.arc(b.x + b.facing * 40, b.y - 26 + (pawing ? 5 : 0), 3, 0, 6.29); ctx.fill(); // eye
  if (pawing) {
    ctx.fillStyle = '#ffcf3f'; ctx.font = 'bold 28px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('!', b.x, b.y - 62);
    ctx.fillStyle = 'rgba(216,185,136,0.8)';
    for (let i = 0; i < 3; i += 1) { ctx.beginPath(); ctx.arc(b.x + b.facing * 30 - i * 9, b.y + 6, 4 + i * 2, 0, 6.29); ctx.fill(); }
  }
  if (b.state === 'charge') {
    ctx.strokeStyle = 'rgba(255,255,255,0.55)'; ctx.lineWidth = 3;
    for (let i = 1; i <= 3; i += 1) {
      ctx.beginPath(); ctx.moveTo(b.x - b.facing * (44 + i * 14), b.y - 26 + i * 7); ctx.lineTo(b.x - b.facing * (58 + i * 14), b.y - 26 + i * 7); ctx.stroke();
    }
  }
  if (b.health < 44) healthPip(ctx, b.x, b.y - 60, b.health / 44);
}

function healthPip(ctx, x, y, frac) {
  ctx.fillStyle = 'rgba(0,0,0,0.55)'; ctx.fillRect(x - 22, y, 44, 6);
  ctx.fillStyle = '#e5483c'; ctx.fillRect(x - 21, y + 1, 42 * Math.max(0, frac), 4);
}

function drawDowned(ctx, c) {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.rotate(0.5);
  ctx.fillStyle = c.kind === 'boar' ? '#7c4630' : '#39415a';
  ctx.beginPath(); ctx.ellipse(0, 0, 32, 12, 0, 0, 6.29); ctx.fill();
  ctx.restore();
  if (c.kind === 'hound') {
    ctx.fillStyle = COLORS.houndEye;
    ctx.beginPath(); ctx.arc(c.x + 12, c.y - 2, 4, 0, 6.29); ctx.fill(); // the ember collar it leaves behind
  }
}

function drawEffectsWorld(ctx, state) {
  const fx = state.fx;
  for (const r of fx.ripples) {
    ctx.strokeStyle = `rgba(220,240,255,${0.5 * (r.life / r.maxLife)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.45, 0, 0, 6.29); ctx.stroke();
  }
  for (const p of fx.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.maxLife);
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.size, 0, 6.29); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const l of fx.labels) {
    ctx.globalAlpha = Math.min(1, l.life / (l.maxLife * 0.5));
    ctx.font = 'bold 21px sans-serif';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(20,16,8,0.85)';
    ctx.strokeText(l.text, l.x, l.y);
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, l.x, l.y);
  }
  ctx.globalAlpha = 1;
}

function drawLighting(ctx, state, dl) {
  const dark = (1 - dl) * 0.82;
  if (dark < 0.03 && state.weather.mode !== 'rain') return;
  const lctx = lightCanvas.getContext('2d');
  lctx.clearRect(0, 0, VIEW_W, VIEW_H);
  lctx.globalCompositeOperation = 'source-over';
  lctx.fillStyle = state.weather.mode === 'rain' && dl > 0.4
    ? `rgba(52,66,84,${0.34 + dark * 0.5})`
    : `rgba(9,13,40,${dark})`;
  lctx.fillRect(0, 0, VIEW_W, VIEW_H);
  // punch warm holes where fire burns
  lctx.globalCompositeOperation = 'destination-out';
  const cam = state.camera;
  const hole = (wx, wy, r, strength) => {
    const sx = (wx - cam.x) * ZOOM + VIEW_W / 2;
    const sy = (wy - cam.y) * ZOOM + VIEW_H / 2;
    const g = lctx.createRadialGradient(sx, sy, 8, sx, sy, r * ZOOM);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath(); lctx.arc(sx, sy, r * ZOOM, 0, 6.29); lctx.fill();
  };
  for (const s of state.world.structures) {
    if (s.kind === 'campfire') hole(s.x, s.y, 195 + Math.sin(state.time * 11 + s.flicker) * 13, 0.96);
    if (s.kind === 'torchpost') hole(s.x, s.y, 112 + Math.sin(state.time * 12 + s.flicker) * 8, 0.9);
  }
  if (state.player.hasTorch) hole(state.player.x, state.player.y, 132, 0.92);
  hole(state.player.x, state.player.y, 66, 0.5); // Wren is never fully lost
  ctx.drawImage(lightCanvas, 0, 0);
  // warm tint inside the firelight, over the punched holes
  ctx.save();
  ctx.globalCompositeOperation = 'overlay';
  for (const s of state.world.structures) {
    if (s.kind !== 'campfire') continue;
    const sx = (s.x - cam.x) * ZOOM + VIEW_W / 2;
    const sy = (s.y - cam.y) * ZOOM + VIEW_H / 2;
    const g = ctx.createRadialGradient(sx, sy, 6, sx, sy, 185 * ZOOM);
    g.addColorStop(0, 'rgba(255,150,50,0.5)');
    g.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, 185 * ZOOM, 0, 6.29); ctx.fill();
  }
  ctx.restore();
}

function drawRain(ctx, state) {
  ctx.strokeStyle = 'rgba(205,228,248,0.5)';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (const s of state.weather.streaks) {
    ctx.moveTo(s.x, s.y);
    ctx.lineTo(s.x + s.len * state.weather.wind, s.y + s.len);
  }
  ctx.stroke();
}
