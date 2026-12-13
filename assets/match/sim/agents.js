// @ts-check
/* Player movement: a critically damped spring pulls each agent towards its target, with a top
   speed clamp. Runs every tick at a fixed DT, so it is deterministic. */
import { DT, ticks } from './world.js';
import { PI, clamp, exp, len, sin, sqrt } from './dmath.js';

// per-tick smoothing factors (DT is fixed, so these are constants)
const RUN_K = 1 - exp(-DT * 8);
const H_DECAY = exp(-DT * 12);

/**
 * @typedef {{ start: number, end: number, amp: number, freq: number }} Jump
 * @typedef {{ state: string, since: number, ref: string | null, goal: { a: number, c: number } | null }} Brain
 * @typedef {{
 *   id: string, side: 'home' | 'away', def: { n: number, a: number, c: number, gk?: boolean },
 *   a: number, c: number, pa: number, pc: number, ta: number, tc: number, va: number, vc: number,
 *   h: number, ph: number, run: number, phase: number, k: number, maxV: number,
 *   jump: Jump | null, still: boolean, dive: { a: number, c: number } | null, ai: Brain
 * }} Agent
 */

/** @param {string} id @param {Agent['def']} def @param {'home' | 'away'} side @returns {Agent} */
export function makeAgent(id, def, side) {
  return {
    id, side, def,
    a: def.a, c: def.c, pa: def.a, pc: def.c,     // position now / at the previous tick (for interpolation)
    ta: def.a, tc: def.c,                          // steering target
    va: 0, vc: 0,                                  // velocity (m/s)
    h: 0, ph: 0,                                   // jump height (m)
    run: 0, phase: 0,                              // gait blend and stride phase
    k: 4, maxV: 7.5,                               // spring stiffness, top speed
    jump: null, still: false, dive: null,
    ai: { state: 'HoldShape', since: 0, ref: null, goal: null },
  };
}

/** One fixed step of movement. @param {Agent} e @param {number} tick */
export function stepAgent(e, tick) {
  e.pa = e.a; e.pc = e.c; e.ph = e.h;
  const k = e.k, d = 2 * sqrt(k);                  // critical damping: d = 2√k
  e.va += (k * (e.ta - e.a) - d * e.va) * DT;
  e.vc += (k * (e.tc - e.c) - d * e.vc) * DT;
  const v = len(e.va, e.vc);
  if (v > e.maxV) { e.va *= e.maxV / v; e.vc *= e.maxV / v; }
  e.a += e.va * DT;
  e.c += e.vc * DT;
  e.run += (clamp(Math.min(v, e.maxV) / 5, 0, 1) - e.run) * RUN_K;
  e.phase += DT * (1.5 + e.run * 10);
  const j = e.jump;
  if (j && tick >= j.start) {
    if (tick < j.end) e.h = j.amp * Math.abs(sin(PI * j.freq * (tick - j.start) * DT));
    else e.jump = null;
  }
  if (!e.jump) e.h *= H_DECAY;
}

/** Schedule a jump (celebrations, keeper dive). Times in seconds.
 * @param {Agent} e @param {number} tick @param {number} amp @param {number} dur @param {number} freq @param {number} [delay] */
export function jump(e, tick, amp, dur, freq, delay = 0) {
  const start = tick + ticks(delay);
  e.jump = { start, end: start + ticks(dur), amp, freq };
}
