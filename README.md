# EMBERWAKE — One Night on Ashen Isle

[![make.fun bounty](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/eager-otter-56/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/eager-otter-56/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200)

An original top-down 2D survival game for the make.fun bounty
[Make the best survival game](https://make.fun/bounty/best-survival-game-20261130-2200).
Shipwrecked keeper Wren washes up on Ashen Isle. Gather by day, build before
dusk, and keep the fire — and yourself — alive till dawn.

## The loop

- **Gather**: pines give WOOD, berry thickets BERRIES, rocks STONE, shore reeds FIBRE — every pickup floats a `+3 WOOD` so it reads instantly.
- **Build**: a CAMPFIRE (light, cooking, healing, and the hounds will not cross its glow), LOG WALLS that block charges, SPIKE PITS that punish anything crossing them, and TORCHES that carry the light with you.
- **Survive the night**: hunger drains faster in the dark, visibility shrinks to your firelight, GLOOM HOUNDS stalk the edge of the light and lunge, and the rust-red TUSK BOAR paws the ground before it charges in a straight line.
- **Choose**: berries are food now or, cooked at a campfire, a MEAL that saves you later. Wood is a wall tonight or a bigger camp tomorrow.

Weather matters: rain squalls roll in, grey the sky and ring the puddles — the
HUD always names the weather and the hour.

## Controls

| Input | Action |
| --- | --- |
| WASD / arrow keys | Move |
| Shift | Sprint (hunger drains faster) |
| Mouse | Aim |
| Click / Space | Swing the axe |
| E | Gather the nearest node |
| B | Open/close the build bar |
| Tab | Cycle the building while the bar is open |
| 1–6 / mouse wheel | Choose an inventory slot |
| F | Eat the selected food (berries in slot 3, cooked meal in slot 6) |
| C | Cook 2 berries into a meal at a campfire |
| Enter / click | Start |
| R | Retry after the isle keeps you |

## Running it

The game is static files under `game/` with no build step and no network use:
serve `game/` with any static server (or `node serve.ts` for the bundled dev
server on http://localhost:8080) and open it in a desktop browser.

`main.ts` is the hand-in program: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the kit's `buildDossier`
(`vendor/makefun-game.ts`, copied from the kit unchanged).

## Layout

- `game/src/config.js` — balance, costs, colours
- `game/src/world.js` — the island, its nodes, structures and the day/night clock
- `game/src/player.js` — Wren: movement, health and hunger
- `game/src/creatures.js` — Gloom Hound and Tusk Boar behaviour
- `game/src/gathering.js` — the six-slot inventory, harvesting, eating, cooking
- `game/src/building.js` — build bar, ghost preview, placement, structure effects
- `game/src/combat.js` — the axe swing, sparks and damage numbers
- `game/src/weather.js` — clear spells and rain squalls
- `game/src/effects.js` — pickup labels, particles, embers, ripples
- `game/src/render.js` — world drawing, firelight, flicker and long shadows
- `game/src/hud.js` — health/hunger bars, day dial, weather badge, hotbar, banners
- `game/src/audio.js` — WebAudio-synthesized sound, no audio files
- `game/src/input.js` — keyboard and mouse
- `game/src/shots.js` — the deterministic `?shot=` scenes behind the screenshots

## License

MIT — see `LICENSE`.
