// hud.js — the wood-sign HUD: health and hunger bars, the sun/moon dial,
// the hotbar, the build bar, and the banners. One clear job: everything the
// player reads that is not the world itself. Big, labelled, high contrast.
import { CONFIG, RECIPES, SLOT_ORDER, ITEM_DEFS } from './config.js';
import { phaseName } from './world.js';
import { costText } from './building.js';

function woodPanel(ctx, x, y, w, h) {
  ctx.fillStyle = '#7a5230';
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#8f6238';
  ctx.fillRect(x + 4, y + 4, w - 8, h - 8);
  ctx.strokeStyle = '#5d3d22';
  ctx.lineWidth = 4;
  ctx.strokeRect(x, y, w, h);
  ctx.strokeStyle = 'rgba(255,220,160,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 6, y + 6, w - 12, h - 12);
}

export function drawHUD(ctx, G) {
  const p = G.player;
  // --- Top-left: HEALTH and HUNGER, big and labelled. ---
  woodPanel(ctx, 18, 16, CONFIG.hudBarW + 96, 108);
  drawBar(ctx, 30, 28, 'HEALTH', p.health, '#d23b2e', '#ff6b5e', 'heart', G);
  const lowHunger = p.hunger < 45;
  const pulse = lowHunger ? 0.6 + 0.4 * Math.sin(G.animT * 6) : 1;
  ctx.globalAlpha = pulse;
  drawBar(ctx, 30, 70, 'HUNGER', p.hunger, '#e08a1e', '#ffb347', 'drumstick', G);
  ctx.globalAlpha = 1;
  if (lowHunger) {
    ctx.fillStyle = '#ff3b2d';
    ctx.font = 'bold 20px Arial, sans-serif';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText('! EAT — PRESS F !', 30, 140);
  }
  // --- Top-right: sun/moon dial + day label. ---
  drawDial(ctx, G);
  // --- Bottom-centre: 6-slot hotbar. ---
  drawHotbar(ctx, G);
  // --- Build bar sits ABOVE the hotbar, never overlapping it. ---
  if (G.buildMode) drawBuildBar(ctx, G);
  // --- Context hint: gather prompt near the bottom, above the hotbar. ---
  if (G.state === 'play' && G.nearNode && !G.buildMode) {
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = 'bold 22px Arial, sans-serif';
    const txt = `E — GATHER ${G.nearNode.type.toUpperCase()}`;
    const w = ctx.measureText(txt).width + 36;
    woodPanel(ctx, 640 - w / 2, 800 - 196, w, 40);
    ctx.fillStyle = '#ffe9a8';
    ctx.fillText(txt, 640, 800 - 176);
  }
  // --- Dawn banner, high on the screen so it never covers Wren. ---
  if (G.bannerT > 0) {
    const a = Math.min(1, G.bannerT);
    ctx.save();
    ctx.globalAlpha = a;
    ctx.fillStyle = 'rgba(20,16,8,0.55)';
    ctx.fillRect(0, 140, 1280, 100);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 52px Georgia, serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(G.bannerText, 640, 176);
    ctx.fillStyle = '#ffd23d';
    ctx.font = 'bold 26px Arial, sans-serif';
    ctx.fillText(G.bannerSub, 640, 218);
    ctx.restore();
  }
}

