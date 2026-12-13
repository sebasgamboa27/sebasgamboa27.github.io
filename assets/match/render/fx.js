// @ts-check
/* Celebration and feedback effects: goal overlay, confetti, score flip, pop-ups, camera flashes.
   All cosmetic (wall-clock timers and Math.random are fine here). */
import { project } from './projection.js';

const $ = (/** @type {string} */ s) => /** @type {HTMLElement} */ (document.querySelector(s));
const rand = (/** @type {number} */ a, /** @type {number} */ b) => a + Math.random() * (b - a);

/** @param {HTMLElement} stadium @param {boolean} rm */
export function createFx(stadium, rm) {
  return {
    /** "¡GOOOL!" overlay. @param {string} sub */
    goal(sub) {
      const fx = $('#goalFx');
      $('#goalSub').textContent = sub;
      fx.classList.remove('show', 'out');
      void fx.offsetWidth;
      fx.classList.add('show');
      stadium.classList.add('celebrate');
      setTimeout(() => fx.classList.add('out'), 2550);
      setTimeout(() => fx.classList.remove('show', 'out'), 3200);
      setTimeout(() => stadium.classList.remove('celebrate'), 6500);
    },

    confetti() {
      if (rm) return;
      const cv = /** @type {HTMLCanvasElement} */ ($('#confetti')), cx = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const W = stadium.clientWidth, H = stadium.clientHeight;
      cv.width = W * dpr; cv.height = H * dpr;
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = ['#dcaacb', '#ffffff', '#8c215f', '#4f1240', '#efdbe7', '#dcaacb'];
      const N = W < 700 ? 120 : 200;
      const P = [];
      for (let i = 0; i < N; i++) {
        const top = i < N * 0.4, side = i % 2 ? 1 : -1;
        P.push({
          x: top ? rand(0, W) : (side < 0 ? -10 : W + 10),
          y: top ? rand(-H * 0.5, -10) : H * rand(0.55, 0.9),
          vx: top ? rand(-60, 60) : -side * rand(W * 0.35, W * 0.75),
          vy: top ? rand(40, 160) : -rand(H * 0.9, H * 1.5),
          w: rand(6, 11), h: rand(10, 17), r: rand(0, 6.28), vr: rand(-7, 7), t: rand(0, 6.28), vt: rand(5, 11),
          col: cols[i % cols.length], delay: top ? rand(0, 0.5) : rand(0, 0.25),
        });
      }
      let last = performance.now();
      const t0 = last;
      const frame = (/** @type {number} */ now) => {
        const dt = Math.min(0.033, (now - last) / 1000);
        last = now;
        const el = (now - t0) / 1000;
        cx.clearRect(0, 0, W, H);
        let alive = 0;
        for (const p of P) {
          if (el < p.delay) { alive++; continue; }
          p.vy += 620 * dt; p.vx *= 1 - 1.5 * dt; p.vy *= 1 - 1.4 * dt;
          p.x += (p.vx + Math.sin(p.t) * 40) * dt; p.y += p.vy * dt;
          p.r += p.vr * dt; p.t += p.vt * dt;
          if (p.y < H + 30) alive++;
          cx.save(); cx.translate(p.x, p.y); cx.rotate(p.r); cx.scale(1, Math.cos(p.t));
          cx.fillStyle = p.col; cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); cx.restore();
        }
        if (alive && el < 8) requestAnimationFrame(frame);
        else cx.clearRect(0, 0, W, H);
      };
      requestAnimationFrame(frame);
    },

    /** Flip the home score digit. @param {number} n */
    score(n) {
      const d = $('#scoreHome'), old = /** @type {HTMLElement} */ (d.firstElementChild), nw = document.createElement('span');
      nw.textContent = String(n);
      d.appendChild(nw);
      if (rm) { old.remove(); return; }
      old.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], { duration: 450, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => old.remove();
      nw.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], { duration: 650, easing: 'cubic-bezier(.2,1.5,.4,1)' });
      $('.bug').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(.2,1.4,.4,1)' });
    },

    /** Squash-and-stretch on a kick or first touch. @param {HTMLElement} pop @param {'kick' | 'control'} kind */
    pop(pop, kind) {
      if (rm) return;
      const kf = kind === 'kick'
        ? [{ transform: 'none' }, { transform: 'scale(1.06,.9) rotate(-7deg)' }, { transform: 'scale(.97,1.05) rotate(5deg)' }, { transform: 'none' }]
        : [{ transform: 'none' }, { transform: 'scale(1.16,.86)' }, { transform: 'scale(.95,1.07)' }, { transform: 'none' }];
      pop.animate(kf, { duration: 440, easing: 'ease-out' });
    },

    /** Floating label above a player. @param {HTMLElement} host @param {import('./projection.js').Layout} L @param {{ a: number, c: number }} at @param {string} text */
    popup(host, L, at, text) {
      const p = project(L, at.a, at.c, 6.6);
      const d = document.createElement('div');
      d.className = 'popup';
      d.textContent = text;
      host.appendChild(d);
      const base = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-100%)`;
      d.style.transform = base;
      d.animate([
        { opacity: 0, transform: `${base} translateY(12px) scale(.7)` },
        { opacity: 1, transform: `${base} translateY(0) scale(1)`, offset: 0.18 },
        { opacity: 1, transform: `${base} translateY(-12px) scale(1)`, offset: 0.75 },
        { opacity: 0, transform: `${base} translateY(-24px) scale(.96)` },
      ], { duration: 1800, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => d.remove();
    },

    flashes() {
      let html = '';
      for (let i = 0; i < 34; i++) {
        html += `<i style="left:${rand(1, 99).toFixed(1)}%;top:${rand(16, 72).toFixed(1)}%;--d:${rand(3.5, 9).toFixed(2)}s;--delay:${(-rand(0, 9)).toFixed(2)}s"></i>`;
      }
      $('#flashes').innerHTML = html;
    },
  };
}
