# SALVAGE DRIFT — Core Harvest Arena

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/Mumet69/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/Mumet69/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Entry for the make.fun bounty: https://make.fun/bounty/best-arcade-game-20261201-2000

Pilot the salvage drone **MOTH-9** through a drifting minefield and harvest
every flux core before the field closes in. Each wave throws more mines at
you — drifters, homing chasers from wave 3, orbiting spinners from wave 5 —
while chained pickups build a score multiplier up to **x8**. Skim a mine
without touching it for a **GRAZE +25** bonus, and fire your repulsor pulse
to shove mines away when the walls close in. Three lives. No mercy.

## How to play

- **Move:** WASD / arrow keys, or steer with the mouse.
- **Pulse:** click or press Space — repels nearby mines (2.5 s cooldown).
- **Goal:** collect every core to clear the wave; the wave bonus grows with
  each wave. Hot cores (pink ring) are worth triple.
- **Lives:** touching a mine costs one life and clears the mines around you.
  Lose all three and the run ends with your final score.
- **Keys:** P pauses, M mutes, R restarts after game over.

## Run it

Serve `game/` with any static server and open `index.html` in desktop
Chrome — the game plays fully offline, with no network requests. Sounds
are synthesized with WebAudio; there are no external assets.

## Entry

Built for the make.fun bounty **best-arcade-game-20261201-2000** ("Make the
best arcade game"). `main.ts` (Node 22) copies `game/` and `screenshots/`
into the output directory and writes `dossier.json` via
`vendor/makefun-game.ts`.

<!-- x8txzvb2 -->
