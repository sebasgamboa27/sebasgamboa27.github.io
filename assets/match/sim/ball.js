// @ts-check
/* Ball: a pass is a quadratic Bézier along the ground (start → control → receiver) plus a
   parabolic height arc. The end point follows the receiver while the ball is in the air. */
import { DT, FEET } from './world.js';
import { EASE, PI, exp, lerp, len, sin } from './dmath.js';

const DRIBBLE_K = 1 - exp(-DT * 14);
const H_DAMP = exp(-DT * 10);

/**
 * @typedef {{
 *   kind: 'pass' | 'shot', t: number, te: number, dur: number,
 *   sa: number, sc: number, ea0: number, ec0: number, ca: number, cc: number,
 *   ea: number, ec: number, cca: number, ccc: number,
 *   to: string | null, shot: string | null, peak: number, sh: number, eh: number,
 *   ease: keyof typeof EASE, spin: number
 * }} Flight
 * @typedef {{
 *   a: number, c: number, h: number, pa: number, pc: number, ph: number, spin: number,
 *   owner: string | null, flight: Flight | null, fall: { t: number, a0: number, a1: number, h0: number } | null,
 *   inNet: boolean, visible: boolean
 * }} Ball
 */

/** @returns {Ball} */
export function makeBall(a = 5 + FEET.a, c = 34 + FEET.c) {
  return { a, c, h: 0, pa: a, pc: c, ph: 0, spin: 0, owner: 'gk', flight: null, fall: null, inNet: false, visible: false };
}

/** @param {Omit<Flight, 't' | 'te' | 'ea' | 'ec' | 'cca' | 'ccc'>} f @returns {Flight} */
export function makeFlight(f) {
  return { ...f, t: 0, te: 0, ea: f.ea0, ec: f.ec0, cca: f.ca, ccc: f.cc };
}

/** Advance the ball one tick. Returns the flight that just landed, if any.
 * @param {Ball} ball @param {Record<string, import('./agents.js').Agent>} ents @returns {Flight | null} */
export function stepBall(ball, ents) {
  ball.pa = ball.a; ball.pc = ball.c; ball.ph = ball.h;
  const f = ball.flight;
  if (f) {
    f.t = Math.min(1, f.t + DT / f.dur);
    const te = EASE[f.ease](f.t);
    let ea = f.ea0, ec = f.ec0;
    if (f.to) { const r = ents[f.to]; ea = r.a + FEET.a; ec = r.c + FEET.c; }
    // the control point shifts with the receiver so the curve keeps its shape
    const ca = f.ca + (ea - f.ea0) * 0.5, cc = f.cc + (ec - f.ec0) * 0.5;
    const u = 1 - te;
    ball.a = u * u * f.sa + 2 * u * te * ca + te * te * ea;
    ball.c = u * u * f.sc + 2 * u * te * cc + te * te * ec;
    ball.h = f.peak * 4 * f.t * (1 - f.t) + lerp(f.sh, f.eh, f.t);
    ball.spin += DT * f.spin;
    f.te = te; f.ea = ea; f.ec = ec; f.cca = ca; f.ccc = cc;
    if (f.t >= 1) { ball.flight = null; return f; }
  } else if (ball.fall) {
    const F = ball.fall;
    F.t = Math.min(1, F.t + DT / 0.75);
    const t = F.t;
    ball.a = lerp(F.a0, F.a1, EASE.outCubic(t));
    ball.h = Math.max(0, F.h0 * (1 - t) * (1 - t) + Math.abs(sin(t * PI * 2.2)) * 0.5 * (1 - t));
    ball.spin += DT * 200 * (1 - t);
    if (t >= 1) ball.fall = null;
  } else if (ball.owner) {
    const o = ents[ball.owner];
    ball.a += (o.a + FEET.a - ball.a) * DRIBBLE_K;
    ball.c += (o.c + FEET.c - ball.c) * DRIBBLE_K;
    ball.h *= H_DAMP;
    ball.spin += DT * len(o.va, o.vc) * 45;
  }
  return null;
}
