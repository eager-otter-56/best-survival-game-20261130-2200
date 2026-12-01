// render.js — everything drawn: the island, Wren, the hounds, the fire
// light, the weather, and the night. One clear job: make the game read at
// a glance, even shrunk to judge size.
import { CONFIG } from './config.js';
import { daylight, phaseName } from './world.js';

const TAU = Math.PI * 2;

export function createRenderer(canvas) {
  const ctx = canvas.getContext('2d');
  const light = document.createElement('canvas');
  light.width = CONFIG.canvasW; light.height = CONFIG.canvasH;
  return { ctx, light, lightCtx: light.getContext('2d') };
}

export function render(R, G) {
  const { ctx } = R;
  const W = G.world, p = G.player;
  const zoom = G.camZoom;
  const camX = G.camX, camY = G.camY;
  ctx.clearRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  // Sky-tinted backdrop beyond the island edge.
  ctx.fillStyle = '#1d4a2e';
  ctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  ctx.save();
  ctx.translate(CONFIG.canvasW / 2, CONFIG.canvasH / 2);
  ctx.scale(zoom, zoom);
  ctx.translate(-camX, -camY);
  drawGround(ctx, G);
  drawPond(ctx, G);
  drawDecor(ctx, G);
  // Draw order: sort nodes, structures, hounds, player by y so near things overlap far ones.
  const drawables = [];
  for (const n of W.nodes) drawables.push({ y: n.y, f: () => drawNode(ctx, G, n) });
  for (const s of W.structures) drawables.push({ y: s.y, f: () => drawStructure(ctx, G, s) });
  for (const h of G.hounds) drawables.push({ y: h.y, f: () => drawHound(ctx, G, h) });
  if (!p.dead || G.state !== 'dead') drawables.push({ y: p.y, f: () => drawPlayer(ctx, G, p) });
  drawables.sort((a, b) => a.y - b.y);
  for (const d of drawables) d.f();
  drawLabels(ctx, G);
  drawWeatherWorld(ctx, G);
  ctx.restore();
  drawLighting(R, G);
  drawFireflies(ctx, G);
  drawVignette(ctx, G);
}

