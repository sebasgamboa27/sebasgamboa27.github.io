// @ts-check
/* The passing map drawn on the grass: each pass leaves a glowing curve, and hovering an option
   previews the pass with a dashed line. Lives in an SVG on the tilted pitch plane, so it uses
   pitch coordinates directly. */
import { orient } from './projection.js';
import { groundSvg, svgEl } from './pitch.js';

const qd = (/** @type {number[]} */ ...v) => {
  const [sa, sc, ca, cc, ea, ec] = v.map(x => x.toFixed(2));
  return `M${sa} ${sc}Q${ca} ${cc} ${ea} ${ec}`;
};

/** @param {SVGSVGElement} svg */
export function createTrail(svg) {
  const g = svgEl('g', {}, svg);
  const preview = svgEl('path', { class: 'preview', d: '' }, g);
  /** @type {{ glow: Element, core: Element, f: import('../sim/ball.js').Flight } | null} */
  let live = null;
  return {
    /** @param {import('./projection.js').Layout} L */
    layout(L) { groundSvg(L, svg); g.setAttribute('transform', orient(L)); },
    /** @param {import('../sim/ball.js').Flight} f */
    start(f) {
      const d = qd(f.sa, f.sc, f.ca, f.cc, f.ea0, f.ec0);
      const glow = svgEl('path', { class: 'glow', d, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 });
      const core = svgEl('path', { class: 'core', d, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 });
      g.insertBefore(glow, preview);
      g.insertBefore(core, preview);
      svgEl('circle', { class: 'node', cx: f.sa.toFixed(2), cy: f.sc.toFixed(2), r: 0.7 }, g);
      live = { glow, core, f };
    },
    /** Follow the ball in flight (called every frame). @param {import('../sim/ball.js').Flight | null} f */
    update(f) {
      if (!live) return;
      const fl = live.f;
      const d = qd(fl.sa, fl.sc, fl.cca, fl.ccc, fl.ea, fl.ec);
      const off = (1 - fl.te).toFixed(4);
      for (const p of [live.glow, live.core]) { p.setAttribute('d', d); p.setAttribute('stroke-dashoffset', off); }
      if (f !== fl) live = null;   // that flight has landed
    },
    clear() {
      svg.classList.add('fade');
      setTimeout(() => {
        g.querySelectorAll('.glow,.core,.node').forEach(n => n.remove());
        svg.classList.remove('fade', 'pulse');
      }, 800);
    },
    pulse() { svg.classList.add('pulse'); },
    /** Dashed preview from the ball to a target, or clear it. @param {{ a: number, c: number } | null} from @param {{ a: number, c: number } | null} to */
    preview(from, to) {
      preview.setAttribute('d', from && to ? `M${from.a.toFixed(2)} ${from.c.toFixed(2)}L${to.a.toFixed(2)} ${to.c.toFixed(2)}` : '');
    },
  };
}
