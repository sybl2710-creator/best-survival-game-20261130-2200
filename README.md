# Emberfall Isle

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/sybl2710-creator/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/sybl2710-creator/best-survival-game-20261130-2200/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

Emberfall Isle is a top-down 2D canvas survival game developed for the make.fun bounty `best-survival-game-20261130-2200` ($100 prize pool, free entry). Stranded on a rugged volcanic island, you must survive five demanding day and night cycles by gathering resources, constructing defenses, managing hunger, and fending off nocturnal ember wolves. Surviving until the dawn of day 5 brings victory, while health or hunger reaching zero results in defeat.

## How to Play

- **Movement:** Use `WASD` or arrow keys to navigate across the island.
- **Gathering:** Left-click to chop trees for wood, mine rocks for stone, or pick berries from bushes when in range.
- **Interactions:** Press `E` to pick up items or interact with world objects.
- **Hotbar:** Select items using keys `1` through `5`.
- **Building:** Press `B` (or click the build ghost) to place structures:
  - **Campfire:** 5 wood + 3 stone (provides heat, light, and health recovery).
  - **Shelter:** 8 wood (provides refuge).
  - **Torch:** 1 wood + 1 stone (repels wolves and lights your path).
- **Survival:** Press `Q` to eat berries and keep your hunger bar full. 
- **Controls:** Press `P` to pause and `M` to mute audio.

## Technical Implementation

- **Pure Canvas & Web Audio:** Built entirely with native 2D HTML5 canvas and vanilla JavaScript ES modules. No external engines, libraries, external images, or network requests are used. All graphics are drawn procedurally, and sound effects are dynamically synthesized using the WebAudio API.
- **Structure:** Entry point is at `game/index.html`, with modular scripts organized under `game/src/`.
- **Determinism:** Supports screenshot staging and deterministic rendering via query parameters (`?shot=start|day|night|end&seed=1`).

## Getting Started

Serve the repository root using any static web server (or the included dev server script) and open `game/index.html` in your browser.

```bash
deno run --allow-net --allow-read serve.ts
```

## License

Distributed under the MIT License. See [LICENSE](LICENSE) for details.
