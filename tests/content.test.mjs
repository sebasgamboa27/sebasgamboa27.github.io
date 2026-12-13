// Content: one source (profile.js) feeds the cards and the static report; files it points at exist.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { buildIndex } from '../tools/build-report.mjs';
import { profile } from '../assets/match/content/profile.js';
import { FORMATION } from '../assets/match/sim/world.js';

const root = new URL('../', import.meta.url);
const html = readFileSync(new URL('index.html', root), 'utf8');

test('index.html report and modulepreload list are up to date with the sources', () => {
  assert.equal(buildIndex(html), html, 'run `node tools/build-report.mjs`');
});

test('every squad member has a card and a pitch tag', async () => {
  // cards.js imports browser-free modules only, so it loads in Node
  const { CARDS, TAGS } = await import('../assets/match/content/cards.js');
  for (const id of Object.keys(FORMATION)) {
    assert.equal(typeof CARDS[id], 'function', `card ${id}`);
    assert.ok(TAGS[id]?.tag && TAGS[id]?.topic, `tag ${id}`);
    assert.ok(CARDS[id]({ route: ['gk'], scouted: new Set(['gk']), total: 11, minute: 0 }).includes('class="t"'));
  }
  assert.match(CARDS.goal({ route: ['gk', 'st'], scouted: new Set(['gk']), total: 11, minute: 12 }), /Download CV/);
});

test('files the site links to exist', () => {
  assert.ok(existsSync(new URL(profile.links.cv.href, root)), 'CV PDF');
  for (const p of profile.projects) {
    if (p.media.video) {
      assert.ok(existsSync(new URL(p.media.video, root)), p.media.video);
      assert.ok(existsSync(new URL(p.media.poster, root)), p.media.poster);
    } else {
      for (const ext of ['.jpg', '.avif']) assert.ok(existsSync(new URL(p.media.img + ext, root)), p.media.img + ext);
    }
    assert.match(p.href, /^https:\/\/github\.com\/sebasgamboa27\//);
  }
});

test('every project shows its year', () => {
  for (const p of profile.projects) assert.ok(html.includes(`${p.title.replace('&', '&amp;')} <span class="yr">${p.year}</span>`), p.title);
});
