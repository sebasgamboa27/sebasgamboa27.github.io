// Determinism: same seed + same inputs → bit-identical sim state, in any JS engine.
// Run: node --test tests/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { Match, rerun } from '../assets/match/sim/match.js';
import { decodeInputs, encodeInputs } from '../assets/match/sim/replay.js';
import { cos, exp, sin } from '../assets/match/sim/dmath.js';

const SCRIPT = {
  300: { type: 'kickoff' }, 340: { type: 'pass', to: 'rcb' }, 520: { type: 'pass', to: 'rb' },
  700: { type: 'pass', to: 'rcm' }, 900: { type: 'pass', to: 'st' }, 1100: { type: 'shoot', shot: 'chip' },
  1700: { type: 'replay' }, 1760: { type: 'tune', key: 'pressDist', value: 4 }, 1800: { type: 'pass', to: 'cdm' },
};

function run(cfg, ticks, onTick) {
  const m = new Match(cfg);
  while (m.tick < ticks) {
    if (SCRIPT[m.tick]) m.input(SCRIPT[m.tick]);
    m.step();
    m.drain();
    onTick?.(m);
  }
  return m;
}

test('two runs with the same seed and inputs agree on every tick', () => {
  const a = [], b = [];
  run({ seed: 42 }, 2400, m => a.push(m.hash()));
  run({ seed: 42 }, 2400, m => b.push(m.hash()));
  assert.deepEqual(a, b);
});

// Golden hashes. They were produced by V8 (Node) and JavaScriptCore and are identical, so the sim
// gives the same bits across engines and platforms. If a deliberate sim change moves them,
// update the values; if they move unexpectedly, something became non-deterministic.
test('golden hash: scripted match, seed 42', () => {
  assert.equal(run({ seed: 42 }, 2400).hash(), '7b9019cc');
});
test('golden hash: scripted match, seed 42, reduced motion', () => {
  assert.equal(run({ seed: 42, rm: true }, 2400).hash(), 'f6e624b5');
});
test('golden hash: autoplay, seed 7, 60 s', () => {
  const m = new Match({ seed: 7, autoplay: true });
  while (m.tick < 3600) { m.step(); m.drain(); }
  assert.equal(m.score, 2);
  assert.equal(m.hash(), 'a1ed5dd9');
});

test('rerun() rebuilds a live match from config + input log, including tuning and autoplay toggles', () => {
  const m = new Match({ seed: 99 });
  const extra = { 2000: { type: 'autoplay', on: true }, 2600: { type: 'tune', key: 'k', value: 6 } };
  while (m.tick < 3200) {
    const cmd = SCRIPT[m.tick] || extra[m.tick];
    if (cmd) m.input(cmd);
    m.step();
    m.drain();
  }
  assert.equal(rerun(m.config, m.inputs, m.tick).hash(), m.hash());
});

test('the seed matters (celebrations and autoplay draw from the RNG)', () => {
  assert.notEqual(run({ seed: 1 }, 2400).hash(), run({ seed: 2 }, 2400).hash());
});

test('replay links round-trip the input log', () => {
  const m = run({ seed: 5 }, 2000);
  const back = decodeInputs(encodeInputs(m.inputs));
  assert.deepEqual(back, m.inputs);
  assert.equal(rerun(m.config, back, m.tick).hash(), m.hash());
});

test('deterministic sin/cos/exp match Math.* closely', () => {
  for (let x = -20; x <= 20; x += 0.137) {
    assert.ok(Math.abs(sin(x) - Math.sin(x)) < 1e-9, `sin ${x}`);
    assert.ok(Math.abs(cos(x) - Math.cos(x)) < 1e-9, `cos ${x}`);
  }
  for (let x = -12; x <= 6; x += 0.093) assert.ok(Math.abs(exp(x) / Math.exp(x) - 1) < 1e-12, `exp ${x}`);
});

test('the sim never calls implementation-approximated Math functions', () => {
  const dir = new URL('../assets/match/sim/', import.meta.url);
  const banned = /Math\.(sin|cos|tan|exp|expm1|log\w*|pow|hypot|atan2?|asin|acos|cbrt|sinh|cosh|tanh|random)\s*\(/;
  for (const f of readdirSync(dir)) {
    const src = readFileSync(new URL(f, dir), 'utf8')
      .replace(/\/\*[\s\S]*?\*\//g, m => m.replace(/[^\n]/g, ' '))   // blank out block comments, keep line numbers
      .split('\n').map(l => l.replace(/\/\/.*$/, ''));
    src.forEach((line, i) => assert.ok(!banned.test(line), `${f}:${i + 1} uses ${line.match(banned)?.[0]}`));
  }
});
