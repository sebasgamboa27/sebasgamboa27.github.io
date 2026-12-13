// @ts-check
/* Utility AI. Every decision slice, each opponent scores the actions it could take
   (press, cover, mark a receiver, hold shape) with response curves, then a greedy assignment
   picks the best-scoring (player, action) pairs with simple rules: one presser, one cover,
   one marker per receiver. The current action gets a small bonus (hysteresis) so players
   don't flicker between two near-equal choices.

   The same idea scores our own pass options (safety, progression, space) for Autoplay. */
import { EDGES, FORMATION, FEET, SHOTS } from './world.js';
import { len } from './dmath.js';
import { bump, close, rise } from './curves.js';

/** Tunable weights and distances (the debug panel can change them). */
export const TUNE = {
  pressDist: 6,     // m: how tight the presser gets to the ball
  pressRange: 30,   // m: pressing appetite falls to zero at this distance
  coverDist: 10,    // m: cover stands this far goal-side of the ball
  markDist: 5.5,    // m: markers stand this far goal-side of their receiver
  sepRadius: 5.5,   // m: opponents keep this far from our players
  hold: 0.35,       // baseline utility of just holding shape
  stick: 0.08,      // hysteresis bonus for the current action
};

const ORDER = { Press: 0, Mark: 1, Cover: 2, HoldShape: 3 };

/**
 * @typedef {import('./agents.js').Agent} Agent
 * @typedef {import('./fsm.js').World} World
 * @typedef {{ state: string, ref: string | null, score: number }} Decision
 * @typedef {{ Press: number, Cover: number, Mark: number, HoldShape: number }} Scores
 */

/** Decide an action for each outfield opponent.
 * @param {Agent[]} agents opponents in fixed order @param {World} w
 * @returns {{ decisions: Record<string, Decision>, scores: Record<string, Scores> }} */
export function decideAway(agents, w) {
  const { F, tune } = w;
  /** @type {{ e: Agent, i: number, action: keyof typeof ORDER, ref: string | null, score: number }[]} */
  const cands = [];
  /** @type {Record<string, Scores>} */
  const scores = {};
  agents.forEach((e, i) => {
    /** @param {keyof typeof ORDER} action @param {string | null} ref @param {number} u */
    const add = (action, ref, u) => {
      const bonus = e.ai.state === action && e.ai.ref === ref ? tune.stick : 0;
      cands.push({ e, i, action, ref, score: u + bonus });
    };
    const dBall = len(e.a - F.a, e.c - F.c);
    const press = close(dBall, 4, tune.pressRange);
    const goalSide = rise(e.a - F.a, -4, 8);             // already between ball and goal?
    const cover = 0.85 * bump(dBall, 5, 14, 26) * goalSide;
    add('Press', null, press);
    add('Cover', null, cover);
    let mark = 0;
    for (const o of w.options) {
      const threat = 0.4 + 0.6 * rise(o.a, 30, 85);       // receivers higher up are more dangerous
      const u = 0.8 * close(len(e.a - o.a, e.c - o.c), 4, 18) * threat;
      add('Mark', o.id, u);
      if (u > mark) mark = u;
    }
    add('HoldShape', null, tune.hold);
    scores[e.id] = { Press: press, Cover: cover, Mark: mark, HoldShape: tune.hold };
  });

  // greedy assignment, highest utility first (ties: player order, then action order)
  cands.sort((x, y) => y.score - x.score || x.i - y.i || ORDER[x.action] - ORDER[y.action]);
  /** @type {Record<string, Decision>} */
  const decisions = {};
  let pressers = 0, covers = 0;
  const marked = new Set();
  for (const c of cands) {
    if (decisions[c.e.id] || c.score <= 0) continue;
    if (c.action === 'Press' && pressers >= 1) continue;
    if (c.action === 'Cover' && covers >= 1) continue;
    if (c.action === 'Mark' && marked.has(c.ref)) continue;
    decisions[c.e.id] = { state: c.action, ref: c.ref, score: c.score };
    if (c.action === 'Press') pressers++;
    if (c.action === 'Cover') covers++;
    if (c.action === 'Mark') marked.add(c.ref);
  }
  return { decisions, scores };
}

/** Distance from point p to segment ab (all in pitch metres). */
function segDist(/** @type {number} */ pa, /** @type {number} */ pc, /** @type {number} */ aa, /** @type {number} */ ac, /** @type {number} */ ba, /** @type {number} */ bc) {
  const da = ba - aa, dc = bc - ac, l2 = da * da + dc * dc;
  let t = l2 > 0 ? ((pa - aa) * da + (pc - ac) * dc) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  return len(pa - (aa + t * da), pc - (ac + t * dc));
}

/**
 * @typedef {{ to: string, kind: string, safety: number, progress: number, space: number, total: number }} PassScore
 */

/** Score each pass the holder can play.
 * safety   = how far the nearest opponent is from the ball's path
 * progress = how far up the pitch it moves the ball
 * space    = how much room the receiver has
 * @param {{ holder: string, ball: { a: number, c: number }, ents: Record<string, Agent>, away: Agent[] }} m
 * @returns {PassScore[]} */
export function scorePasses(m) {
  return (EDGES[m.holder] || []).map(([to, kind]) => {
    const r = m.ents[to];
    const ta = r.ta + FEET.a, tc = r.tc + FEET.c;
    let lane = Infinity, room = Infinity;
    for (const o of m.away) {
      if (o.def.gk) continue;
      lane = Math.min(lane, segDist(o.a, o.c, m.ball.a, m.ball.c, ta, tc));
      room = Math.min(room, len(o.a - ta, o.c - tc));
    }
    const safety = rise(lane, 1, 8);
    const progress = rise(FORMATION[to].a - FORMATION[m.holder].a, -10, 40);
    const space = rise(room, 2, 12);
    return { to, kind, safety, progress, space, total: 0.45 * safety + 0.35 * progress + 0.2 * space };
  });
}

/** Score each finish by how far the keeper is from where the shot is aimed.
 * @param {{ ents: Record<string, Agent> }} m @returns {{ id: string, gap: number, total: number }[]} */
export function scoreShots(m) {
  const k = m.ents.ogk;
  return SHOTS.map(S => {
    const gap = rise(Math.abs(k.c - S.c), 0, 7);
    return { id: S.id, gap, total: 0.75 * gap + 0.25 * (S.h < 1 ? 0.8 : 0.6) };
  });
}
