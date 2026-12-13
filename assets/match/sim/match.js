// @ts-check
/* The match simulation. Pure logic, no DOM: it runs the same in the browser and in Node tests.

   - Fixed timestep: step() advances exactly one tick (1/60 s). The page decides how many ticks
     to run per frame; the sim never sees wall-clock time.
   - Inputs are commands (kickoff, pass, shoot, …) queued with input() and applied at the start
     of the next tick. Every applied command is logged with its tick, so a match can be replayed.
   - Delayed things (the keeper's dive, the walk-out, celebrations) are sim-time timers, not
     setTimeout, so they happen on the same tick every run.
   - Randomness comes only from the seeded RNG.
   Same seed + same config + same inputs → bit-identical state, checked with hash(). */
import { DECIDE_EVERY, DT, EDGES, FEET, FORMATION, HOME_IDS, OPPS, PASS, SHOTS, ticks } from './world.js';
import { jump, makeAgent, stepAgent } from './agents.js';
import { makeBall, makeFlight, stepBall } from './ball.js';
import { shapeSlots } from './shape.js';
import { STATES, STATE_NAMES, setState } from './fsm.js';
import { TUNE, decideAway, scorePasses, scoreShots } from './utility.js';
import { mulberry32 } from './rng.js';
import { hasher } from './hash.js';
import { TAU, clamp, cos, len, sin } from './dmath.js';

export const GAME_STATES = ['intro', 'pre', 'ready', 'flight', 'shot', 'goal'];
const ALL_IDS = [...HOME_IDS, ...OPPS.map(o => o.id)];
const MATES = ['lw', 'rw', 'lcm', 'rcm', 'cdm', 'lb', 'rb'];

/**
 * @typedef {import('./agents.js').Agent} Agent
 * @typedef {{ type: 'kickoff' } | { type: 'pass', to: string, kind?: string } | { type: 'shoot', shot: string }
 *   | { type: 'replay' } | { type: 'autoplay', on: boolean } | { type: 'tune', key: string, value: number }} Command
 * @typedef {{ seed?: number, rm?: boolean, autoplay?: boolean }} Config
 * @typedef {{ type: string, tick: number, [k: string]: any }} SimEvent
 */

/** @template T @param {T[]} xs @param {(x: T) => number} f */
const best = (xs, f) => xs.reduce((b, x) => (f(x) > f(b) ? x : b), xs[0]);

export class Match {
  /** @param {Config} [config] */
  constructor({ seed = 1, rm = false, autoplay = false } = {}) {
    this.config = { seed: seed >>> 0, rm, autoplay };
    this.seed = seed >>> 0;
    this.rm = rm;
    this.autoplay = autoplay;
    this.rng = mulberry32(this.seed);
    this.tick = 0;
    this.state = 'intro';
    this.holder = 'gk';
    this.focus = 'gk';              // who the team shape is built around (holder or receiver)
    /** @type {string | null} */
    this.passer = null;
    this.route = ['gk'];
    this.score = 0;
    this.clockTicks = 0;
    this.clockOn = false;
    this.readySince = 0;
    this.tune = { ...TUNE, k: 4, maxV: 9 };
    /** @type {Record<string, Agent>} */
    this.ents = {};
    /** @type {Agent[]} */ this.home = [];
    /** @type {Agent[]} */ this.away = [];
    for (const id of HOME_IDS) this.add(makeAgent(id, FORMATION[id], 'home'));
    for (const o of OPPS) this.add(makeAgent(o.id, o, 'away'));
    this.all = [...this.home, ...this.away];
    this.ball = makeBall(FORMATION.gk.a + FEET.a, FORMATION.gk.c + FEET.c);
    /** @type {{ tick: number, cmd: Command }[]} */ this.inputs = [];
    /** @type {Command[]} */ this.pending = [];
    /** @type {{ at: number, seq: number, tag: string, fn: () => void }[]} */ this.timers = [];
    /** @type {SimEvent[]} */ this.events = [];
    this.seq = 0;
    this.dirty = true;
    /** @type {import('./fsm.js').World | null} */ this.world = null;
    /** @type {Record<string, import('./utility.js').Decision>} */ this.decisions = {};
    /** @type {Record<string, import('./utility.js').Scores>} */ this.scores = {};
    /** @type {import('./utility.js').PassScore[]} */ this.passScores = [];
    /** @type {{ id: string, gap: number, total: number }[]} */ this.shotScores = [];
    this.fsmRejects = 0;
    this.setup();
  }

