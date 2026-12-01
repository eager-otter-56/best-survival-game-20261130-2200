// main.js — boot, the game loop, and the state machine (title → play →
// dead). One clear job: own the frame, the clock, and the transitions.
import { CONFIG } from './config.js';
import { createWorld, phaseName, isNight, regrowNodes } from './world.js';
import { createPlayer, updatePlayer, eatSelected } from './player.js';
import { spawnHounds, updateHounds } from './creatures.js';
import { createInventory, createLabels, updateLabels, updateGathering, addLabel } from './gathering.js';
import { updateBuilding, updateCooking } from './building.js';
import { createCombat, updateCombat } from './combat.js';
import { createRenderer, render } from './render.js';
import { drawHUD, drawTitle, drawDead, drawPaused } from './hud.js';
import { createInput } from './input.js';
import { createAudio } from './audio.js';
import { applyShot } from './shots.js';
import { mulberry32 } from './random.js';

const canvas = document.getElementById('game');
canvas.width = CONFIG.canvasW;
canvas.height = CONFIG.canvasH;
const params = new URLSearchParams(location.search);
const seed = parseInt(params.get('seed') || '1', 10) || 1;
const shot = params.get('shot');
const shotSeed = parseInt(params.get('shotseed') || '7', 10) || 7;

const G = {
  state: 'title', // title | play | dead
  paused: false,
  day: 1,
  timeOfDay: 0.02, // Day 1 starts at dawn
  nightsSurvived: 0,
  animT: 0,
  bannerT: 0, bannerText: '', bannerSub: '',
  raining: false, rainTimer: 18,
  buildMode: false, buildSel: 0, ghost: null,
  nearNode: null,
  camX: CONFIG.worldW / 2, camY: CONFIG.worldH / 2 + 40, camZoom: CONFIG.cameraZoom,
  stats: { gathered: 0, built: 0, cooked: 0 },
  shotMode: null,
  duskSpawned: false, dayHoundSpawned: false,
};
G.world = createWorld(seed);
G.player = createPlayer(CONFIG.worldW / 2, CONFIG.worldH / 2 + 40);
G.inv = createInventory();
G.labels = createLabels();
G.combat = createCombat();
G.hounds = [];
G.input = createInput(canvas);
G.audio = createAudio();
G.renderer = createRenderer(canvas);
// Precomputed ground mottling so the grass is identical every load.
{
  const rng = mulberry32(seed * 31 + 5);
  G.groundRng = [];
  for (let i = 0; i < 520; i++) {
    G.groundRng.push(rng() * CONFIG.worldW, rng() * CONFIG.worldH);
  }
}

function resetGame() {
  G.world = createWorld(seed);
  G.player = createPlayer(CONFIG.worldW / 2, CONFIG.worldH / 2 + 40);
  G.inv = createInventory();
  G.labels = createLabels();
  G.combat = createCombat();
  G.hounds = [];
  G.day = 1; G.timeOfDay = 0.02; G.nightsSurvived = 0;
  G.buildMode = false; G.ghost = null;
  G.stats = { gathered: 0, built: 0, cooked: 0 };
  G.state = 'play';
  G.duskSpawned = false; G.dayHoundSpawned = false;
  G.bannerT = 0;
  const rng = mulberry32(seed * 31 + 5);
  G.groundRng = [];
  for (let i = 0; i < 520; i++) G.groundRng.push(rng() * CONFIG.worldW, rng() * CONFIG.worldH);
}

function advanceClock(dt) {
  const prev = G.timeOfDay;
  G.timeOfDay += dt / CONFIG.dayLength;
  if (G.timeOfDay >= 1) {
    G.timeOfDay -= 1;
    G.day++;
    G.nightsSurvived++;
    G.bannerText = `DAY ${G.day} — YOU SURVIVED THE NIGHT`;
    G.bannerSub = `Nights survived: ${G.nightsSurvived}`;
    G.bannerT = 4;
    G.audio.dawn();
    regrowNodes(G.world, mulberry32(seed * 97 + G.day));
    G.duskSpawned = false; G.dayHoundSpawned = false;
  }
  // Dusk: the hounds arrive.
  if (!G.duskSpawned && prev < 0.5 && G.timeOfDay >= 0.5) {
    G.duskSpawned = true;
    G.hounds.push(...spawnHounds(G.world, G.player, CONFIG.houndSpawnNight, mulberry32(seed * 13 + G.day)));
  }
  // Night: keep up to three hounds hunting.
  if (isNight(G.timeOfDay) && G.hounds.length < 2 && Math.random() < dt * 0.05) {
    G.hounds.push(...spawnHounds(G.world, G.player, 1, mulberry32((seed + G.day * 7 + Math.floor(G.animT)) >>> 0)));
  }
  // Day: a single hound sometimes lurks at the treeline.
  if (!G.dayHoundSpawned && phaseName(G.timeOfDay) === 'DAY' && G.timeOfDay > 0.15) {
    G.dayHoundSpawned = true;
    G.hounds.push(...spawnHounds(G.world, G.player, CONFIG.houndSpawnDay, mulberry32(seed * 29 + G.day)));
  }
  if (G.bannerT > 0) G.bannerT -= dt;
  // Rain squalls: every ~20 s, a few seconds of rain.
  G.rainTimer -= dt;
  if (G.rainTimer <= 0) {
    G.raining = !G.raining;
    G.rainTimer = G.raining ? 5 + Math.random() * 4 : 16 + Math.random() * 12;
  }
}