function drawBar(ctx, x, y, label, value, color, light, icon, G) {
  ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  // Drawn icon (heart / drumstick) — no emoji, so it renders anywhere.
  ctx.save();
  ctx.translate(x + 11, y + 2);
  if (icon === 'heart') {
    ctx.fillStyle = '#ff5a4a';
    ctx.beginPath();
    ctx.moveTo(0, 7);
    ctx.bezierCurveTo(-11, -3, -7, -11, 0, -5);
    ctx.bezierCurveTo(7, -11, 11, -3, 0, 7);
    ctx.fill();
  } else {
    ctx.fillStyle = '#c98a4b';
    ctx.beginPath(); ctx.arc(-2, -2, 7, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f2e3c9'; ctx.lineWidth = 3.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(3, 3); ctx.lineTo(10, 10); ctx.stroke();
    ctx.fillStyle = '#f2e3c9';
    ctx.beginPath(); ctx.arc(11, 11, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.fillText(label, x + 26, y + 2);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.textAlign = 'right';
  ctx.fillText(String(Math.round(value)), x + CONFIG.hudBarW + 66, y + 2);
  ctx.textAlign = 'left';
  // Bar track.
  ctx.fillStyle = '#2e2113';
  ctx.fillRect(x, y + 14, CONFIG.hudBarW, CONFIG.hudBarH - 8);
  // Fill.
  const w = Math.max(0, (value / 100) * CONFIG.hudBarW);
  ctx.fillStyle = color;
  ctx.fillRect(x + 2, y + 16, Math.max(0, w - 4), CONFIG.hudBarH - 12);
  ctx.fillStyle = light;
  ctx.fillRect(x + 2, y + 16, Math.max(0, w - 4), 6);
  ctx.strokeStyle = '#2e2113';
  ctx.lineWidth = 3;
  ctx.strokeRect(x, y + 14, CONFIG.hudBarW, CONFIG.hudBarH - 8);
  // Tick marks every 25.
  ctx.strokeStyle = 'rgba(0,0,0,0.4)';
  ctx.lineWidth = 2;
  for (let i = 1; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(x + (CONFIG.hudBarW / 4) * i, y + 14); ctx.lineTo(x + (CONFIG.hudBarW / 4) * i, y + CONFIG.hudBarH + 6); ctx.stroke();
  }
}

function drawDial(ctx, G) {
  const cx = 1196, cy = 62, r = 38;
  woodPanel(ctx, cx - 134, 12, 176, 100);
  ctx.fillStyle = '#1d2b4a';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffe9a8'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.stroke();
  // Dial arc: sun by day, moon by night.
  const t = G.timeOfDay;
  const ang = Math.PI * (1 - t); // sweeps left to right across the day
  const sx = cx + Math.cos(ang) * (r - 11), sy = cy - Math.sin(ang) * (r - 11) * 0.9;
  const night = phaseName(t) === 'NIGHT';
  if (night) {
    ctx.fillStyle = '#f2f4ff';
    ctx.beginPath(); ctx.arc(sx, sy, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1d2b4a';
    ctx.beginPath(); ctx.arc(sx + 4, sy - 2, 9, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#ffd23d';
    ctx.beginPath(); ctx.arc(sx, sy, 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ffd23d'; ctx.lineWidth = 3;
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(sx + Math.cos(a) * 15, sy + Math.sin(a) * 15); ctx.lineTo(sx + Math.cos(a) * 20, sy + Math.sin(a) * 20); ctx.stroke();
    }
  }
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 20px Arial, sans-serif';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillText(`DAY ${G.day}`, cx - 72, cy - 12);
  ctx.fillStyle = night ? '#9db4ff' : '#ffd23d';
  ctx.fillText(phaseName(t), cx - 72, cy + 14);
}

function drawHotbar(ctx, G) {
  const slot = CONFIG.hotbarSlot, gap = 8;
  const total = CONFIG.hotbarSlots * slot + (CONFIG.hotbarSlots - 1) * gap;
  const x0 = (1280 - total) / 2, y0 = 800 - slot - 16;
  for (let i = 0; i < CONFIG.hotbarSlots; i++) {
    const x = x0 + i * (slot + gap);
    const item = SLOT_ORDER[i];
    const sel = G.inv.selected === i;
    ctx.fillStyle = sel ? '#ffe9a8' : '#5d3d22';
    ctx.fillRect(x - 3, y0 - 3, slot + 6, slot + 6);
    woodPanel(ctx, x, y0, slot, slot);
    drawItemIcon(ctx, item, x + slot / 2, y0 + 26);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(G.inv[item] || 0), x + slot / 2, y0 + slot - 16);
    ctx.fillStyle = '#ffe9a8';
    ctx.font = 'bold 12px Arial, sans-serif';
    ctx.fillText(ITEM_DEFS[item].name, x + slot / 2, y0 + slot - 34);
    ctx.fillStyle = '#c9a86a';
    ctx.font = 'bold 13px Arial, sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText(String(i + 1), x + 6, y0 + 12);
  }
}

function drawBuildBar(ctx, G) {
  const cardW = 268, cardH = 92, gap = 12;
  const total = RECIPES.length * cardW + (RECIPES.length - 1) * gap;
  const x0 = (1280 - total) / 2, y0 = 800 - 66 - 16 - cardH - 14;
  // Title strip.
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = 'bold 24px Arial, sans-serif';
  ctx.fillStyle = '#ffe9a8';
  ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(40,25,10,0.9)';
  ctx.strokeText('BUILD — CLICK A CARD, THEN CLICK THE GROUND  (B to close)', 640, y0 - 18);
  ctx.fillText('BUILD — CLICK A CARD, THEN CLICK THE GROUND  (B to close)', 640, y0 - 18);
  for (let i = 0; i < RECIPES.length; i++) {
    const r = RECIPES[i];
    const x = x0 + i * (cardW + gap);
    const sel = G.buildSel === i;
    const afford = Object.entries(r.cost).every(([k, v]) => (G.inv[k] || 0) >= v);
    ctx.fillStyle = sel ? '#ffe9a8' : '#5d3d22';
    ctx.fillRect(x - 3, y0 - 3, cardW + 6, cardH + 6);
    woodPanel(ctx, x, y0, cardW, cardH);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillStyle = afford ? '#ffe9a8' : '#ff9a8a';
    ctx.font = 'bold 24px Arial, sans-serif';
    ctx.fillText(`${i + 1} · ${r.name}`, x + 12, y0 + 22);
    ctx.fillStyle = '#fff';
    ctx.font = 'bold 22px Arial, sans-serif';
    ctx.fillText(costText(r.cost), x + 12, y0 + 52);
    ctx.fillStyle = '#c9a86a';
    ctx.font = 'bold 17px Arial, sans-serif';
    ctx.fillText(r.desc, x + 12, y0 + 76);
  }
}

export function drawItemIcon(ctx, item, x, y) {
  ctx.save();
  ctx.translate(x, y);
  if (item === 'wood') {
    ctx.fillStyle = '#8a5a2b'; ctx.fillRect(-14, -6, 28, 12);
    ctx.fillStyle = '#c9a86a'; ctx.beginPath(); ctx.arc(14, 0, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d3d22'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(14, 0, 3, 0, Math.PI * 2); ctx.stroke();
  } else if (item === 'stone') {
    ctx.fillStyle = '#8d9299';
    ctx.beginPath(); ctx.moveTo(-14, 8); ctx.lineTo(-8, -10); ctx.lineTo(8, -12); ctx.lineTo(15, 6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b9bec4';
    ctx.beginPath(); ctx.moveTo(-8, -10); ctx.lineTo(8, -12); ctx.lineTo(2, 2); ctx.closePath(); ctx.fill();
  } else if (item === 'berries') {
    ctx.fillStyle = '#c0392b';
    ctx.beginPath(); ctx.arc(-6, 2, 8, 0, Math.PI * 2); ctx.arc(7, -3, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ff6b5e';
    ctx.beginPath(); ctx.arc(-8, 0, 2.5, 0, Math.PI * 2); ctx.arc(5, -5, 2.5, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'fibre') {
    ctx.strokeStyle = '#c9a86a'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    for (let i = -1; i <= 1; i++) { ctx.beginPath(); ctx.moveTo(i * 8, 10); ctx.lineTo(i * 9, -12); ctx.stroke(); }
  } else if (item === 'torch') {
    ctx.fillStyle = '#6b4a2a'; ctx.fillRect(-3, -2, 6, 14);
    ctx.fillStyle = '#ff8c1e'; ctx.beginPath(); ctx.ellipse(0, -10, 7, 11, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.ellipse(0, -8, 3.5, 6, 0, 0, Math.PI * 2); ctx.fill();
  } else if (item === 'meal') {
    ctx.fillStyle = '#d35400'; ctx.beginPath(); ctx.ellipse(0, 2, 13, 8, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#8a4a1a'; ctx.beginPath(); ctx.ellipse(0, -2, 9, 5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffd23d'; ctx.beginPath(); ctx.arc(4, -4, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

export function drawTitle(ctx, G) {
  // Painted island backdrop: the world itself, dimmed.
  ctx.fillStyle = 'rgba(10,20,12,0.55)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 96px Georgia, serif';
  ctx.lineWidth = 10; ctx.strokeStyle = 'rgba(40,25,10,0.9)';
  ctx.strokeText('EMBERWAKE', 640, 210);
  ctx.fillText('EMBERWAKE', 640, 210);
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 32px Georgia, serif';
  ctx.fillText('One Night on Ashen Isle', 640, 286);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 24px Arial, sans-serif';
  const lines = [
    'Shipwrecked at dawn. Gather wood, stone, berries and fibre.',
    'Build a campfire before dark — the Gloom Hounds come at night.',
    'Survive the nights. Eat. Keep the fire lit.',
  ];
  lines.forEach((l, i) => ctx.fillText(l, 640, 360 + i * 36));
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 22px Arial, sans-serif';
  ctx.fillText('WASD move · Shift sprint · E gather · Click / Space swing axe', 640, 500);
  ctx.fillText('B build · C cook at a campfire · F eat · 1–6 select · Esc pause', 640, 534);
  const blink = 0.6 + 0.4 * Math.sin(G.animT * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 34px Arial, sans-serif';
  ctx.fillText('CLICK OR PRESS ENTER TO BEGIN', 640, 620);
  ctx.globalAlpha = 1;
}

export function drawDead(ctx, G) {
  ctx.fillStyle = 'rgba(8,6,10,0.78)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ff8a7a';
  ctx.font = 'bold 72px Georgia, serif';
  ctx.fillText('THE ISLE KEEPS YOU', 640, 300);
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 32px Arial, sans-serif';
  ctx.fillText(`Nights survived: ${G.nightsSurvived}   ·   Structures built: ${G.stats.built}   ·   Hounds driven off: ${G.combat.hits}`, 640, 390);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('Score = nights survived + structures built', 640, 440);
  const blink = 0.6 + 0.4 * Math.sin(G.animT * 4);
  ctx.globalAlpha = blink;
  ctx.fillStyle = '#ffd23d';
  ctx.font = 'bold 30px Arial, sans-serif';
  ctx.fillText('PRESS R TO TRY AGAIN', 640, 520);
  ctx.globalAlpha = 1;
}

export function drawPaused(ctx) {
  ctx.fillStyle = 'rgba(8,10,8,0.6)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = '#ffe9a8';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.fillText('PAUSED', 640, 380);
  ctx.fillStyle = '#fff';
  ctx.font = 'bold 26px Arial, sans-serif';
  ctx.fillText('Esc to resume', 640, 450);
}
