# Territory of Whispers

A local turn-based strategy game for one player and five simulated rivals. Pick a home, claim a secret objective, and change the map through travel, trade, farming, roads and water. After all six turns, one qualifying objective wins. If several qualify, everyone gets another round.

## Play offline

Open [Territory of Whispers](checks/results/Territory_of_Whispers.html) in a browser after downloading the project. The game runs in a single file. Use **How to play** for the rules and the goal previews to compare starting positions. The current match stays in that browser's local storage when available.

## Build and check

Run these commands from the project root with Node.js 22 or later. No package installation, server, account or network connection is needed.

```sh
node build.cjs
node --test checks/*.cjs
```

The build writes the playable HTML file linked above. The checks cover the board, draft, turn order, end-of-round scoring, rival decisions, examples and replay.

For a repeatable simulation of 30 matches with a 35-round cutoff, run `node checks/season.js 30 35`. The cutoff applies only to the simulation. Run `node checks/cases.js` to generate replay fixtures from simulated play.
