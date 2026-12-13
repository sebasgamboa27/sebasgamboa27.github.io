// @ts-check
/* Player and ball sprites. Reads the sim state and interpolates between the last two ticks
   (alpha), so motion is smooth at any refresh rate while the sim runs at a fixed 60 Hz.
   Purely visual extras (idle sway, skin tones, lean) use Math.random/Math.sin freely: they
   never feed back into the sim. */
import { project } from './projection.js';

const KITS = {
  home: { shirt: '#8c215f', shorts: '#2e0a25', socks: '#eadde5', num: '#ffffff', trim: '#eadde5' },
  gk:   { shirt: '#dcaacb', shorts: '#2a0a22', socks: '#dcaacb', num: '#2a0a22', trim: '#2a0a22' },
  away: { shirt: '#e8c23f', shorts: '#26212b', socks: '#e8c23f', num: '#2a1f06', trim: '#2a1f06' },
  agk:  { shirt: '#24202a', shorts: '#24202a', socks: '#24202a', num: '#e8c23f', trim: '#e8c23f' },
};
const SKINS = ['#c98e66', '#a8714f', '#e0ac86', '#7d5137', '#d39b73', '#8c5a3c'];
const HAIRS = ['#1b130e', '#2a1a10', '#3b2716', '#0f0f10', '#5a3a22'];
const SHIRT = 'M13 11 5 15.5 1.6 24.5 8 27.2 10 23V35h20V23l2 4.2 6.4-2.7L35 15.5 27 11c-1.6 2.6-4.1 3.8-7 3.8S14.6 13.6 13 11z';
const pick = (/** @type {string[]} */ xs) => xs[Math.floor(Math.random() * xs.length)];
const rand = (/** @type {number} */ a, /** @type {number} */ b) => a + Math.random() * (b - a);
const lerp = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ t) => a + (b - a) * t;

/** @param {typeof KITS.home} k @param {number} n @param {string} skin @param {string} hair */
function kitSVG(k, n, skin, hair) {
  return `<svg viewBox="0 0 40 58" aria-hidden="true">
    <rect x="13.2" y="40" width="4.6" height="12" rx="2" fill="${skin}"/>
    <rect x="22.2" y="40" width="4.6" height="12" rx="2" fill="${skin}"/>
    <rect x="12.9" y="45" width="5.2" height="9" rx="1.6" fill="${k.socks}"/>
    <rect x="21.9" y="45" width="5.2" height="9" rx="1.6" fill="${k.socks}"/>
    <ellipse cx="15.2" cy="55.4" rx="3.7" ry="2.1" fill="#0b0e14"/>
    <ellipse cx="24.8" cy="55.4" rx="3.7" ry="2.1" fill="#0b0e14"/>
    <path d="M11 32h18l1.2 10.5h-8.2L20 38l-1.9 4.5H9.8z" fill="${k.shorts}"/>
    <circle cx="4.6" cy="27.3" r="2" fill="${skin}"/><circle cx="35.4" cy="27.3" r="2" fill="${skin}"/>
    <path d="${SHIRT}" fill="${k.shirt}"/>
    <path d="${SHIRT}" fill="url(#gShade)"/>
    <path d="M15.4 11.4c1.2 1.7 2.8 2.6 4.6 2.6s3.4-.9 4.6-2.6" stroke="${k.trim}" stroke-width="1.5" fill="none" opacity=".85"/>
    <circle cx="20" cy="6.2" r="5" fill="${skin}"/>
    <path d="M15 5.4c.4-3 2.4-4.6 5-4.6s4.6 1.6 5 4.6c-1.4-1.1-3-1.7-5-1.7s-3.6.6-5 1.7z" fill="${hair}"/>
    <text x="20" y="28.6" text-anchor="middle" class="num" fill="${k.num}">${n}</text>
  </svg>`;
}

/**
 * @typedef {import('../sim/agents.js').Agent} Agent
 * @typedef {{ id: string, el: HTMLElement, body: HTMLElement, pop: HTMLElement, f1: number, f2: number, p1: number, p2: number,
 *   phase0: number, rot: number, trot: number, dive: boolean, z: number, opt: boolean, sx: number, sy: number }} Sprite
 */

