// main.js — boot, game loop, state machine (title / play / dawn / dead).
// One job: wire every module together and run the game.
import { CONFIG, phaseAt, isNight, clamp } from './config.js';
import { createInput } from './input.js';
import { sfx, ensureAudio } from './audio.js';
import { createWorld, advanceClock, updateWeather, updateFireflies, regrowNodes, campfireNear } from './world.js';
import { createPlayer, updatePlayer, eatSelected, cookMeal, phaseLabel } from './player.js';
import { spawnHound, spawnNightHounds, updateHounds, livingHounds } from './creatures.js';
import { tryGather, updateLabels } from './gathering.js';
import { tryPlace, updateGhost, canAfford } from './building.js';
import { swingAxe } from './combat.js';
import { drawGame } from './render.js';
import { drawHud } from './hud.js';
import { stageShot } from './shots.js';

export function createState() {
  const world = createWorld(1);
  const state = {
    screen: 'title', // title | play | dead
    world,
    player: createPlayer(1300, 950),
    camera: { x: 660, y: 550 },
    inv: { wood: 0, stone: 0, berries: 0, fibre: 0, torch: 0, meal: 0 },
    hounds: [],
    labels: [],
    dmgNums: [],
    particles: [],
    buildMode: false,
    buildSel: 0,
    ghost: null,
    banner: null,
    flash: 0,
    shake: 0,
    animClock: 0,
    phaseName: 'DAWN',
    score: { nights: 0, built: 0 },
    nearFire: false,
    spawnedDusk: false,
    nightSpawnT: 0,
    paused: false,
    shotMode: false,
  };
  return state;
}

function resetGame(state) {
  const fresh = createState();
  fresh.screen = 'play';
  Object.assign(state, fresh);
  state.screen = 'play';
}

function startGame(state) {
  resetGame(state);
  state.banner = { text: 'DAY 1 — DAWN ON ASHEN ISLE', sub: 'Gather by day. Survive the night.', t: 4 };
  sfx.dawnJingle();
}

function updateCamera(state, dt) {
  const p = state.player;
  const tx = clamp(p.x - CONFIG.canvasWidth / 2, 0, state.world.width - CONFIG.canvasWidth);
  const ty = clamp(p.y - CONFIG.canvasHeight / 2, 0, state.world.height - CONFIG.canvasHeight);
  const k = 1 - Math.pow(0.001, dt);
  state.camera.x += (tx - state.camera.x) * k;
  state.camera.y += (ty - state.camera.y) * k;
  state.shake = Math.max(0, state.shake - dt * 22);
  if (state.shake > 0) {
    state.camera.x += (Math.random() - 0.5) * state.shake;
    state.camera.y += (Math.random() - 0.5) * state.shake;
  }
}

function handleActions(state, input) {
  const p = state.player;
  // One-shot keys: track rising edges via a set on the state.
  const pressed = (code) => {
    if (input.isDown(code) && !state._prevKeys.has(code)) { state._prevKeys.add(code); return true; }
    if (!input.isDown(code)) state._prevKeys.delete(code);
    return false;
  };
  if (pressed('KeyB')) {
    state.buildMode = !state.buildMode;
    if (state.buildMode) state.buildSel = 0;
  }
  if (pressed('KeyE')) tryGather(state);
  if (pressed('KeyF') && eatSelected(state)) sfx.eat();
  if (pressed('KeyC') && state.nearFire && cookMeal(state)) sfx.cook();
  if (pressed('Space')) swingAxe(state);
  if (pressed('Escape')) {
    if (state.buildMode) state.buildMode = false;
    else state.paused = !state.paused;
  }
  for (let i = 0; i < 6; i++) {
    if (pressed(`Digit${i + 1}`)) {
      if (state.buildMode && i < 4) state.buildSel = i;
      else p.selected = i;
    }
  }
  if (input.wheelDelta !== 0) {
    const d = input.wheelDelta;
    input.wheelDelta = 0;
    if (state.buildMode) state.buildSel = (state.buildSel + d + 4) % 4;
    else p.selected = (p.selected + d + 6) % 6;
  }
  // Mouse click: build placement, recipe pick, or axe swing.
  if (input.consumeClick()) {
    ensureAudio();
    if (state.buildMode) {
      if (tryPlace(state, state.buildSel, state.camera.x + input.mouseX, state.camera.y + input.mouseY)) {
        // Placed: stay in build mode so the player can keep building.
      } else {
        // Clicking a recipe in the build bar selects it instead.
        const recipeHit = buildBarHit(state, input.mouseX, input.mouseY);
        if (recipeHit >= 0) state.buildSel = recipeHit;
      }
    } else {
      swingAxe(state);
    }
  }
  // Hotbar click selects a slot.
  if (input.mouseDown && !state._hotbarDown) {
    state._hotbarDown = true;
    const slot = hotbarHit(input.mouseX, input.mouseY);
    if (slot >= 0) p.selected = slot;
  }
  if (!input.mouseDown) state._hotbarDown = false;
}

