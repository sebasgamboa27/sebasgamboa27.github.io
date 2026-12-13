// @ts-check
/* Seeded PRNG (mulberry32). Only integer ops (Math.imul, shifts, xor), so every engine produces
   the same sequence for the same seed. The sim owns one stream; cosmetic randomness (crowd,
   confetti, skin tones) uses Math.random() elsewhere so it can never change the match. */

/** @param {number} seed */
export function mulberry32(seed) {
  let s = seed >>> 0;
  const next = () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  return {
    next,
    /** @param {number} a @param {number} b */
    range: (a, b) => a + next() * (b - a),
    get state() { return s; },
  };
}
