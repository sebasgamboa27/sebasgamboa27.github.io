// @ts-check
/* Per-player finite state machine. Each state knows where the player should go (its steering
   target). The utility layer (utility.js) and match events choose the state; this file only
   defines what each state does and which transitions are legal. */
import { AWAY_GOAL } from './world.js';
import { lerp, len } from './dmath.js';

/**
 * @typedef {import('./agents.js').Agent} Agent
 * @typedef {{ a: number, c: number }} Pt
 * @typedef {{
 *   slots: ReturnType<typeof import('./shape.js').shapeSlots>, F: Pt,
 *   options: { id: string, a: number, c: number }[], passer: Agent | null, tune: Record<string, number>
 * }} World
 */

/** unit vector from p to q (or a fallback when they coincide) @param {Pt} p @param {Pt} q */
function dir(p, q) {
  const da = q.a - p.a, dc = q.c - p.c, l = len(da, dc);
  return l > 1e-6 ? { a: da / l, c: dc / l } : { a: 1, c: 0 };
}
/** @param {Agent} e @param {World} w */
const slot = (e, w) => (e.side === 'home' ? w.slots.home : w.slots.away)[e.id];

/** @type {Record<string, { target: (e: Agent, w: World) => Pt, next: string[] }>} */
export const STATES = {
  // walking out before kick-off: target is set by the intro and kept
  Lineup:    { target: e => ({ a: e.ta, c: e.tc }), next: ['HoldShape', 'Keeper', 'OnBall'] },
  // stand in the team-shape slot
  HoldShape: { target: slot, next: ['Press', 'Cover', 'Mark', 'Receive', 'OnBall', 'Celebrate'] },
  // the ball carrier stays on their slot
  OnBall:    { target: slot, next: ['HoldShape', 'Keeper', 'Celebrate'] },
  // check towards the passer to meet the ball
  Receive: {
    target: (e, w) => {
      const s = slot(e, w);
      if (!w.passer) return s;
      const d = dir(s, w.passer);
      return { a: s.a + d.a * 1.5, c: s.c + d.c * 1.5 };
    },
    next: ['OnBall', 'HoldShape'],
  },
  // keepers track the ball across their goal
  Keeper:    { target: slot, next: ['Dive', 'OnBall'] },
  Dive:      { target: e => e.dive || { a: e.ta, c: e.tc }, next: ['Keeper'] },
  // close down the ball to `pressDist` metres, coming from the side of their own slot
  Press: {
    target: (e, w) => {
      const d = dir(w.F, slot(e, w));
      return { a: w.F.a + d.a * w.tune.pressDist, c: w.F.c + d.c * w.tune.pressDist };
    },
    next: ['HoldShape', 'Cover', 'Mark'],
  },
  // drop between the ball and goal to protect the space behind the presser
  Cover: {
    target: (e, w) => {
      const d = dir(w.F, AWAY_GOAL);
      const p = { a: w.F.a + d.a * w.tune.coverDist, c: w.F.c + d.c * w.tune.coverDist };
      const s = slot(e, w);
      return { a: lerp(s.a, p.a, 0.6), c: lerp(s.c, p.c, 0.6) };
    },
    next: ['HoldShape', 'Press', 'Mark'],
  },
  // stand goal-side of the likely next receiver
  Mark: {
    target: (e, w) => {
      const r = w.options.find(o => o.id === e.ai.ref);
      if (!r) return slot(e, w);
      const d = dir(r, AWAY_GOAL);
      return { a: r.a + d.a * w.tune.markDist, c: r.c + d.c * w.tune.markDist };
    },
    next: ['HoldShape', 'Press', 'Cover', 'Mark'],
  },
  Celebrate: { target: e => e.ai.goal || { a: e.ta, c: e.tc }, next: ['HoldShape', 'OnBall', 'Keeper'] },
};

export const STATE_NAMES = Object.keys(STATES);

/** Change state if the transition is legal (or forced, e.g. on a restart). Returns false and
 * leaves the agent alone for an illegal transition, so a logic bug can't teleport a player.
 * @param {Agent} e @param {string} next @param {number} tick @param {string | null} [ref] @param {boolean} [force] */
export function setState(e, next, tick, ref = null, force = false) {
  const cur = e.ai.state;
  if (cur === next && e.ai.ref === ref) return true;
  if (!force && cur !== next && !STATES[cur].next.includes(next)) return false;
  e.ai.state = next;
  e.ai.ref = ref;
  e.ai.since = tick;
  return true;
}
