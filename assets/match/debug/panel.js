// @ts-check
/* Debug panel (?debug=1). An immediate-mode-style tool window: it re-reads the sim every few
   frames and redraws its text, so it can never get out of sync with the match.
   - clock: pause, single-step, time scale
   - determinism: state hash, "verify" (re-runs the match headlessly from seed + inputs and
     compares hashes), and a replay link that reloads the page and plays the same inputs back
   - AI: each opponent's state and utility scores, our pass options with their scores
   - tuning: spring stiffness, top speed, pressing distance/range (sent as logged commands) */
import { createOverlay } from './overlay.js';
import { rerun } from '../sim/match.js';
import { encodeInputs } from '../sim/replay.js';

/** @param {import('../sim/match.js').Match} m */
export function replayLink(m) {
  const u = new URL(location.href);
  u.search = '';
  u.hash = 'stadium';
  const c = m.config;
  u.searchParams.set('debug', '1');
  u.searchParams.set('seed', String(c.seed));
  u.searchParams.set('rm', c.rm ? '1' : '0');
  if (c.autoplay) u.searchParams.set('autoplay', '1');
  u.searchParams.set('inputs', encodeInputs(m.inputs));
  u.searchParams.set('check', `${m.tick}.${m.hash()}`);
  return u.toString();
}

const CSS = `
.dbg-panel{position:fixed;z-index:200;left:12px;top:72px;width:318px;max-height:calc(100vh - 150px);overflow:auto;
  padding:10px 12px 12px;border-radius:12px;background:rgba(12,5,14,.94);box-shadow:0 0 0 1px rgba(220,170,203,.35),0 20px 50px rgba(0,0,0,.5);
  font:12px/1.45 ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;color:#f2e6ee;scrollbar-width:thin}
.dbg-panel.min{max-height:38px;overflow:hidden}
.dbg-panel h2{display:flex;justify-content:space-between;align-items:center;margin:0 0 6px;font:700 13px/1 var(--display);letter-spacing:.16em;text-transform:uppercase;color:var(--accent)}
.dbg-panel button{padding:4px 7px;border-radius:6px;background:rgba(255,255,255,.07);box-shadow:inset 0 0 0 1px rgba(255,255,255,.14);font:inherit;color:inherit}
.dbg-panel button:hover,.dbg-panel button.on{background:var(--accent);color:var(--on-accent)}
.dbg-panel button:disabled{opacity:.4;pointer-events:none}
.dbg-row{display:flex;flex-wrap:wrap;gap:5px;align-items:center;margin:6px 0}
.dbg-kv{display:grid;grid-template-columns:auto 1fr;gap:1px 10px;margin:4px 0}
.dbg-kv b{font-weight:400;color:rgba(242,230,238,.55)}
.dbg-sec{margin:10px 0 4px;font-weight:700;color:var(--accent);letter-spacing:.06em}
.dbg-panel table{width:100%;border-collapse:collapse;font-size:11px}
.dbg-panel td,.dbg-panel th{padding:1px 3px;text-align:right}
.dbg-panel th{font-weight:400;color:rgba(242,230,238,.55)}
.dbg-panel td:first-child,.dbg-panel th:first-child,.dbg-panel td:nth-child(2){text-align:left}
.dbg-panel tr.pick td{color:var(--accent)}
.dbg-panel label{display:grid;grid-template-columns:86px 1fr 38px;gap:6px;align-items:center;margin:3px 0}
.dbg-panel input[type=range]{width:100%;accent-color:#dcaacb}
.dbg-panel .ok{color:#9fe6a0}.dbg-panel .bad{color:#ff8a8a}
.dbg-panel canvas{display:block;width:100%;height:46px;margin-top:4px;border-radius:6px;background:rgba(255,255,255,.04)}
.dbg-panel a{color:var(--accent)}
.dbg-svg{z-index:2;pointer-events:none}
.dbg-svg *{vector-effect:non-scaling-stroke}
.dbg-link{stroke:rgba(255,255,255,.35);stroke-width:1}
.dbg-cross{stroke-width:1.5;fill:none}.dbg-cross.home{stroke:#dcaacb}.dbg-cross.away{stroke:#e8c23f}
.dbg-v{stroke:#7fd4ff;stroke-width:1.5}
.dbg-sep-c{fill:none;stroke:rgba(255,255,255,.18);stroke-dasharray:3 3}
.dbg-edge{stroke:rgba(220,170,203,.22);stroke-width:1}.dbg-edge.hot{stroke:#dcaacb;stroke-width:2}
.dbg-ai-line{stroke-width:2}.dbg-ai-line.press{stroke:#ff6b6b}.dbg-ai-line.cover{stroke:#ffb84d;stroke-dasharray:4 3}.dbg-ai-line.mark{stroke:#e8c23f;stroke-dasharray:2 3}
.dbg-focus{fill:none;stroke:#ff6b6b;stroke-width:1.5}
.dbg-bez{fill:none;stroke:#7fd4ff;stroke-width:1;stroke-dasharray:4 3}.dbg-ctrl{fill:#7fd4ff}
.dbg-labels{position:absolute;inset:0;pointer-events:none;z-index:9800}
.dbg-label{position:absolute;left:0;top:0;padding:1px 4px;border-radius:4px;background:rgba(10,4,12,.8);font:700 9px/1.2 ui-monospace,Menlo,monospace;color:#e8c23f;white-space:nowrap}
.dbg-label.home{color:#dcaacb}
.dbg-label[data-state=Press]{color:#ff6b6b}.dbg-label[data-state=Cover]{color:#ffb84d}
.dbg-banner{position:fixed;z-index:201;left:50%;top:14px;transform:translateX(-50%);padding:8px 14px;border-radius:10px;background:rgba(12,5,14,.95);box-shadow:0 0 0 1px rgba(220,170,203,.5);font:12px ui-monospace,Menlo,monospace;color:#f2e6ee}
@media (max-width:700px){.dbg-panel{left:6px;right:6px;width:auto;top:auto;bottom:8px;max-height:45vh}}`;

