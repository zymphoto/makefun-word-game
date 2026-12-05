# Ladder Rush — a word ladder race

![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)
![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zymphoto/makefun-word-game/rank.svg)
![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/zymphoto/makefun-word-game/reward.svg)

A small, complete word game for the [make.fun](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01) bounty "Build a Word Game People Want to Play".

## The game

**Ladder Rush** — climb a word ladder against a 60-second clock. You start on one
word and climb to another by changing exactly **one letter** at a time to make a
new real word: COLD → CORD → CARD → WARD → WARM.

The twist: **your streak is the multiplier**. Every rung you climb in a row
without a mistake multiplies your points — x1, x2, x3, x4, x5 — and one wrong
guess breaks the streak. Reach the target for a bonus and +10 seconds, then a
fresh ladder is dealt. Three hints per round reveal one letter of the shortest
path onward (−50 points each).

## Rules

- A rung counts only if it is a real word in the game's list and differs from the
  word you are standing on in exactly one letter.
- A word that is not in the list, or changes more than one letter, breaks your
  streak (no time penalty — just the lost multiplier).
- Finishing a ladder scores a 250-point bonus plus 5 points per second left on
  the clock, and adds 10 seconds (capped at 60).
- The round ends when the clock hits zero. Best score is saved on your device.

## Controls

- Type letters on your physical keyboard, or tap the on-screen keyboard.
- **Enter** climbs (submits the typed word), **Backspace** deletes a letter.
- **H** hint, **P** pause, **M** mute, **Space** start / play again.
- Mouse: click the on-screen keys and the Hint / Pause / Sound buttons.

## The wordplay at its heart

A 568-word list of common four-letter words, pruned to a single connected
ladder graph, so every word can reach every other word and every puzzle has a
shortest path. Puzzles are dealt from a seeded draw, so the same seed always
deals the same ladders — and a fresh puzzle every day. The game never asks you
to know a rare word: the skill is seeing the ladder, not the vocabulary.

## Play it

Serve `game/` with any static server and open `index.html` — no install, no
network. For example:

```sh
node serve.ts
# open http://localhost:8080
```

All art is drawn in code, all sounds are synthesised with WebAudio, and the
game makes zero network requests.

## Files

- `game/index.html` — the page; `game/src/` — one file per job: `words.js`
  (the word list and ladder search), `world.js` (rules and scoring), `render.js`
  (everything drawn), `input.js` (keyboard and mouse), `audio.js` (synth),
  `shots.js` (screenshot scenes), `config.js`, `random.js`, `main.js`.
- `main.ts` — copies `game/` and `screenshots/` to `/output` and writes
  `/output/dossier.json` with the vendored make.fun library.
- `screenshots/` — 4 real renders of the game (title, mid-climb, late climb,
  time's up).
