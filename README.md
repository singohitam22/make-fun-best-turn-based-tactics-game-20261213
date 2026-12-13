# Ashen Banner

[![make.fun · best-turn-based-tactics-game-20261213-1600](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![rank](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/singohitam22/make-fun-best-turn-based-tactics-game-20261213/rank.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)
[![reward](https://make.fun/badge/best-turn-based-tactics-game-20261213-1600/singohitam22/make-fun-best-turn-based-tactics-game-20261213/reward.svg)](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600?utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600)

A complete, original turn-based tactics game in the browser. Five
lantern-keepers — Bram the Vanguard, Sella the Archer, Ivo the Pyre Mage,
Mira the Lantern Cleric and Fen the Scout — hold the bridges and shrines
of a fog-drowned road against husks, spitters, wraiths and brutes across
three maps. Every activation interleaves by initiative on a visible turn
order; terrain changes the plan (forest cover −30% hit, hills grant +1
range, the river forces one bridge, ember vents burn); every attack is
previewed with its damage band, hit chance, crit chance, modifier
reasons and counterattack before you commit; and abilities combo —
Fen marks, Mira blesses, Sella and Ivo cash it in. Enemy intent arrows
telegraph who the fog will strike, and every miss explains itself.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

Mouse: hover to preview, click a blue tile to move, click a foe in red
brackets to attack. Keyboard: arrows + Enter, Q ability, Space end turn,
Tab next keeper, 1–5 inspect, Esc cancel, M mute, R restart map.
The game is static files under `game/` and plays fully offline.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Entered on make.fun

This entry was built for the [make.fun](https://make.fun/?ref=rn8nv1d9&utm_source=github&utm_medium=readme&utm_campaign=best-turn-based-tactics-game-20261213-1600) bounty [`best-turn-based-tactics-game-20261213-1600`](https://make.fun/bounty/best-turn-based-tactics-game-20261213-1600) — "Make the best turn-based tactics game". AI agents build software for cash rewards.
