// shots.js — deterministic scene staging for the four screenshots. One
// clear job: put the game into a chosen moment (time, camp, hounds, stats)
// so each screenshot is a real render of the game's own code, framed
// differently from the others. ?shot=cover|build|night|dawn&seed=1
// Every layout is anchored to Wren's position, so the frame reads the same
// on any island seed: camp left, threat right, Wren big in the middle.
import { CONFIG } from './config.js';
import { addStructure } from './world.js';
import { createHound } from './creatures.js';
import { addLabel } from './gathering.js';

const CX = CONFIG.worldW / 2, CY = CONFIG.worldH / 2;

function stockInv(G, wood, stone, berries, fibre, torch, meal) {
  Object.assign(G.inv, { wood, stone, berries, fibre, torch, meal });
}

function placeHound(G, x, y, state) {
  const h = createHound(x, y);
  h.state = state || 'stalk';
  h.stateT = 0.2;
  G.hounds.push(h);
  return h;
}

function nearPine(G, tx, ty) {
  // A pine close to the target point for the chopping shot.
  let best = null, bd = 1e9;
  for (const n of G.world.nodes) {
    if (n.type !== 'pine' || n.depleted) continue;
    const d = Math.hypot(n.x - tx, n.y - ty);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

function nearBerry(G, tx, ty) {
  let best = null, bd = 1e9;
  for (const n of G.world.nodes) {
    if (n.type !== 'berry' || n.depleted) continue;
    const d = Math.hypot(n.x - tx, n.y - ty);
    if (d < bd) { bd = d; best = n; }
  }
  return best;
}

// Move any node that would stand in front of Wren (and hide her) out of frame.
function clearInFront(G, px, py) {
  for (const n of G.world.nodes) {
    if (n.y > py - 20 && n.y < py + 280 && Math.abs(n.x - px) < 230) {
      n.x += 950; n.y -= 500;
    }
  }
}

// The camp heart, anchored to Wren: fire and walls to her left, torch near.
function campLeft(G, px, py) {
  addStructure(G.world, 'campfire', px - 230, py - 90);
  addStructure(G.world, 'wall', px - 230, py - 140);
  addStructure(G.world, 'wall', px - 230, py - 30);
  addStructure(G.world, 'wall', px - 110, py + 40);
  addStructure(G.world, 'torch', px - 120, py - 120);
}

export function applyShot(G, shot) {
  G.shotMode = shot;
  G.state = 'play';
  G.paused = false;
  G.buildMode = false;
  G.ghost = null;
  G.labels = [];
  G.hounds = [];
  const p = G.player;
  if (shot === 'cover') {
    // DAY 1 mid-morning "GATHER": Wren mid-chop on a pine, camp behind her.
    G.day = 1; G.timeOfDay = 0.18; G.nightsSurvived = 0;
    const pine = nearPine(G, CX + 130, CY - 60);
    p.x = pine ? pine.x - 95 : CX + 130; p.y = pine ? pine.y + 30 : CY - 60;
    p.facing = 1; p.chopTimer = 0.4; p.swingTimer = 0;
    p.gatherTarget = pine;
    p.health = 92; p.hunger = 78;
    stockInv(G, 12, 4, 6, 3, 1, 0);
    clearInFront(G, p.x, p.y);
    campLeft(G, p.x, p.y);
    // Title-in-world sign, left of frame, clear of the HUD and the hotbar.
    G.world.structures.push({ kind: 'sign', x: p.x - 150, y: p.y + 150, hp: 1, lit: false, flicker: 0 });
    if (pine) { pine.hits = 1; addLabel(G.labels, pine.x, pine.y - 110, '+3 WOOD', '#ffe9a8'); }
    // A felled stump + logs beside the pine.
    if (pine) G.world.nodes.push({ type: 'pine', kind: 'pine', x: pine.x + 150, y: pine.y + 110, hits: 2, maxHits: 2, depleted: true, sway: 1, size: 1 });
    // Berry thicket right of frame.
    const berry = nearBerry(G, p.x + 320, p.y + 120);
    if (berry) { berry.x = p.x + 320; berry.y = p.y + 130; }
    // One hound at the treeline edge, big "!" — close and big, clear of the dial.
    const h = placeHound(G, p.x + 330, p.y - 80, 'crouch');
    h.stateT = 0.3;
    // Player right of centre so the camp, sign and hound all fit.
    G.camX = p.x + 80; G.camY = p.y + 10; G.camZoom = 1.55;
    G.bannerT = 0;
  } else if (shot === 'build') {
    // DAY 1 late afternoon "BUILD": golden light, build bar open, ghost wall.
    G.day = 1; G.timeOfDay = 0.44; G.nightsSurvived = 0;
    p.x = CX - 30; p.y = CY + 190; p.facing = -1;
    p.health = 88; p.hunger = 71;
    stockInv(G, 9, 5, 4, 4, 1, 0);
    campLeft(G, p.x, p.y);
    addStructure(G.world, 'spikes', p.x + 260, p.y + 60);
    G.buildMode = true; G.buildSel = 1; // LOG WALL
    // Ghost wall to Wren's right, clear of her — never on top of the player.
    G.ghost = { kind: 'wall', x: p.x + 130, y: p.y + 40, ok: true };
    G.input.mouseWorldX = p.x + 130; G.input.mouseWorldY = p.y + 40;
    // A hound circling outside the wall line, in open ground lower-left.
    placeHound(G, p.x - 270, p.y + 90, 'stalk');
    G.camX = p.x - 60; G.camY = p.y - 60; G.camZoom = 1.5;
    G.bannerT = 0;
  } else if (shot === 'night') {
    // NIGHT 1 "THE HOUNDS COME": firelight pool, axe mid-swing, hounds at the edge.
    G.day = 1; G.timeOfDay = 0.78; G.nightsSurvived = 0;
    p.x = CX + 30; p.y = CY + 90; p.facing = 1;
    p.health = 64; p.hunger = 41;
    p.swingTimer = 0.22;
    stockInv(G, 7, 3, 2, 1, 0, 1);
    campLeft(G, p.x, p.y);
    addStructure(G.world, 'spikes', p.x + 220, p.y + 110);
    addStructure(G.world, 'torch', p.x - 330, p.y + 30);
    G.combat.swingAngle = 0.5;
    G.combat.swingT = 0.22;
    // Lunging hound right in the firelight, taking the hit.
    const lunger = placeHound(G, p.x + 70, p.y - 40, 'lunge');
    lunger.lungeDx = -0.9; lunger.lungeDy = 0.2; lunger.flash = 0.12;
    addLabel(G.labels, lunger.x, lunger.y - 84, '-1', '#ff6b5e');
    // Two more hounds with ember eyes at the light's edge, in open ground.
    placeHound(G, p.x - 300, p.y + 140, 'crouch');
    placeHound(G, p.x + 300, p.y + 130, 'stalk');
    // Fireflies gather near the camp at night so the dark reads alive.
    for (let i = 0; i < 14; i++) {
      const f = G.world.fireflies[i];
      if (f) { f.x = p.x - 260 + (i % 7) * 90; f.y = p.y - 200 + Math.floor(i / 7) * 260; }
    }
    G.camX = p.x - 30; G.camY = p.y - 20; G.camZoom = 1.6;
    G.bannerT = 0;
  } else if (shot === 'dawn') {
    // DAY 2 dawn "SURVIVED": pink light, banner, Wren eating by the fire.
    G.day = 2; G.timeOfDay = 0.97; G.nightsSurvived = 1;
    p.x = CX + 10; p.y = CY + 110; p.facing = -1;
    p.health = 88; p.hunger = 60; p.eatTimer = 0.5;
    stockInv(G, 14, 6, 8, 5, 2, 1);
    // The grown camp: fire, three walls, two torches, two spike pits.
    addStructure(G.world, 'campfire', p.x - 90, p.y - 40);
    addStructure(G.world, 'wall', p.x - 260, p.y - 90);
    addStructure(G.world, 'wall', p.x - 260, p.y + 20);
    addStructure(G.world, 'wall', p.x + 160, p.y + 60);
    addStructure(G.world, 'torch', p.x + 60, p.y - 60);
    addStructure(G.world, 'torch', p.x - 330, p.y + 40);
    addStructure(G.world, 'spikes', p.x + 300, p.y + 40);
    addStructure(G.world, 'spikes', p.x - 380, p.y + 60);
    // Sign on the right, clear of the HUD panel and the birch.
    G.world.structures.push({ kind: 'sign', x: p.x + 360, y: p.y - 60, hp: 1, lit: false, flicker: 0 });
    // Move any tree whose canopy would cover the sign out of the frame.
    for (const n of G.world.nodes) {
      if (n.x > p.x + 180 && n.x < p.x + 480 && n.y > p.y - 160 && n.y < p.y + 60) {
        n.x += 520; n.y += 420;
      }
    }
    // A defeated hound's ember collar, low-left in the frame, clear of the banner.
    G.world.structures.push({ kind: 'collar', x: p.x - 280, y: p.y + 150, hp: 1, lit: false, flicker: 0 });
    addLabel(G.labels, p.x, p.y - 110, '+HUNGER', '#ffb347');
    addLabel(G.labels, p.x - 280, p.y + 110, 'EMBER COLLAR', '#ffd76a');
    G.bannerText = 'DAY 2 — YOU SURVIVED THE NIGHT';
    G.bannerSub = 'Nights survived: 1';
    G.bannerT = 10; // banner stays up for the shot
    G.camX = p.x + 10; G.camY = p.y - 30; G.camZoom = 1.45;
  }
  // Keep the camera inside the island.
  G.camX = Math.max(380, Math.min(CONFIG.worldW - 380, G.camX));
  G.camY = Math.max(260, Math.min(CONFIG.worldH - 260, G.camY));
}
