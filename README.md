[![make.fun · u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jianyunyi/vowel-thief/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/jianyunyi/vowel-thief/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01?utm_source=github&utm_medium=readme&utm_campaign=u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

# Vowel Thief

A masked midnight thief has stolen the vowels from ten words. Read each clue, put the missing vowels back in order, and keep your lanterns burning long enough to finish the round.

## How to play

- Restore each glowing blank by typing its vowel or tapping **A**, **E**, **I**, **O**, or **U**.
- Correct vowels lock in and build your streak. A wrong vowel or expired timer costs a lantern and resets the streak.
- Recover a word to score its length × 10 × your streak multiplier, up to ×5. Words get longer as the clock gets quicker.
- The round ends after ten words or when all three lanterns go dark. Your recap shows your score, words restored, best streak, and rank.

## Run locally

With Node.js, start the static server from this directory:

```sh
node serve.ts
```

Then open [http://localhost:8080](http://localhost:8080). The game uses local HTML, CSS, and ES modules and needs no build step or network assets.

## File map

- `game/index.html` — page shell and the title, play, and recap screens.
- `game/src/words.js` — 120 curated words, grouped by difficulty, with clue lines.
- `game/src/rng.js` — deterministic seeded random generator and shuffle.
- `game/src/game.js` — DOM-free round state, timer, streak, lantern, and scoring rules.
- `game/src/render.js` — word tiles, thief HUD, timer, and end-screen rendering.
- `game/src/main.js` — keyboard and button input, sound, round loop, and screenshot modes (`?shot=start`, `?shot=play`, `?shot=end`; add `&seed=1` to fix the seed).
- `game/src/style.css` — responsive indigo, gold, and coral presentation, including the CSS-drawn thief.
- `main.ts` — copies the static game and screenshots into the make.fun hand-in dossier.
- `serve.ts` — serves `game/` locally for playtesting.
