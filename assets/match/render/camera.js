// @ts-check
/* Broadcast-style camera: zooms and pans (CSS transform on the whole scene) to frame a set of
   pitch points, clamped so the pitch never leaves the screen. */
import { project } from './projection.js';
import { EDGES } from '../sim/world.js';

const clamp = (/** @type {number} */ v, /** @type {number} */ a, /** @type {number} */ b) => Math.max(a, Math.min(b, v));

/** @param {HTMLElement} el @param {boolean} rm */
export function createCamera(el, rm) {
  /** @param {import('./projection.js').Layout | null} L @param {{ a: number, c: number, h?: number }[]} points @param {number} maxZ @param {boolean} [snap] */
  function frame(L, points, maxZ, snap) {
    if (!L) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    points.forEach(({ a, c, h = 0 }) => {
      const g = project(L, a, c, h), t = project(L, a, c, h + 6.5);
      x0 = Math.min(x0, g.x); x1 = Math.max(x1, g.x);
      y0 = Math.min(y0, t.y); y1 = Math.max(y1, g.y);
    });
    const padX = Math.max(50, L.SW * 0.12), padY = Math.max(40, L.AH * 0.1);
    const w = x1 - x0 + padX * 2, h = y1 - y0 + padY * 2;
    const z = rm ? 1 : clamp(Math.min(L.SW / w, L.AH / h), 1, maxZ);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, B = L.bounds;
    const ax = (/** @type {number} */ t, /** @type {number} */ lo, /** @type {number} */ hi, /** @type {number} */ S) => {
      const span = z * (hi - lo);
      if (span <= S) return S / 2 - z * (lo + hi) / 2;
      return clamp(t, S - z * hi, -z * lo);
    };
    const tx = ax(L.SW / 2 - z * cx, B.l, B.r, L.SW);
    const ty = ax(L.AH / 2 - z * cy, B.t, B.b, L.AH);
    if (snap) el.classList.add('snap');
    el.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${z.toFixed(4)})`;
    if (snap) { void el.offsetWidth; el.classList.remove('snap'); }
  }
  /** @param {import('./projection.js').Layout} L */
  const maxZoom = L => (L.narrow ? 1.75 : L.portrait ? 1.5 : 1.12);
  return {
    frame,
    /** Frame the ball holder and everyone they can pass to.
     * @param {import('./projection.js').Layout | null} L @param {import('../sim/match.js').Match} m @param {boolean} [snap] */
    holder(L, m, snap) {
      if (!L) return;
      const h = m.ents[m.holder];
      const pts = [{ a: h.ta, c: h.tc }];
      if (m.holder === 'st') pts.push({ a: 105, c: 28 }, { a: 105, c: 40 });
      else EDGES[m.holder].forEach(([to]) => pts.push({ a: m.ents[to].ta, c: m.ents[to].tc }));
      frame(L, pts, maxZoom(L), snap);
    },
    /** @param {import('./projection.js').Layout | null} L @param {boolean} [snap] */
    all(L, snap) { frame(L, [{ a: 0, c: 0 }, { a: 105, c: 68 }], 1, snap); },
    /** @param {import('./projection.js').Layout | null} L @param {{ a: number, c: number }} st */
    shot(L, st) { if (L) frame(L, [{ a: 106, c: 28 }, { a: 106, c: 40 }, st], L.narrow ? 2.2 : L.portrait ? 2.1 : 1.32); },
  };
}