function buildBarHit(state, mx, my) {
  const W = CONFIG.canvasWidth, H = CONFIG.canvasHeight;
  const bw = 190, bh = 64, gap = 12;
  const totalW = 4 * bw + 3 * gap;
  const x0 = (W - totalW) / 2;
  const y0 = H - 62 - 16 - bh - 14;
  if (my < y0 || my > y0 + bh) return -1;
  for (let i = 0; i < 4; i++) {
    const x = x0 + i * (bw + gap);
    if (mx >= x && mx <= x + bw) return i;
  }
  return -1;
}

function hotbarHit(mx, my) {
  const W = CONFIG.canvasWidth, H = CONFIG.canvasHeight;
  const slotSize = 62, gap = 10;
  const totalW = 6 * slotSize + 5 * gap;
  const x0 = (W - totalW) / 2;
  const y0 = H - slotSize - 16;
  if (my < y0 || my > y0 + slotSize) return -1;
  for (let i = 0; i < 6; i++) {
    const x = x0 + i * (slotSize + gap);
    if (mx >= x && mx <= x + slotSize) return i;
  }
  return -1;
}

function updateSpawns(state, dt) {
  const phase = state.phaseName;
  const p = state.player;
  // Keep one day lurker at the treeline while it is light.
  if ((phase === 'DAY' || phase === 'DAWN') && livingHounds(state).length === 0) {
    const a = Math.random() * Math.PI * 2;
    const h = spawnHound(state, clamp(p.x + Math.cos(a) * 620, 150, state.world.width - 150),
      clamp(p.y + Math.sin(a) * 480, 150, state.world.height - 150), true);
    h.alert = true;
  }
  if (phase === 'DUSK' && !state.spawnedDusk) {
    state.spawnedDusk = true;
    spawnNightHounds(state, CONFIG.hound.duskSpawn);
    state.banner = { text: 'DUSK — THE HOUNDS WAKE', sub: 'Get to the fire. Build what you can.', t: 4 };
    sfx.growl();
  }
  if (phase === 'DUSK' || phase === 'DAY') state.spawnedDusk = phase === 'DUSK' ? state.spawnedDusk : false;
  if (phase === 'NIGHT') {
    state.nightSpawnT += dt;
    if (state.nightSpawnT >= CONFIG.hound.nightSpawnInterval && livingHounds(state).length < CONFIG.hound.maxNight) {
      state.nightSpawnT = 0;
      spawnNightHounds(state, 1);
    }
  }
}

function update(state, input, dt) {
  state.animClock += dt;
  state._prevKeys = state._prevKeys || new Set();
  if (state.screen === 'title') {
    if (input.isDown('Enter') || input.consumeClick()) {
      ensureAudio();
      startGame(state);
    }
    updateCamera(state, dt);
    return;
  }
  if (state.screen === 'dead') {
    if (input.isDown('KeyR') || input.consumeClick()) startGame(state);
    return;
  }
  if (state.paused) {
    if (input.isDown('Escape') && !state._prevKeys.has('Escape')) {
      state._prevKeys.add('Escape');
      state.paused = false;
    }
    if (!input.isDown('Escape')) state._prevKeys.delete('Escape');
    return;
  }
  // Clock + day rollover.
  const newDay = advanceClock(state.world, dt);
  state.phaseName = phaseAt(state.world.time).name;
  if (newDay) {
    state.score.nights = state.world.day - 1;
    state.banner = {
      text: `DAY ${state.world.day} — YOU SURVIVED THE NIGHT`,
      sub: `Nights survived: ${state.score.nights}  •  Structures built: ${state.score.built}`,
      t: 5,
    };
    sfx.dawnJingle();
  }
  if (state.banner) {
    state.banner.t -= dt;
    if (state.banner.t <= 0) state.banner = null;
  }
  updateWeather(state.world, dt, state.phaseName);
  updateFireflies(state.world, dt, state.phaseName === 'NIGHT');
  regrowNodes(state.world, dt);
  state.nearFire = !!campfireNear(state.world, state.player.x, state.player.y, 220);
  updatePlayer(state, input, dt);
  handleActions(state, input);
  updateGhost(state, input);
  updateSpawns(state, dt);
  updateHounds(state, dt);
  updateLabels(state, dt);
  updateCamera(state, dt);
  state.flash = Math.max(0, state.flash - dt * 1.6);
  if (state.player.dead) {
    state.screen = 'dead';
    sfx.death();
  }
}

