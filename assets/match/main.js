// @ts-check
/* ==========================================================================
   Sebastián Gamboa Bolaños — Matchday portfolio
   Boot + main loop. The sim (sim/) knows nothing about the page; this file feeds it commands,
   runs it on a fixed 60 Hz clock, draws it (render/) and reacts to its events with sound,
   cards and commentary (ui/, audio/). Add ?debug=1 to the URL for the debug view.
   ========================================================================== */
import './ui/reveal.js';                    // first: the report must stay readable even if the match fails
import { Match } from './sim/match.js';
import { DT, EDGES, FORMATION, PASS, SHOTS } from './sim/world.js';
import { decodeInputs } from './sim/replay.js';
import { computeLayout } from './render/projection.js';
import { applyPitch, createAims, createBoard, createGoals, drawGoal, drawLines, placeAims } from './render/pitch.js';
import { createBall, createPlayers, renderBall, renderPlayer } from './render/sprites.js';
import { createCamera } from './render/camera.js';
import { createTrail } from './render/trail.js';
import { createFx } from './render/fx.js';
import { Sound } from './audio/sound.js';
import { store } from './ui/store.js';
import { createCardUI } from './ui/card.js';
import { createTicker } from './ui/ticker.js';
import { BOARD_GOAL, BOARD_TEXT, COMM, SHOT_TEXT, TAGS, TICKER } from './content/cards.js';
import { profile } from './content/profile.js';

const $ = (/** @type {string} */ s) => /** @type {HTMLElement} */ (document.querySelector(s));
const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
const COARSE = matchMedia('(pointer: coarse)').matches;
/** A new seed per visit (page side: the sim itself never touches Math.random). */
const freshSeed = () => (Math.random() * 4294967296) >>> 0;
const TOTAL = Object.keys(FORMATION).length;

/* ---------------------------------------------------------------- config (URL) */
const q = new URLSearchParams(location.search);
const DEBUG = q.has('debug');
const config = {
  seed: q.has('seed') ? Number(q.get('seed')) >>> 0 : freshSeed(),
  rm: q.has('rm') ? q.get('rm') === '1' : RM,
  autoplay: q.get('autoplay') === '1',
};
// a replay link carries the input log; the page plays it back tick by tick
const playback = q.has('inputs') ? decodeInputs(/** @type {string} */ (q.get('inputs'))) : null;
let playIdx = 0;
const check = q.get('check')?.split('.');   // "tick.hash" to compare against when playback reaches it

const match = new Match(config);

/* ---------------------------------------------------------------- DOM */
const stadium = $('#stadium'), arena = $('#arena'), stage = $('#stage'), pitch = $('#pitch'), sprites = $('#sprites');
const linesSvg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ ($('#lines')));
const trailSvg = /** @type {SVGSVGElement} */ (/** @type {unknown} */ ($('#trail')));
const cameraEl = $('#camera');

const players = createPlayers(sprites, match.all, TAGS);
const ballSpr = createBall(sprites);
const goals = createGoals(sprites);
const board = createBoard(sprites);
board.set(BOARD_TEXT);
const aims = createAims(sprites, SHOT_TEXT);
const camera = createCamera(cameraEl, RM);
const trail = createTrail(trailSvg);
const fx = createFx(stadium, RM);
const ticker = createTicker($('#ticker'), $('#clock'), RM);

let lastInput = 'pointer';
addEventListener('keydown', () => { lastInput = 'keyboard'; }, true);
addEventListener('pointerdown', () => { lastInput = 'pointer'; }, true);
const card = createCardUI({ body: $('#cardBody'), foot: $('#cardFoot'), coarse: COARSE, wantsFocus: () => lastInput === 'keyboard' });

const scouted = new Set(store.get('sgb-scouted', ['gk']));
scouted.add('gk');

/** @type {import('./render/projection.js').Layout | null} */
let L = null;
/** @type {{ start: number, g: import('./render/pitch.js').Goal } | null} */
let ripple = null;
let hotId = /** @type {string | null} */ (null);
/** @type {any} */
let debug = null;

const ctx = () => ({
  state: match.state, holder: match.holder, routeLen: match.route.length, route: match.route,
  scouted, total: TOTAL, minute: match.minute(),
});
const say = (/** @type {string} */ text) => ticker.say(text, match.minute());
const label = (/** @type {string} */ id) => `#${FORMATION[id].n} ${FORMATION[id].pos}`;
const progressOf = (/** @type {string} */ id) => Math.max(0, Math.min(1, (FORMATION[id].a - 5) / 75));

