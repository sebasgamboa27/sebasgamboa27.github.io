// @ts-check
/* Team shape: where each player stands when "holding shape". Both blocks move with the ball:
   our line pushes up as the ball progresses (forwards move less), the keeper tracks across,
   and the opponents drop deeper and slide towards the ball side. */
import { FORMATION, FORWARDS, HOME_IDS, OPPS } from './world.js';
import { clamp } from './dmath.js';

/** @typedef {{ a: number, c: number }} Pt */

/** Shape slots for both teams when `focusId` has (or is about to receive) the ball.
 * @param {string} focusId
 * @returns {{ home: Record<string, Pt>, away: Record<string, Pt>, ba: number, bc: number }} */
export function shapeSlots(focusId) {
  const F = FORMATION[focusId];
  const fwd = (/** @type {string} */ id) => (FORWARDS.includes(id) ? 0.35 : 1);
  const ba = F.a + clamp((F.a - 18) * 0.3, 0, 16) * fwd(focusId);  // block reference up the pitch
  const bc = F.c;                                                  // and across
  const push = clamp((ba - 18) * 0.3, 0, 16);

  /** @type {Record<string, Pt>} */
  const home = {};
  for (const id of HOME_IDS) {
    const d = FORMATION[id];
    home[id] = d.gk
      ? { a: d.a + push * 0.35, c: 34 + (bc - 34) * 0.15 }
      : { a: d.a + push * fwd(id), c: d.c + (bc - 34) * 0.07 };
  }

  const slide = clamp((bc - 34) * 0.22, -6, 6), drop = clamp((ba - 35) * 0.1, 0, 4);
  /** @type {Record<string, Pt>} */
  const away = {};
  for (const o of OPPS) {
    away[o.id] = o.gk ? { a: o.a, c: 34 + (bc - 34) * 0.12 } : { a: o.a + drop, c: o.c + slide };
  }
  return { home, away, ba, bc };
}