function drawTitle(ctx, state) {
  const W = CONFIG.canvasWidth, H = CONFIG.canvasHeight;
  drawGame(ctx, state);
  ctx.fillStyle = 'rgba(8,12,28,0.62)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(20,12,4,0.9)';
  ctx.fillStyle = '#ffd94a';
  ctx.font = 'bold 84px Georgia, serif';
  ctx.strokeText('EMBERWAKE', W / 2, 210);
  ctx.fillText('EMBERWAKE', W / 2, 210);
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillStyle = '#fff3d0';
  ctx.strokeText('One Night on Ashen Isle', W / 2, 280);
  ctx.fillText('One Night on Ashen Isle', W / 2, 280);
  ctx.font = '21px Georgia, serif';
  ctx.fillStyle = '#ffe9c0';
  const lines = [
    'Shipwrecked. One keeper. One island. Survive the nights.',
    '',
    'WASD / arrows — move    Shift — sprint    E — gather',
    'Click / Space — swing axe    B — build    F — eat    C — cook at a fire',
    '1–6 — choose a slot    R — retry    Esc — pause',
    '',
    'Gather wood, stone, berries and fibre. Build a campfire,',
    'walls and spike pits before dusk — the Gloom Hounds hunt at night.',
  ];
  lines.forEach((line, i) => ctx.fillText(line, W / 2, 350 + i * 30));
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = Math.sin(state.animClock * 3) > 0 ? '#ffd94a' : '#fff3d0';
  ctx.fillText('Click or press Enter to start', W / 2, 640);
  ctx.textAlign = 'left';
}

function drawDead(ctx, state) {
  const W = CONFIG.canvasWidth, H = CONFIG.canvasHeight;
  drawGame(ctx, state);
  ctx.fillStyle = 'rgba(12,6,6,0.72)';
  ctx.fillRect(0, 0, W, H);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 8;
  ctx.strokeStyle = 'rgba(20,12,4,0.9)';
  ctx.fillStyle = '#ff6a5a';
  ctx.font = 'bold 64px Georgia, serif';
  ctx.strokeText('THE ISLE KEEPS YOU', W / 2, 300);
  ctx.fillText('THE ISLE KEEPS YOU', W / 2, 300);
  ctx.font = 'bold 28px Georgia, serif';
  ctx.fillStyle = '#fff3d0';
  ctx.fillText(`Nights survived: ${state.score.nights}    •    Structures built: ${state.score.built}`, W / 2, 380);
  ctx.font = 'bold 26px Georgia, serif';
  ctx.fillStyle = Math.sin(state.animClock * 3) > 0 ? '#ffd94a' : '#fff3d0';
  ctx.fillText('Press R to try again', W / 2, 470);
  ctx.textAlign = 'left';
}

function drawFrame(ctx, state) {
  if (state.screen === 'title') drawTitle(ctx, state);
  else if (state.screen === 'dead') drawDead(ctx, state);
  else {
    drawGame(ctx, state);
    drawHud(ctx, state);
    if (state.paused) {
      ctx.fillStyle = 'rgba(8,12,28,0.55)';
      ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
      ctx.textAlign = 'center';
      ctx.fillStyle = '#fff3d0';
      ctx.font = 'bold 48px Georgia, serif';
      ctx.fillText('PAUSED', CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2);
      ctx.textAlign = 'left';
    }
  }
  // Hurt vignette.
  if (state.flash > 0) {
    const g = ctx.createRadialGradient(
      CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2, 200,
      CONFIG.canvasWidth / 2, CONFIG.canvasHeight / 2, 700);
    g.addColorStop(0, 'rgba(255,0,0,0)');
    g.addColorStop(1, `rgba(200,0,0,${state.flash * 0.55})`);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, CONFIG.canvasWidth, CONFIG.canvasHeight);
  }
}

