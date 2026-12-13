// @ts-check
/* The stadium furniture: the tilted grass plane and its lines, both goals (with net ripple),
   the LED board along the far touchline and the shot-target markers. */
import { M, orient, project } from './projection.js';
import { SHOTS } from '../sim/world.js';

const SVGNS = 'http://www.w3.org/2000/svg';
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;

/** @param {string} tag @param {Record<string, string | number>} attrs @param {Element} [parent] */
export function svgEl(tag, attrs, parent) {
  const el = document.createElementNS(SVGNS, tag);
  for (const k in attrs) el.setAttribute(k, String(attrs[k]));
  if (parent) parent.appendChild(el);
  return el;
}

/** Size, tilt and paint the grass plane for layout L.
 * @param {import('./projection.js').Layout} L @param {{ stage: HTMLElement, pitch: HTMLElement, sprites: HTMLElement }} el */
export function applyPitch(L, el) {
  const { stage, pitch, sprites } = el;
  stage.style.perspective = `${L.P.toFixed(1)}px`;
  stage.style.perspectiveOrigin = `${L.cx}px ${L.cy}px`;
  const W = L.ew * L.u, H = L.eh * L.u;
  pitch.style.width = `${W}px`;
  pitch.style.height = `${H}px`;
  pitch.style.left = `${L.cx - W / 2}px`;
  pitch.style.top = `${L.cy + L.dy * L.u - H / 2}px`;
  pitch.style.transform = `rotateX(${L.th}rad)`;
  const sw = 7.5 * L.u, off = M * L.u;
  const lightA = L.portrait ? '50% 0%' : '22% 0%', lightB = L.portrait ? '50% 100%' : '78% 0%';
  pitch.style.backgroundImage = [
    `radial-gradient(60% 55% at ${lightA}, rgba(255,228,246,.11), transparent 70%)`,
    `radial-gradient(60% 55% at ${lightB}, rgba(255,228,246,.08), transparent 70%)`,
    'radial-gradient(90% 80% at 50% 50%, transparent 55%, rgba(8,2,10,.4))',
    `repeating-linear-gradient(${L.portrait ? '0deg' : '90deg'}, rgba(255,235,248,.035) 0 ${sw}px, rgba(0,0,0,.05) ${sw}px ${2 * sw}px)`,
    'linear-gradient(180deg, #3a1442, #250c2b)',
  ].join(',');
  pitch.style.backgroundPosition = `0 0, 0 0, 0 0, ${L.portrait ? `0 ${off}px` : `${off}px 0`}, 0 0`;
  sprites.style.setProperty('--fu', `${L.fu.toFixed(2)}px`);
  sprites.style.setProperty('--flat', L.flat.toFixed(3));
}

/** Point a ground-plane SVG at pitch coordinates. @param {import('./projection.js').Layout} L @param {SVGSVGElement} svg */
export function groundSvg(L, svg) {
  svg.setAttribute('viewBox', `0 0 ${L.ew} ${L.eh}`);
  svg.setAttribute('preserveAspectRatio', 'none');
}

/** @param {import('./projection.js').Layout} L @param {SVGSVGElement} svg */
export function drawLines(L, svg) {
  groundSvg(L, svg);
  svg.innerHTML = `<g transform="${orient(L)}">
    <rect x="0" y="0" width="105" height="68"/>
    <line x1="52.5" y1="0" x2="52.5" y2="68"/>
    <circle cx="52.5" cy="34" r="9.15"/>
    <circle class="dot" cx="52.5" cy="34" r=".4"/>
    <rect x="0" y="13.84" width="16.5" height="40.32"/>
    <rect x="88.5" y="13.84" width="16.5" height="40.32"/>
    <rect x="0" y="24.84" width="5.5" height="18.32"/>
    <rect x="99.5" y="24.84" width="5.5" height="18.32"/>
    <circle class="dot" cx="11" cy="34" r=".35"/>
    <circle class="dot" cx="94" cy="34" r=".35"/>
    <path d="M16.5 26.68A9.15 9.15 0 0 1 16.5 41.32"/>
    <path d="M88.5 26.68A9.15 9.15 0 0 0 88.5 41.32"/>
    <path d="M1 0A1 1 0 0 1 0 1"/><path d="M104 0A1 1 0 0 0 105 1"/>
    <path d="M0 67A1 1 0 0 1 1 68"/><path d="M105 67A1 1 0 0 0 104 68"/>
  </g>`;
}

/* ------------------------------------------------------------------ goals */

/** @typedef {{ a: number, dir: number, back: Element, front: Element, netFill: Element, net: Element, sh: Element, frame: Element, bulge: number, hitC: number, hitH: number }} Goal */

/** @param {HTMLElement} sprites @returns {Goal[]} */
export function createGoals(sprites) {
  return [{ a: 105, dir: 1 }, { a: 0, dir: -1 }].map(({ a, dir }) => {
    const back = svgEl('svg', { class: 'goal-svg' }), front = svgEl('svg', { class: 'goal-svg' });
    const g = {
      a, dir, back, front,
      netFill: svgEl('path', { class: 'net-fill' }, back), net: svgEl('path', { class: 'net' }, back),
      sh: svgEl('path', { class: 'post-sh' }, front), frame: svgEl('path', { class: 'post' }, front),
      bulge: 0, hitC: 34, hitH: 1.5,
    };
    sprites.appendChild(back);
    sprites.appendChild(front);
    return g;
  });
}

/** Draw a goal frame and net; `bulge` ripples the net around the point the ball hit.
 * @param {import('./projection.js').Layout} L @param {Goal} g */
