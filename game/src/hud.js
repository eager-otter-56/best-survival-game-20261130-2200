// hud.js — health/hunger bars, sun/moon dial, hotbar, build bar, banners.
// One job: every readout, drawn in the same wood-sign art as the world.
import { CONFIG, phaseAt, clamp } from './config.js';
import { recipeCostText, canAfford } from './building.js';

function woodPanel(ctx, x, y, w, h) {
  ctx.fillStyle = '#7a5a30';
  ctx.fillRect(x - 3, y - 3, w + 6, h + 6);
  ctx.fillStyle = '#a87c4a';
  ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = '#5d3f22';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 1, y + 1, w - 2, h - 2);
}

function drawHeart(ctx, x, y, size, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -5, -10, 0, -4);
  ctx.bezierCurveTo(5, -10, 9, -3, 0, 5);
  ctx.fill();
  ctx.restore();
}

function drawDrumstick(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.fillStyle = '#c98a4a';
  ctx.beginPath(); ctx.ellipse(0, 0, size * 0.5, size * 0.38, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#f0e0c0';
  ctx.lineWidth = size * 0.16;
  ctx.beginPath(); ctx.moveTo(size * 0.4, size * 0.2); ctx.lineTo(size * 0.9, size * 0.6); ctx.stroke();
  ctx.fillStyle = '#f0e0c0';
  ctx.beginPath(); ctx.arc(size * 0.95, size * 0.65, size * 0.16, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawBar(ctx, x, y, w, h, value, color, bg, label, icon, pulse) {
  woodPanel(ctx, x, y, w, h + 22);
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#fff3d0';
  ctx.fillText(label, x + 34, y + 11);
  if (icon === 'heart') drawHeart(ctx, x + 18, y + 11, 18, '#ff5a5a');
  else drawDrumstick(ctx, x + 16, y + 8, 14);
  // Bar track.
  ctx.fillStyle = bg;
  ctx.fillRect(x + 8, y + 24, w - 16, h - 6);
  const frac = clamp(value / 100, 0, 1);
  const pulseScale = pulse ? 1 + Math.sin(Date.now() / 120) * 0.08 : 1;
  ctx.fillStyle = color;
  ctx.fillRect(x + 8, y + 24, (w - 16) * frac * pulseScale, h - 6);
  ctx.strokeStyle = 'rgba(0,0,0,0.45)';
  ctx.lineWidth = 2;
  ctx.strokeRect(x + 8, y + 24, w - 16, h - 6);
  // Numeric value, right aligned.
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'right';
  ctx.fillStyle = '#ffffff';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20,16,8,0.8)';
  const txt = String(Math.round(value));
  ctx.strokeText(txt, x + w - 10, y + 12);
  ctx.fillText(txt, x + w - 10, y + 12);
  ctx.textAlign = 'left';
}

export function drawHud(ctx, state) {
  const W = CONFIG.canvasWidth;
  const p = state.player;
  // Top-left: HEALTH + HUNGER in wood-sign panels.
  drawBar(ctx, 18, 16, 300, 22, p.health, '#d9382b', '#4a1410', 'HEALTH', 'heart', false);
  const lowHunger = p.hunger < 50;
  drawBar(ctx, 18, 66, 300, 22, p.hunger, '#e8a020', '#4a2e08', 'HUNGER', 'drumstick', lowHunger);
  if (lowHunger) {
    ctx.save();
    ctx.font = 'bold 15px Georgia, serif';
    ctx.fillStyle = Math.sin(Date.now() / 150) > 0 ? '#ff6a4a' : '#ffd94a';
    ctx.textAlign = 'left';
    ctx.fillText('! HUNGRY — EAT (F) !', 18, 122);
    ctx.restore();
  }
  drawDial(ctx, state);
  drawHotbar(ctx, state);
  if (state.buildMode) drawBuildBar(ctx, state);
  drawHints(ctx, state);
  drawBanner(ctx, state);
}

function drawDial(ctx, state) {
  const W = CONFIG.canvasWidth;
  const cx = W - 110, cy = 56, r = 34;
  const phase = phaseAt(state.world.time);
  // Dial face.
  ctx.fillStyle = 'rgba(20,16,8,0.55)';
  ctx.beginPath(); ctx.arc(cx, cy, r + 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = phase.name === 'NIGHT' ? '#1a2440' : '#ffe9a8';
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2); ctx.fill();
  // Sun/moon marker travelling the dial.
  const frac = state.world.time / CONFIG.cycleSeconds;
  const a = Math.PI + frac * Math.PI;
  const mx = cx + Math.cos(a) * r * 0.82;
  const my = cy + Math.sin(a) * r * 0.82;
  if (phase.name === 'NIGHT') {
    ctx.fillStyle = '#f0ead0';
    ctx.beginPath(); ctx.arc(mx, my, 11, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#1a2440';
    ctx.beginPath(); ctx.arc(mx + 5, my - 3, 9, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath(); ctx.arc(mx, my, 11, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#ff9a2a';
    ctx.lineWidth = 2;
    for (let i = 0; i < 8; i++) {
      const ra = (i / 8) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(mx + Math.cos(ra) * 14, my + Math.sin(ra) * 14);
      ctx.lineTo(mx + Math.cos(ra) * 18, my + Math.sin(ra) * 18);
      ctx.stroke();
    }
  }
  // Day + phase label under the dial.
  ctx.font = 'bold 17px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20,16,8,0.85)';
  const label = `DAY ${state.world.day} — ${phase.name}`;
  ctx.strokeText(label, cx, cy + r + 20);
  ctx.fillStyle = '#fff3d0';
  ctx.fillText(label, cx, cy + r + 20);
  ctx.textAlign = 'left';
}

export function drawSlotIcon(ctx, kind, x, y, size) {
  const s = size;
  ctx.save();
  ctx.translate(x, y);
  if (kind === 'wood') {
    ctx.fillStyle = '#8a6a3b';
    ctx.fillRect(-s * 0.32, -s * 0.12, s * 0.64, s * 0.24);
    ctx.fillStyle = '#a87c4a';
    ctx.beginPath(); ctx.arc(s * 0.32, 0, s * 0.12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#5d3f22';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(s * 0.32, 0, s * 0.12, 0, Math.PI * 2); ctx.stroke();
  } else if (kind === 'stone') {
    ctx.fillStyle = '#8d8d94';
    ctx.beginPath();
    ctx.moveTo(-s * 0.3, s * 0.2); ctx.lineTo(-s * 0.2, -s * 0.28);
    ctx.lineTo(s * 0.18, -s * 0.3); ctx.lineTo(s * 0.32, s * 0.1);
    ctx.lineTo(s * 0.2, s * 0.26); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#b8b8c0';
    ctx.beginPath(); ctx.moveTo(-s * 0.2, -s * 0.28); ctx.lineTo(s * 0.18, -s * 0.3); ctx.lineTo(0, -s * 0.05); ctx.closePath(); ctx.fill();
  } else if (kind === 'berries') {
    ctx.fillStyle = '#e84a5f';
    for (const [bx, by] of [[-0.14, -0.08], [0.16, -0.12], [0, 0.16]]) {
      ctx.beginPath(); ctx.arc(bx * s, by * s, s * 0.16, 0, Math.PI * 2); ctx.fill();
    }
    ctx.strokeStyle = '#3f7a35';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -s * 0.2); ctx.lineTo(s * 0.2, -s * 0.36); ctx.stroke();
  } else if (kind === 'fibre') {
    ctx.strokeStyle = '#7fae4e';
    ctx.lineWidth = 3;
    for (let i = -1; i <= 1; i++) {
      ctx.beginPath(); ctx.moveTo(i * s * 0.16, s * 0.3); ctx.lineTo(i * s * 0.2, -s * 0.3); ctx.stroke();
    }
  } else if (kind === 'torch') {
    ctx.fillStyle = '#6b4a2b';
    ctx.fillRect(-s * 0.05, -s * 0.1, s * 0.1, s * 0.4);
    ctx.fillStyle = '#ff9a2a';
    ctx.beginPath(); ctx.moveTo(0, -s * 0.42); ctx.quadraticCurveTo(s * 0.18, -s * 0.18, 0, -s * 0.06); ctx.quadraticCurveTo(-s * 0.18, -s * 0.18, 0, -s * 0.42); ctx.fill();
    ctx.fillStyle = '#ffd94a';
    ctx.beginPath(); ctx.arc(0, -s * 0.18, s * 0.08, 0, Math.PI * 2); ctx.fill();
  } else if (kind === 'meal') {
    ctx.fillStyle = '#c98a4a';
    ctx.beginPath(); ctx.ellipse(0, 0, s * 0.32, s * 0.24, 0, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#f0e0c0';
    ctx.lineWidth = s * 0.08;
    ctx.beginPath(); ctx.moveTo(s * 0.24, s * 0.12); ctx.lineTo(s * 0.5, s * 0.34); ctx.stroke();
    ctx.fillStyle = '#f0e0c0';
    ctx.beginPath(); ctx.arc(s * 0.52, s * 0.36, s * 0.08, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function drawHotbar(ctx, state) {
  const W = CONFIG.canvasWidth, H = CONFIG.canvasHeight;
  const slots = CONFIG.inventorySlots;
  const slotSize = 62, gap = 10;
  const totalW = slots.length * slotSize + (slots.length - 1) * gap;
  const x0 = (W - totalW) / 2;
  const y0 = H - slotSize - 16;
  for (let i = 0; i < slots.length; i++) {
    const kind = slots[i];
    const x = x0 + i * (slotSize + gap);
    const selected = state.player.selected === i;
    ctx.fillStyle = selected ? '#ffd94a' : '#7a5a30';
    ctx.fillRect(x - 3, y0 - 3, slotSize + 6, slotSize + 6);
    ctx.fillStyle = selected ? '#5d4a2b' : 'rgba(20,16,8,0.72)';
    ctx.fillRect(x, y0, slotSize, slotSize);
    ctx.strokeStyle = selected ? '#fff3d0' : 'rgba(255,243,208,0.4)';
    ctx.lineWidth = selected ? 3 : 1;
    ctx.strokeRect(x + 1, y0 + 1, slotSize - 2, slotSize - 2);
    drawSlotIcon(ctx, kind, x + slotSize / 2, y0 + 26, 40);
    // Count, big and readable at contact-sheet size.
    const count = state.inv[kind] || 0;
    ctx.font = 'bold 20px Georgia, serif';
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(20,16,8,0.9)';
    ctx.strokeText(String(count), x + slotSize - 6, y0 + slotSize - 12);
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(count), x + slotSize - 6, y0 + slotSize - 12);
    // Slot label + hotkey.
    ctx.font = 'bold 11px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#fff3d0';
    ctx.fillText(CONFIG.slotLabels[kind], x + 5, y0 + slotSize - 8);
    ctx.font = 'bold 11px Georgia, serif';
    ctx.fillStyle = 'rgba(255,243,208,0.65)';
    ctx.fillText(String(i + 1), x + 5, y0 + 11);
  }
  ctx.textAlign = 'left';
}

function drawBuildBar(ctx, state) {
  const W = CONFIG.canvasWidth, H = CONFIG.canvasHeight;
  const recipes = CONFIG.recipes;
  const bw = 190, bh = 64, gap = 12;
  const totalW = recipes.length * bw + (recipes.length - 1) * gap;
  const x0 = (W - totalW) / 2;
  const y0 = H - 62 - 16 - bh - 14;
  ctx.font = 'bold 16px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = '#fff3d0';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20,16,8,0.85)';
  ctx.strokeText('BUILD  —  click a recipe, then click the ground  (B to close)', W / 2, y0 - 12);
  ctx.fillText('BUILD  —  click a recipe, then click the ground  (B to close)', W / 2, y0 - 12);
  for (let i = 0; i < recipes.length; i++) {
    const r = recipes[i];
    const x = x0 + i * (bw + gap);
    const selected = state.buildSel === i;
    const afford = canAfford(state.inv, r.cost);
    woodPanel(ctx, x, y0, bw, bh);
    if (selected) {
      ctx.strokeStyle = '#ffd94a';
      ctx.lineWidth = 4;
      ctx.strokeRect(x - 3, y0 - 3, bw + 6, bh + 6);
    }
    ctx.fillStyle = afford ? '#fff3d0' : '#ff9a8a';
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(`${i + 1}  ${r.name}`, x + 10, y0 + 20);
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillStyle = afford ? '#ffe9a8' : '#ff9a8a';
    ctx.fillText(recipeCostText(r), x + 10, y0 + 42);
    if (!afford) {
      ctx.fillStyle = '#ff6a5a';
      ctx.font = 'bold 12px Georgia, serif';
      ctx.fillText('NEED MORE', x + 10, y0 + 58);
    }
  }
  ctx.textAlign = 'left';
}

function drawHints(ctx, state) {
  if (state.screen !== 'play' || state.buildMode) return;
  const W = CONFIG.canvasWidth;
  ctx.save();
  ctx.font = '15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillStyle = 'rgba(255,243,208,0.9)';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(20,16,8,0.7)';
  const nearFire = state.nearFire;
  const hint = nearFire
    ? 'Near campfire: C to COOK 2 berries into a MEAL  •  F to eat  •  B to build'
    : 'WASD move  •  E gather  •  Click / Space swing axe  •  B build  •  F eat  •  C cook at fire';
  ctx.strokeText(hint, W / 2, 24);
  ctx.fillText(hint, W / 2, 24);
  ctx.restore();
}

function drawBanner(ctx, state) {
  if (!state.banner || state.banner.t <= 0) return;
  const W = CONFIG.canvasWidth;
  const b = state.banner;
  const alpha = Math.min(1, b.t * 2);
  ctx.save();
  ctx.globalAlpha = alpha;
  const y = 210;
  woodPanel(ctx, W / 2 - 330, y - 46, 660, 92);
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 6;
  ctx.strokeStyle = 'rgba(20,16,8,0.9)';
  ctx.strokeText(b.text, W / 2, y - 12);
  ctx.fillStyle = '#ffd94a';
  ctx.fillText(b.text, W / 2, y - 12);
  if (b.sub) {
    ctx.font = 'bold 18px Georgia, serif';
    ctx.fillStyle = '#fff3d0';
    ctx.strokeText(b.sub, W / 2, y + 26);
    ctx.fillText(b.sub, W / 2, y + 26);
  }
  ctx.restore();
}
