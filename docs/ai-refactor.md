# From if/else to utility AI

How the opponents' decision-making in the match at the top of the site moved from one flat
function to a state machine driven by utility scores, and how the simulation became deterministic
along the way.

## Before

Commit [`03e6b77`](https://github.com/sebasgamboa27/sebasgamboa27.github.io/blob/03e6b77/assets/match/app.js#L978-L1016),
`updateShape()` in a single 1,633-line `app.js`:

```js
// nearest opponent presses the ball
let best = null, bd = 1e9;
outfield.forEach(e => { const dd = Math.hypot(e.ta - fa, e.tc - fc); if (dd < bd) { bd = dd; best = e; } });
if (best && bd < 24) { /* move him to 6 m from the ball */ }
```

- One function did everything: formation slots, block shift, pressing, spacing.
- Players had no state. "Pressing" was a side effect of a distance check, and it ran only when a pass was made.
- The only behaviour was "nearest player presses". Nobody covered or marked.
- The loop fed the browser's variable frame time into the physics. `Math.random()` and `setTimeout` decided when things happened (the keeper's dive, the walk-out). The same inputs gave a different match every time.

## After

| Piece | File | Job |
|---|---|---|
| Team shape | `sim/shape.js` | Where everyone stands when holding shape (same maths as before) |
| States | `sim/fsm.js` | `HoldShape`, `Press`, `Cover`, `Mark`, `Receive`, `OnBall`, `Keeper`, `Dive`, `Celebrate`, `Lineup`. Each state gives a steering target; illegal transitions are refused |
| Decisions | `sim/utility.js` | Scores each opponent's options with response curves (`sim/curves.js`), then assigns them greedily |
| Timing | `sim/match.js` | Decisions every 15 ticks (4 Hz) and straight after events (a pass, a release, a goal); movement every tick (60 Hz) |

Each decision slice, every outfield opponent gets four scores:

- **Press**: high when close to the ball (falls to 0 at 30 m).
- **Cover**: peaks around 14 m from the ball, and only if the player is already goal-side of it.
- **Mark**: per likely receiver. Closeness to that receiver × how dangerous the receiver is (higher up the pitch = more dangerous).
- **Hold shape**: a constant baseline (0.35). An action has to beat it.

The highest scores are assigned first, with three rules: one presser, one cover, one marker per
receiver. The action a player is already doing gets a small bonus (0.08), so near-equal choices
don't flicker. Ties are broken by player order, so the result is deterministic.

The same idea scores our own passes for **Autoplay**: safety (distance from the nearest opponent
to the ball's path), progression up the pitch and space around the receiver.

## Determinism

- **Fixed timestep:** the sim advances in 1/60 s ticks. The page runs as many ticks as real time allows and interpolates the drawing between the last two.
- **Seeded RNG:** mulberry32 for anything that affects the match. Cosmetic randomness (skin tones, crowd, confetti) stays on `Math.random()` outside the sim.
- **Sim-time events:** the keeper's dive, the walk-out and the celebrations are tick-based timers, not `setTimeout`.
- **No engine-dependent maths:** the spec lets `Math.sin/cos/exp/pow/hypot` differ between engines. The sim uses its own polynomial `sin/cos/exp` built from `+ − × ÷` (`sim/dmath.js`). A test fails if anything in `sim/` calls those `Math` functions.
- **Proof:** `hash()` is FNV-1a over the exact bytes of the state. The golden hashes in `tests/determinism.test.mjs` are identical in V8 (Node, Chrome) and JavaScriptCore (Safari's engine). CI checks them on Linux, Windows and macOS.

## See it

- `?debug=1` on the site: each player's state label, press, cover and mark lines, targets and velocities, the utility table, pause, step and speed controls, and "Verify determinism", which re-runs the match headlessly and compares hashes.
- "Replay link" reloads the page and plays the same inputs back, checking the hash on the same tick.

## What's still simple

- The keeper's dive is scripted. The finishes are designed to beat him.
- Our own players follow the visitor's choices (or Autoplay); off the ball they only hold shape or check towards the passer.
- Decisions use a single focus point (the ball's target), with no prediction of where the ball will be.
