# EMBERFALL ISLE

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/sybl2710-creator/best-survival-game-20261130-2200/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

**Emberfall Isle** is an original offline survival game built for the make.fun bounty.

## Overview
Stranded on a volcanic island, you play as survivor **Ash**. Your goal is to survive 5 day/night cycles:
- **By day**: Gather wood, stone, and berries.
- **Before dark**: Build a campfire, wooden shelter, and craft a torch.
- **Hunger & Health**: Keep your hunger meter full by eating berries or cooked items; health regenerates near lit campfires.
- **Threats**: Fend off glowing ember wolves that hunt in the dark.
- **Winning**: Survive until the dawn of Day 5.

## Controls
- **WASD / Arrow Keys**: Move Ash
- **Mouse Click**: Chop trees, mine rocks, pick berries, or strike wolves / place buildings
- **1-5 Keys**: Select hotbar item (Wood, Stone, Berries, Torch, Campfire kit)
- **Q**: Eat selected consumable (berries)
- **B**: Toggle build mode (Campfire / Shelter / Torch)
- **P**: Pause / Unpause
- **M**: Mute / Unmute Audio

## Deterministic Scene Hooks
- `?shot=start` — Title screen
- `?shot=day` — Daytime gameplay & gathering
- `?shot=night` — Night survival against ember wolves
- `?shot=end` — Victory/Defeat end screen