/**
 * @param {{ match: import('../sim/match.js').Match, clock: { paused: boolean, scale: number, steps: number },
 *   config: { seed: number, rm: boolean, autoplay: boolean }, playback: unknown[] | null,
 *   sprites: HTMLElement, pitch: HTMLElement, players: Record<string, any>,
 *   layout: () => import('../render/projection.js').Layout | null, replayLink: () => string }} o
 */
export function createDebug(o) {
  const m = o.match, clock = o.clock;
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const overlay = createOverlay(o.pitch, o.sprites, m);
  /** @type {import('./overlay.js').Layers} */
  const layers = { targets: true, velocity: true, ai: true, graph: true, separation: false, ball: true, labels: true };

  const el = document.createElement('aside');
  el.className = 'dbg-panel';
  el.setAttribute('aria-label', 'Debug panel');
  el.innerHTML = `
    <h2>Debug view <button type="button" data-a="min" aria-label="Collapse">–</button></h2>
    <div class="dbg-kv" data-o="kv"></div>
    <div class="dbg-row">
      <button type="button" data-a="pause">Pause</button><button type="button" data-a="step" disabled>Step</button>
      <span style="opacity:.6">speed</span>
      ${[0.25, 0.5, 1, 2].map(s => `<button type="button" data-speed="${s}"${s === 1 ? ' class="on"' : ''}>${s}×</button>`).join('')}
    </div>
    <div class="dbg-row">
      <button type="button" data-a="verify">Verify determinism</button>
      <button type="button" data-a="link">Replay link</button>
      <button type="button" data-a="auto">Autoplay</button>
    </div>
    <div data-o="verify"></div>
    <canvas width="588" height="92" data-o="graph" aria-label="Frame time graph"></canvas>
    <div data-o="fps" style="opacity:.7"></div>
    <div class="dbg-sec">Layers</div>
    <div class="dbg-row">${Object.keys(layers).map(k => `<button type="button" data-layer="${k}"${/** @type {any} */ (layers)[k] ? ' class="on"' : ''}>${k}</button>`).join('')}</div>
    <div class="dbg-sec">Tuning (logged as inputs)</div>
    ${[['k', 'spring k', 1, 12, 0.5], ['maxV', 'top speed', 3, 14, 0.5], ['pressDist', 'press dist', 2, 14, 0.5], ['pressRange', 'press range', 10, 50, 1]]
      .map(([k, l, a, b, s]) => `<label>${l}<input type="range" min="${a}" max="${b}" step="${s}" data-tune="${k}" value="${/** @type {any} */ (m.tune)[k]}"><output data-out="${k}">${/** @type {any} */ (m.tune)[k]}</output></label>`).join('')}
    <div class="dbg-sec">Opponents · utility (P C M H)</div>
    <div data-o="opps"></div>
    <div class="dbg-sec">Our pass options</div>
    <div data-o="passes"></div>`;
  document.body.appendChild(el);
  const out = (/** @type {string} */ k) => /** @type {HTMLElement} */ (el.querySelector(`[data-o="${k}"]`));
  const btn = (/** @type {string} */ a) => /** @type {HTMLButtonElement} */ (el.querySelector(`[data-a="${a}"]`));
  const replaying = () => !!o.playback;

  el.addEventListener('click', ev => {
    const b = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (ev.target).closest('button'));
    if (!b) return;
    const a = b.dataset.a;
    if (a === 'min') el.classList.toggle('min');
    if (a === 'pause') { clock.paused = !clock.paused; b.textContent = clock.paused ? 'Resume' : 'Pause'; btn('step').disabled = !clock.paused; }
    if (a === 'step') clock.steps++;
    if (a === 'verify') verify();
    if (a === 'link') { const url = o.replayLink(); navigator.clipboard?.writeText(url).catch(() => {}); out('verify').innerHTML = `Replay link copied. <a href="${url}">Open it</a> to watch the same match again and check the hash at tick ${m.tick}.`; }
    if (a === 'auto' && !replaying()) m.input({ type: 'autoplay', on: !m.autoplay });
    if (b.dataset.speed) { clock.scale = Number(b.dataset.speed); el.querySelectorAll('[data-speed]').forEach(x => x.classList.toggle('on', x === b)); }
    if (b.dataset.layer) { const k = /** @type {keyof typeof layers} */ (b.dataset.layer); layers[k] = !layers[k]; b.classList.toggle('on', layers[k]); }
  });
  el.addEventListener('input', ev => {
    const t = /** @type {HTMLInputElement} */ (ev.target);
    if (!t.dataset.tune || replaying()) return;
    m.input({ type: 'tune', key: t.dataset.tune, value: Number(t.value) });
    /** @type {HTMLElement} */ (el.querySelector(`[data-out="${t.dataset.tune}"]`)).textContent = t.value;
  });

  function verify() {
    const t0 = performance.now();
    const r = rerun(m.config, m.inputs, m.tick);
    const ms = performance.now() - t0, ok = r.hash() === m.hash();
    out('verify').innerHTML = `<span class="${ok ? 'ok' : 'bad'}">${ok ? '✓ identical' : '✗ different'}</span> · re-ran ${m.tick} ticks from seed ${m.config.seed} + ${m.inputs.length} inputs in ${ms.toFixed(0)} ms · ${r.hash()} vs ${m.hash()}`;
  }

  // frame-time history
  const hist = new Float32Array(147);
  let hi = 0, frames = 0;
  const cv = /** @type {HTMLCanvasElement} */ (out('graph')), g = /** @type {CanvasRenderingContext2D} */ (cv.getContext('2d'));
  const fmt = (/** @type {number} */ x) => x.toFixed(2);

  function drawGraph() {
    const W = cv.width, H = cv.height, bw = W / hist.length;
    g.clearRect(0, 0, W, H);
    const y = (/** @type {number} */ ms) => H - Math.min(ms, 50) / 50 * H;
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(0, y(16.7)); g.lineTo(W, y(16.7)); g.stroke();
    for (let i = 0; i < hist.length; i++) {
      const v = hist[(hi + i) % hist.length];
      g.fillStyle = v > 20 ? '#ff8a8a' : '#dcaacb';
      g.fillRect(i * bw, y(v), bw - 1, H - y(v));
    }
    const sorted = [...hist].filter(Boolean).sort((a, b) => a - b);
    if (sorted.length) {
      const med = sorted[Math.floor(sorted.length / 2)], p95 = sorted[Math.floor(sorted.length * 0.95)];
      out('fps').textContent = `frame ${fmt(med)} ms median · ${fmt(p95)} ms p95 · line = 16.7 ms`;
    }
  }

  function text() {
    const timers = m.timers.length ? `${m.timers.length} (next: ${[...m.timers].sort((a, b) => a.at - b.at)[0].tag} @${[...m.timers].sort((a, b) => a.at - b.at)[0].at})` : '0';
    out('kv').innerHTML = [
      ['seed', m.config.seed], ['tick', `${m.tick} · ${(m.tick / 60).toFixed(1)} s sim`], ['state', `${m.state} · holder ${m.holder}`],
      ['hash', m.hash()], ['inputs', m.inputs.length + (o.playback ? ' (playing back a replay link)' : '')], ['timers', timers],
      ['autoplay', m.autoplay ? 'on' : 'off'], ['fsm rejects', m.fsmRejects],
    ].map(([k, v]) => `<b>${k}</b><span>${v}</span>`).join('');
    btn('auto').classList.toggle('on', m.autoplay);
    const rows = m.away.filter(e => !e.def.gk).map(e => {
      const s = m.scores[e.id];
      const st = e.ai.state + (e.ai.ref ? `→${e.ai.ref}` : '');
      return `<tr class="${e.ai.state !== 'HoldShape' ? 'pick' : ''}"><td>${e.id}</td><td>${st}</td>${s ? [s.Press, s.Cover, s.Mark, s.HoldShape].map(x => `<td>${fmt(x)}</td>`).join('') : '<td colspan="4">—</td>'}</tr>`;
    }).join('');
    out('opps').innerHTML = `<table><tr><th>id</th><th>state</th><th>P</th><th>C</th><th>M</th><th>H</th></tr>${rows}</table>`;
    if (m.passScores.length) {
      const best = m.passScores.reduce((b, x) => (x.total > b.total ? x : b), m.passScores[0]);
      out('passes').innerHTML = `<table><tr><th>to</th><th>type</th><th>safe</th><th>prog</th><th>space</th><th>total</th></tr>${m.passScores
        .map(p => `<tr class="${p === best ? 'pick' : ''}"><td>${p.to}</td><td>${p.kind}</td><td>${fmt(p.safety)}</td><td>${fmt(p.progress)}</td><td>${fmt(p.space)}</td><td>${fmt(p.total)}</td></tr>`).join('')}</table>`;
    } else if (m.shotScores.length) {
      out('passes').innerHTML = `<table><tr><th>shot</th><th></th><th>gap</th><th></th><th></th><th>total</th></tr>${m.shotScores
        .map(s => `<tr><td>${s.id}</td><td></td><td>${fmt(s.gap)}</td><td></td><td></td><td>${fmt(s.total)}</td></tr>`).join('')}</table>`;
    } else out('passes').textContent = '—';
  }

  if (o.playback) out('verify').textContent = 'Playing back a replay link: the hash is checked when it reaches the saved tick.';

  return {
    /** @param {import('../render/projection.js').Layout} L */
    layout(L) { overlay.layout(L); },
    /** @param {number} dt @param {number} steps */
    frame(dt, steps) {
      hist[hi] = dt * 1000; hi = (hi + 1) % hist.length;
      const L = o.layout();
      if (L) overlay.draw(L, layers);
      if (++frames % 6 === 0) { text(); drawGraph(); }
      void steps;
    },
    /** @param {import('../sim/match.js').SimEvent} ev */
    event(ev) { void ev; },
    /** @param {boolean} ok @param {string} want @param {string} got */
    checked(ok, want, got) {
      const b = document.createElement('div');
      b.className = 'dbg-banner';
      b.innerHTML = `Replay reached tick ${m.tick}: <span class="${ok ? 'ok' : 'bad'}">${ok ? '✓ identical to the original' : '✗ differs'}</span> (${got}${ok ? '' : ` vs ${want}`})`;
      document.body.appendChild(b);
      out('verify').innerHTML = b.innerHTML;
      setTimeout(() => b.remove(), 8000);
    },
  };
}
