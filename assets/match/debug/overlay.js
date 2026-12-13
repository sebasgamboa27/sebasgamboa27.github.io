// @ts-check
/* Debug overlay. Drawn in an SVG on the tilted pitch plane (pitch coordinates, so it lines up
   with the grass for free) plus small screen-space labels showing each player's AI state. */
import { orient, project } from '../render/projection.js';
import { groundSvg, svgEl } from '../render/pitch.js';
import { EDGES } from '../sim/world.js';

const SHORT = { Lineup: 'LINE', HoldShape: 'HOLD', OnBall: 'BALL', Receive: 'RECV', Keeper: 'KEEP', Dive: 'DIVE', Press: 'PRESS', Cover: 'COVER', Mark: 'MARK', Celebrate: 'CELEB' };

/** @typedef {{ targets: boolean, velocity: boolean, ai: boolean, graph: boolean, separation: boolean, ball: boolean, labels: boolean }} Layers */

/** @param {HTMLElement} pitch @param {HTMLElement} sprites @param {import('../sim/match.js').Match} m */
export function createOverlay(pitch, sprites, m) {
  const svg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ (svgEl('svg', { class: 'dbg-svg', 'aria-hidden': 'true' })));
  pitch.appendChild(svg);
  const root = svgEl('g', {}, svg);
  const G = {
    sep: svgEl('g', { class: 'dbg-sep' }, root),
    graph: svgEl('g', { class: 'dbg-graph' }, root),
    ai: svgEl('g', { class: 'dbg-ai' }, root),
    tgt: svgEl('g', { class: 'dbg-tgt' }, root),
    vel: svgEl('g', { class: 'dbg-vel' }, root),
    ball: svgEl('g', { class: 'dbg-ball' }, root),
  };
  const labels = document.createElement('div');
  labels.className = 'dbg-labels';
  sprites.appendChild(labels);

  // persistent elements per agent
  const per = m.all.map(e => ({
    e,
    link: svgEl('line', { class: `dbg-link ${e.side}` }, G.tgt),
    cross: svgEl('path', { class: `dbg-cross ${e.side}` }, G.tgt),
    vel: svgEl('line', { class: 'dbg-v' }, G.vel),
    ai: svgEl('line', { class: 'dbg-ai-line' }, G.ai),
    sep: svgEl('circle', { class: 'dbg-sep-c', r: 1 }, G.sep),
    label: Object.assign(document.createElement('span'), { className: `dbg-label ${e.side}` }),
  }));
  per.forEach(p => labels.appendChild(p.label));
  const edges = Object.entries(EDGES).flatMap(([from, tos]) => tos.map(([to]) => ({ from, to, el: svgEl('line', { class: 'dbg-edge' }, G.graph) })));
  const focus = svgEl('circle', { class: 'dbg-focus', r: 1.4 }, G.ai);
  const bez = svgEl('path', { class: 'dbg-bez' }, G.ball);
  const ctrl = svgEl('circle', { class: 'dbg-ctrl', r: 0.6 }, G.ball);

  const set = (/** @type {Element} */ el, /** @type {Record<string, number | string>} */ a) => { for (const k in a) el.setAttribute(k, typeof a[k] === 'number' ? /** @type {number} */ (a[k]).toFixed(2) : String(a[k])); };
  const show = (/** @type {Element} */ el, /** @type {boolean} */ on) => el.setAttribute('display', on ? 'inline' : 'none');

  return {
    /** @param {import('../render/projection.js').Layout} L */
    layout(L) { groundSvg(L, svg); root.setAttribute('transform', orient(L)); },

    /** @param {import('../render/projection.js').Layout} L @param {Layers} on */
    draw(L, on) {
      Object.entries({ sep: on.separation, graph: on.graph, ai: on.ai, tgt: on.targets, vel: on.velocity, ball: on.ball })
        .forEach(([k, v]) => show(/** @type {any} */ (G)[k], v));
      labels.style.display = on.labels ? '' : 'none';
      const w = m.world, R = m.tune.sepRadius;
      for (const p of per) {
        const e = p.e;
        if (on.targets) {
          set(p.link, { x1: e.a, y1: e.c, x2: e.ta, y2: e.tc });
          p.cross.setAttribute('d', `M${(e.ta - 0.8).toFixed(2)} ${e.tc.toFixed(2)}h1.6M${e.ta.toFixed(2)} ${(e.tc - 0.8).toFixed(2)}v1.6`);
        }
        if (on.velocity) set(p.vel, { x1: e.a, y1: e.c, x2: e.a + e.va * 0.5, y2: e.c + e.vc * 0.5 });
        if (on.separation) { show(p.sep, e.side === 'home' && e.ai.state !== 'Lineup'); set(p.sep, { cx: e.ta, cy: e.tc, r: R }); }
        if (on.ai && w) {
          const s = e.ai.state;
          let to = null;
          if (s === 'Press' || s === 'Cover') to = w.F;
          else if (s === 'Mark') to = w.options.find(o => o.id === e.ai.ref) || null;
          show(p.ai, !!to);
          if (to) { set(p.ai, { x1: e.a, y1: e.c, x2: to.a, y2: to.c }); p.ai.setAttribute('class', `dbg-ai-line ${s.toLowerCase()}`); }
        }
        if (on.labels) {
          const q = project(L, e.a, e.c, 0);
          const txt = /** @type {Record<string, string>} */ (SHORT)[e.ai.state] + (e.ai.state === 'Mark' && e.ai.ref ? `→${e.ai.ref}` : '');
          if (p.label.textContent !== txt) p.label.textContent = txt;
          p.label.style.transform = `translate3d(${q.x.toFixed(1)}px,${(q.y + 4).toFixed(1)}px,0) translateX(-50%)`;
          p.label.dataset.state = e.ai.state;
        }
      }
      if (on.ai && w) set(focus, { cx: w.F.a, cy: w.F.c });
      if (on.graph) {
        for (const ed of edges) {
          const a = m.ents[ed.from], b = m.ents[ed.to];
          set(ed.el, { x1: a.ta, y1: a.tc, x2: b.ta, y2: b.tc });
          ed.el.classList.toggle('hot', ed.from === m.holder);
        }
      }
      const f = m.ball.flight;
      show(bez, !!f); show(ctrl, !!f);
      if (on.ball && f) {
        bez.setAttribute('d', `M${f.sa.toFixed(2)} ${f.sc.toFixed(2)}L${f.cca.toFixed(2)} ${f.ccc.toFixed(2)}L${f.ea.toFixed(2)} ${f.ec.toFixed(2)}`);
        set(ctrl, { cx: f.cca, cy: f.ccc });
      }
    },
    destroy() { svg.remove(); labels.remove(); },
  };
}