export function drawGoal(L, g) {
  const d = g.dir, A0 = g.a, A1 = g.a + d * 2.4;
  const C0 = 28.5, C1 = 39.5, H = 3.7, HB = 2.7;
  const b = g.bulge, hc = g.hitC, hh = g.hitH;
  const off = (/** @type {number} */ c, /** @type {number} */ h) => (b ? b * Math.exp(-((c - hc) * (c - hc)) / 16 - ((h - hh) * (h - hh)) / 2.4) : 0);
  const P = (/** @type {number} */ a, /** @type {number} */ c, /** @type {number} */ h) => { const p = project(L, a, c, h); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; };
  const cs = (/** @type {number} */ i) => C0 + (C1 - C0) * i / 10;
  let net = '';
  for (let i = 0; i <= 10; i++) {
    const c = cs(i);
    net += `M${P(A0, c, H)}`;
    for (let j = 1; j <= 3; j++) { const f = j / 3, h = lerp(H, HB, f); net += `L${P(lerp(A0, A1, f) + d * off(c, h) * f, c, h)}`; }
    for (let j = 1; j <= 4; j++) { const h = HB * (1 - j / 4); net += `L${P(A1 + d * off(c, h), c, h)}`; }
  }
  for (let j = 0; j < 4; j++) {
    const h = HB * j / 4;
    for (let i = 0; i <= 10; i++) net += `${i ? 'L' : 'M'}${P(A1 + d * off(cs(i), h), cs(i), h)}`;
  }
  for (let j = 1; j < 3; j++) {
    const f = j / 3, h = lerp(H, HB, f);
    for (let i = 0; i <= 10; i++) net += `${i ? 'L' : 'M'}${P(lerp(A0, A1, f) + d * off(cs(i), h) * f, cs(i), h)}`;
  }
  for (const c of [C0, C1]) {
    for (let j = 0; j <= 3; j++) net += `M${P(A0, c, H * j / 3)}L${P(A1, c, HB * j / 3)}`;
    net += `M${P(A1, c, 0)}L${P(A1, c, HB)}`;
  }
  g.net.setAttribute('d', net);
  g.netFill.setAttribute('d', `M${P(A1, C0, 0)}L${P(A1, C1, 0)}L${P(A1, C1, HB)}L${P(A1, C0, HB)}ZM${P(A0, C0, H)}L${P(A0, C1, H)}L${P(A1, C1, HB)}L${P(A1, C0, HB)}Z`);
  const frame = `M${P(A0, C0, 0)}L${P(A0, C0, H)}L${P(A0, C1, H)}L${P(A0, C1, 0)}`;
  g.frame.setAttribute('d', frame);
  g.sh.setAttribute('d', frame);
  const w = Math.max(1.6, L.u * 0.3);
  g.frame.setAttribute('stroke-width', w.toFixed(2));
  g.sh.setAttribute('stroke-width', (w + 1.6).toFixed(2));
  const yf = Math.max(project(L, A0, C0, 0).y, project(L, A0, C1, 0).y);
  const yb = Math.min(project(L, A1, C0, 0).y, project(L, A1, C1, 0).y, project(L, A1, 34, 0).y);
  /** @type {HTMLElement} */ (/** @type {unknown} */ (g.front)).style.zIndex = String(100 + Math.round(yf));
  /** @type {HTMLElement} */ (/** @type {unknown} */ (g.back)).style.zIndex = String(100 + Math.round(yb) - 1);
}

/* ------------------------------------------------------------------ LED board */

/** @param {HTMLElement} sprites */
export function createBoard(sprites) {
  const el = document.createElement('div');
  el.className = 'board';
  el.style.zIndex = '1';
  sprites.appendChild(el);
  return {
    el,
    /** @param {string} text */
    set(text) { el.innerHTML = `<div class="board-track"><span>${text.repeat(2)}</span><span>${text.repeat(2)}</span></div>`; },
    /** @param {import('./projection.js').Layout} L */
    place(L) {
      const bh = L.portrait ? 6.5 : 4.4;
      let p0, p1, pt;
      if (L.portrait) { p0 = project(L, 105 + M, -M + 1, 0); p1 = project(L, 105 + M, 68 + M - 1, 0); pt = project(L, 105 + M, -M + 1, bh); }
      else { p0 = project(L, -M + 1, -M, 0); p1 = project(L, 105 + M - 1, -M, 0); pt = project(L, -M + 1, -M, bh); }
      const h = Math.max(10, p0.y - pt.y);
      el.style.width = `${(p1.x - p0.x).toFixed(1)}px`;
      el.style.height = `${h.toFixed(1)}px`;
      el.style.transform = `translate3d(${p0.x.toFixed(1)}px, ${(p0.y - h).toFixed(1)}px, 0)`;
      el.style.setProperty('--board-fs', `${(h * 0.62).toFixed(1)}px`);
    },
  };
}

/* ------------------------------------------------------------------ shot targets */

/** @param {HTMLElement} sprites @param {Record<string, { label: string }>} text */
export function createAims(sprites, text) {
  return SHOTS.map(S => {
    const el = document.createElement('div');
    el.className = 'spr aim';
    el.innerHTML = `<button class="ret" type="button" data-shot="${S.id}" aria-label="${text[S.id].label}" tabindex="-1"></button><span>${text[S.id].label}</span>`;
    sprites.appendChild(el);
    return { S, el };
  });
}

/** @param {import('./projection.js').Layout} L @param {{ S: typeof SHOTS[number], el: HTMLElement }[]} aims */
export function placeAims(L, aims) {
  aims.forEach(({ S, el }) => {
    const p = project(L, 105, S.c, S.h);
    el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
    el.classList.toggle('portrait', L.portrait);
  });
}