  /** @param {Agent} e */
  add(e) { this.ents[e.id] = e; (e.side === 'home' ? this.home : this.away).push(e); }

  /** Teams line up, then walk out to their positions one by one. */
  setup() {
    this.state = 'pre';
    if (!this.rm) {
      HOME_IDS.forEach((id, i) => { const e = this.ents[id]; e.a = 24 + i * 2.6; e.c = 52; });
      OPPS.forEach((o, i) => { const e = this.ents[o.id]; e.a = 55 + i * 2.6; e.c = 52; });
      this.all.forEach((e, i) => {
        e.pa = e.ta = e.a; e.pc = e.tc = e.c; e.maxV = 13;
        setState(e, 'Lineup', 0, null, true);
        this.after(ticks(0.7 + i * 0.045), 'release', () => this.release(e));
      });
      this.after(ticks(4.2), 'jog done', () => this.all.forEach(e => { e.maxV = this.tune.maxV; }));
    } else {
      this.all.forEach(e => { e.maxV = this.tune.maxV; setState(e, e.def.gk ? 'Keeper' : 'HoldShape', 0, null, true); });
    }
    this.after(ticks(this.rm ? 0 : 2.6), 'ball out', () => { this.ball.visible = true; this.emit('ballVisible'); });
  }

  /** @param {Agent} e */
  release(e) {
    if (e.ai.state !== 'Lineup') return;
    setState(e, e.def.gk ? 'Keeper' : 'HoldShape', this.tick);
    this.dirty = true;
  }

  /** Schedule `fn` to run `dt` ticks from now (sim time). @param {number} dt @param {string} tag @param {() => void} fn */
  after(dt, tag, fn) { this.timers.push({ at: this.tick + dt, seq: this.seq++, tag, fn }); }

  runTimers() {
    if (!this.timers.length) return;
    const due = this.timers.filter(t => t.at <= this.tick);
    if (!due.length) return;
    this.timers = this.timers.filter(t => t.at > this.tick);
    due.sort((x, y) => x.at - y.at || x.seq - y.seq).forEach(t => t.fn());
  }

  /** Queue a command; it is applied (and logged) at the start of the next tick. @param {Command} cmd */
  input(cmd) { this.pending.push(cmd); }

  /** @param {string} type @param {Record<string, any>} [data] */
  emit(type, data = {}) { this.events.push({ type, tick: this.tick, ...data }); }

  /** Events since the last call (for sound, cards, commentary). */
  drain() { return this.events.splice(0); }

  /** Advance the simulation by exactly one tick. */
  step() {
    for (const cmd of this.pending.splice(0)) { this.inputs.push({ tick: this.tick, cmd }); this.apply(cmd); }
    this.runTimers();
    if (this.autoplay) this.auto();
    if (this.dirty || this.tick % DECIDE_EVERY === 0) this.think();
    for (const e of this.all) stepAgent(e, this.tick);
    const landed = stepBall(this.ball, this.ents);
    if (landed) this.land(landed);
    if (this.clockOn) this.clockTicks++;
    this.tick++;
  }

  /** @param {Command} cmd */
  apply(cmd) {
    switch (cmd.type) {
      case 'kickoff': return this.kickoff();
      case 'pass': return this.pass(cmd.to, cmd.kind);
      case 'shoot': return this.shoot(cmd.shot);
      case 'replay': return this.restart();
      case 'autoplay': this.autoplay = !!cmd.on; this.readySince = this.tick; return;
      case 'tune': return this.retune(cmd.key, cmd.value);
    }
  }

