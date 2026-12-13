// @ts-check
/* Response curves for utility scoring. Each maps a raw measurement (metres, usually) to 0…1.
   Only polynomials (no exp/log), so scores are bit-identical in every engine. */
import { clamp } from './dmath.js';

/** 0 at x ≤ x0, 1 at x ≥ x1, linear between. @param {number} x @param {number} x0 @param {number} x1 */
export const rise = (x, x0, x1) => clamp((x - x0) / (x1 - x0), 0, 1);

/** smoothstep: eases in and out of 0…1 @param {number} t */
export const smooth = t => t * t * (3 - 2 * t);

/** 1 when close (≤ near), falling smoothly to 0 at `far`. @param {number} d @param {number} near @param {number} far */
export const close = (d, near, far) => smooth(1 - rise(d, near, far));

/** A bump: 0 at `lo`, 1 at `peak`, back to 0 at `hi`. @param {number} x @param {number} lo @param {number} peak @param {number} hi */
export const bump = (x, lo, peak, hi) => (x <= peak ? smooth(rise(x, lo, peak)) : smooth(1 - rise(x, peak, hi)));
