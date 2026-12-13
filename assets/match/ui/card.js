// @ts-check
/* The player-card panel: card body (from content/cards.js) and the footer with pass options. */
import { CARDS, TAGS, PASS_LABEL, SHOT_TEXT, kit } from '../content/cards.js';
import { EDGES, FORMATION, SHOTS } from '../sim/world.js';
import { ICON } from './icons.js';

/** @typedef {{ state: string, holder: string, routeLen: number, scouted: Set<string>, total: number, route: string[], minute: number }} Ctx */

/** @param {{ body: HTMLElement, foot: HTMLElement, coarse: boolean, wantsFocus: () => boolean }} o */
export function createCardUI({ body, foot, coarse, wantsFocus }) {
  let timer = 0;

  /** @param {string} id @param {Ctx} ctx */
  function footHTML(id, ctx) {
    if (ctx.state === 'pre') {
      return `<button class="cta" type="button" data-act="kickoff">${ICON.play}Kick off</button>
        <p class="hint">Build the play from the back. Every pass reveals more of my game.</p>`;
    }
    if (id === 'goal') {
      return `<div class="duo">
        <button class="cta" type="button" data-act="replay">${ICON.replay}New route</button>
        <a class="cta ghost" href="#report">${ICON.down}Full report</a>
      </div>`;
    }
    const head = `<div class="foot-h"><span>${id === 'st' ? 'Take the shot' : `Pass ${ctx.routeLen}`}</span><em>Scouted ${ctx.scouted.size}/${ctx.total}</em></div>`;
    if (id === 'st') {
      return head + `<div class="opts">${SHOTS.map((S, i) => `
        <button class="opt" type="button" data-shot="${S.id}" data-key="${i + 1}">
          ${ICON.ball.replace('class="ball-ico"', 'class="ball-ico" style="width:28px;height:28px;flex:none"')}
          <span class="txt"><b>${SHOT_TEXT[S.id].label}</b><small>${SHOT_TEXT[S.id].sub}</small></span>
          <span class="arr">${ICON.arrow}</span>
        </button>`).join('')}</div>`;
    }
    return head + `<div class="opts">${EDGES[id].map(([to, type], i) => `
      <button class="opt" type="button" data-pass="${to}" data-type="${type}" data-key="${i + 1}">
        ${kit(FORMATION[to].n, FORMATION[to].gk)}
        <span class="txt"><b>${/** @type {Record<string, string>} */ (PASS_LABEL)[type]} → ${FORMATION[to].pos}</b><small>${/** @type {Record<string, { topic: string }>} */ (TAGS)[to].topic}</small></span>
        <span class="arr">${ICON.arrow}</span>
        ${ctx.scouted.has(to) ? '' : '<span class="new">New</span>'}
      </button>`).join('')}</div>
      <p class="hint" style="margin-top:9px">…or ${coarse ? 'tap' : 'click'} a glowing teammate on the pitch</p>`;
  }

  const stagger = (/** @type {HTMLElement} */ el, from = 0) => [...el.children].forEach((c, i) => /** @type {HTMLElement} */ (c).style.setProperty('--i', String(i + from)));

  return {
    /** @param {string} id @param {Ctx} ctx @param {boolean} [instant] */
    show(id, ctx, instant) {
      const html = CARDS[id](ctx), fhtml = footHTML(id, ctx);
      const swap = () => {
        body.innerHTML = html;
        foot.innerHTML = fhtml;
        stagger(body); stagger(foot, 1);
        body.scrollTop = 0;
        body.classList.remove('out');
        foot.classList.remove('out', 'busy');
        // keyboard users land on the new card's title (P2-14)
        if (!instant && wantsFocus()) /** @type {HTMLElement | null} */ (body.querySelector('.t'))?.focus({ preventScroll: true });
      };
      clearTimeout(timer);
      if (instant) { swap(); return; }
      body.classList.add('out');
      foot.classList.add('out');
      timer = window.setTimeout(swap, 240);
    },
    /** @param {string} id @param {Ctx} ctx */
    refreshFoot(id, ctx) {
      foot.innerHTML = footHTML(id, ctx);
      stagger(foot);
      foot.classList.remove('out', 'busy');
    },
    busy() { foot.classList.add('busy'); },
  };
}