/* ---------------------------------------------------------------- layout */
function relayout() {
  const next = computeLayout(arena.clientWidth, arena.clientHeight);
  if (!next) return false;
  const turned = !L || L.portrait !== next.portrait;
  L = next;
  applyPitch(L, { stage, pitch, sprites });
  if (turned) { drawLines(L, linesSvg); trail.layout(L); debug?.layout(L); }
  board.place(L);
  goals.forEach(g => drawGoal(/** @type {any} */ (L), g));
  placeAims(L, aims);
  return true;
}

/* ---------------------------------------------------------------- options & hover */
function clearOptions() {
  for (const s of Object.values(players)) {
    if (s.opt) { s.opt = false; s.el.classList.remove('pick', 'lit'); }
    s.el.classList.remove('holder');
  }
  aims.forEach(a => a.el.classList.remove('on', 'lit'));
  ballSpr.el.classList.remove('live');
  setHot(null);
}

function showOptions() {
  clearOptions();
  players[match.holder].el.classList.add('holder');
  ballSpr.el.classList.add('live');
  if (match.holder === 'st') {
    aims.forEach((a, i) => setTimeout(() => { if (match.state === 'ready') a.el.classList.add('on'); }, i * 90));
    return;
  }
  EDGES[match.holder].forEach(([to], i) => {
    const s = players[to];
    s.opt = true;
    s.el.style.setProperty('--tag-delay', `${i * 0.08}s`);
    s.el.classList.add('pick');
  });
}

/** @param {string | null} id */
function setHot(id) {
  if (id === hotId) return;
  hotId = id;
  for (const s of Object.values(players)) s.el.classList.toggle('lit', s.id === id);
  aims.forEach(a => a.el.classList.toggle('lit', `shot:${a.S.id}` === id));
  $('#cardFoot').querySelectorAll('.opt').forEach(b => {
    const el = /** @type {HTMLElement} */ (b);
    const key = el.dataset.pass || (el.dataset.shot && `shot:${el.dataset.shot}`);
    el.classList.toggle('hot', key === id);
  });
  let to = null;
  if (id && match.state === 'ready' && match.ball.owner) {
    if (id.startsWith('shot:')) { const S = SHOTS.find(s => s.id === id.slice(5)); if (S) to = { a: 105, c: S.c }; }
    else to = match.ents[id];
  }
  trail.preview(to ? match.ball : null, to);
}

/* ---------------------------------------------------------------- sim events → page */
/** @param {import('./sim/match.js').SimEvent} ev */
function onEvent(ev) {
  const ents = match.ents;
  switch (ev.type) {
    case 'kickoff':
      Sound.unlock(); Sound.whistle();
      players.gk.el.classList.remove('kick');
      ticker.live();
      say(TICKER.kickoff);
      card.refreshFoot('gk', ctx());
      setTimeout(showOptions, 250);
      camera.holder(L, match);
      break;
    case 'pass':
      clearOptions();
      card.busy();
      if (match.ball.flight) trail.start(match.ball.flight);
      fx.pop(players[ev.from].pop, 'kick');
      Sound.kick(PASS[ev.kind].h > 3 ? 1.15 : 0.85);
      say(COMM[ev.kind](label(ev.to)));
      camera.holder(L, match);
      break;
    case 'arrive': {
      const to = ev.to, fresh = !scouted.has(to);
      fx.pop(players[to].pop, 'control');
      Sound.touch();
      Sound.cheer(progressOf(to));
      scouted.add(to);
      store.set('sgb-scouted', [...scouted]);
      if (L) fx.popup(sprites, L, ents[to], fresh ? `+ ${TAGS[/** @type {keyof typeof TAGS} */ (to)].tag}` : TAGS[/** @type {keyof typeof TAGS} */ (to)].tag);
      card.show(to, ctx());
      setTimeout(() => { if (match.state === 'ready' && match.holder === to) showOptions(); }, 380);
      if (to === 'st') say(TICKER.striker);
      break;
    }
    case 'shot':
      clearOptions();
      card.busy();
      fx.pop(players.st.pop, 'kick');
      Sound.kick(1.5);
      Sound.anticipation();
      if (match.ball.flight) trail.start(match.ball.flight);
      say(SHOT_TEXT[ev.shot].pre);
      camera.shot(L, ents.st);
      break;
    case 'goal':
      goals[0].hitC = ev.c; goals[0].hitH = ev.h;
      ripple = { start: performance.now(), g: goals[0] };
      Sound.goal();
      fx.score(match.score);
      say(SHOT_TEXT[ev.shot].post);
      trail.pulse();
      fx.goal(`${profile.name.short} · ${match.minute()}’`);
      board.set(BOARD_GOAL);
      board.el.classList.add('goal');
      fx.confetti();
      setTimeout(() => camera.all(L), 2300);
      setTimeout(() => card.show('goal', ctx()), 2900);
      break;
    case 'replay':
      Sound.unlock(); Sound.whistle([[0, 0.5]]);
      ripple = null;
      goals[0].bulge = 0;
      if (L) drawGoal(L, goals[0]);
      trail.clear();
      board.el.classList.remove('goal');
      board.set(BOARD_TEXT);
      stadium.classList.remove('celebrate');
      say(TICKER.replay);
      card.show('gk', ctx());
      setTimeout(() => { if (match.state === 'ready' && match.holder === 'gk') showOptions(); }, 700);
      camera.holder(L, match);
      break;
  }
  debug?.event(ev);
}