// ---- Self-test: drives the real update path with synthetic input. ----
function runSelfTest(state, input) {
  const results = [];
  const check = (name, ok, detail) => results.push({ name, ok: !!ok, detail: detail || '' });
  const step = (n, dt) => { for (let i = 0; i < n; i++) update(state, input, dt || 1 / 60); };
  try {
    startGame(state);
    check('start', state.screen === 'play' && state.world.day === 1, `screen=${state.screen} day=${state.world.day}`);
    // Movement.
    const x0 = state.player.x;
    input.press('KeyD');
    step(30);
    input.release('KeyD');
    check('movement', state.player.x > x0 + 50, `x ${x0.toFixed(0)} -> ${state.player.x.toFixed(0)}`);
    // Gathering: walk to a pine and harvest it.
    const pine = state.world.nodes.find((n) => n.type === 'pine' && n.hp > 0);
    state.player.x = pine.x - 40; state.player.y = pine.y;
    const wood0 = state.inv.wood;
    const hp0 = pine.hp;
    tryGather(state);
    check('gather', state.inv.wood === wood0 + 3 && pine.hp === hp0 - 1, `wood ${wood0}->${state.inv.wood} nodeHp ${hp0}->${pine.hp}`);
    // Eating.
    state.inv.berries = 2;
    state.player.hunger = 50;
    state.player.selected = 2;
    state.player.eatCd = 0;
    const ate = eatSelected(state);
    check('eat', ate && state.player.hunger > 50 && state.inv.berries === 1, `hunger=${state.player.hunger.toFixed(1)} berries=${state.inv.berries}`);
    // Building.
    state.inv.wood = 10; state.inv.stone = 10; state.inv.fibre = 5;
    const built0 = state.world.structures.length;
    const placed = tryPlace(state, 0, state.player.x + 150, state.player.y);
    check('build-campfire', placed && state.world.structures.length === built0 + 1 && state.inv.wood === 7, `structures=${state.world.structures.length} wood=${state.inv.wood}`);
    // Cooking at the new campfire.
    state.player.x = state.world.structures[state.world.structures.length - 1].x + 60;
    state.player.y = state.world.structures[state.world.structures.length - 1].y;
    state.inv.berries = 2;
    state.nearFire = true;
    const cooked = cookMeal(state);
    check('cook', cooked && state.inv.meal === 1, `meal=${state.inv.meal}`);
    // Axe swing hurts a hound.
    const h = spawnHound(state, state.player.x + 60, state.player.y, false);
    h.state = 'stalk';
    state.player.aim = 0;
    state.player.swingCd = 0;
    const hhp0 = h.hp;
    swingAxe(state);
    check('axe', h.hp < hhp0, `houndHp ${hhp0}->${h.hp}`);
    // Hound bite hurts the player.
    const hpBefore = state.player.health;
    h.x = state.player.x + 30; h.y = state.player.y;
    h.biteCd = 0;
    state.player.invulnT = 0;
    updateHounds(state, 0.1);
    check('hound-bite', state.player.health < hpBefore, `health ${hpBefore}->${state.player.health.toFixed(1)}`);
    // Hunger drains, faster at night. Clear hounds first so bites cannot
    // kill the player mid-measurement and stop the drain.
    state.hounds = [];
    state.player.health = 100;
    state.player.x = 1300; state.player.y = 950;
    state.world.time = 30;
    state.player.hunger = 80;
    step(600); // 10 s of day.
    const dayHunger = state.player.hunger;
    state.hounds = [];
    state.player.health = 100;
    state.world.time = 120;
    state.player.hunger = 80;
    step(600); // 10 s of night.
    const nightHunger = state.player.hunger;
    check('hunger-drain', dayHunger < 80 && nightHunger < dayHunger, `day=${dayHunger.toFixed(1)} night=${nightHunger.toFixed(1)}`);
    // Night arrival changes the phase.
    state.hounds = [];
    state.player.health = 100;
    state.world.time = 100;
    step(400);
    check('night-arrival', state.phaseName === 'NIGHT' || state.world.day > 1, `phase=${state.phaseName} day=${state.world.day} time=${state.world.time.toFixed(0)}`);
    // Death then retry.
    state.player.health = 1;
    state.player.hunger = 0;
    state.player.invulnT = 0;
    step(120);
    check('death', state.screen === 'dead' || state.player.dead, `screen=${state.screen} dead=${state.player.dead}`);
    input.press('KeyR');
    step(5);
    input.release('KeyR');
    check('retry', state.screen === 'play' && !state.player.dead && state.player.health === 100, `screen=${state.screen} health=${state.player.health}`);
  } catch (e) {
    results.push({ name: 'exception', ok: false, detail: String(e && e.stack || e) });
  }
  const passed = results.filter((r) => r.ok).length;
  const el = document.getElementById('test-results');
  if (el) {
    el.textContent = results.map((r) => `${r.ok ? 'PASS' : 'FAIL'} ${r.name} ${r.detail}`).join('\n');
    el.dataset.done = '1';
    el.dataset.passed = String(passed);
    el.dataset.total = String(results.length);
  }
  document.title = `TEST ${passed}/${results.length} PASS`;
  window.__emberwakeTest = results;
  return results;
}

function boot() {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');
  const input = createInput(canvas);
  const state = createState();
  window.__emberwake = { state, input, CONFIG };
  const params = new URLSearchParams(window.location.search);
  const shot = params.get('shot');
  const test = params.get('test');

  if (shot) {
    state.shotMode = true;
    state.screen = 'play';
    stageShot(state, shot);
    drawFrame(ctx, state);
    // Keep repainting the same frozen frame so the screenshot is stable.
    const loop = () => { drawFrame(ctx, state); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
    return;
  }
  if (test) {
    const results = runSelfTest(state, input);
    drawFrame(ctx, state);
    return;
  }
  let last = performance.now();
  const loop = (now) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    update(state, input, dt);
    drawFrame(ctx, state);
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

boot();
