// @ts-check
/* Camera maths. The pitch is a CSS 3D plane tilted by `th` under a perspective of `P` px;
   players and the ball are flat 2D sprites placed with the same maths, so they sit exactly on
   the tilted grass. Pure functions (no DOM), unit-tested in tests/projection.test.mjs. */

export const M = 4; // run-off margin around the pitch, metres

/**
 * @typedef {{
 *   SW: number, SH: number, AH: number, portrait: boolean, narrow: boolean,
 *   th: number, sin: number, cos: number, u: number, dy: number, ew: number, eh: number,
 *   P: number, cx: number, cy: number, fu: number, flat: number, head: number,
 *   bounds: { l: number, r: number, t: number, b: number }
 * }} Layout
 */

/** Project a pitch point (metres; h = height) to screen pixels, with its perspective scale.
 * @param {Layout} L @param {number} a @param {number} c @param {number} [h] */
export function project(L, a, c, h = 0) {
  let lx, ly;
  if (L.portrait) { lx = c - 34; ly = 52.5 - a; } else { lx = a - 52.5; ly = c - 34; }
  const x = lx * L.u, y = ly * L.u, z = h * L.u;
  const yr = y * L.cos - z * L.sin;
  const zr = y * L.sin + z * L.cos;
  const s = L.P / (L.P - zr);
  return { x: L.cx + x * s, y: L.cy + (L.dy * L.u + yr) * s, s };
}

/** Fit the tilted pitch into an arena of SW × SH px. Returns null for a zero-size arena.
 * @param {number} SW @param {number} SH @returns {Layout | null} */
export function computeLayout(SW, SH) {
  if (!SW || !SH) return null;
  const reserve = SW < 620 ? 46 : 70;               // room for the commentary ticker
  const AH = SH - reserve;
  const portrait = SW / AH < 1.02;
  const narrow = SW < 700;
  const th = (portrait || narrow ? 34 : 42) * Math.PI / 180;
  const sin = Math.sin(th), cos = Math.cos(th);
  const ew = (portrait ? 68 : 105) + 2 * M, eh = (portrait ? 105 : 68) + 2 * M;
  const Pm = (portrait ? 2.0 : 1.55) * ew;           // perspective distance, metres
  const hy = eh / 2;
  const sF = Pm / (Pm + hy * sin), sN = Pm / (Pm - hy * sin);   // far / near edge scale
  const head = portrait ? 10 : 8;                    // headroom for players on the far edge
  const dy = (hy * cos * (sF - sN) + head * sF) / (sF + sN);
  const top = (dy - hy * cos) * sF - head * sF, bottom = (dy + hy * cos) * sN;
  const hM = bottom - top, wM = ew * sN;
  const u = Math.min(SW * 0.97 / wM, AH * 0.94 / hM); // px per metre
  /** @type {Layout} */
  const L = {
    SW, SH, AH, portrait, narrow, th, sin, cos, u, dy, ew, eh,
    P: Pm * u, cx: SW / 2, cy: AH / 2,
    fu: u * (portrait ? 1.8 : narrow ? 2.1 : 1.6),   // sprite size unit
    flat: cos, head,
    bounds: { l: 0, r: 0, t: 0, b: 0 },
  };
  const cs = [[-M, -M], [105 + M, -M], [-M, 68 + M], [105 + M, 68 + M]].map(([a, c]) => project(L, a, c, 0));
  L.bounds = {
    l: Math.min(...cs.map(p => p.x)), r: Math.max(...cs.map(p => p.x)),
    t: Math.min(...cs.map(p => p.y)) - head * u * 0.8, b: Math.max(...cs.map(p => p.y)),
  };
  return L;
}

/** Ground-plane SVG transform so pitch coordinates (a, c) map onto the plane's own box. @param {Layout} L */
export const orient = L => (L.portrait ? `translate(${M},${105 + M}) rotate(-90)` : `translate(${M},${M})`);