/* ---------------------------------------------------------------- input → commands */
const live = () => !playback || playIdx >= playback.length;   // ignore clicks while a replay link plays back
/** @param {import('./sim/match.js').Command} cmd */
function send(cmd) { if (live()) { Sound.unlock(); match.input(cmd); } }

/** @param {string} id */
function onPlayer(id) {
  if (match.state === 'pre' && id === 'gk') return send({ type: 'kickoff' });
  if (match.state === 'ready' && players[id].opt) send({ type: 'pass', to: id });
}

sprites.addEventListener('click', ev => {
  const t = /** @type {HTMLElement} */ (ev.target);
  const hit = /** @type {HTMLElement | null} */ (t.closest('.hit'));
  if (hit && hit.dataset.id) return onPlayer(hit.dataset.id);
  const ret = /** @type {HTMLElement | null} */ (t.closest('.ret'));
  if (ret && ret.dataset.shot) send({ type: 'shoot', shot: ret.dataset.shot });
});
sprites.addEventListener('pointerover', ev => {
  const t = /** @type {HTMLElement} */ (ev.target);
  const hit = /** @type {HTMLElement | null} */ (t.closest('.hit'));
  if (hit && hit.dataset.id && players[hit.dataset.id].opt) return setHot(hit.dataset.id);
  const ret = /** @type {HTMLElement | null} */ (t.closest('.ret'));
  if (ret) setHot(`shot:${ret.dataset.shot}`);
});
sprites.addEventListener('pointerout', ev => { if (/** @type {HTMLElement} */ (ev.target).closest('.hit, .ret')) setHot(null); });

const foot = $('#cardFoot');
foot.addEventListener('click', ev => {
  const b = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (ev.target).closest('button'));
  if (!b) return;
  if (b.dataset.act === 'kickoff') send({ type: 'kickoff' });
  else if (b.dataset.act === 'replay') send({ type: 'replay' });
  else if (b.dataset.pass) send({ type: 'pass', to: b.dataset.pass, kind: b.dataset.type });
  else if (b.dataset.shot) send({ type: 'shoot', shot: b.dataset.shot });
});
const hoverKey = (/** @type {HTMLElement} */ b) => b.dataset.pass || (b.dataset.shot ? `shot:${b.dataset.shot}` : null);
foot.addEventListener('pointerover', ev => { const b = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (ev.target).closest('.opt')); if (b) setHot(hoverKey(b)); });
foot.addEventListener('pointerout', ev => { if (/** @type {HTMLElement} */ (ev.target).closest('.opt')) setHot(null); });
foot.addEventListener('focusin', ev => { const b = /** @type {HTMLElement | null} */ (/** @type {HTMLElement} */ (ev.target).closest('.opt')); if (b) setHot(hoverKey(b)); });
foot.addEventListener('focusout', () => setHot(null));

document.addEventListener('keydown', ev => {
  if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
  const tgt = /** @type {HTMLElement} */ (ev.target);
  if (tgt.closest('input, select, textarea')) return;
  if (/^[1-3]$/.test(ev.key)) {
    const b = /** @type {HTMLElement | null} */ (foot.querySelector(`.opt[data-key="${ev.key}"]`));
    if (b) { b.click(); ev.preventDefault(); }
  }
});

const soundBtn = $('#soundBtn');
function syncSoundBtn() {
  soundBtn.classList.toggle('muted', Sound.muted);
  soundBtn.setAttribute('aria-pressed', String(Sound.muted));
  soundBtn.setAttribute('aria-label', Sound.muted ? 'Unmute crowd sound' : 'Mute crowd sound');
}
soundBtn.addEventListener('click', () => { Sound.unlock(); Sound.setMuted(!Sound.muted); syncSoundBtn(); });
syncSoundBtn();
// the crowd starts on the first gesture anywhere (browser autoplay rules)
const firstGesture = () => { Sound.unlock(); removeEventListener('pointerdown', firstGesture); removeEventListener('keydown', firstGesture); };
addEventListener('pointerdown', firstGesture);
addEventListener('keydown', firstGesture);

