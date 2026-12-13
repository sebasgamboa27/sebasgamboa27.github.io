// @ts-check
/* Deterministic maths for the simulation step.
   IEEE-754 + − × ÷ are exactly specified, so they give the same bits in every JS engine.
   Math.sin/cos/exp/pow/hypot are "implementation-approximated" in the ECMAScript spec and can
   differ between V8, SpiderMonkey and JavaScriptCore, so the sim never calls them. It uses the
   polynomial versions below (built only from + − × ÷) and Math.sqrt, which engines compute with
   the IEEE-754 square-root operation. Rendering code is free to use Math.* as usual. */

export const PI = 3.141592653589793;
export const TAU = 6.283185307179586;
const HALF_PI = 1.5707963267948966;
const LN2 = 0.6931471805599453;

/** @param {number} v @param {number} a @param {number} b */
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
/** @param {number} a @param {number} b @param {number} t */
export const lerp = (a, b, t) => a + (b - a) * t;
export const sqrt = Math.sqrt;
/** Length of (x, y) without Math.hypot. @param {number} x @param {number} y */
export const len = (x, y) => Math.sqrt(x * x + y * y);

/** sin(x): reduce to [-π/2, π/2], then a degree-15 odd Taylor polynomial (error < 1e-9).
 * @param {number} x */
export function sin(x) {
  let r = x - Math.round(x / TAU) * TAU;
  if (r > HALF_PI) r = PI - r;
  else if (r < -HALF_PI) r = -PI - r;
  const r2 = r * r;
  return r * (1 + r2 * (-1 / 6 + r2 * (1 / 120 + r2 * (-1 / 5040 + r2 * (1 / 362880
    + r2 * (-1 / 39916800 + r2 * (1 / 6227020800 + r2 * (-1 / 1307674368000))))))));
}

/** @param {number} x */
export const cos = x => sin(x + HALF_PI);

/** e^x: x = k·ln2 + r with |r| ≤ ln2/2, Taylor series for e^r, then exact scaling by 2^k.
 * @param {number} x */
export function exp(x) {
  const k = Math.round(x / LN2);
  const r = x - k * LN2;
  let term = 1, sum = 1;
  for (let i = 1; i <= 14; i++) { term = term * r / i; sum += term; }
  if (k > 0) for (let i = 0; i < k; i++) sum *= 2;
  else for (let i = 0; i < -k; i++) sum *= 0.5;
  return sum;
}

/** Easing curves used by ball flights (no Math.pow). */
export const EASE = {
  /** @param {number} t */ out: t => 1 - (1 - t) * (1 - t),
  /** @param {number} t */ outCubic: t => { const u = 1 - t; return 1 - u * u * u; },
  /** @param {number} t */ lin: t => t,
  /** @param {number} t */ inOut: t => (t < 0.5 ? 2 * t * t : 1 - ((2 - 2 * t) * (2 - 2 * t)) / 2),
};
