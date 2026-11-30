// render.js — world, character and creature drawing, lighting and weather.
// One job: everything the player sees, in canvas paint order.
import { CONFIG, phaseAt, clamp, dist } from './config.js';
import { swingArc } from './combat.js';

let lightCanvas = null;

function getLightCanvas() {
  if (!lightCanvas) {
    lightCanvas = document.createElement('canvas');
    lightCanvas.width = CONFIG.canvasWidth;
    lightCanvas.height = CONFIG.canvasHeight;
  }
  return lightCanvas;
}

export function drawGame(ctx, state) {
  const cam = state.camera;
  const W = CONFIG.canvasWidth, H = CONFIG.canvasHeight;
  ctx.save();
  ctx.clearRect(0, 0, W, H);
  ctx.translate(-Math.round(cam.x), -Math.round(cam.y));
  drawGround(ctx, state);
  drawNodes(ctx, state);
  drawRelics(ctx, state);
  drawStructures(ctx, state);
  drawHounds(ctx, state);
  drawPlayer(ctx, state);
  drawParticles(ctx, state);
  drawLabels(ctx, state);
  drawWeather(ctx, state);
  ctx.restore();
  drawLighting(ctx, state);
  drawRain(ctx, state);
}

function drawGround(ctx, state) {
  const w = state.world;
  const C = CONFIG.colours;
  // Sand shore, then the grass island.
  ctx.fillStyle = C.sand;
  ctx.fillRect(0, 0, w.width, w.height);
  ctx.fillStyle = C.grass;
  roundRect(ctx, 110, 110, w.width - 220, w.height - 220, 180);
  ctx.fill();
  // Grass texture dots.
  for (const d of w.groundDots) {
    ctx.fillStyle = d.shade < 0.5 ? 'rgba(0,0,0,0.08)' : 'rgba(255,255,255,0.06)';
    ctx.beginPath();
    ctx.arc(d.x, d.y, d.r, 0, Math.PI * 2);
    ctx.fill();
  }
  // Pond.
  ctx.fillStyle = C.waterDeep;
  ctx.beginPath(); ctx.ellipse(w.pond.x, w.pond.y, w.pond.rx + 8, w.pond.ry + 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.water;
  ctx.beginPath(); ctx.ellipse(w.pond.x, w.pond.y, w.pond.rx, w.pond.ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.ellipse(w.pond.x - 40, w.pond.y - 30, 70, 22, -0.3, 0, Math.PI * 2); ctx.fill();
  // Dirt clearing around the camp (near world centre).
  ctx.fillStyle = 'rgba(160,120,70,0.20)';
  ctx.beginPath(); ctx.ellipse(1300, 950, 230, 160, 0, 0, Math.PI * 2); ctx.fill();
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawNodes(ctx, state) {
  for (const n of state.world.nodes) {
    if (n.hp <= 0) { drawDepletedNode(ctx, n); continue; }
    const sway = Math.sin(state.animClock * 1.2 + n.sway) * 0.03;
    ctx.save();
    ctx.translate(n.x, n.y);
    ctx.rotate(sway);
    if (n.type === 'pine') drawPine(ctx, n);
    else if (n.type === 'berry') drawBerryBush(ctx, n);
    else if (n.type === 'rock') drawRock(ctx, n);
    else drawReeds(ctx, n);
    ctx.restore();
    // Health pips over a partly-harvested node.
    if (n.hp < n.maxHp) {
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(n.x - 18, n.y - 96, 36, 6);
      ctx.fillStyle = '#ffd94a';
      ctx.fillRect(n.x - 17, n.y - 95, 34 * (n.hp / n.maxHp), 4);
    }
  }
}

function drawPine(ctx, n) {
  const C = CONFIG.colours;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(0, 4, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.trunk;
  ctx.fillRect(-6, -14, 12, 20);
  ctx.fillStyle = C.pineDark;
  ctx.beginPath(); ctx.moveTo(0, -96); ctx.lineTo(-34, -42); ctx.lineTo(34, -42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.pine;
  ctx.beginPath(); ctx.moveTo(0, -108); ctx.lineTo(-28, -58); ctx.lineTo(28, -58); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#3a7040';
  ctx.beginPath(); ctx.moveTo(0, -118); ctx.lineTo(-20, -78); ctx.lineTo(20, -78); ctx.closePath(); ctx.fill();
}

function drawBerryBush(ctx, n) {
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(0, 4, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = CONFIG.colours.berryBush;
  ctx.beginPath(); ctx.arc(-14, -14, 18, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -18, 20, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -30, 18, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#e84a5f';
  for (const [bx, by] of [[-16, -12], [10, -14], [2, -30], [-4, -20], [18, -26]]) {
    ctx.beginPath(); ctx.arc(bx, by, 4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawRock(ctx, n) {
  const C = CONFIG.colours;
  ctx.fillStyle = 'rgba(0,0,0,0.2)';
  ctx.beginPath(); ctx.ellipse(0, 4, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.rockDark;
  ctx.beginPath(); ctx.moveTo(-26, 4); ctx.lineTo(-18, -34); ctx.lineTo(4, -44); ctx.lineTo(26, -12); ctx.lineTo(20, 4); ctx.closePath(); ctx.fill();
  ctx.fillStyle = C.rock;
  ctx.beginPath(); ctx.moveTo(-20, 2); ctx.lineTo(-14, -30); ctx.lineTo(4, -38); ctx.lineTo(18, -12); ctx.lineTo(14, 2); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.25)';
  ctx.beginPath(); ctx.moveTo(-14, -30); ctx.lineTo(4, -38); ctx.lineTo(0, -18); ctx.closePath(); ctx.fill();
}

function drawReeds(ctx, n) {
  ctx.strokeStyle = '#7fae4e';
  ctx.lineWidth = 3;
  for (let i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.moveTo(i * 9, 2);
    ctx.quadraticCurveTo(i * 9 + 4, -22, i * 9 + (i % 2 ? -4 : 6), -40 - Math.abs(i) * 3);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.ellipse(0, -44, 4, 9, 0, 0, Math.PI * 2); ctx.fill();
}

function drawDepletedNode(ctx, n) {
  const C = CONFIG.colours;
  ctx.fillStyle = 'rgba(0,0,0,0.18)';
  ctx.beginPath(); ctx.ellipse(n.x, n.y + 4, 22, 7, 0, 0, Math.PI * 2); ctx.fill();
  if (n.type === 'pine') {
    ctx.fillStyle = C.trunk;
    ctx.beginPath(); ctx.ellipse(n.x, n.y - 4, 16, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#a87c4a';
    ctx.beginPath(); ctx.ellipse(n.x, n.y - 6, 12, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Felled logs beside the stump.
    ctx.fillStyle = '#8a6a3b';
    ctx.fillRect(n.x + 22, n.y - 4, 34, 9);
    ctx.fillStyle = '#a87c4a';
    ctx.beginPath(); ctx.arc(n.x + 56, n.y, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (n.type === 'berry') {
    ctx.strokeStyle = '#5d4a2b';
    ctx.lineWidth = 3;
    for (const [dx, dy] of [[-12, -18], [0, -24], [12, -16]]) {
      ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.x + dx, n.y + dy); ctx.stroke();
    }
  } else if (n.type === 'rock') {
    ctx.fillStyle = C.rockDark;
    ctx.beginPath(); ctx.moveTo(n.x - 18, n.y + 2); ctx.lineTo(n.x - 8, n.y - 12); ctx.lineTo(n.x + 8, n.y - 8); ctx.lineTo(n.x + 18, n.y + 2); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#3a3a40';
    ctx.beginPath(); ctx.moveTo(n.x - 8, n.y - 10); ctx.lineTo(n.x + 2, n.y); ctx.stroke();
  } else {
    ctx.strokeStyle = '#7fae4e';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(n.x + i * 9, n.y + 2); ctx.lineTo(n.x + i * 9, n.y - 12); ctx.stroke();
    }
  }
}

function drawRelics(ctx, state) {
  for (const r of state.world.relics) {
    if (r.kind === 'collar') {
      ctx.strokeStyle = '#7a3a1a';
      ctx.lineWidth = 5;
      ctx.beginPath(); ctx.ellipse(r.x, r.y, 14, 8, 0.3, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = CONFIG.colours.emberEye;
      ctx.beginPath(); ctx.arc(r.x + 12, r.y - 2, 3, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function drawStructures(ctx, state) {
  for (const s of state.world.structures) {
    ctx.save();
    ctx.translate(s.x, s.y);
    if (s.kind === 'campfire') drawCampfire(ctx, s, state);
    else if (s.kind === 'wall') drawWall(ctx, s);
    else if (s.kind === 'spikes') drawSpikes(ctx, s);
    else if (s.kind === 'torch') drawTorch(ctx, s, state);
    else if (s.kind === 'sign') drawSign(ctx, s);
    ctx.restore();
  }
  // Ghost preview while building.
  if (state.buildMode && state.ghost) {
    const g = state.ghost;
    ctx.save();
    ctx.globalAlpha = 0.55;
    ctx.translate(g.x, g.y);
    const recipe = CONFIG.recipes[state.buildSel];
    if (recipe.id === 'wall') drawWall(ctx, { hp: 120 });
    else if (recipe.id === 'spikes') drawSpikes(ctx, { hp: 100 });
    else if (recipe.id === 'torch') drawTorch(ctx, { hp: 100 }, state);
    else drawCampfire(ctx, { lit: true, t: 0, hp: 100 }, state);
    ctx.restore();
    ctx.strokeStyle = g.valid ? '#8aff8a' : '#ff6a5a';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(g.x, g.y, 46, 0, Math.PI * 2); ctx.stroke();
  }
}

function drawCampfire(ctx, s, state) {
  const C = CONFIG.colours;
  const flick = s.lit ? Math.sin(state.animClock * 9 + s.t) * 3 : 0;
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.beginPath(); ctx.ellipse(0, 8, 34, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = C.rock;
  for (let i = 0; i < 7; i++) {
    const a = (i / 7) * Math.PI * 2;
    ctx.beginPath(); ctx.arc(Math.cos(a) * 26, Math.sin(a) * 10, 7, 0, Math.PI * 2); ctx.fill();
  }
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 6;
  ctx.beginPath(); ctx.moveTo(-18, 4); ctx.lineTo(18, -4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-18, -4); ctx.lineTo(18, 4); ctx.stroke();
  if (s.lit) {
    ctx.fillStyle = C.fire;
    ctx.beginPath();
    ctx.moveTo(0, -34 - flick);
    ctx.quadraticCurveTo(14, -14, 8, 2);
    ctx.quadraticCurveTo(0, -6, -8, 2);
    ctx.quadraticCurveTo(-14, -14, 0, -34 - flick);
    ctx.fill();
    ctx.fillStyle = C.fireCore;
    ctx.beginPath();
    ctx.moveTo(0, -22 - flick);
    ctx.quadraticCurveTo(8, -8, 4, 2);
    ctx.quadraticCurveTo(0, -3, -4, 2);
    ctx.quadraticCurveTo(-8, -8, 0, -22 - flick);
    ctx.fill();
  }
}

function drawWall(ctx, s) {
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  ctx.fillRect(-34, 2, 68, 8);
  ctx.fillStyle = '#8a6a3b';
  ctx.fillRect(-34, -16, 68, 12);
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(-34, -4, 68, 10);
  ctx.fillStyle = '#a87c4a';
  ctx.beginPath(); ctx.arc(-34, -10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(34, -10, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-34, 1, 5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(34, 1, 5, 0, Math.PI * 2); ctx.fill();
  if (s.hp < 60) {
    ctx.strokeStyle = '#3a2a18';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(-10, -16); ctx.lineTo(0, -4); ctx.lineTo(8, -14); ctx.stroke();
  }
}

function drawSpikes(ctx, s) {
  ctx.fillStyle = '#2a1f14';
  ctx.beginPath(); ctx.ellipse(0, 0, 34, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#d9c184';
  for (const [dx, dy, h] of [[-18, -4, 22], [0, -8, 28], [18, -2, 22], [-8, 6, 20], [10, 8, 18]]) {
    ctx.beginPath();
    ctx.moveTo(dx - 5, dy + 8);
    ctx.lineTo(dx, dy - h);
    ctx.lineTo(dx + 5, dy + 8);
    ctx.closePath();
    ctx.fill();
  }
}

function drawTorch(ctx, s, state) {
  const flick = Math.sin(state.animClock * 11 + s.t) * 2;
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(-3, -26, 6, 30);
  ctx.fillStyle = CONFIG.colours.fire;
  ctx.beginPath();
  ctx.moveTo(0, -48 - flick);
  ctx.quadraticCurveTo(10, -34, 5, -26);
  ctx.quadraticCurveTo(0, -30, -5, -26);
  ctx.quadraticCurveTo(-10, -34, 0, -48 - flick);
  ctx.fill();
  ctx.fillStyle = CONFIG.colours.fireCore;
  ctx.beginPath(); ctx.arc(0, -32, 4, 0, Math.PI * 2); ctx.fill();
}

function drawSign(ctx, s) {
  ctx.fillStyle = '#6b4a2b';
  ctx.fillRect(-4, -6, 8, 40);
  ctx.fillStyle = '#8a6a3b';
  ctx.fillRect(-52, -34, 104, 30);
  ctx.strokeStyle = '#5d3f22';
  ctx.lineWidth = 3;
  ctx.strokeRect(-52, -34, 104, 30);
  ctx.fillStyle = '#ffe9c0';
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('EMBERWAKE', 0, -19);
}

function drawHounds(ctx, state) {
  for (const h of state.hounds) {
    if (h.state === 'dead') continue;
    ctx.save();
    ctx.translate(h.x, h.y);
    const dir = Math.cos(h.angle) >= 0 ? 1 : -1;
    ctx.scale(dir, 1);
    const crouch = h.state === 'telegraph' ? 0.78 : 1;
    ctx.scale(1, crouch);
    // Shadow.
    ctx.fillStyle = 'rgba(0,0,0,0.3)';
    ctx.beginPath(); ctx.ellipse(0, 10, 30, 9, 0, 0, Math.PI * 2); ctx.fill();
    const legSwing = Math.sin(h.walkCycle) * (h.state === 'lunge' ? 10 : 5);
    // Legs.
    ctx.strokeStyle = '#232327';
    ctx.lineWidth = 5;
    for (const [lx, ph] of [[-18, 0], [-6, 1], [8, 1], [20, 0]]) {
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.lineTo(lx + Math.sin(h.walkCycle + ph * 2) * 4, 12 + Math.abs(legSwing) * 0.3);
      ctx.stroke();
    }
    // Tail.
    ctx.strokeStyle = '#2b2b30';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(-28, -8);
    ctx.quadraticCurveTo(-42, -16, -40, -2 + Math.sin(h.walkCycle) * 4);
    ctx.stroke();
    // Body.
    ctx.fillStyle = CONFIG.colours.hound;
    ctx.beginPath(); ctx.ellipse(0, -8, 32, 15, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = CONFIG.colours.houndBelly;
    ctx.beginPath(); ctx.ellipse(2, -2, 24, 8, 0, 0, Math.PI * 2); ctx.fill();
    // Head.
    ctx.fillStyle = CONFIG.colours.hound;
    ctx.beginPath(); ctx.arc(28, -18, 13, 0, Math.PI * 2); ctx.fill();
    // Snout + ears.
    ctx.beginPath(); ctx.moveTo(36, -20); ctx.lineTo(48, -14); ctx.lineTo(36, -10); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(20, -28); ctx.lineTo(24, -38); ctx.lineTo(29, -28); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(30, -29); ctx.lineTo(35, -38); ctx.lineTo(38, -28); ctx.closePath(); ctx.fill();
    // Ember eyes — the readable threat.
    const eyeR = h.state === 'telegraph' ? 4.5 : 3;
    ctx.fillStyle = CONFIG.colours.emberEye;
    ctx.beginPath(); ctx.arc(30, -21, eyeR, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(24, -22, eyeR * 0.8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,74,31,0.35)';
    ctx.beginPath(); ctx.arc(30, -21, eyeR + 4, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // Alert mark over a lurking hound.
    if (h.alert || h.lurker) {
      ctx.save();
      ctx.fillStyle = '#ffd94a';
      ctx.strokeStyle = '#7a2a00';
      ctx.lineWidth = 3;
      ctx.font = 'bold 26px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'bottom';
      ctx.strokeText('!', h.x, h.y - 52);
      ctx.fillText('!', h.x, h.y - 52);
      ctx.restore();
    }
    // Telegraph growl marks.
    if (h.state === 'telegraph') {
      ctx.save();
      ctx.fillStyle = '#ff4a1f';
      ctx.font = 'bold 20px Georgia, serif';
      ctx.textAlign = 'center';
      ctx.fillText('…GRRR', h.x, h.y - 52);
      ctx.restore();
    }
  }
}

function drawPlayer(ctx, state) {
  const p = state.player;
  const C = CONFIG.colours;
  ctx.save();
  ctx.translate(p.x, p.y);
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 4, 26, 9, 0, 0, Math.PI * 2); ctx.fill();
  if (p.hurtT > 0 && Math.floor(state.animClock * 14) % 2 === 0) {
    ctx.globalAlpha = 0.55;
  }
  const bob = p.anim === 'walk' ? Math.abs(Math.sin(p.walkCycle)) * 3 : Math.sin(state.animClock * 2) * 1.5;
  const legSwing = p.anim === 'walk' ? Math.sin(p.walkCycle) * 9 : 0;
  // Legs / boots.
  ctx.fillStyle = '#3a2a1a';
  ctx.fillRect(-12 + legSwing, -16, 10, 18);
  ctx.fillRect(2 - legSwing, -16, 10, 18);
  // Mustard rain-cape: the big readable silhouette.
  const sway = Math.sin(state.animClock * 2.2) * 3 + (p.moving ? p.face * 4 : 0);
  ctx.fillStyle = C.capeDark;
  ctx.beginPath();
  ctx.moveTo(-24, -58 + sway * 0.3);
  ctx.quadraticCurveTo(-30, -20, -26, -8);
  ctx.lineTo(26, -8);
  ctx.quadraticCurveTo(30, -20, 24, -58 - sway * 0.3);
  ctx.quadraticCurveTo(0, -66, -24, -58 + sway * 0.3);
  ctx.fill();
  ctx.fillStyle = C.cape;
  ctx.beginPath();
  ctx.moveTo(-20, -58 + sway * 0.3);
  ctx.quadraticCurveTo(-25, -22, -21, -10);
  ctx.lineTo(21, -10);
  ctx.quadraticCurveTo(25, -22, 20, -58 - sway * 0.3);
  ctx.quadraticCurveTo(0, -64, -20, -58 + sway * 0.3);
  ctx.fill();
  // Belt + buttons.
  ctx.fillStyle = '#5d3f22';
  ctx.fillRect(-20, -30, 40, 5);
  ctx.fillStyle = '#ffd94a';
  ctx.beginPath(); ctx.arc(0, -46, 3, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(0, -36, 3, 0, Math.PI * 2); ctx.fill();
  // Teal scarf, flowing behind.
  ctx.strokeStyle = C.scarf;
  ctx.lineWidth = 7;
  ctx.beginPath();
  ctx.moveTo(0, -62);
  ctx.quadraticCurveTo(-p.face * 26, -58 + sway, -p.face * 38, -52 + Math.sin(state.animClock * 3) * 5);
  ctx.stroke();
  ctx.fillStyle = C.scarf;
  ctx.beginPath(); ctx.arc(0, -62, 9, 0, Math.PI * 2); ctx.fill();
  // Head.
  ctx.fillStyle = C.skin;
  ctx.beginPath(); ctx.arc(0, -76, 14, 0, Math.PI * 2); ctx.fill();
  // Hair.
  ctx.fillStyle = C.hair;
  ctx.beginPath(); ctx.arc(0, -79, 14, Math.PI, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-12, -72, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(12, -72, 6, 0, Math.PI * 2); ctx.fill();
  // Eye (facing direction).
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath(); ctx.arc(p.face * 5, -76, 2.2, 0, Math.PI * 2); ctx.fill();
  // Arms + axe.
  const chop = (p.anim === 'chop' || p.anim === 'mine') ? Math.sin(p.animT * 14) * 0.9 : 0;
  const armAngle = -0.9 - chop;
  const handX = p.face * 20, handY = -52 - Math.sin(armAngle) * 14;
  ctx.strokeStyle = C.capeDark;
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(p.face * 8, -52); ctx.lineTo(handX, handY); ctx.stroke();
  drawAxe(ctx, handX, handY, armAngle, p);
  // In build mode Wren carries a plank over one shoulder.
  if (state.buildMode) {
    ctx.save();
    ctx.translate(-p.face * 6, -66);
    ctx.rotate(p.face * -0.5);
    ctx.fillStyle = '#a87c4a';
    ctx.fillRect(-22, -4, 44, 8);
    ctx.strokeStyle = '#5d3f22';
    ctx.lineWidth = 2;
    ctx.strokeRect(-22, -4, 44, 8);
    ctx.restore();
  }
  // Swing arc flash.
  const arc = swingArc(state);
  if (arc) {
    ctx.save();
    ctx.globalAlpha = arc.alpha * 0.7;
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(0, -40, 62, arc.angle - 0.9, arc.angle + 0.9);
    ctx.stroke();
    ctx.restore();
  }
  // Carried torch glow hint.
  if (state.inv.torch > 0) {
    ctx.fillStyle = CONFIG.colours.fireCore;
    ctx.beginPath(); ctx.arc(-p.face * 16, -58, 3, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  // Eat animation: a drumstick pops over Wren's head.
  if (p.anim === 'eat') {
    ctx.save();
    ctx.translate(p.x, p.y - 108);
    ctx.rotate(-0.6);
    ctx.fillStyle = '#c98a4a';
    ctx.beginPath(); ctx.ellipse(0, 0, 11, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f0e0c0';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(8, 4); ctx.lineTo(18, 12); ctx.stroke();
    ctx.fillStyle = '#f0e0c0';
    ctx.beginPath(); ctx.arc(19, 13, 3.5, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
}

function drawAxe(ctx, hx, hy, angle, p) {
  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle + (p.face < 0 ? Math.PI : 0));
  ctx.strokeStyle = '#6b4a2b';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(26, -8); ctx.stroke();
  ctx.fillStyle = '#c8c8d0';
  ctx.beginPath();
  ctx.moveTo(26, -8);
  ctx.quadraticCurveTo(42, -20, 40, -2);
  ctx.quadraticCurveTo(38, 6, 26, 2);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
}

function drawParticles(ctx, state) {
  for (const pt of state.particles) {
    ctx.globalAlpha = 1 - pt.t / pt.life;
    ctx.fillStyle = pt.color;
    ctx.beginPath(); ctx.arc(pt.x, pt.y, pt.size, 0, Math.PI * 2); ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawLabels(ctx, state) {
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (const l of state.labels) {
    const a = 1 - l.t / 1.4;
    ctx.globalAlpha = a;
    ctx.font = 'bold 22px Georgia, serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(20,16,8,0.85)';
    ctx.strokeText(l.text, l.x, l.y);
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, l.x, l.y);
  }
  for (const d of state.dmgNums) {
    ctx.globalAlpha = 1 - d.t / 0.9;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.lineWidth = 5;
    ctx.strokeStyle = 'rgba(20,16,8,0.9)';
    ctx.strokeText(d.text, d.x, d.y);
    ctx.fillStyle = d.color;
    ctx.fillText(d.text, d.x, d.y);
  }
  ctx.globalAlpha = 1;
}

function drawWeather(ctx, state) {
  // Drifting cloud shadows by day.
  const phase = state.phaseName;
  if (phase === 'NIGHT') return;
  ctx.fillStyle = 'rgba(255,255,255,0.16)';
  for (const c of state.world.clouds) {
    ctx.beginPath();
    ctx.ellipse(c.x, c.y, c.s, c.s * 0.32, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(c.x + c.s * 0.5, c.y + 8, c.s * 0.6, c.s * 0.26, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawLighting(ctx, state) {
  const phase = state.phaseName;
  let alpha = 0;
  let tint = '10,16,48';
  if (phase === 'NIGHT') alpha = 0.62;
  else if (phase === 'DUSK') { alpha = 0.34; tint = '64,32,16'; }
  else if (phase === 'DAWN') { alpha = 0.15; tint = '255,150,90'; }
  else alpha = 0;
  const lc = getLightCanvas();
  const lctx = lc.getContext('2d');
  lctx.clearRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  if (alpha <= 0) return;
  lctx.fillStyle = `rgba(${tint},${alpha})`;
  lctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  lctx.globalCompositeOperation = 'destination-out';
  const cam = state.camera;
  const punch = (wx, wy, r, strength) => {
    const sx = wx - cam.x, sy = wy - cam.y;
    const g = lctx.createRadialGradient(sx, sy, 10, sx, sy, r);
    g.addColorStop(0, `rgba(0,0,0,${strength})`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lctx.fillStyle = g;
    lctx.beginPath(); lctx.arc(sx, sy, r, 0, Math.PI * 2); lctx.fill();
  };
  for (const l of lightSources(state)) punch(l.x, l.y, l.r, 0.95);
  // A small pool of sight around Wren herself at night.
  punch(state.player.x, state.player.y, 120, 0.55);
  lctx.globalCompositeOperation = 'source-over';
  ctx.drawImage(lc, 0, 0);
  // Fireflies glow on top of the dark.
  if (phase === 'NIGHT') {
    for (const f of state.world.fireflies) {
      const sx = f.x - cam.x, sy = f.y - cam.y;
      if (sx < -20 || sy < -20 || sx > CONFIG.canvasWidth + 20 || sy > CONFIG.canvasHeight + 20) continue;
      const glow = 0.4 + 0.6 * Math.abs(Math.sin(f.ph * 2));
      ctx.fillStyle = `rgba(190,255,120,${glow})`;
      ctx.beginPath(); ctx.arc(sx, sy, 2.5, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function lightSources(state) {
  const out = [];
  for (const s of state.world.structures) {
    if (s.kind === 'campfire' && s.lit) out.push({ x: s.x, y: s.y, r: 270 });
    if (s.kind === 'torch') out.push({ x: s.x, y: s.y, r: 140 });
  }
  return out;
}

function drawRain(ctx, state) {
  if (!state.world.rain.active) return;
  ctx.save();
  ctx.strokeStyle = 'rgba(200,220,255,0.5)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 90; i++) {
    const x = (i * 137 + state.animClock * 900) % (CONFIG.canvasWidth + 40) - 20;
    const y = (i * 89 + state.animClock * 1200) % (CONFIG.canvasHeight + 40) - 20;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - 8, y + 22);
    ctx.stroke();
  }
  ctx.restore();
}