  /** @param {string} key @param {number} value */
  retune(key, value) {
    if (!(key in this.tune)) return;
    /** @type {Record<string, number>} */ (this.tune)[key] = value;
    for (const e of this.all) {
      if (e.ai.state === 'Dive') continue;
      if (key === 'k') e.k = value;
      if (key === 'maxV') e.maxV = value;
    }
    this.dirty = true;
  }

  /* ---------------------------------------------------------------- decisions */

  /** Recompute everyone's state and steering target. Runs every DECIDE_EVERY ticks (4 Hz) and
   * straight away after anything that changes the picture (a pass, a release, a goal). */
  think() {
    this.dirty = false;
    const slots = shapeSlots(this.focus);
    const F = slots.home[this.focus];
    const options = (EDGES[this.focus] || []).map(([id]) => ({ id, a: slots.home[id].a, c: slots.home[id].c }));
    /** @type {import('./fsm.js').World} */
    const w = { slots, F, options, passer: this.passer ? this.ents[this.passer] : null, tune: this.tune };
    this.world = w;

    const free = this.away.filter(e => !e.def.gk && e.ai.state !== 'Lineup');
    const { decisions, scores } = decideAway(free, w);
    for (const e of free) {
      const d = decisions[e.id];
      if (!setState(e, d.state, this.tick, d.ref)) this.fsmRejects++;
    }
    this.decisions = decisions;
    this.scores = scores;

    for (const e of this.all) {
      const t = STATES[e.ai.state].target(e, w);
      e.ta = t.a; e.tc = t.c;
    }
    this.separate(free);

    if (this.state === 'ready' || this.state === 'pre') {
      this.passScores = this.holder === 'st' ? [] : scorePasses(this);
      this.shotScores = this.holder === 'st' ? scoreShots(this) : [];
    }
  }

  /** Opponents keep `sepRadius` metres from our players (3 relaxation passes), inside the pitch.
   * @param {Agent[]} outfield */
  separate(outfield) {
    const R = this.tune.sepRadius;
    const ours = this.home.filter(e => e.ai.state !== 'Lineup');
    for (let it = 0; it < 3; it++) {
      for (const o of outfield) {
        for (const e of ours) {
          const dx = o.ta - e.ta, dy = o.tc - e.tc, dd = len(dx, dy);
          if (dd < R && dd > 0.001) { const k = (R - dd) / dd; o.ta += dx * k; o.tc += dy * k; }
        }
        o.ta = clamp(o.ta, 2, 103);
        o.tc = clamp(o.tc, 2, 66);
      }
    }
  }

  /** Autoplay: the team picks its own passes and finishes by utility (plus a little seeded noise). */
  auto() {
    if (this.state === 'pre' && this.tick >= ticks(4.6)) return this.kickoff();
    if (this.state !== 'ready' || this.tick - this.readySince < ticks(2.4) || this.ball.owner !== this.holder) return;
    if (this.holder === 'st') {
      const s = scoreShots(this).map(x => ({ ...x, total: x.total + 0.1 * this.rng.next() }));
      return this.shoot(best(s, x => x.total).id);
    }
    const p = scorePasses(this).map(x => ({ ...x, total: x.total + 0.1 * this.rng.next() }));
    if (p.length) { const b = best(p, x => x.total); this.pass(b.to, b.kind); }
  }

  /* ---------------------------------------------------------------- game flow */

  kickoff() {
    if (this.state !== 'pre') return;
    this.state = 'ready';
    this.clockOn = true;
    this.readySince = this.tick;
    // anyone still walking out goes straight to their position
    this.timers = this.timers.filter(t => t.tag !== 'release');
    this.all.forEach(e => this.release(e));
    setState(this.ents.gk, 'OnBall', this.tick, null, true);
    this.dirty = true;
    this.emit('kickoff');
  }