/** @param {HTMLElement} host @param {Agent[]} agents @param {Record<string, { tag: string }>} tags @returns {Record<string, Sprite>} */
export function createPlayers(host, agents, tags) {
  /** @type {Record<string, Sprite>} */
  const out = {};
  for (const e of agents) {
    const home = e.side === 'home';
    const k = home ? (e.def.gk ? KITS.gk : KITS.home) : (e.def.gk ? KITS.agk : KITS.away);
    const skin = home ? '#c98e66' : pick(SKINS), hair = home ? '#1b130e' : pick(HAIRS);
    const el = document.createElement('div');
    el.className = `spr pl ${e.side}`;
    const d = /** @type {{ n: number, short?: string }} */ (e.def);
    el.innerHTML = `<div class="shadow"></div><div class="ring2"></div><div class="ring"></div>
      <div class="fig"><div class="pop"><div class="body">${kitSVG(k, d.n, skin, hair)}</div></div></div>
      ${home ? `<div class="tag"><span>#${d.n} · ${d.short}</span><b>${tags[e.id].tag}</b></div><div class="hit" data-id="${e.id}"></div>` : ''}`;
    host.appendChild(el);
    out[e.id] = {
      id: e.id, el,
      body: /** @type {HTMLElement} */ (el.querySelector('.body')), pop: /** @type {HTMLElement} */ (el.querySelector('.pop')),
      f1: rand(0.25, 0.55), f2: rand(0.25, 0.55), p1: rand(0, 6.3), p2: rand(0, 6.3), phase0: rand(0, 6),
      rot: 0, trot: 0, dive: false, z: -1, opt: false, sx: 0, sy: 0,
    };
  }
  return out;
}

/** Draw one player. @param {import('./projection.js').Layout} L @param {Agent} e @param {Sprite} s
 * @param {number} alpha interpolation 0…1 @param {number} t seconds (for idle sway) @param {number} dt frame seconds @param {boolean} rm */
export function renderPlayer(L, e, s, alpha, t, dt, rm) {
  const idle = rm || e.still ? 0 : 1;
  const da = Math.sin(t * s.f1 + s.p1) * 0.32 * idle, dc = Math.cos(t * s.f2 + s.p2) * 0.32 * idle;
  const a = lerp(e.pa, e.a, alpha), c = lerp(e.pc, e.c, alpha), h = lerp(e.ph, e.h, alpha);
  const p = project(L, a + da, c + dc, 0);
  s.sx = p.x; s.sy = p.y;
  s.el.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) scale(${p.s.toFixed(4)})`;
  const z = 100 + Math.round(p.y) + (s.opt ? 4000 : 0);
  if (z !== s.z) { s.el.style.zIndex = String(z); s.z = z; }
  // a diving keeper leans towards the side he dives to, as seen on screen
  if (e.dive && !s.dive) {
    const p1 = project(L, e.dive.a, e.dive.c, 0), dx = p1.x - p.x, dy = p1.y - p.y;
    s.trot = (Math.abs(dx) > 4 ? Math.sign(dx) : (Math.sign(dy) || 1)) * 80;
    s.dive = true;
  } else if (!e.dive && s.dive) { s.trot = 0; s.dive = false; }
  s.rot += (s.trot - s.rot) * (1 - Math.exp(-dt * 11));
  const bob = Math.abs(Math.sin(e.phase + s.phase0)) * (0.04 + e.run * 0.32) * L.fu;
  const lift = h * L.u * L.sin * 1.4;
  s.body.style.transform = `translate3d(0,${(-bob - lift).toFixed(2)}px,0) rotate(${s.rot.toFixed(1)}deg)`;
}

/** @param {HTMLElement} host */
export function createBall(host) {
  const el = document.createElement('div');
  el.className = 'spr ball hidden';
  el.innerHTML = '<div class="bb"><div class="skin"></div><div class="shine"></div></div>';
  const shadow = document.createElement('div');
  shadow.className = 'spr ball-shadow hidden';
  shadow.innerHTML = '<div class="s"></div>';
  shadow.style.zIndex = '60';
  host.appendChild(shadow);
  host.appendChild(el);
  return { el, shadow, skin: /** @type {HTMLElement} */ (el.querySelector('.skin')), z: -1, shown: false };
}

/** @param {import('./projection.js').Layout} L @param {import('../sim/ball.js').Ball} ball @param {ReturnType<typeof createBall>} b @param {number} alpha */
export function renderBall(L, ball, b, alpha) {
  if (ball.visible !== b.shown) {
    b.shown = ball.visible;
    b.el.classList.toggle('hidden', !b.shown);
    b.shadow.classList.toggle('hidden', !b.shown);
  }
  const a = lerp(ball.pa, ball.a, alpha), c = lerp(ball.pc, ball.c, alpha), h = lerp(ball.ph, ball.h, alpha);
  const g = project(L, a, c, 0), p = project(L, a, c, h + 0.55);
  b.el.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) scale(${p.s.toFixed(4)})`;
  b.skin.style.transform = `rotate(${(ball.spin % 360).toFixed(1)}deg)`;
  const k = 1 - Math.min(h / 14, 0.55);
  b.shadow.style.transform = `translate3d(${g.x.toFixed(2)}px,${g.y.toFixed(2)}px,0) scale(${(g.s * k).toFixed(4)})`;
  const z = 102 + Math.round(g.y) + (ball.inNet ? 0 : 4500);
  if (z !== b.z) { b.el.style.zIndex = String(z); b.z = z; }
}
