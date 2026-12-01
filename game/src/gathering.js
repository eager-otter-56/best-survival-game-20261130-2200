// gathering.js — the inventory (six slots, counts, selection) and harvesting:
// walk up to a pine, a berry thicket, a rock or a reed bed, work it, and the isle
// pays out with a floating "+3 WOOD" that nobody can miss.

import { ITEMS, MEAL_SLOT, BERRY_HUNGER, MEAL_HUNGER, COOK_COST, PLAYER } from './config.js';
import { NODE_KINDS, nearestNode } from './world.js';
import { addLabel, burst } from './effects.js';
import { feedPlayer } from './player.js';

export function createInventory() {
  const inv = { counts: {}, selected: 1 };
  for (const it of ITEMS) inv.counts[it.id] = 0;
  return inv;
}

export function itemBySlot(slot) {
  return ITEMS.find((it) => it.slot === slot) || ITEMS[0];
}

export function selectedItem(inv) {
  return itemBySlot(inv.selected);
}

export function addItem(inv, id, n) {
  inv.counts[id] = (inv.counts[id] || 0) + n;
}

export function spendItems(inv, cost) {
  for (const id of Object.keys(cost)) if ((inv.counts[id] || 0) < cost[id]) return false;
  for (const id of Object.keys(cost)) inv.counts[id] -= cost[id];
  return true;
}

export function canAfford(inv, cost) {
  return Object.keys(cost).every((id) => (inv.counts[id] || 0) >= cost[id]);
}

/** One gather press: chip the nearest node in range; a depleted node pays out. */
export function tryGather(state) {
  const { world, player, inventory, fx } = state;
  const node = nearestNode(world, player.x, player.y, PLAYER.gatherRange);
  if (!node) return false;
  player.gatherTime = PLAYER.gatherSeconds;
  player.facing = node.x >= player.x ? 1 : -1;
  node.hits -= 1;
  burst(fx, node.x, node.y - 14, {
    count: 7,
    color: node.kind === 'pine' ? '#a4713a' : node.kind === 'berry' ? '#c93b57' : node.kind === 'rock' ? '#c7ccd4' : '#d8c95e',
    speed: 120, size: 3.4, life: 0.45, gravity: 300,
  });
  state.audio.chop();
  if (node.hits <= 0) {
    const spec = NODE_KINDS[node.kind];
    addItem(inventory, spec.item, spec.amount);
    addLabel(fx, node.x, node.y - 56, `+${spec.amount} ${spec.label}`, '#ffe9a8');
    state.audio.pickup();
  }
  return true;
}

/** Eat whatever food is in the selected slot. The meal is slot 6, berries slot 3. */
export function eatSelected(state) {
  const { player, inventory, fx } = state;
  const slot = inventory.selected;
  if (slot === MEAL_SLOT && inventory.counts.meal > 0) {
    inventory.counts.meal -= 1;
    const gained = feedPlayer(player, MEAL_HUNGER);
    addLabel(fx, player.x, player.y - 74, `+${Math.round(gained)} HUNGER`, '#ffd23e');
    state.audio.eat();
    return true;
  }
  if (slot === 3 && inventory.counts.berry > 0) {
    inventory.counts.berry -= 1;
    const gained = feedPlayer(player, BERRY_HUNGER);
    addLabel(fx, player.x, player.y - 74, `+${Math.round(gained)} HUNGER`, '#ff9db0');
    state.audio.eat();
    return true;
  }
  return false;
}

/** Cook berries into a meal at a campfire: food now, or safety later — a choice. */
export function tryCook(state) {
  const { world, player, inventory, fx } = state;
  let nearFire = false;
  for (const s of world.structures) {
    if (s.kind === 'campfire' && Math.hypot(s.x - player.x, s.y - player.y) < 120) nearFire = true;
  }
  if (!nearFire) return false;
  if (!spendItems(inventory, COOK_COST)) return false;
  addItem(inventory, 'meal', 1);
  addLabel(fx, player.x, player.y - 74, '+1 COOKED MEAL', '#ffd23e');
  state.audio.cook();
  return true;
}
