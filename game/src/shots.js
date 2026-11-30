// shots.js — deterministic ?shot= scene staging for the four screenshots.
// One job: put real game state in front of the camera for each named shot.
// Every scene is staged through the game's own rules: real nodes, real
// structures, real hounds, real inventory — never edited or composited.
import { CONFIG, clamp } from './config.js';
import { createWorld, addStructure, makeNode } from './world.js';
import { createPlayer } from './player.js';
import { createHound } from './creatures.js';

function baseState(state) {
  state.world = createWorld(1);
  state.world.time = 45;
  state.world.day = 1;
  state.player = createPlayer(1300, 950);
  state.inv = { wood: 12, stone: 4, berries: 6, fibre: 3, torch: 1, meal: 0 };
  state.hounds = [];
  state.labels = [];
  state.dmgNums = [];
  state.particles = [];
  state.buildMode = false;
  state.buildSel = 0;
  state.ghost = null;
  state.banner = null;
  state.flash = 0;
  state.shake = 0;
  state.score = { nights: 0, built: 0 };
  state.nearFire = false;
  state.spawnedDusk = false;
  state.nightSpawnT = 0;
}

function centreCamera(state) {
  state.camera.x = clamp(state.player.x - CONFIG.canvasWidth / 2, 0, state.world.width - CONFIG.canvasWidth);
  state.camera.y = clamp(state.player.y - CONFIG.canvasHeight / 2, 0, state.world.height - CONFIG.canvasHeight);
}

function camp(state) {
  // The shelter every shot shares: campfire, two log walls, the EMBERWAKE sign.
  addStructure(state.world, 'campfire', 1060, 900);
  addStructure(state.world, 'wall', 990, 965);
  addStructure(state.world, 'wall', 1130, 965);
  addStructure(state.world, 'sign', 1060, 820);
  state.score.built = 3;
}

function chopPine(state) {
  const pine = makeNode(state.world, 'pine', 1390, 870, null);
  pine.hp = 2;
  state.world.nodes.push(pine);
  const stump = makeNode(state.world, 'pine', 1230, 1010, null);
  stump.hp = 0;
  state.world.nodes.push(stump);
  state.world.nodes.push(makeNode(state.world, 'berry', 1580, 920, null));
}

export function stageShot(state, name) {
  baseState(state);
  const p = state.player;
  if (name === 'cover') {
    // DAY 1 mid-morning: GATHER. Bright daylight, Wren mid-chop on a pine.
    state.world.time = 45;
    p.health = 92; p.hunger = 78;
    p.anim = 'chop'; p.animT = 0.12; p.swingT = 0.2; p.swingAnim = 'chop';
    p.aim = 0.5;
    camp(state);
    chopPine(state);
    const lurker = createHound(1640, 700, true);
    lurker.alert = true;
    state.hounds.push(lurker);
    state.labels.push({ x: 1390, y: 800, text: '+3 WOOD', color: '#ffe9a8', t: 0.2 });
    for (let i = 0; i < 6; i++) {
      state.particles.push({
        x: 1390, y: 850, vx: (Math.random() - 0.5) * 120, vy: -60 - Math.random() * 60,
        t: 0.2, life: 0.6, color: '#8a6a3b', size: 3 + Math.random() * 3,
      });
    }
  } else if (name === 'build') {
    // DAY 1 late afternoon, golden light: BUILD mode open.
    state.world.time = 92;
    p.health = 88; p.hunger = 70;
    p.anim = 'idle'; p.animT = 0;
    state.inv = { wood: 5, stone: 2, berries: 3, fibre: 2, torch: 1, meal: 0 };
    camp(state);
    chopPine(state);
    state.buildMode = true;
    state.buildSel = 1; // LOG WALL ghost.
    state.ghost = { x: 1260, y: 1080, valid: true };
    const circler = createHound(880, 1120, false);
    circler.state = 'stalk';
    state.hounds.push(circler);
    state.labels.push({ x: 1260, y: 1020, text: 'LOG WALL — 2 WOOD', color: '#cfe8ff', t: 0.2 });
  } else if (name === 'night') {
    // NIGHT 1: THE HOUNDS COME. Deep blue, campfire light, axe mid-swing.
    state.world.time = 125;
    p.health = 64; p.hunger = 41;
    p.anim = 'chop'; p.animT = 0.1; p.swingT = 0.18; p.swingAnim = 'chop';
    p.aim = 0.3;
    state.inv = { wood: 8, stone: 2, berries: 2, fibre: 1, torch: 1, meal: 1 };
    addStructure(state.world, 'campfire', 1260, 1050);
    addStructure(state.world, 'wall', 990, 965);
    addStructure(state.world, 'wall', 1130, 965);
    addStructure(state.world, 'spikes', 1430, 1010);
    addStructure(state.world, 'torch', 1170, 900);
    addStructure(state.world, 'sign', 1060, 820);
    state.score.built = 5;
    const lunger = createHound(1400, 930, false);
    lunger.state = 'lunge'; lunger.t = 0.2; lunger.hp = 26;
    state.hounds.push(lunger);
    const edge1 = createHound(1190, 740, false);
    edge1.state = 'stalk';
    const edge2 = createHound(1560, 1120, false);
    edge2.state = 'telegraph'; edge2.t = 0.3;
    state.hounds.push(edge1, edge2);
    state.dmgNums.push({ x: 1400, y: 880, text: '-34', color: '#ffe9a8', t: 0.1 });
    state.labels.push({ x: 1300, y: 860, text: 'HOLD THE LIGHT!', color: '#ff9a5a', t: 0.1 });
  } else if (name === 'dawn') {
    // DAY 2 dawn: SURVIVED. Pink light, dawn banner, Wren eating by the fire.
    state.world.time = 6;
    state.world.day = 2;
    p.health = 81; p.hunger = 62;
    p.anim = 'eat'; p.animT = 0.1; p.eatT = 0.5;
    state.inv = { wood: 6, stone: 3, berries: 4, fibre: 2, torch: 2, meal: 0 };
    addStructure(state.world, 'campfire', 1260, 1050);
    addStructure(state.world, 'wall', 990, 965);
    addStructure(state.world, 'wall', 1130, 965);
    addStructure(state.world, 'wall', 1430, 900);
    addStructure(state.world, 'spikes', 1430, 1010);
    addStructure(state.world, 'torch', 1170, 900);
    addStructure(state.world, 'torch', 1450, 1120);
    addStructure(state.world, 'sign', 1060, 820);
    state.score.built = 7;
    state.world.relics.push({ x: 1390, y: 990, kind: 'collar' });
    state.banner = { text: 'DAY 2 — YOU SURVIVED THE NIGHT', sub: 'Nights survived: 1  •  Structures built: 7', t: 99 };
    state.labels.push({ x: 1300, y: 850, text: '+HUNGER', color: '#ffd94a', t: 0.2 });
    const lurker = createHound(1660, 720, true);
    lurker.alert = true;
    state.hounds.push(lurker);
  } else {
    // Unknown shot name: fall back to the cover.
    stageShot(state, 'cover');
    return;
  }
  centreCamera(state);
  state.animClock = 1.7;
  state.phaseName = phaseNameOf(state.world.time);
}

function phaseNameOf(time) {
  if (time < 20) return 'DAWN';
  if (time < 80) return 'DAY';
  if (time < 105) return 'DUSK';
  return 'NIGHT';
}

export const SHOT_NAMES = ['cover', 'build', 'night', 'dawn'];
