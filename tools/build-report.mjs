#!/usr/bin/env node
// Builds the generated parts of index.html:
//  - the scouting report, rendered from assets/match/content/profile.js
//    (between <!-- report:start --> and <!-- report:end -->)
//  - <link rel="modulepreload"> for every module main.js imports statically, so browsers fetch
//    them in parallel instead of discovering them one import at a time
//    (between <!-- preload:start --> and <!-- preload:end -->)
// Run after editing profile.js or adding a module:
//   node tools/build-report.mjs          (writes index.html)
//   node tools/build-report.mjs --check  (exit 1 if index.html is out of date; used by CI)
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { renderReport } from '../assets/match/content/report.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const file = join(root, 'index.html');

/** Static import graph from an entry module (dynamic import() is skipped on purpose). */
export function moduleGraph(entry) {
  const seen = new Set();
  const visit = f => {
    if (seen.has(f)) return;
    seen.add(f);
    const src = readFileSync(f, 'utf8');
    for (const m of src.matchAll(/^\s*import\s+(?:[^'"]*?\sfrom\s+)?['"](\.{1,2}\/[^'"]+)['"]/gm)) visit(join(dirname(f), m[1]));
  };
  visit(entry);
  return [...seen].map(f => relative(root, f).split('\\').join('/'));
}

/** @param {string} html @param {string} start @param {string} end @param {string} body @param {string} indent */
function fill(html, start, end, body, indent) {
  const a = html.indexOf(start), b = html.indexOf(end);
  if (a < 0 || b < a) throw new Error(`markers ${start} … ${end} not found in index.html`);
  return html.slice(0, a + start.length) + '\n' + body + indent + html.slice(b);
}

export function buildIndex(html) {
  const mods = moduleGraph(join(root, 'assets/match/main.js')).slice(1);   // main.js itself is the <script>
  const preload = mods.map(m => `  <link rel="modulepreload" href="${m}">\n`).join('');
  html = fill(html, '<!-- preload:start -->', '<!-- preload:end -->', preload, '  ');
  return fill(html, '<!-- report:start -->', '<!-- report:end -->', renderReport(), '      ');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const html = readFileSync(file, 'utf8');
  const next = buildIndex(html);
  if (process.argv.includes('--check')) {
    if (next !== html) { console.error('index.html is out of date: run `node tools/build-report.mjs`'); process.exit(1); }
    console.log('index.html is up to date');
  } else {
    writeFileSync(file, next);
    console.log(next === html ? 'index.html unchanged' : 'index.html updated');
  }
}
