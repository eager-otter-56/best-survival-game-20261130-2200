// building.js — turning gathered things into safety: the build bar, the ghost
// preview that follows the mouse, placement with costs deducted on screen, and
// what each structure does once it stands (light, blocking, spikes, carried torch).

import { BUILDINGS } from './config.js';
import { addStructure } from './world.js';
import { canAfford, spendItems } from './gathering.js';
import { burst, addLabel } from './effects.js';

export function createBuildState() {
  return { open: false, choice: 0, ghostX: 0, ghostY: 0, ghostValid: true };
}

export function currentBuilding(build) {
  return BUILDINGS[build.choice % BUILDINGS.length];
}

export function costText(b) {
  return Object.entries(b.cost).map(([id, n]) => `${n} ${id.toUpperCase()}`).join(' + ');
}

export function updateGhost(state) {
  const build = state.build;
  build.ghostX = state.input.mouseWorldX;
  build.ghostY = state.input.mouseWorldY;
  const b = currentBuilding(build);
  build.ghostValid = canAfford(state.inventory, b.cost)
    && Math.hypot(build.ghostX - state.player.x, build.ghostY - state.player.y) < 260;
}

export function tryPlace(state) {
  const build = state.build;
  if (!build.open) return false;
  updateGhost(state);
  const b = currentBuilding(build);
  if (!build.ghostValid) { state.audio.deny(); return false; }
  if (!spendItems(state.inventory, b.cost)) { state.audio.deny(); return false; }
  if (b.id === 'torchpost' && state.inventory.counts.torch >= 0) {
    // a placed torch post stands in the world; the build also lights the player
    state.player.hasTorch = true;
  }
  addStructure(state.world, b.id, build.ghostX, build.ghostY);
  state.builtCount += 1;
  burst(state.fx, build.ghostX, build.ghostY - 8, { count: 12, color: '#d8b988', speed: 120, size: 3.4, life: 0.5, gravity: 260 });
  addLabel(state.fx, build.ghostX, build.ghostY - 54, `${b.label} BUILT!`, '#b6ffb0');
  state.audio.build();
  return true;
}

export function cycleBuilding(state, dir) {
  state.build.choice = (state.build.choice + dir + BUILDINGS.length) % BUILDINGS.length;
  state.audio.tick();
}