  /** @param {string} to @param {string} [kind] */
  pass(to, kind) {
    if (this.state !== 'ready' || this.holder === 'st' || this.ball.owner !== this.holder) return;
    const edge = EDGES[this.holder].find(([t]) => t === to);
    if (!edge) return;
    const type = kind && PASS[kind] ? kind : edge[1];
    const from = this.holder, fe = this.ents[from], te = this.ents[to];
    this.state = 'flight';
    this.route.push(to);
    this.holder = to;
    this.focus = to;
    this.passer = from;
    setState(fe, fe.def.gk ? 'Keeper' : 'HoldShape', this.tick);
    setState(te, 'Receive', this.tick);
    this.think();                                   // targets for the new picture, before aiming

    const conf = PASS[type], b = this.ball;
    const sa = b.a, sc = b.c, ea = te.ta + FEET.a, ec = te.tc + FEET.c;
    const dist = Math.max(1, len(ea - sa, ec - sc));
    const dur = clamp(dist / conf.speed, 0.55, 1.5) * (this.rm ? 0.5 : 1);
    const na = -(ec - sc) / dist, nc = (ea - sa) / dist;   // normal, for the curve
    b.owner = null;
    b.flight = makeFlight({
      kind: 'pass', dur, sa, sc, ea0: ea, ec0: ec,
      ca: (sa + ea) / 2 + na * conf.curve, cc: (sc + ec) / 2 + nc * conf.curve,
      to, shot: null, peak: conf.h, sh: 0, eh: 0, ease: 'out', spin: dist * 55 / dur,
    });
    this.emit('pass', { from, to, kind: type });
  }

  /** @param {import('./ball.js').Flight} f */
  land(f) {
    if (f.kind === 'pass' && f.to) {
      this.state = 'ready';
      this.ball.owner = f.to;
      this.readySince = this.tick;
      this.passer = null;
      setState(this.ents[f.to], 'OnBall', this.tick);
      this.dirty = true;
      this.emit('arrive', { to: f.to });
    } else if (f.shot) {
      this.goal(f.shot);
    }
  }

  /** @param {string} id */
  shoot(id) {
    if (this.state !== 'ready' || this.holder !== 'st' || this.ball.owner !== 'st') return;
    const S = SHOTS.find(s => s.id === id);
    if (!S) return;
    this.state = 'shot';
    const b = this.ball;
    b.owner = null;
    const sa = b.a, sc = b.c, ea = 106.4, ec = S.c;
    const dist = len(ea - sa, ec - sc), na = -(ec - sc) / dist, nc = (ea - sa) / dist;
    b.flight = makeFlight({
      kind: 'shot', dur: S.dur * (this.rm ? 0.6 : 1), sa, sc, ea0: ea, ec0: ec,
      ca: (sa + ea) / 2 + na * S.curve, cc: (sc + ec) / 2 + nc * S.curve,
      to: null, shot: S.id, peak: S.peak, sh: 0, eh: S.h, ease: /** @type {'out' | 'lin'} */ (S.ease), spin: 1100,
    });
    // the keeper commits to the wrong side (scripted: the finishes are designed to beat him)
    const k = this.ents.ogk;
    this.after(ticks(S.dur * (S.id === 'chip' ? 0.15 : 0.3)), 'keeper dives', () => {
      setState(k, 'Dive', this.tick);
      k.k = 40; k.maxV = 15; k.still = true;
      k.dive = { a: k.ta, c: S.keeperC };
      jump(k, this.tick, 0.9, 0.45, 1.1);
      this.dirty = true;
      this.emit('dive', { c: S.keeperC });
    });
    this.emit('shot', { shot: S.id });
  }

  /** @param {string} shot */
  goal(shot) {
    this.state = 'goal';
    this.clockOn = false;
    const b = this.ball;
    b.inNet = true;
    b.fall = { t: 0, a0: b.a, a1: 107.1, h0: b.h };
    this.score += 1;
    this.emit('goal', { shot, c: b.c, h: b.h });
    this.celebrate();
    if (this.autoplay) this.after(ticks(7), 'autoplay restart', () => { if (this.autoplay) this.restart(); });
  }

