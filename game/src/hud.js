// hud.js — the wooden-sign HUD: HEALTH and HUNGER bars with numbers, the sun/moon
// dial, the weather badge, the six-slot hotbar, the build bar, and the banners and
// title/death screens. Same wood-and-parchment art as the world it sits on.

import { COLORS, ITEMS, BUILDINGS } from './config.js';
import { phaseAt } from './world.js';
import { costText } from './building.js';
import { weatherLabel } from './weather.js';

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = COLORS.woodPanel;
  ctx.strokeStyle = COLORS.woodPanelEdge;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 10); ctx.fill(); ctx.stroke();
}

function bar(ctx, x, y, w, label, value, max, color, ghost, warn) {
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(label, x, y + 17);
  const bx = x + 104; const bw = w - 104 - 44;
  ctx.fillStyle = 'rgba(0,0,0,0.55)';
  ctx.beginPath(); ctx.roundRect(bx, y + 2, bw, 17, 6); ctx.fill();
  if (ghost !== null && ghost > value) {
    ctx.fillStyle = 'rgba(255,235,210,0.75)';
    ctx.beginPath(); ctx.roundRect(bx, y + 2, bw * (ghost / max), 17, 6); ctx.fill();
  }
  ctx.fillStyle = warn && Math.sin(performance.now() / 130) > 0 ? '#ff3b26' : color;
  ctx.beginPath(); ctx.roundRect(bx, y + 2, Math.max(0, bw * (value / max)), 17, 6); ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 17px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText(String(Math.ceil(value)), x + w - 6, y + 17);
}

const ITEM_ICONS = {
  wood: (ctx, x, y) => { ctx.strokeStyle = '#a4713a'; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x - 11, y + 8); ctx.lineTo(x + 11, y - 8); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 11, y - 2); ctx.lineTo(x + 9, y - 14); ctx.stroke(); },
  stone: (ctx, x, y) => { ctx.fillStyle = '#a7adb6'; ctx.beginPath(); ctx.ellipse(x, y, 12, 9, 0, 0, 6.29); ctx.fill(); },
  berry: (ctx, x, y) => { ctx.fillStyle = '#c93b57'; for (const [dx, dy] of [[-7, 3], [6, 4], [0, -7]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 6, 0, 6.29); ctx.fill(); } },
  fibre: (ctx, x, y) => { ctx.strokeStyle = '#d8c95e'; ctx.lineWidth = 4; ctx.lineCap = 'round'; for (let i = -1; i <= 1; i += 1) { ctx.beginPath(); ctx.moveTo(x + i * 7, y + 11); ctx.lineTo(x + i * 9, y - 11); ctx.stroke(); } },
  torch: (ctx, x, y) => { ctx.strokeStyle = '#7d5a30'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(x, y + 12); ctx.lineTo(x, y - 4); ctx.stroke(); ctx.fillStyle = '#ff7b24'; ctx.beginPath(); ctx.ellipse(x, y - 11, 6, 10, 0, 0, 6.29); ctx.fill(); ctx.fillStyle = '#ffd23e'; ctx.beginPath(); ctx.ellipse(x, y - 9, 3, 6, 0, 0, 6.29); ctx.fill(); },
  meal: (ctx, x, y) => { ctx.fillStyle = '#e8e2d2'; ctx.beginPath(); ctx.ellipse(x, y + 4, 13, 7, 0, 0, 6.29); ctx.fill(); ctx.fillStyle = '#c95f38'; ctx.beginPath(); ctx.ellipse(x, y - 2, 9, 6, 0, 0, 6.29); ctx.fill(); ctx.fillStyle = '#7fae4c'; ctx.beginPath(); ctx.ellipse(x - 5, y - 5, 4, 3, 0, 0, 6.29); ctx.fill(); },
};

export function drawHud(ctx, state) {
  const p = state.player;
  panel(ctx, 16, 14, 348, 66);
  bar(ctx, 30, 24, 320, '❤ HEALTH', p.health, 100, '#e5483c', p.ghostHealth, p.health < 30);
  bar(ctx, 30, 50, 320, '🍗 HUNGER', p.hunger, 100, '#f0a13c', null, p.hunger < 30);

  // day / phase dial + weather badge, top right
  panel(ctx, 976, 14, 288, 66);
  const phase = phaseAt(state.world);
  const dl = state.daylightCache;
  ctx.fillStyle = phase.id === 'night' ? '#cfd8ff' : '#ffd23e';
  ctx.beginPath(); ctx.arc(1004, 47, 15, 0, 6.29); ctx.fill();
  if (phase.id === 'night') { ctx.fillStyle = COLORS.woodPanel; ctx.beginPath(); ctx.arc(1011, 42, 12, 0, 6.29); ctx.fill(); }
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'left';
  ctx.fillText(`DAY ${state.world.day} — ${phase.label}`, 1028, 42);
  ctx.font = 'bold 16px sans-serif';
  ctx.fillStyle = state.weather.mode === 'rain' ? '#a8d4f0' : '#ffe9a8';
  ctx.fillText(state.weather.mode === 'rain' ? '🌧 ' + weatherLabel(state.weather) : '☀ ' + weatherLabel(state.weather), 1028, 66);
  void dl;

  drawHotbar(ctx, state);
  if (state.build.open) drawBuildBar(ctx, state);
  if (state.banner) drawBanner(ctx, state);
  // controls reminder, small and out of the way
  ctx.fillStyle = 'rgba(245,230,189,0.66)';
  ctx.font = '14px sans-serif'; ctx.textAlign = 'right';
  ctx.fillText('WASD move · E gather · B build · F eat · C cook · Click/Space axe', 1264, 788);
}

