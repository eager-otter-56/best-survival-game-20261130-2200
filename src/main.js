// main.js — boot, the game loop and the state machine (title / play / dead).
// Everything else is a specialist module; this file just owns the clock and
// routes each frame and each button press to the right one of them.

import { VIEW_W, VIEW_H, ZOOM, WORLD_W, WORLD_H, DAY_START, CYCLE_SECONDS } from './config.js';
import { createWorld, stepClock, phaseAt, daylight } from './world.js';
import { createPlayer, stepPlayer } from './player.js';
import { createInventory, tryGather, eatSelected, tryCook } from './gathering.js';
import { createBuildState, updateGhost, tryPlace, cycleBuilding } from './building.js';
import { startSwing } from './combat.js';
import { stepCreatures, spawnDirector } from './creatures.js';
import { createEffects, stepEffects, ember } from './effects.js';
import { createWeather, stepWeather } from './weather.js';
import { createAudio } from './audio.js';
import { createInput } from './input.js';
import { makeCamera, updateCamera, drawWorld } from './render.js';
import { drawHud, drawTitleScreen, drawDeathScreen } from './hud.js';
import { stageShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

export function createState(seed) {
  const world = createWorld(seed);
  world.clock = CYCLE_SECONDS * DAY_START;
  const player = createPlayer(WORLD_W / 2, WORLD_H / 2);
  const state = {
    world, player,
    inventory: createInventory(),
    build: createBuildState(),
    creatures: [],
    fx: createEffects(),
    weather: createWeather(),
    audio: createAudio(),
    input: null,
    camera: makeCamera(),
    mode: 'title', // title | play | dead
    time: 0,
    builtCount: 0,
    spawnTimer: 2,
    banner: null,
    daylightCache: 1,
  };
  state.camera.x = player.x;
  state.camera.y = player.y;
  return state;
}

let state = createState(1);
state.input = createInput(canvas);

function resetGame(seed) {
  const input = state.input;
  const audio = state.audio;
  state = createState(seed || 1);
  state.input = input;
  state.audio = audio;
  state.mode = 'play';
}

function setBanner(title, sub) {
  state.banner = { title, sub, life: 3.4, maxLife: 3.4 };
}

function handlePress(name) {
  const s = state;
  if (s.mode === 'title') {
    if (name === 'confirm' || name === 'click') { s.mode = 'play'; s.audio.unlock(); }
    return;
  }
  if (s.mode === 'dead') {
    if (name === 'retry' || name === 'confirm') resetGame((Math.random() * 9999) | 0);
    return;
  }
  if (name.startsWith('slot')) s.inventory.selected = Number(name.slice(4));
  else if (name === 'wheelDown') s.inventory.selected = (s.inventory.selected % 6) + 1;
  else if (name === 'wheelUp') s.inventory.selected = ((s.inventory.selected + 4) % 6) + 1;
  else if (name === 'gather') tryGather(s);
  else if (name === 'eat') eatSelected(s);
  else if (name === 'cook') tryCook(s);
  else if (name === 'buildToggle') { s.build.open = !s.build.open; s.audio.tick(); }
  else if (name === 'cycleBuild' && s.build.open) cycleBuilding(s, 1);
  else if (name === 'swing') startSwing(s);
  else if (name === 'escape') { s.build.open = false; }
  else if (name === 'click') {
    s.audio.unlock();
    if (s.build.open) tryPlace(s);
    else startSwing(s);
  }
}

function step(dt) {
  const s = state;
  s.time += dt;
  for (const name of s.input.drainPresses()) handlePress(name);

  // mouse in world space (aim + build ghost)
  s.input.mouseWorldX = s.camera.x + (s.input.mouseX - VIEW_W / 2) / ZOOM;
  s.input.mouseWorldY = s.camera.y + (s.input.mouseY - VIEW_H / 2) / ZOOM;
  s.player.aimAngle = Math.atan2(s.input.mouseWorldY - s.player.y, s.input.mouseWorldX - s.player.x);

  if (s.mode === 'play') {
    const event = stepClock(s.world, dt);
    if (event === 'newDay') {
      setBanner(`DAY ${s.world.day} — YOU SURVIVED THE NIGHT`, `Nights survived: ${s.world.nightsSurvived}`);
      s.audio.dawn();
    }
    stepPlayer(s.player, s.world, s.input, dt);
    stepCreatures(s, dt);
    spawnDirector(s, dt);
    if (s.build.open) updateGhost(s);
    // campfires breathe embers into the night air
    for (const st of s.world.structures) {
      if (st.kind === 'campfire' && Math.random() < dt * 9) ember(s.fx, st.x, st.y + 4);
      if (st.kind === 'torchpost' && Math.random() < dt * 4) ember(s.fx, st.x, st.y - 36);
    }
    if (s.player.dead) { s.mode = 'dead'; }
  }
  stepWeather(s.weather, dt, s.fx, {
    camX: s.camera.x - VIEW_W / ZOOM / 2, camY: s.camera.y - VIEW_H / ZOOM / 2,
    w: VIEW_W / ZOOM, h: VIEW_H / ZOOM,
  });
  stepEffects(s.fx, dt);
  if (s.banner) { s.banner.life -= dt; if (s.banner.life <= 0) s.banner = null; }
  s.daylightCache = daylight(s.world);
  updateCamera(s.camera, s.player);
}

function frame() {
  drawWorld(ctx, state);
  drawHud(ctx, state);
  if (state.mode === 'title') drawTitleScreen(ctx, state);
  if (state.mode === 'dead') drawDeathScreen(ctx, state);
}

// screenshot staging: ?shot=cover|build|night|dawn&seed=1 renders one honest frame
const params = new URLSearchParams(location.search);
const shotName = params.get('shot');
if (shotName) {
  resetGame(Number(params.get('seed') || 1));
  stageShot(state, shotName);
  state.camera.x = state.player.x;
  state.camera.y = state.player.y;
  // settle a fifth of a second of embers, ripples and label drift so the still has
  // life, without letting the staged telegraphs (crouch, pawing) fire early
  for (let i = 0; i < 6; i += 1) step(1 / 30);
  state.banner = state.banner && state.banner.life > 90 ? state.banner : state.banner;
  frame();
  window.__shotReady = true;
} else {
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    step(dt);
    frame();
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

// hooks for the automated play-test (not used by the game itself)
window.__EW = {
  get state() { return state; },
  resetGame, stageShot, step, frame, handlePress,
};