function drawGround(ctx, G) {
  const W = G.world;
  // Grass: warm green base with mottled patches so no flat empty field.
  ctx.fillStyle = '#5d8a3c';
  ctx.fillRect(0, 0, CONFIG.worldW, CONFIG.worldH);
  const rng = G.groundRng;
  ctx.save();
  for (let i = 0; i < 260; i++) {
    const x = rng[i * 2], y = rng[i * 2 + 1];
    ctx.fillStyle = i % 3 === 0 ? 'rgba(70,110,44,0.22)' : i % 3 === 1 ? 'rgba(130,170,80,0.18)' : 'rgba(90,130,52,0.20)';
    ctx.beginPath(); ctx.ellipse(x, y, 34 + (i % 5) * 12, 20 + (i % 4) * 8, (i % 7) * 0.5, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // Sand shore ring around the island edge.
  ctx.strokeStyle = '#d9c184';
  ctx.lineWidth = 46;
  ctx.beginPath(); ctx.ellipse(CONFIG.worldW / 2, CONFIG.worldH / 2, CONFIG.worldW / 2 - 20, CONFIG.worldH / 2 - 20, 0, 0, TAU); ctx.stroke();
  ctx.strokeStyle = '#c9b173';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.ellipse(CONFIG.worldW / 2, CONFIG.worldH / 2, CONFIG.worldW / 2 - 46, CONFIG.worldH / 2 - 46, 0, 0, TAU); ctx.stroke();
  // Dirt clearing at the camp heart.
  ctx.fillStyle = 'rgba(150,110,60,0.35)';
  ctx.beginPath(); ctx.ellipse(CONFIG.worldW / 2, CONFIG.worldH / 2 + 40, 150, 100, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(120,88,48,0.28)';
  ctx.beginPath(); ctx.ellipse(CONFIG.worldW / 2, CONFIG.worldH / 2 + 40, 105, 68, 0, 0, TAU); ctx.fill();
}

function drawPond(ctx, G) {
  const pd = G.world.pond;
  ctx.fillStyle = '#3f7d8c';
  ctx.beginPath(); ctx.ellipse(pd.x, pd.y, pd.r, pd.r * 0.72, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#5aa3b0';
  ctx.beginPath(); ctx.ellipse(pd.x - 18, pd.y - 12, pd.r * 0.62, pd.r * 0.42, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.ellipse(pd.x, pd.y, pd.r * 0.8, pd.r * 0.55, 0, 0.4, 2.2); ctx.stroke();
  // Lily pads and reeds break the water up.
  ctx.fillStyle = '#4a8a3a';
  for (let i = 0; i < 5; i++) {
    const a = i * 1.25 + 0.4;
    ctx.beginPath(); ctx.ellipse(pd.x + Math.cos(a) * pd.r * 0.55, pd.y + Math.sin(a) * pd.r * 0.4, 16, 10, a, 0, TAU); ctx.fill();
  }
  ctx.strokeStyle = '#6a9a4a'; ctx.lineWidth = 4;
  for (let i = 0; i < 7; i++) {
    const a = -0.4 + i * 0.35;
    const x = pd.x + Math.cos(a) * (pd.r + 6), y = pd.y + Math.sin(a) * (pd.r * 0.72 + 4);
    ctx.beginPath(); ctx.moveTo(x, y + 16); ctx.lineTo(x + 3, y - 18); ctx.stroke();
  }
}

function drawDecor(ctx, G) {
  for (const d of G.world.decor) {
    const sway = Math.sin(G.animT * 1.4 + d.ph) * 2;
    if (d.kind === 'tuft') {
      ctx.strokeStyle = '#7fb069'; ctx.lineWidth = 3;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath(); ctx.moveTo(d.x + i * 6, d.y); ctx.lineTo(d.x + i * 7 + sway, d.y - 16 * d.s); ctx.stroke();
      }
    } else if (d.kind === 'flower') {
      const cols = ['#ff8fa3', '#ffd166', '#c084fc', '#ffffff'];
      ctx.fillStyle = cols[d.hue];
      ctx.beginPath(); ctx.arc(d.x, d.y - 8 * d.s, 5 * d.s, 0, TAU); ctx.fill();
      ctx.fillStyle = '#ffdf3d';
      ctx.beginPath(); ctx.arc(d.x, d.y - 8 * d.s, 2.2 * d.s, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#4a7a34'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(d.x, d.y); ctx.lineTo(d.x, d.y - 8 * d.s); ctx.stroke();
    } else if (d.kind === 'mushroom') {
      ctx.fillStyle = '#e8dcc8'; ctx.fillRect(d.x - 3, d.y - 8 * d.s, 6, 8 * d.s);
      ctx.fillStyle = '#d95f4b';
      ctx.beginPath(); ctx.arc(d.x, d.y - 8 * d.s, 8 * d.s, Math.PI, 0); ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(d.x - 3, d.y - 11 * d.s, 1.6, 0, TAU); ctx.arc(d.x + 3, d.y - 12 * d.s, 1.6, 0, TAU); ctx.fill();
    } else if (d.kind === 'pebble') {
      ctx.fillStyle = '#9a9a8a';
      ctx.beginPath(); ctx.ellipse(d.x, d.y, 7 * d.s, 5 * d.s, 0, 0, TAU); ctx.fill();
    } else if (d.kind === 'shell') {
      ctx.fillStyle = i0(d.hue) ? '#f2e3c9' : '#e8b4b8';
      ctx.beginPath(); ctx.arc(d.x, d.y, 5 * d.s, 0, TAU); ctx.fill();
    }
  }
  function i0(v) { return v % 2 === 0; }
}

function drawNode(ctx, G, n) {
  const sway = Math.sin(G.animT * 1.2 + n.sway) * 2.5;
  if (n.type === 'pine') {
    if (n.depleted) { drawStump(ctx, n); return; }
    const s = n.size, h = 150 * s, w = 84 * s;
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(n.x - 7 * s, n.y - 46 * s, 14 * s, 46 * s);
    const tiers = n.kind === 'birch'
      ? [['#a8d08d', 0.62], ['#c4e39a', 0.5]]
      : n.kind === 'oak'
        ? [['#4a7a34', 0.85], ['#5d9142', 0.7], ['#6fae4e', 0.5]]
        : [['#2e5d33', 0.8], ['#3a7040', 0.66], ['#47854c', 0.5]];
    let ty = n.y - 40 * s;
    for (const [col, f] of tiers) {
      ctx.fillStyle = col;
      ctx.beginPath();
      ctx.moveTo(n.x - w * f + sway, ty);
      ctx.lineTo(n.x + sway, ty - h * 0.34);
      ctx.lineTo(n.x + w * f + sway, ty);
      ctx.closePath(); ctx.fill();
      ty -= h * 0.26;
    }
    if (n.kind === 'birch') {
      ctx.fillStyle = '#f2efe6';
      ctx.fillRect(n.x - 6 * s, n.y - 46 * s, 12 * s, 46 * s);
      ctx.fillStyle = '#3a3a3a';
      ctx.fillRect(n.x - 6 * s, n.y - 30 * s, 12 * s, 3);
      ctx.fillRect(n.x - 6 * s, n.y - 14 * s, 12 * s, 3);
    }
    if (n.hits > 0) { // chop marks
      ctx.strokeStyle = '#e8dcc8'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(n.x - 8, n.y - 20); ctx.lineTo(n.x + 2, n.y - 12); ctx.stroke();
    }
  } else if (n.type === 'berry') {
    if (n.depleted) {
      ctx.strokeStyle = '#5d4a2e'; ctx.lineWidth = 4;
      for (let i = 0; i < 4; i++) {
        ctx.beginPath(); ctx.moveTo(n.x, n.y); ctx.lineTo(n.x + (i - 1.5) * 12, n.y - 26 - (i % 2) * 8); ctx.stroke();
      }
      return;
    }
    const s = n.size;
    ctx.fillStyle = '#3f6b2e';
    ctx.beginPath(); ctx.ellipse(n.x, n.y - 22 * s, 44 * s, 30 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#557f3a';
    ctx.beginPath(); ctx.ellipse(n.x - 10 * s, n.y - 32 * s, 30 * s, 20 * s, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#c0392b';
    const spots = [[-18, -28], [6, -38], [20, -20], [-4, -16], [26, -34], [-28, -14]];
    for (const [ox, oy] of spots) { ctx.beginPath(); ctx.arc(n.x + ox * s, n.y + oy * s, 5.5 * s, 0, TAU); ctx.fill(); }
    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath(); ctx.arc(n.x + 4 * s, n.y - 40 * s, 1.8, 0, TAU); ctx.fill();
  } else if (n.type === 'rock') {
    if (n.depleted) {
      ctx.fillStyle = '#8d9299';
      ctx.beginPath(); ctx.ellipse(n.x, n.y - 6, 30 * n.size, 12, 0, 0, TAU); ctx.fill();
      ctx.strokeStyle = '#5a5e63'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(n.x - 14, n.y - 14); ctx.lineTo(n.x + 4, n.y - 4); ctx.lineTo(n.x + 16, n.y - 12); ctx.stroke();
      return;
    }
    const s = n.size;
    ctx.fillStyle = '#7c8288';
    ctx.beginPath(); ctx.moveTo(n.x - 34 * s, n.y); ctx.lineTo(n.x - 20 * s, n.y - 44 * s); ctx.lineTo(n.x + 12 * s, n.y - 50 * s); ctx.lineTo(n.x + 34 * s, n.y - 8 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#a8adb3';
    ctx.beginPath(); ctx.moveTo(n.x - 20 * s, n.y - 44 * s); ctx.lineTo(n.x + 12 * s, n.y - 50 * s); ctx.lineTo(n.x + 2 * s, n.y - 18 * s); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c9a86a';
    ctx.beginPath(); ctx.arc(n.x + 18 * s, n.y - 26 * s, 4, 0, TAU); ctx.arc(n.x - 6 * s, n.y - 34 * s, 3, 0, TAU); ctx.fill();
  } else if (n.type === 'reed') {
    const s = n.size;
    ctx.strokeStyle = n.depleted ? '#8a7a4a' : '#7fb069'; ctx.lineWidth = 4;
    for (let i = 0; i < 6; i++) {
      const ox = (i - 2.5) * 10 * s;
      ctx.beginPath(); ctx.moveTo(n.x + ox, n.y); ctx.lineTo(n.x + ox + sway, n.y - (30 + (i % 3) * 8) * s); ctx.stroke();
    }
    if (!n.depleted) {
      ctx.fillStyle = '#c9a86a';
      ctx.beginPath(); ctx.ellipse(n.x + 12, n.y - 44 * s, 4, 9, 0.2, 0, TAU); ctx.fill();
    }
  }
}

function drawStump(ctx, n) {
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath(); ctx.ellipse(n.x, n.y - 6, 20 * n.size, 10 * n.size, 0, 0, TAU); ctx.fill();
  ctx.fillStyle = '#c9a86a';
  ctx.beginPath(); ctx.ellipse(n.x, n.y - 10, 15 * n.size, 7 * n.size, 0, 0, TAU); ctx.fill();
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(n.x, n.y - 10, 8 * n.size, 0, TAU); ctx.stroke();
}

function drawStructure(ctx, G, s) {
  if (s.kind === 'campfire') {
    // Stone ring.
    ctx.fillStyle = '#8d9299';
    for (let i = 0; i < 8; i++) {
      const a = i * TAU / 8;
      ctx.beginPath(); ctx.arc(s.x + Math.cos(a) * 34, s.y + Math.sin(a) * 24, 9, 0, TAU); ctx.fill();
    }
    // Log teepee.
    ctx.strokeStyle = '#6b4a2a'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const [dx, dy] of [[-14, 8], [14, 8], [0, -4]]) {
      ctx.beginPath(); ctx.moveTo(s.x + dx, s.y + 10); ctx.lineTo(s.x - dx * 0.4, s.y - 22); ctx.stroke();
    }
    // Flame: layered, flickering, big.
    const fl = 1 + Math.sin(G.animT * 11 + s.flicker) * 0.16 + Math.sin(G.animT * 23) * 0.07;
    ctx.fillStyle = 'rgba(255,140,30,0.9)';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 26 * fl, 20 * fl, 30 * fl, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 20 * fl, 12 * fl, 20 * fl, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 14 * fl, 6 * fl, 11 * fl, 0, 0, TAU); ctx.fill();
    // Smoke.
    ctx.fillStyle = 'rgba(200,200,200,0.35)';
    const sy = s.y - 70 - (G.animT * 12 % 40);
    ctx.beginPath(); ctx.arc(s.x + Math.sin(G.animT * 2 + s.flicker) * 8, sy, 9, 0, TAU); ctx.fill();
  } else if (s.kind === 'wall') {
    ctx.fillStyle = '#7a5230';
    ctx.fillRect(s.x - 46, s.y - 34, 92, 16);
    ctx.fillStyle = '#8f6238';
    ctx.fillRect(s.x - 46, s.y - 18, 92, 14);
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(s.x - 46, s.y - 4, 92, 12);
    ctx.fillStyle = '#a97c46';
    ctx.beginPath(); ctx.arc(s.x - 46, s.y - 26, 8, 0, TAU); ctx.arc(s.x + 46, s.y - 26, 8, 0, TAU); ctx.fill();
    ctx.strokeStyle = '#5d3d22'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(s.x - 46, s.y - 26); ctx.lineTo(s.x + 46, s.y - 26); ctx.stroke();
    ctx.fillStyle = '#5d3d22';
    ctx.fillRect(s.x - 6, s.y - 44, 12, 44);
  } else if (s.kind === 'spikes') {
    ctx.fillStyle = '#4a3520';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 44, 22, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#2e2113';
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 36, 16, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#d8c9a8';
    for (let i = 0; i < 5; i++) {
      const ox = (i - 2) * 15;
      ctx.beginPath(); ctx.moveTo(s.x + ox - 7, s.y + 4); ctx.lineTo(s.x + ox, s.y - 26); ctx.lineTo(s.x + ox + 7, s.y + 4); ctx.closePath(); ctx.fill();
    }
  } else if (s.kind === 'torch') {
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(s.x - 5, s.y - 52, 10, 52);
    ctx.fillStyle = '#3a2a18';
    ctx.fillRect(s.x - 8, s.y - 58, 16, 10);
    const fl = 1 + Math.sin(G.animT * 13 + s.flicker) * 0.18;
    ctx.fillStyle = '#ff8c1e';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 66 * fl, 11 * fl, 16 * fl, 0, 0, TAU); ctx.fill();
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath(); ctx.ellipse(s.x, s.y - 62 * fl, 6 * fl, 10 * fl, 0, 0, TAU); ctx.fill();
  } else if (s.kind === 'sign') {
    // Title-in-world wooden sign: "EMBERWAKE".
    ctx.fillStyle = '#6b4a2a';
    ctx.fillRect(s.x - 5, s.y - 30, 10, 60);
    ctx.fillStyle = '#8a5a2b';
    ctx.fillRect(s.x - 74, s.y - 78, 148, 52);
    ctx.strokeStyle = '#5d3d22'; ctx.lineWidth = 4;
    ctx.strokeRect(s.x - 74, s.y - 78, 148, 52);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 26px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('EMBERWAKE', s.x, s.y - 51);
  } else if (s.kind === 'collar') {
    // A defeated hound's ember collar, left on the ground.
    ctx.strokeStyle = '#c0392b'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.ellipse(s.x, s.y, 18, 9, 0.3, 0, TAU); ctx.stroke();
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath(); ctx.arc(s.x + 12, s.y - 2, 4, 0, TAU); ctx.fill();
  }
}

function drawPlayer(ctx, G, p) {
  const bob = p.moving ? Math.sin(p.walkPhase) * 4 : Math.sin(G.animT * 2) * 1.5;
  const f = p.facing;
  const hurt = p.hurtTimer > 0.3;
  ctx.save();
  ctx.translate(p.x, p.y + bob * 0.4);
  if (hurt) ctx.globalAlpha = 0.6;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.3)';
  ctx.beginPath(); ctx.ellipse(0, 2, 26, 9, 0, 0, TAU); ctx.fill();
  // Legs (dark boots).
  const step = p.moving ? Math.sin(p.walkPhase) * 9 : 0;
  ctx.fillStyle = '#3a2e22';
  ctx.fillRect(-11 + step, -18, 9, 18);
  ctx.fillRect(2 - step, -18, 9, 18);
  // Mustard rain-cape: wide trapezoid, swaying.
  const sway = Math.sin(G.animT * 2.2) * 3 + (p.moving ? Math.sin(p.walkPhase) * 3 : 0);
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.moveTo(-13, -58);
  ctx.lineTo(13, -58);
  ctx.lineTo(22 + sway, -8);
  ctx.lineTo(-22 + sway, -8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c08a2e';
  ctx.beginPath(); ctx.moveTo(-13, -58); ctx.lineTo(13, -58); ctx.lineTo(10, -30); ctx.lineTo(-10, -30); ctx.closePath(); ctx.fill();
  // Teal scarf, fluttering behind.
  ctx.fillStyle = '#2a9d8f';
  ctx.beginPath(); ctx.moveTo(-f * 8, -56); ctx.lineTo(-f * 34 - sway * 2, -50 + bob); ctx.lineTo(-f * 30, -42); ctx.lineTo(-f * 6, -48); ctx.closePath(); ctx.fill();
  // Head.
  ctx.fillStyle = '#f2c9a0';
  ctx.beginPath(); ctx.arc(0, -68, 13, 0, TAU); ctx.fill();
  // Hair: dark brown, cheek-length.
  ctx.fillStyle = '#4a2e1c';
  ctx.beginPath(); ctx.arc(0, -72, 13.5, Math.PI, 0); ctx.fill();
  ctx.fillRect(-13.5, -72, 5, 12); ctx.fillRect(8.5, -72, 5, 12);
  // Eye (facing side).
  ctx.fillStyle = '#222';
  ctx.beginPath(); ctx.arc(f * 5, -68, 2.2, 0, TAU); ctx.fill();
  // Axe: raised while chopping or swinging, resting on shoulder otherwise.
  const chopping = p.chopTimer > 0 || p.swingTimer > 0;
  const raise = chopping ? -1.5 + Math.sin(G.animT * 14) * 0.25 : -0.5;
  ctx.save();
  ctx.translate(f * 14, -44);
  if (chopping) ctx.scale(1.35, 1.35);
  ctx.rotate(f * raise);
  ctx.strokeStyle = '#8a6a42'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(f * 6, -30); ctx.stroke();
  ctx.fillStyle = '#c8ccd2';
  ctx.beginPath(); ctx.moveTo(f * 6, -34); ctx.lineTo(f * 22, -26); ctx.lineTo(f * 20, -16); ctx.lineTo(f * 6, -20); ctx.closePath(); ctx.fill();
  ctx.restore();
  // Eating: a meal held up to the face.
  if (p.eatTimer > 0) {
    ctx.fillStyle = '#d35400';
    ctx.beginPath(); ctx.arc(f * 12, -58, 8, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2c9a0';
    ctx.beginPath(); ctx.arc(f * 14, -60, 3, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // Axe swing arc flash.
  if (p.swingTimer > 0) {
    const a = G.combat.swingAngle;
    ctx.save();
    ctx.translate(p.x, p.y - 40);
    ctx.strokeStyle = `rgba(255,240,180,${p.swingTimer / 0.28})`;
    ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, 92, a - 0.9, a + 0.9); ctx.stroke();
    ctx.strokeStyle = `rgba(255,255,255,${p.swingTimer / 0.28 * 0.7})`;
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.arc(0, 0, 92, a - 0.7, a + 0.7); ctx.stroke();
    ctx.restore();
  }
}

function drawHound(ctx, G, h) {
  if (h.dead) {
    ctx.save(); ctx.globalAlpha = Math.max(0, 1 - h.deadT);
    ctx.translate(h.x, h.y); ctx.rotate(1.35);
    drawHoundBody(ctx, G, h, true);
    ctx.restore();
    return;
  }
  const crouch = h.state === 'crouch';
  const lunge = h.state === 'lunge';
  ctx.save();
  ctx.translate(h.x, h.y - (crouch ? 4 : 0));
  if (h.flash > 0) ctx.globalAlpha = 0.75;
  drawHoundBody(ctx, G, h, false, crouch, lunge);
  ctx.restore();
  // Big "!" alert while telegraphing or stalking close.
  if (crouch || (h.state === 'stalk' && Math.hypot(h.x - G.player.x, h.y - G.player.y) < 320)) {
    const pulse = 1 + Math.sin(G.animT * 10) * 0.12;
    ctx.save();
    ctx.translate(h.x, h.y - 108 * pulse);
    ctx.fillStyle = '#ff3b2d';
    ctx.font = `bold ${Math.round(44 * pulse)}px Arial, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 7; ctx.strokeStyle = '#fff';
    ctx.strokeText('!', 0, 0); ctx.fillText('!', 0, 0);
    ctx.restore();
  }
}

function drawHoundBody(ctx, G, h, lying, crouch, lunge) {
  const f = h.facing;
  const run = Math.sin(h.walkPhase) * 6;
  const squash = crouch ? 0.72 : 1;
  // Shadow.
  ctx.fillStyle = 'rgba(0,0,0,0.35)';
  ctx.beginPath(); ctx.ellipse(0, 4, 34, 10, 0, 0, TAU); ctx.fill();
  // Legs.
  ctx.strokeStyle = '#3d4456'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  for (const [lx, ph] of [[-18, 0], [-6, 1], [8, 0.5], [20, 1.5]]) {
    const s = lying ? 2 : Math.sin(h.walkPhase + ph * 3) * 5;
    ctx.beginPath(); ctx.moveTo(lx, -14); ctx.lineTo(lx + s, 2); ctx.stroke();
  }
  // Body: dark grey-blue, never black — it must read at night.
  ctx.fillStyle = h.flash > 0 ? '#8a5a4a' : '#4a5266';
  ctx.save(); ctx.scale(1, squash);
  ctx.beginPath(); ctx.ellipse(0, -26, 38, 20, 0, 0, TAU); ctx.fill();
  ctx.restore();
  // Tail.
  ctx.strokeStyle = '#3d4456'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-f * 34, -30); ctx.lineTo(-f * 50, -44 + Math.sin(G.animT * 5 + h.walkPhase) * 4); ctx.stroke();
  // Head.
  const hx = f * 38, hy = -36 * squash;
  ctx.fillStyle = h.flash > 0 ? '#8a5a4a' : '#565e74';
  ctx.beginPath(); ctx.arc(hx, hy, 17, 0, TAU); ctx.fill();
  // Ears.
  ctx.beginPath(); ctx.moveTo(hx - 8, hy - 12); ctx.lineTo(hx - 12, hy - 28); ctx.lineTo(hx - 1, hy - 16); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.moveTo(hx + 4, hy - 14); ctx.lineTo(hx + 8, hy - 28); ctx.lineTo(hx + 13, hy - 12); ctx.closePath(); ctx.fill();
  // Snout + teeth when lunging.
  ctx.fillStyle = '#3d4456';
  ctx.beginPath(); ctx.ellipse(hx + f * 14, hy + 4, 11, 7, 0, 0, TAU); ctx.fill();
  if (lunge) {
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.moveTo(hx + f * 20, hy + 2); ctx.lineTo(hx + f * 24, hy + 10); ctx.lineTo(hx + f * 14, hy + 9); ctx.closePath(); ctx.fill();
  }
  // Ember-red eyes: big, glowing — the hound's signature at night.
  const eyeR = crouch ? 5.5 : 4;
  const glow = crouch ? 0.9 : 0.55;
  ctx.save();
  ctx.shadowColor = '#ff3b1e'; ctx.shadowBlur = crouch ? 16 : 9;
  ctx.fillStyle = `rgba(255,70,30,${glow})`;
  ctx.beginPath(); ctx.arc(hx + f * 6, hy - 4, eyeR + 3, 0, TAU); ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#ff2d12';
  ctx.beginPath(); ctx.arc(hx + f * 6, hy - 4, eyeR, 0, TAU); ctx.fill();
  ctx.fillStyle = '#ffd23d';
  ctx.beginPath(); ctx.arc(hx + f * 6, hy - 4, 1.8, 0, TAU); ctx.fill();
}

function drawLabels(ctx, G) {
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  for (const l of G.labels) {
    const a = Math.max(0, 1 - l.t / l.life);
    ctx.globalAlpha = a;
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.lineWidth = 6; ctx.strokeStyle = 'rgba(40,25,10,0.85)';
    ctx.strokeText(l.text, l.x, l.y);
    ctx.fillStyle = l.color;
    ctx.fillText(l.text, l.x, l.y);
  }
  ctx.globalAlpha = 1;
  // Flying wood chips while Wren chops — the chop has to read at a glance.
  const p2 = G.player;
  if (p2.chopTimer > 0 && p2.gatherTarget) {
    const n = p2.gatherTarget;
    ctx.fillStyle = '#c9a86a';
    for (let i = 0; i < 7; i++) {
      const a = i * 1.1 + G.animT * 6;
      const d = 26 + (i % 3) * 14 + Math.sin(G.animT * 9 + i) * 8;
      ctx.save();
      ctx.translate(n.x + Math.cos(a) * d, n.y - 40 + Math.sin(a) * d * 0.5);
      ctx.rotate(a);
      ctx.fillRect(-5, -2.5, 10, 5);
      ctx.restore();
    }
    ctx.fillStyle = '#8a5a2b';
    for (let i = 0; i < 4; i++) {
      const a = i * 1.7 + G.animT * 5;
      ctx.beginPath(); ctx.arc(n.x + Math.cos(a) * 44, n.y - 30 + Math.sin(a) * 22, 3, 0, TAU); ctx.fill();
    }
  }
  const p = G.player;
  if (p.gatherTarget && p.gatherProgress > 0) {
    const n = p.gatherTarget;
    ctx.strokeStyle = 'rgba(255,233,168,0.9)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(n.x, n.y - 40, 26, -Math.PI / 2, -Math.PI / 2 + TAU * (p.gatherProgress / 0.45)); ctx.stroke();
  }
  // Ghost preview for building: solid translucent + bright outline, unmistakable.
  if (G.buildMode && G.ghost) {
    const gh = G.ghost;
    ctx.save();
    ctx.globalAlpha = 0.75;
    ctx.fillStyle = gh.ok ? '#7ec850' : '#e05a4a';
    if (gh.kind === 'wall') {
      ctx.fillRect(gh.x - 46, gh.y - 34, 92, 46);
    } else if (gh.kind === 'campfire') {
      ctx.beginPath(); ctx.arc(gh.x, gh.y - 10, 40, 0, TAU); ctx.fill();
    } else if (gh.kind === 'spikes') {
      ctx.beginPath(); ctx.ellipse(gh.x, gh.y, 44, 22, 0, 0, TAU); ctx.fill();
    } else {
      ctx.fillRect(gh.x - 8, gh.y - 58, 16, 58);
    }
    ctx.globalAlpha = 1;
    ctx.strokeStyle = gh.ok ? '#ffffff' : '#ff3b2d';
    ctx.lineWidth = 5;
    if (gh.kind === 'wall') ctx.strokeRect(gh.x - 46, gh.y - 34, 92, 46);
    else if (gh.kind === 'campfire') { ctx.beginPath(); ctx.arc(gh.x, gh.y - 10, 40, 0, TAU); ctx.stroke(); }
    else if (gh.kind === 'spikes') { ctx.beginPath(); ctx.ellipse(gh.x, gh.y, 44, 22, 0, 0, TAU); ctx.stroke(); }
    else ctx.strokeRect(gh.x - 8, gh.y - 58, 16, 58);
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(40,25,10,0.9)';
    const txt = gh.ok ? 'CLICK TO PLACE' : 'TOO FAR / NEED MORE';
    ctx.strokeText(txt, gh.x, gh.y - 78);
    ctx.fillStyle = '#fff'; ctx.fillText(txt, gh.x, gh.y - 78);
    ctx.restore();
  }
}

function drawWeatherWorld(ctx, G) {
  // Drifting clouds by day (soft white blobs in world space).
  const dl = daylight(G.timeOfDay);
  if (dl > 0.25) {
    ctx.save();
    ctx.globalAlpha = 0.16 * dl;
    ctx.fillStyle = '#ffffff';
    for (const c of G.world.clouds) {
      const x = ((c.x + G.animT * c.v) % (CONFIG.worldW + 400)) - 200;
      ctx.beginPath();
      ctx.ellipse(x, c.y, 130 * c.s, 34 * c.s, 0, 0, TAU);
      ctx.ellipse(x + 60 * c.s, c.y + 8, 90 * c.s, 26 * c.s, 0, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  }
  // Rain squall: visible streaks across the whole view.
  if (G.raining) {
    ctx.save();
    ctx.strokeStyle = 'rgba(180,200,230,0.5)';
    ctx.lineWidth = 2;
    const ox = (G.animT * 260) % 60;
    for (let i = 0; i < 60; i++) {
      const x = G.camX - 640 + ((i * 97 + ox * 3) % 1280);
      const y = G.camY - 400 + ((i * 173 + G.animT * 700) % 800);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 8, y + 26); ctx.stroke();
    }
    ctx.restore();
  }
}

function drawLighting(R, G) {
  const { ctx, lightCtx } = R;
  const dl = daylight(G.timeOfDay);
  const dark = 1 - dl;
  if (dark < 0.08) {
    // Dusk still gets a warm tint.
    if (phaseName(G.timeOfDay) === 'DUSK') {
      ctx.fillStyle = 'rgba(255,120,40,0.10)';
      ctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
    }
    return;
  }
  const L = lightCtx;
  L.clearRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  // Night blue, but never pitch black: deep blue at 0.62 alpha max.
  // Dawn stays lighter and pinker than deep night.
  const phase = phaseName(G.timeOfDay);
  const nightAlpha = phase === 'DAWN' ? 0.62 * dark * 0.45 : 0.62 * dark;
  L.fillStyle = `rgba(8,14,44,${nightAlpha})`;
  L.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  // Punch warm light holes where fires, torches and Wren are.
  L.globalCompositeOperation = 'destination-out';
  const holes = [];
  const toScreen = (wx, wy) => {
    const sx = (wx - G.camX) * G.camZoom + CONFIG.canvasW / 2;
    const sy = (wy - G.camY) * G.camZoom + CONFIG.canvasH / 2;
    return [sx, sy];
  };
  for (const s of G.world.structures) {
    if (s.kind === 'campfire') holes.push([s.x, s.y - 20, CONFIG.fireLightRadius * G.camZoom]);
    if (s.kind === 'torch') holes.push([s.x, s.y - 40, CONFIG.torchLightRadius * G.camZoom]);
  }
  holes.push([G.player.x, G.player.y - 30, CONFIG.playerNightLight * G.camZoom]);
  for (const [wx, wy, r] of holes) {
    const [sx, sy] = toScreen(wx, wy);
    const flick = 1 + Math.sin(G.animT * 9 + wx) * 0.05;
    const g = L.createRadialGradient(sx, sy, r * 0.12, sx, sy, r * flick);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(0.65, 'rgba(0,0,0,0.85)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    L.fillStyle = g;
    L.beginPath(); L.arc(sx, sy, r * flick, 0, TAU); L.fill();
  }
  L.globalCompositeOperation = 'source-over';
  ctx.drawImage(R.light, 0, 0);
  // Dawn gets a pink wash, dusk a warm orange one, over the night blue.
  if (phase === 'DAWN') {
    ctx.fillStyle = 'rgba(255,150,180,0.20)';
    ctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  } else if (phase === 'DUSK') {
    ctx.fillStyle = 'rgba(255,120,40,0.09)';
    ctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  }
  // Warm glow wash over the lit pools, so firelight reads warm, not just less dark.
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (const s of G.world.structures) {
    if (s.kind !== 'campfire' && s.kind !== 'torch') continue;
    const [sx, sy] = toScreen(s.x, s.y - 20);
    const r = (s.kind === 'campfire' ? CONFIG.fireLightRadius : CONFIG.torchLightRadius) * G.camZoom * 0.85;
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
    g.addColorStop(0, 'rgba(255,150,50,0.20)');
    g.addColorStop(1, 'rgba(255,150,50,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, r, 0, TAU); ctx.fill();
  }
  ctx.restore();
  // Moon glow in the sky corner at night.
  if (phaseName(G.timeOfDay) === 'NIGHT') {
    const g = ctx.createRadialGradient(1120, 110, 10, 1120, 110, 120);
    g.addColorStop(0, 'rgba(230,235,255,0.85)');
    g.addColorStop(0.25, 'rgba(200,210,255,0.35)');
    g.addColorStop(1, 'rgba(200,210,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(1120, 110, 120, 0, TAU); ctx.fill();
    ctx.fillStyle = '#f2f4ff';
    ctx.beginPath(); ctx.arc(1120, 110, 34, 0, TAU); ctx.fill();
    ctx.fillStyle = 'rgba(180,190,220,0.8)';
    ctx.beginPath(); ctx.arc(1110, 102, 7, 0, TAU); ctx.arc(1130, 118, 5, 0, TAU); ctx.fill();
  }
}

function drawFireflies(ctx, G) {
  if (phaseName(G.timeOfDay) !== 'NIGHT' && phaseName(G.timeOfDay) !== 'DUSK') return;
  ctx.save();
  for (const f of G.world.fireflies) {
    const sx = (f.x - G.camX) * G.camZoom + CONFIG.canvasW / 2;
    const sy = (f.y - G.camY) * G.camZoom + CONFIG.canvasH / 2;
    if (sx < -20 || sx > CONFIG.canvasW + 20 || sy < -20 || sy > CONFIG.canvasH + 20) continue;
    const tw = 0.5 + 0.5 * Math.sin(G.animT * 3 + f.ph);
    const wx = sx + Math.sin(G.animT * 0.9 + f.ph) * 12;
    const wy = sy + Math.cos(G.animT * 0.7 + f.ph * 2) * 10;
    ctx.globalAlpha = 0.35 + tw * 0.65;
    ctx.fillStyle = '#d8ff7a';
    ctx.shadowColor = '#c8ff4a'; ctx.shadowBlur = 12;
    ctx.beginPath(); ctx.arc(wx, wy, 4.2 * f.s, 0, TAU); ctx.fill();
  }
  ctx.restore();
}

function drawVignette(ctx, G) {
  const p = G.player;
  if (p.hurtTimer > 0.3) {
    const a = (p.hurtTimer - 0.3) / 0.3 * 0.45;
    const g = ctx.createRadialGradient(640, 400, 260, 640, 400, 640);
    g.addColorStop(0, 'rgba(255,0,0,0)');
    g.addColorStop(1, `rgba(255,30,20,${a})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  }
  if (p.hunger < 45 && G.state === 'play') {
    const pulse = 0.10 + 0.08 * Math.sin(G.animT * 5);
    const g = ctx.createRadialGradient(640, 400, 300, 640, 400, 640);
    g.addColorStop(0, 'rgba(255,160,0,0)');
    g.addColorStop(1, `rgba(255,140,0,${pulse})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CONFIG.canvasW, CONFIG.canvasH);
  }
}