function updateCamera(dt) {
  const p = G.player;
  if (G.shotMode) return; // shots lock the camera
  const targetZoom = CONFIG.cameraZoom;
  G.camZoom += (targetZoom - G.camZoom) * Math.min(1, dt * 3);
  const tx = Math.max(380, Math.min(CONFIG.worldW - 380, p.x));
  const ty = Math.max(260, Math.min(CONFIG.worldH - 260, p.y));
  G.camX += (tx - G.camX) * Math.min(1, dt * 5);
  G.camY += (ty - G.camY) * Math.min(1, dt * 5);
}

function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, (now - (frame.last || now)) / 1000 || 0.016);
  frame.last = now;
  G.animT += dt;
  const input = G.input;
  // Mouse position in world space (for the build ghost and the axe aim).
  input.mouseWorldX = G.camX + (input.mouseX - CONFIG.canvasW / 2) / G.camZoom;
  input.mouseWorldY = G.camY + (input.mouseY - CONFIG.canvasH / 2) / G.camZoom;

  if (G.state === 'title') {
    if (input.clicked || input.pressed('Enter') || input.pressed('Space')) {
      G.audio.ensure();
      G.state = 'play';
    }
  } else if (G.state === 'play') {
    if (input.pressed('Escape') && !G.buildMode) G.paused = !G.paused;
    if (!G.paused && !G.shotMode) {
      advanceClock(dt);
      updatePlayer(G.player, input, G.world, G.timeOfDay, dt, G.audio);
      updateGathering(G, dt);
      updateBuilding(G, dt);
      updateCooking(G);
      updateCombat(G, dt);
      G.hounds = updateHounds(G.hounds, G.player, G.world, dt, G.audio);
      G.labels = updateLabels(G.labels, dt);
      // Hotbar selection.
      for (let i = 0; i < 6; i++) if (input.pressed('Digit' + (i + 1)) && !G.buildMode) G.inv.selected = i;
      if (input.pressed('KeyF')) {
        const before = G.player.hunger;
        if (eatSelected(G.player, G.inv, G.audio)) {
          const gain = Math.round(G.player.hunger - before);
          if (gain > 0) addLabel(G.labels, G.player.x, G.player.y - 110, `+${gain} HUNGER`, '#ffb347');
        }
      }
      if (G.player.dead) { G.state = 'dead'; G.audio.stopFire(); }
      // Campfire crackle while near one.
      const nearFire = G.world.structures.some((s) => s.kind === 'campfire' && Math.hypot(s.x - G.player.x, s.y - G.player.y) < 260);
      if (nearFire) G.audio.startFire(); else G.audio.stopFire();
    }
  } else if (G.state === 'dead') {
    if (input.pressed('KeyR') || input.clicked) resetGame();
  }
  updateCamera(dt);
  render(G.renderer, G);
  const ctx = G.renderer.ctx;
  if (G.state === 'title') drawTitle(ctx, G);
  else {
    drawHUD(ctx, G);
    if (G.state === 'dead') drawDead(ctx, G);
    else if (G.paused) drawPaused(ctx);
  }
  input.endFrame();
}

// Deterministic shot staging happens after first paint so the scene settles.
if (shot) {
  applyShot(G, shot);
  // Freeze the staged moment: the shot is a still, not a live game.
  const frozen = G;
  frozen.animT = 1.2;
  // Keep flames and fireflies alive for the screenshot by advancing a little.
  setTimeout(() => { frozen.animT = 2.0; }, 50);
} else {
  // Title screen over a live island backdrop.
  G.state = 'title';
}
requestAnimationFrame(frame);
// Expose a hook for automated play-tests.
window.__emberwake = G;
