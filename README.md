# Button & Broom — a complete curling match

[![make.fun](https://make.fun/badge/best-curling-game-20261228-2125.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![rank](https://make.fun/badge/best-curling-game-20261228-2125/nandorp28/best-curling-game-20261228-2125/rank.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)
[![reward](https://make.fun/badge/best-curling-game-20261228-2125/nandorp28/best-curling-game-20261228-2125/reward.svg)](https://make.fun/bounty/best-curling-game-20261228-2125)

**Button & Broom** is an original top-down curling game for desktop Chrome:
Ember vs Tide over 4, 8 or 10 ends, eight stones a side, against an AI skip
(Club / Pro / Elite) or a friend in 2-player hotseat. The whole sheet is on
screen — hack, hog lines, free guard zone and the house — with end, hammer
and score always in the HUD.

## How it plays

- **Aim** with the mouse or ↑ ↓; the dotted line predicts the curl, which
  bites harder as the stone slows, exactly like granite on pebble.
- **Weight** with ← → or the wheel, from guard weight through draw and hack
  to takeout and peel. Preset calls: `1` draw to the button, `2` guard,
  `3` takeout shot rock. `Q` / `E` pick the turn. `SPACE` or click delivers.
- **Sweep** by holding `SPACE` or the mouse while your stone slides: the
  brush trail shines on the ice, the stone carries farther, and its line
  holds straighter. Two sweepers work either side of the stone, ice spray
  flying.
- **Real rules:** hammer throws last and passes to the team that did not
  score (blank ends keep it), closest stone counts with every nearer stone
  scoring, five-rock free guard protection, hog-line removal, stones out
  past the back line, extra end if tied. Per-end scoreboard after every end.
- **The AI skip** reads the house: corner guards early, draws behind cover,
  takeouts on shot rock, guards to protect a late lead, and a draw for the
  end with hammer's last stone. Difficulty is honest error on line and
  weight — same physics for both teams.
- Synthesized WebAudio sound (rumble, brush swish, granite clack, score
  chime), pause (`P`), help (`H`), shot replay (`R`), mode (`M`),
  difficulty (`D`), match length (`N`), sound (`V`).

## Run it

Static files, no build step, no network. Serve the folder and open the game:

```sh
python3 -m http.server --directory game
# then open http://localhost:8000/
```

Screenshot scenes used for the entry cover are built in:
`index.html?shot=cover`, `?shot=aim`, `?shot=count`, `?shot=scoreboard`.

## Layout

- `game/index.html` + `game/style.css` — page shell
- `game/src/config.js` — sheet geometry, teams, tuning
- `game/src/physics.js` — slide, curl, sweeping, stone collisions
- `game/src/rules.js` — scoring, hammer, hog line, free guard zone
- `game/src/ai.js` — the opposing skip's shot selection
- `game/src/render.js` — rink, house, stones, sweepers, HUD, scoreboard
- `game/src/input.js` — keyboard and mouse intentions
- `game/src/audio.js` — synthesized sound, no audio files
- `game/src/shots.js` — staged screenshot moments
- `game/src/main.js` — match state and the turn loop
- `main.ts` — copies `game/` and `screenshots/` to the output and writes
  `dossier.json` with the kit's `buildDossier` (`MAKEFUN_OUTPUT_DIR` outside
  the grader)

MIT licensed. All art, names and sounds are original to this game.
