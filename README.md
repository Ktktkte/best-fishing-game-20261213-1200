# Golden Hour Pier — Fishing Game

[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/Ktktkte/best-fishing-game-20261213-1200/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/Ktktkte/best-fishing-game-20261213-1200/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

A complete 2D canvas fishing game built for the make.fun bounty
[Make the best fishing game](https://make.fun/bounty/best-fishing-game-20261213-1200).
One angler on a wooden pier over animated sunset water. Cast, wait for the
bite, fight the fish on the line, land it in your creel, and spend the day's
earnings on better tackle before dark.

## How to play

- **Aim** with the mouse — the rod follows your cursor over the water.
- **Click** or press **Space** to cast. The further right you aim, the further the line flies.
- Watch the bobber. When a fish bites it dips, a big **!** flashes and a chime plays.
- **Hold mouse / Space to reel.** The tension meter climbs while you reel and while the fish fights. **Release to let the tension drop** — if it maxes out, the line snaps and the fish is gone.
- Reel the fish's stamina down to zero to land it. Every catch is weighed, valued and added to your day log.
- **Spend your coins in the shop (B):** better rods cast further and tire fish faster, stronger lines raise the snap limit, tastier bait brings bites sooner.
- **Three spots** — Pier, Reeds, Deep Water (**1 / 2 / 3**) — and three times of day change which fish appear: minnows and bluegill near the surface, carp in the reeds, and the Old Whisker Catfish lurking in the deep at dusk.
- The day ends after **8 catches** or when the clock runs out. The day-summary screen shows your total catch count, total weight and total worth.

## Controls

| Key / action | Does |
|---|---|
| Mouse move | Aim the cast |
| Click / Space | Cast · hold to reel while a fish is hooked |
| 1 / 2 / 3 | Switch fishing spot (Pier / Reeds / Deep Water) |
| B | Open / close the tackle shop |
| M | Mute / unmute sound |
| R | Restart the day |
| Enter | Begin / play again |

## Details

- **Art:** everything is drawn in canvas code — sky gradients shifting dawn → noon → dusk, sun glitter on rolling waves, a wooden plank pier, the angler, and fish shadows under the surface. No image files.
- **Sound:** synthesized WebAudio only — plops, bite chimes, reel clicks, snap, catch fanfare. No audio files. Mute with **M**.
- **Tech:** vanilla JavaScript, no libraries, no network requests. Open `game/index.html` in any desktop browser (or serve `game/` locally).
- **Screenshots:** `screenshots/` holds four real renders of the game, staged with `?shot=start|cast|hooked|catch` (see `game/src/shots.js`).
- **Entry build:** `main.ts` (Node 22, stdlib only) copies `game/` and `screenshots/` to the output directory and writes `dossier.json` via the vendored make.fun library. Run it with `MAKEFUN_OUTPUT_DIR=out node main.ts`.

## License

MIT — see [LICENSE](LICENSE).
