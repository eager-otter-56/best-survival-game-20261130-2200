// building.js — the build bar, ghost preview, placement, and what each
// structure does. One clear job: turn resources into shelter.
import { CONFIG, RECIPES } from './config.js';
import { addStructure, structuresNear } from './world.js';
import { invHas, invSpend, addLabel } from './gathering.js';

export function buildCost(kind) {
  return RECIPES.find((r) => r.key === kind).cost;
}
export function costText(cost) {
  return Object.entries(cost).map(([k, v]) => `${v} ${k.toUpperCase()}`).join(' + ');
}

export function updateBuilding(G, dt) {
  const input = G.input;
  if (input.pressed('KeyB') && G.state === 'play') {
    G.buildMode = !G.buildMode;
    if (G.buildMode) G.buildSel = 0;
  }
  if (!G.buildMode) return;
  if (input.pressed('Digit1')) G.buildSel = 0;
  if (input.pressed('Digit2')) G.buildSel = 1;
  if (input.pressed('Digit3')) G.buildSel = 2;
  if (input.pressed('Digit4')) G.buildSel = 3;
  // Ghost follows the mouse in world space, snapped near the player.
  const recipe = RECIPES[G.buildSel];
  const wx = input.mouseWorldX, wy = input.mouseWorldY;
  const dist = Math.hypot(wx - G.player.x, wy - G.player.y);
  G.ghost = { kind: recipe.key, x: wx, y: wy, ok: dist < 260 && invHas(G.inv, recipe.cost) && !tooClose(G.world, wx, wy, recipe.key) };
  if (input.clicked && G.ghost.ok) {
    if (invSpend(G.inv, recipe.cost)) {
      addStructure(G.world, recipe.key, wx, wy);
      G.stats.built++;
      G.audio.build();
      addLabel(G.labels, wx, wy - 60, `${recipe.name} BUILT`, '#a8e6a1');
    }
  }
  if (input.pressed('Escape')) G.buildMode = false;
}

function tooClose(world, x, y, kind) {
  for (const s of world.structures) {
    if (Math.hypot(s.x - x, s.y - y) < (kind === 'wall' ? 52 : 84)) return true;
  }
  return false;
}

// Cooking: 2 berries -> 1 cooked meal, at a lit campfire. Press C near one.
export function updateCooking(G) {
  const input = G.input;
  if (G.state !== 'play' || !input.pressed('KeyC')) return;
  const fires = structuresNear(G.world, G.player.x, G.player.y, 170, 'campfire');
  if (!fires.length) return;
  if (!invSpend(G.inv, CONFIG.cookCost)) {
    addLabel(G.labels, G.player.x, G.player.y - 80, 'NEED 2 BERRIES', '#ff9a8a');
    return;
  }
  G.inv.meal++;
  G.audio.cook();
  addLabel(G.labels, fires[0].x, fires[0].y - 90, '+1 COOKED MEAL', '#ffb347');
  G.stats.cooked++;
}