/* ---------------------------------------------------------------- main loop */
const clock = { paused: false, scale: 1, steps: 0 };   // the debug panel drives these
const MAX_STEPS = 8;
let acc = 0, last = performance.now(), running = false, visible = true;

function tick() {
  if (playback) while (playIdx < playback.length && playback[playIdx].tick === match.tick) match.input(playback[playIdx++].cmd);
  match.step();
  for (const ev of match.drain()) onEvent(ev);
  if (check && match.tick === Number(check[0])) debug?.checked(match.hash() === check[1], check[1], match.hash());
}

/** @param {number} alpha @param {number} t @param {number} dt */
function render(alpha, t, dt) {
  if (!L) return;
  for (const e of match.all) renderPlayer(L, e, players[e.id], alpha, t, dt, RM);
  renderBall(L, match.ball, ballSpr, alpha);
  trail.update(match.ball.flight);
  if (ripple) {
    const el = (performance.now() - ripple.start) / 1000;
    ripple.g.bulge = 1.8 * Math.exp(-3.6 * el) * Math.cos(el * 11);
    drawGoal(L, ripple.g);
    if (el > 1.6) { ripple.g.bulge = 0; drawGoal(L, ripple.g); ripple = null; }
  }
  ticker.clock(match.clockSeconds());
}

/** @param {number} now */
function loop(now) {
  if (!running) return;
  const real = Math.min(0.25, (now - last) / 1000);
  last = now;
  let n = 0;
  if (!clock.paused) {
    acc += real * clock.scale;
    while (acc >= DT && n < MAX_STEPS) { tick(); acc -= DT; n++; }
    if (n === MAX_STEPS) acc = 0;   // can't keep up: drop the backlog (the sim slows, results don't change)
  }
  while (clock.steps > 0) { tick(); clock.steps--; n++; }
  render(clock.paused ? 1 : acc / DT, now / 1000, real);
  debug?.frame(real, n);
  requestAnimationFrame(loop);
}

function start() {
  if (running || !visible || document.hidden) return;
  running = true;
  last = performance.now();
  requestAnimationFrame(loop);
}
function stop() { running = false; }

document.addEventListener('visibilitychange', () => {
  if (document.hidden) { stop(); Sound.pause(); } else { start(); Sound.resume(); }
});
new IntersectionObserver(entries => {
  entries.forEach(en => {
    visible = en.isIntersecting;
    Sound.duck(en.intersectionRatio > 0.35 ? 1 : 0.25);
    if (visible) start(); else stop();
  });
}, { threshold: [0, 0.35] }).observe(stadium);

let resizeRaf = 0;
new ResizeObserver(() => {
  cancelAnimationFrame(resizeRaf);
  resizeRaf = requestAnimationFrame(() => {
    if (!relayout()) return;
    if (['pre', 'intro', 'goal'].includes(match.state)) camera.all(L, true);
    else camera.holder(L, match, true);
  });
}).observe(arena);

/* ---------------------------------------------------------------- boot */
function intro() {
  relayout();
  fx.flashes();
  // camera eases out from a tight shot of the line-up
  if (L) camera.frame(L, [{ a: 45, c: 40 }, { a: 65, c: 60 }], L.portrait ? 1.6 : 1.25, true);
  requestAnimationFrame(() => requestAnimationFrame(() => camera.all(L)));
  players.gk.el.classList.add('kick');
  card.show('gk', ctx(), true);
  stadium.classList.add('ready');
  setTimeout(() => say(TICKER.out), 600);
  setTimeout(() => { if (match.state === 'pre') say(TICKER.prompt); }, 3600);
  start();
}

intro();

if (DEBUG) {
  import('./debug/panel.js').then(mod => {
    debug = mod.createDebug({
      match, clock, config, playback, sprites, pitch, players,
      layout: () => L,
      replayLink: () => mod.replayLink(match),
    });
    if (L) debug.layout(L);
  });
}

// console handle: SGB.pass('lcb'), SGB.shoot('chip'), SGB.match.hash() …
Object.assign(window, {
  SGB: {
    match, Sound,
    kickoff: () => send({ type: 'kickoff' }),
    /** @param {string} id */ pass: id => send({ type: 'pass', to: id }),
    /** @param {string} id */ shoot: id => send({ type: 'shoot', shot: id }),
    replay: () => send({ type: 'replay' }),
    get state() { return match.state; },
    layout: () => L,
  },
});
