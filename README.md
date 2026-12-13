# sebasgamboa27.github.io

Portfolio of Sebastián Gamboa Bolaños: <https://sebasgamboa27.github.io>

The top of the page is a small football match you play by passing from keeper to striker; each
player you pass to opens a card about me. Below it is the full CV as a normal page.

## Run it

```bash
python3 -m http.server 8000 --bind 127.0.0.1   # then open http://localhost:8000
npm test                                        # engine tests (Node 22+, no dependencies)
node tools/build-report.mjs                     # after editing assets/match/content/profile.js
```

Add `?debug=1` to the URL for the debug view (AI states, utility scores, pause/step, determinism check).

## The match engine

Vanilla JavaScript ES modules, no framework and no build step to serve.

```
assets/match/
  main.js        boot, fixed-timestep loop, sim events → sound/cards/commentary
  sim/           the simulation: pure logic, no DOM, runs in Node too
    match.js       game flow, commands, sim-time timers, state hash
    agents.js      critically damped spring steering
    ball.js        Bézier pass path + height arc
    shape.js       team shape (formation slots + block shift)
    fsm.js         per-player states and their steering targets
    utility.js     utility scoring + assignment; pass scoring for Autoplay
    curves.js      response curves
    dmath.js       deterministic sin/cos/exp
    rng.js         seeded PRNG
    replay.js      input log ⇄ URL encoding
  render/        perspective maths, pitch, sprites, camera, effects
  ui/            card panel, ticker, scroll reveal
  audio/         Web Audio crowd and kicks (no audio files)
  debug/         ?debug=1 overlay and panel (loaded only when asked for)
  content/       profile.js (all facts), cards.js, report.js
tools/           build-report.mjs, cv/ (CV source)
tests/           node --test: determinism, AI rules, projection, content
docs/            ai-refactor.md
```

- **Deterministic:** fixed 60 Hz ticks, seeded RNG, sim-time events and no engine-dependent maths. Same seed and same inputs give the same state hash in V8 and JavaScriptCore.
- **AI:** opponents decide 4 times a second with utility scores (press, cover, mark, hold), carried out by a per-player state machine. See [docs/ai-refactor.md](docs/ai-refactor.md).
- **One content source:** `content/profile.js` feeds both the play cards and the static report. `tools/build-report.mjs` writes the report into `index.html`, so it reads without JavaScript.

Working notes, the facts sheet and the changelog are in [PORTFOLIO.md](PORTFOLIO.md).
