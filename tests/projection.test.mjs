// Camera / perspective maths.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { computeLayout, project, M } from '../assets/match/render/projection.js';

const near = (a, b, eps = 1e-6) => Math.abs(a - b) < eps;

test('landscape: the halfway line projects to the centre column, symmetric left/right', () => {
  const L = computeLayout(1000, 700);
  assert.equal(L.portrait, false);
  const mid = project(L, 52.5, 34);
  assert.ok(near(mid.x, L.cx));
  const left = project(L, 0, 34), right = project(L, 105, 34);
  assert.ok(near(L.cx - left.x, right.x - L.cx));
});

test('perspective: the near touchline is wider and lower than the far one', () => {
  const L = computeLayout(1000, 700);
  const farW = project(L, 105, 0).x - project(L, 0, 0).x;
  const nearW = project(L, 105, 68).x - project(L, 0, 68).x;
  assert.ok(nearW > farW);
  assert.ok(project(L, 52.5, 68).y > project(L, 52.5, 0).y);
  assert.ok(project(L, 52.5, 68).s > project(L, 52.5, 0).s);
});

test('height lifts a point straight up the screen', () => {
  const L = computeLayout(1000, 700);
  const g = project(L, 60, 30, 0), h = project(L, 60, 30, 3);
  assert.ok(h.y < g.y);
});

test('the whole pitch (with run-off) fits inside the arena', () => {
  for (const [w, h] of [[1440, 830], [1000, 700], [390, 380], [768, 900], [500, 900]]) {
    const L = computeLayout(w, h);
    for (const [a, c] of [[-M, -M], [105 + M, -M], [-M, 68 + M], [105 + M, 68 + M]]) {
      const p = project(L, a, c);
      assert.ok(p.x >= -1 && p.x <= w + 1, `${w}×${h}: x ${p.x}`);
      assert.ok(p.y >= -1 && p.y <= L.AH + 1, `${w}×${h}: y ${p.y}`);
    }
  }
});

test('tall arenas switch to a portrait pitch', () => {
  assert.equal(computeLayout(500, 900).portrait, true);
  assert.equal(computeLayout(0, 900), null);
});
