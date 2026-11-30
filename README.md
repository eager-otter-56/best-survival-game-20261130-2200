# EMBERWAKE — One Night on Ashen Isle

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/eager-otter-56/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/eager-otter-56/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original top-down 2D survival game for the [make.fun best survival game bounty](https://make.fun/bounty/best-survival-game-20261130-2200). Shipwrecked keeper **Wren** washes up on Ashen Isle with a mustard rain-cape, a teal scarf and an axe. Gather by day, build before dusk — the Gloom Hounds hunt at night.

## How to play

Serve `game/` with any static server (for example `node serve.ts`, then open http://localhost:8080) and play in desktop Chrome. No network, no build step, no libraries — plain JS modules and WebAudio synth sounds.

- **WASD / arrows** — move, **Shift** — sprint (costs extra hunger)
- **E** — gather (pine → wood, berry thicket → berries, rock → stone, reeds → fibre)
- **Click / Space** — swing the axe (hounds take 2 hits)
- **B** — build mode: campfire, log wall, spike pit, torch; click the ground to place
- **C** — cook 2 berries into a cooked meal at a lit campfire
- **F** — eat the selected food, **1–6** — choose a hotbar slot
- **R** — retry after death, **Esc** — pause / close build mode

## The loop

A full day is about 150 seconds: dawn, day, dusk, night. Hunger drains faster at night and while sprinting; at zero hunger your health drains. Resting by a lit campfire slowly heals you. Hounds spawn at dusk and night and stalk the edge of your light — walls block them, spike pits wound them, fire keeps them back. Survive the night to see the dawn banner, then do it again with a bigger camp. Score = nights survived + structures built.

## Files

- `game/index.html` — page, canvas, HUD shell
- `game/src/config.js` — balance: cycle length, drain rates, costs, spawn tables, colours
- `game/src/main.js` — boot, game loop, state machine (title / play / dawn / dead)
- `game/src/world.js` — island generation, resource nodes, placed structures, day/night clock
- `game/src/player.js` — Wren's movement, animation states, health and hunger
- `game/src/creatures.js` — Gloom Hound AI (stalk, telegraph, lunge, bite), day lurker
- `game/src/gathering.js` — node harvesting, pickup labels, inventory counts
- `game/src/building.js` — build bar, ghost preview, placement, structure effects
- `game/src/combat.js` — axe swings, hit resolution, knockback, damage numbers
- `game/src/render.js` — world / character / creature drawing, lighting and weather
- `game/src/hud.js` — health / hunger bars, sun-moon dial, hotbar, banners
- `game/src/audio.js` — WebAudio synth: chop, pickup chime, growl, bite, dawn jingle
- `game/src/input.js` — keyboard + mouse
- `game/src/shots.js` — deterministic `?shot=` scene staging for the screenshots
- `main.ts` — copies `game/` + `screenshots/` to the output directory and writes `dossier.json`
- `serve.ts` — local dev server only

Screenshots are real renders of the game's own code in headless Chrome, staged by `shots.js` through the game's own rules (`?shot=cover|build|night|dawn`, see `shots.json`).
