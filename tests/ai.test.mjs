// Utility AI + FSM rules.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Match } from '../assets/match/sim/match.js';
import { setState, STATES } from '../assets/match/sim/fsm.js';
import { makeAgent } from '../assets/match/sim/agents.js';
import { bump, close, rise, smooth } from '../assets/match/sim/curves.js';

function playTo(holderRoute, seed = 3) {
  const m = new Match({ seed });
  let t = 0;
  const step = n => { for (let i = 0; i < n; i++) { m.step(); m.drain(); } t += n; };
  step(300);
  m.input({ type: 'kickoff' }); step(40);
  for (const to of holderRoute) { m.input({ type: 'pass', to }); step(160); }
  return m;
}

test('assignment rules: at most one presser, one cover, one marker per receiver', () => {
  for (const route of [['rcb', 'rb', 'rcm'], ['lcb', 'lb', 'lcm'], ['cdm', 'rcm', 'st'], ['cdm', 'lcm', 'lw']]) {
    const m = playTo(route);
    const states = m.away.filter(e => !e.def.gk).map(e => e.ai);
    assert.ok(states.filter(s => s.state === 'Press').length <= 1, `${route}: pressers`);
    assert.ok(states.filter(s => s.state === 'Cover').length <= 1, `${route}: covers`);
    const marks = states.filter(s => s.state === 'Mark').map(s => s.ref);
    assert.equal(new Set(marks).size, marks.length, `${route}: duplicate markers`);
  }
});

test('opponents engage when the ball comes close', () => {
  const m = playTo(['cdm', 'rcm']);   // playmaker on the ball, near their midfield
  const active = m.away.filter(e => ['Press', 'Mark', 'Cover'].includes(e.ai.state));
  assert.ok(active.length >= 2, `expected an engaged block, got ${active.map(e => e.ai.state)}`);
});

test('nobody presses a keeper deep in his own half', () => {
  const m = new Match({ seed: 1 });
  for (let i = 0; i < 360; i++) { m.step(); m.drain(); }
  assert.equal(m.away.filter(e => e.ai.state === 'Press').length, 0);
});

test('FSM rejects illegal transitions and accepts forced ones', () => {
  const e = makeAgent('x', { n: 1, a: 0, c: 0 }, 'away');
  setState(e, 'Lineup', 0, null, true);
  assert.equal(setState(e, 'Press', 1), false);
  assert.equal(e.ai.state, 'Lineup');
  assert.equal(setState(e, 'HoldShape', 2), true);
  assert.equal(setState(e, 'Press', 3), true);
  assert.equal(setState(e, 'Celebrate', 4, null, true), true);
  for (const [name, s] of Object.entries(STATES)) for (const n of s.next) assert.ok(STATES[n], `${name} → unknown ${n}`);
});

test('no illegal transitions during long autoplay matches', () => {
  for (const seed of [1, 2, 3, 4, 5]) {
    const m = new Match({ seed, autoplay: true });
    while (m.tick < 60 * 45) { m.step(); m.drain(); }
    assert.equal(m.fsmRejects, 0, `seed ${seed}`);
    assert.ok(m.score >= 1, `seed ${seed} should score at least once in 45 s`);
  }
});

test('response curves stay in 0…1 and have the right shape', () => {
  for (let x = -10; x <= 60; x += 0.5) {
    for (const v of [rise(x, 0, 30), close(x, 4, 24), bump(x, 5, 14, 26), smooth(Math.min(1, Math.max(0, x / 50)))]) {
      assert.ok(v >= 0 && v <= 1, `out of range at ${x}`);
    }
  }
  assert.equal(close(2, 4, 24), 1);
  assert.equal(close(30, 4, 24), 0);
  assert.equal(bump(14, 5, 14, 26), 1);
  assert.ok(close(10, 4, 24) > close(20, 4, 24));
});
