// building.js — build bar, ghost preview, placement, structure effects.
// One job: spending gathered resources to put defences on the island.
import { CONFIG, dist } from './config.js';
import { addStructure, structureAt } from './world.js';
import { sfx } from './audio.js';

export function canAfford(inv, cost) {
  for (const k of Object.keys(cost)) {
    if ((inv[k] || 0) < cost[k]) return false;
  }
  return true;
}

export function payCost(inv, cost) {
  for (const k of Object.keys(cost)) inv[k] -= cost[k];
}

export function recipeCostText(recipe) {
  return Object.entries(recipe.cost)
    .map(([k, v]) => `${v} ${CONFIG.slotLabels[k]}`)
    .join(' + ');
}

export function ghostValid(state, x, y) {
  const w = state.world;
  if (x < 70 || y < 70 || x > w.width - 70 || y > w.height - 70) return false;
  if (dist(x, y, state.player.x, state.player.y) < 70) return false;
  if (structureAt(w, x, y, 64)) return false;
  // No building in the pond.
  if (dist(x, y, w.pond.x, w.pond.y) < 230) return false;
  return true;
}

export function tryPlace(state, recipeIndex, wx, wy) {
  const recipe = CONFIG.recipes[recipeIndex];
  if (!recipe) return false;
  if (!canAfford(state.inv, recipe.cost)) return false;
  if (!ghostValid(state, wx, wy)) return false;
  payCost(state.inv, recipe.cost);
  addStructure(state.world, recipe.id, wx, wy);
  state.score.built += 1;
  sfx.build();
  state.labels.push({ x: wx, y: wy - 44, text: recipe.name, color: '#cfe8ff', t: 0 });
  return true;
}

export function updateGhost(state, input) {
  if (!state.buildMode) { state.ghost = null; return; }
  const wx = state.camera.x + input.mouseX;
  const wy = state.camera.y + input.mouseY;
  state.ghost = { x: wx, y: wy, valid: ghostValid(state, wx, wy) };
}

// A torch placed from the build bar becomes a carried light: keep one in
// the inventory as the carried torch and light the player at night.
export function playerLightRadius(state) {
  let r = 0;
  if (state.inv.torch > 0) r = 150;
  return r;
}
