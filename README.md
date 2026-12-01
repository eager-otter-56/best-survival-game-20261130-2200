# EMBERWAKE — One Night on Ashen Isle

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/eager-otter-56/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/eager-otter-56/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original top-down 2D survival game, built from scratch in plain JavaScript
(no libraries, no network loads, WebAudio synth sounds). You are Wren, a
shipwrecked keeper in a mustard rain-cape, stranded on Ashen Isle. Gather by
day, build a campfire before dark — the Gloom Hounds come at night.

## How to play

- **Gather**: walk up to a pine, berry thicket, rock or shore reeds and hold **E**.
  Nodes visibly deplete (stump, bare bush, cracked rock) and regrow at dawn.
- **Craft & build**: press **B**, pick CAMPFIRE (3 wood + 2 stone), LOG WALL
  (2 wood), SPIKE PIT (2 wood + 1 fibre) or TORCH (1 wood + 1 fibre), then
  click the ground to place it. The ghost preview shows where it will land.
- **Cook**: stand by a lit campfire and press **C** — 2 berries become a
  COOKED MEAL. Press **F** to eat what you have selected.
- **Fight**: click or press **Space** to swing the axe. Hounds telegraph their
  lunge — they crouch, their ember eyes flare, they growl — then strike.
- **Survive**: a full day-night cycle takes about 150 seconds. Hunger drains
  faster at night and while sprinting; at zero hunger your health drains.
  Resting by a lit campfire slowly restores health. Campfires keep hounds
  at the edge of the light; walls block them; spike pits wound them.
- **Score**: nights survived + structures built.

## Controls

| Key | Action |
| --- | --- |
| WASD / arrows | Move |
| Shift | Sprint |
| E (hold) | Gather |
| Mouse + click / Space | Aim and swing the axe |
| B | Build mode (1–4 pick a recipe, click to place) |
| C | Cook at a campfire |
| F | Eat selected food |
| 1–6 | Select hotbar slot |
| Enter / click | Start |
| Esc | Pause / close build mode |
| R | Retry after death |

## Running it

```sh
node serve.ts   # http://localhost:8080
```

Screenshots are real renders of the game's own code, staged deterministically
with `?shot=cover|build|night|dawn&seed=1` (see `shots.json`).

## Files

- `game/index.html` — the page
- `game/src/config.js` — balance and tuning
- `game/src/main.js` — boot, loop, state machine
- `game/src/world.js` — island, nodes, structures, clock
- `game/src/player.js` — Wren: movement, animation, health, hunger
- `game/src/creatures.js` — Gloom Hound AI
- `game/src/gathering.js` — harvesting, pickup labels, inventory
- `game/src/building.js` — build bar, ghost, placement, cooking
- `game/src/combat.js` — axe swing, knockback, damage numbers
- `game/src/render.js` — world, character, creature, lighting, weather
- `game/src/hud.js` — bars, dial, hotbar, banners
- `game/src/audio.js` — WebAudio synth effects
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — deterministic screenshot staging
- `game/src/random.js` — seeded RNG
- `main.ts` — the make.fun entry program
