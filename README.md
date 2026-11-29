# lullock
[![make.fun · u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![rank](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ffyhere-dot/lullock/rank.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)
[![reward](https://make.fun/badge/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95/ffyhere-dot/lullock/reward.svg)](https://make.fun/bounty/u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95?utm_source=github&utm_medium=readme&utm_campaign=u-nimble-walrus-28-9890-lullock-the-bedtime-puzzle-3298bf95)

Lullock is a calm bedtime puzzle for one slow wind-down. A mandala of six soft
petals turns gently around a crescent moon; drag a petal round until it settles
into place. Each settled petal dims the night sky a little more and quiets the
soft ambient tone. When the mandala is whole, a slow breathing cue — four
seconds in, six seconds out, three breaths — closes the session, and a quiet
good night ends it. No score, no timer, no fail state, no fast action.

All art is drawn on canvas and all sound is made with WebAudio oscillators, so
the game runs entirely offline with no files to download.

## Run it

Serve `game/` with any static server, then open `index.html` in a desktop browser:

```sh
node serve.ts
# open http://localhost:8080
```

Drag a petal to turn it, click a petal to choose it, arrow keys turn the chosen
petal gently, M mutes, R plays again after good night.