function drawHotbar(ctx, state) {
  const inv = state.inventory;
  const slotW = 74; const gap = 8;
  const total = ITEMS.length * slotW + (ITEMS.length - 1) * gap;
  const x0 = (1280 - total) / 2; const y = 800 - 92;
  for (const item of ITEMS) {
    const x = x0 + (item.slot - 1) * (slotW + gap);
    panel(ctx, x, y, slotW, 76);
    if (inv.selected === item.slot) {
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.roundRect(x - 3, y - 3, slotW + 6, 82, 12); ctx.stroke();
    }
    ITEM_ICONS[item.id](ctx, x + slotW / 2, y + 30);
    ctx.fillStyle = COLORS.parchment;
    ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'center';
    ctx.fillText(item.label, x + slotW / 2, y + 58);
    ctx.font = 'bold 19px sans-serif'; ctx.textAlign = 'right';
    ctx.fillStyle = '#ffffff';
    ctx.fillText(String(inv.counts[item.id] || 0), x + slotW - 7, y + 22);
    ctx.font = 'bold 12px sans-serif'; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(245,230,189,0.7)';
    ctx.fillText(String(item.slot), x + 7, y + 20);
  }
}

function drawBuildBar(ctx, state) {
  const bw = 660; const bh = 86;
  const x = (1280 - bw) / 2; const y = 800 - 92 - bh - 12;
  panel(ctx, x, y, bw, bh);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = 'bold 16px sans-serif'; ctx.textAlign = 'center';
  ctx.fillText('BUILD — Tab cycles · Click to place · B closes', 640, y + 21);
  BUILDINGS.forEach((b, i) => {
    const bx = x + 14 + i * 160;
    const afford = Object.entries(b.cost).every(([id, n]) => (state.inventory.counts[id] || 0) >= n);
    if (state.build.choice === i) {
      ctx.strokeStyle = '#ffd23e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.roundRect(bx - 4, y + 28, 148, 50, 8); ctx.stroke();
    }
    ctx.fillStyle = afford ? '#ffffff' : 'rgba(255,255,255,0.4)';
    ctx.font = 'bold 14px sans-serif';
    ctx.fillText(b.label, bx + 70, y + 50);
    ctx.font = '12px sans-serif';
    ctx.fillStyle = afford ? '#ffe9a8' : 'rgba(255,233,168,0.45)';
    ctx.fillText(costText(b), bx + 70, y + 68);
  });
}

function drawBanner(ctx, state) {
  const b = state.banner;
  const alpha = Math.min(1, b.life / 0.5, (b.maxLife - 0) / 1);
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, alpha));
  ctx.fillStyle = 'rgba(24,18,10,0.72)';
  ctx.beginPath(); ctx.roundRect(290, 96, 700, 74, 12); ctx.fill();
  ctx.strokeStyle = COLORS.woodPanelEdge; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(290, 96, 700, 74, 12); ctx.stroke();
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 30px Georgia, serif'; ctx.textAlign = 'center';
  ctx.fillText(b.title, 640, 130);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = '17px sans-serif';
  ctx.fillText(b.sub || '', 640, 156);
  ctx.restore();
}

export function drawTitleScreen(ctx, state) {
  ctx.fillStyle = 'rgba(10,14,26,0.45)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.fillText('EMBERWAKE', 640, 240);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = '26px Georgia, serif';
  ctx.fillText('One Night on Ashen Isle', 640, 286);
  ctx.font = '19px sans-serif';
  ctx.fillText('Gather by day. Build before dusk. Keep the fire — and yourself — alive till dawn.', 640, 348);
  ctx.font = '17px sans-serif';
  ctx.fillStyle = 'rgba(245,230,189,0.9)';
  ctx.fillText('WASD / arrows — move · Shift — sprint · E — gather · Mouse + Click / Space — swing axe', 640, 420);
  ctx.fillText('B — build (campfire, wall, spikes, torch) · 1–6 — choose slot · F — eat · C — cook at a campfire', 640, 448);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 23px sans-serif';
  ctx.fillText('Click or press Enter to start', 640, 520);
}

export function drawDeathScreen(ctx, state) {
  ctx.fillStyle = 'rgba(16,6,6,0.62)';
  ctx.fillRect(0, 0, 1280, 800);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff6a55';
  ctx.font = 'bold 56px Georgia, serif';
  ctx.fillText('THE ISLE KEEPS YOU', 640, 320);
  ctx.fillStyle = COLORS.parchment;
  ctx.font = '24px sans-serif';
  ctx.fillText(`Nights survived: ${state.world.nightsSurvived} · Structures built: ${state.builtCount}`, 640, 376);
  ctx.fillStyle = '#ffd23e';
  ctx.font = 'bold 21px sans-serif';
  ctx.fillText('Press R to try another night', 640, 440);
}