  celebrate() {
    const t = this.tick, st = this.ents.st, corner = { a: 98, c: 60 };
    st.ai.goal = corner;
    setState(st, 'Celebrate', t);
    st.maxV = 9;
    jump(st, t, 1.4, 3.6, 2.1, 1.2);
    MATES.forEach((id, i) => {
      const e = this.ents[id], ang = (i / MATES.length) * TAU;
      this.after(ticks(0.3 + i * 0.11), 'celebrate', () => {
        e.ai.goal = { a: corner.a - 5 + cos(ang) * 3.6, c: corner.c - 2 + sin(ang) * 3.6 };
        setState(e, 'Celebrate', this.tick);
        e.maxV = 8.5;
        this.dirty = true;
      });
      jump(e, t, this.rng.range(0.9, 1.3), 3, this.rng.range(1.8, 2.3), 1.6 + i * 0.12);
    });
    ['gk', 'lcb', 'rcb'].forEach((id, i) => jump(this.ents[id], t, 1, 2.2, 2, 0.3 + i * 0.1));
    this.dirty = true;
  }

  /** Back to the keeper for a new route. */
  restart() {
    if (this.state !== 'goal') return;
    this.state = 'ready';
    this.holder = 'gk';
    this.focus = 'gk';
    this.passer = null;
    this.route = ['gk'];
    for (const e of this.all) {
      e.k = this.tune.k; e.maxV = this.tune.maxV; e.still = false; e.jump = null; e.dive = null; e.ai.goal = null;
      setState(e, e.id === 'gk' ? 'OnBall' : e.def.gk ? 'Keeper' : 'HoldShape', this.tick, null, true);
    }
    const b = this.ball;
    b.visible = false;
    this.after(ticks(0.55), 'ball back', () => {
      const g = this.ents.gk;
      Object.assign(b, { inNet: false, fall: null, flight: null, owner: 'gk', a: g.a + FEET.a, c: g.c + FEET.c, h: 0, visible: true });
      b.pa = b.a; b.pc = b.c; b.ph = 0;
      this.emit('ballVisible');
    });
    this.clockOn = true;
    this.readySince = this.tick;
    this.dirty = true;
    this.emit('replay');
  }

  /* ---------------------------------------------------------------- read-outs */

  /** Match minute shown on the clock (a 90-minute game plays in 4.5 real minutes). */
  minute() { return Math.min(90, Math.floor(this.clockTicks * DT * 20 / 60)); }
  clockSeconds() { return Math.floor(this.clockTicks * DT * 20); }

  /** FNV-1a hash of the whole sim state. Equal hashes ⇒ bit-identical state. */
  hash() {
    const h = hasher()
      .int(this.tick).int(GAME_STATES.indexOf(this.state)).int(ALL_IDS.indexOf(this.holder))
      .int(this.score).int(this.clockTicks).int(this.rng.state);
    for (const e of this.all) {
      h.num(e.a).num(e.c).num(e.va).num(e.vc).num(e.ta).num(e.tc).num(e.h).int(STATE_NAMES.indexOf(e.ai.state));
    }
    const b = this.ball;
    h.num(b.a).num(b.c).num(b.h).num(b.spin);
    return h.hex();
  }
}

/** Re-run a match from scratch with the same config and input log, up to `tick`.
 * Used by the debug panel and the tests to prove the sim is deterministic.
 * @param {{ seed: number, rm: boolean, autoplay: boolean }} config @param {{ tick: number, cmd: Command }[]} inputs @param {number} tick */
export function rerun(config, inputs, tick) {
  const m = new Match(config);
  let i = 0;
  while (m.tick < tick) {
    while (i < inputs.length && inputs[i].tick === m.tick) m.input(inputs[i++].cmd);
    m.step();
    m.drain();
  }
  return m;
}
