// @ts-check
/* Renders the scouting report (the scrolling CV under the match) from profile.js.
   Not loaded by the page: `node tools/build-report.mjs` writes its output into index.html, so the
   report stays plain static HTML (readable without JavaScript, indexable). */
import { profile as P } from './profile.js';
import { ICON } from '../ui/icons.js';

const esc = (/** @type {string} */ s) => String(s).replace(/&(?![a-z#0-9]+;)/gi, '&amp;');
const lis = (/** @type {string[]} */ xs, cls = '') => xs.map(x => `<li${cls}>${esc(x)}</li>`).join('');
const rd = (/** @type {number} */ s) => (s ? ` style="--rd:${s}s"` : '');
const ext = 'target="_blank" rel="noopener"';

/** @param {string} no @param {string} id @param {string} title @param {string} sub */
const head = (no, id, title, sub) => `
        <header class="sec-h reveal">
          <span class="no">${no}</span>
          <h3 id="${id}">${title}</h3>
          <p>${sub}</p>
        </header>`;

/** <picture> with an AVIF source and a JPEG fallback. @param {string} base @param {string} alt @param {string} [cls] */
const pic = (base, alt, cls = '') =>
  `<picture><source srcset="${base}.avif" type="image/avif"><img${cls ? ` class="${cls}"` : ''} src="${base}.jpg" alt="${esc(alt)}" loading="lazy" decoding="async"></picture>`;

function hero() {
  const h = P.hero;
  return `
      <section class="r-hero">
        <p class="eyebrow reveal">${h.eyebrow}</p>
        <h2 class="reveal" style="--rd:.08s">${P.name.first} <span>${P.name.last}</span></h2>
        <p class="r-role reveal" style="--rd:.16s">${P.role}</p>
        <p class="r-lede reveal" style="--rd:.24s">
          ${h.lede}
        </p>
        <ul class="chips r-meta reveal" style="--rd:.3s">
          ${h.chips.map(c => `<li>${esc(c)}</li>`).join('\n          ')}
        </ul>
        <div class="r-cta reveal" style="--rd:.36s">
          <a class="btn primary" href="${P.links.cv.href}" download>${ICON.cv}${P.links.cv.label} <small>${P.links.cv.note}</small></a>
          <a class="btn" href="#contact">${ICON.email}Contact</a>
        </div>

        <div class="stats reveal">
          ${h.stats.map(s => `<div class="stat"><b>${s.b.replace(' ', '&nbsp;')}</b><span>${esc(s.t)}</span></div>`).join('\n          ')}
        </div>
      </section>`;
}

function pitch() {
  const c = P.coaching, l = P.licence;
  return `
      <!-- 01 — ON THE PITCH -->
      <section class="sec" aria-labelledby="h-pitch">${head('01', 'h-pitch', 'On the pitch', 'Soccer &amp; athletic experience')}

        <div class="grid-2">
          <article class="panel-card feature reveal">
            <span class="pc-tag">${c.when}</span>
            <h4>${c.title}</h4>
            <p class="where"><b>${c.org}</b> · ${c.where}</p>
            <p class="quote">${c.quote}</p>
            <ul class="b">
              ${lis(c.bullets).replace(/<\/li><li>/g, '</li>\n              <li>')}
            </ul>
          </article>

          <article class="panel-card reveal" style="--rd:.08s">
            <span class="pc-tag">Coaching license</span>
            <h4>${l.name}</h4>
            <p class="where"><b>${l.issuer}</b> · ${l.where}</p>
            <p class="p">${l.text}</p>
          </article>
${P.footballProjects.map((f, i) => `
          <article class="panel-card reveal"${rd(0.12 + i * 0.04)}>
            <span class="pc-tag">${f.when}</span>
            <h4>Creator — ${esc(f.title)}</h4>
            <p class="where"><b>${f.kind}</b> · ${f.where}</p>
            <p class="p">${f.text}</p>
          </article>`).join('\n')}
        </div>
      </section>`;
}

function toolkit() {
  const t = P.toolkit;
  const col = (/** @type {string} */ tag, /** @type {string[]} */ xs, /** @type {number} */ d) => `
          <article class="panel-card reveal"${rd(d)}>
            <span class="pc-tag">${tag}</span>
            <ul class="mini-list">
              ${lis(xs).replace(/<\/li><li>/g, '</li>\n              <li>')}
            </ul>
          </article>`;
  return `
      <!-- 02 — TOOLKIT -->
      <section class="sec" aria-labelledby="h-kit">${head('02', 'h-kit', 'Coaching toolkit', 'Core skills')}
        <div class="grid-3">${col('Coaching', t.coaching, 0)}${col('Student-athlete support', t.studentAthlete, 0.08)}${col('Transferable', t.transferable, 0.16)}
        </div>
      </section>`;
}

function career() {
  return `
      <!-- 03 — SOFTWARE CAREER -->
      <section class="sec" aria-labelledby="h-dev">${head('03', 'h-dev', 'Off the pitch: software career', '5+ years · agile, cross-functional teams')}

        <div class="timeline">${P.jobs.map(j => `
          <article class="tl reveal">
            <div class="when">${j.when}<span class="co">${j.company}</span><span class="loc">${j.loc}</span></div>
            <div>
              <h4>${j.title}</h4>
              <ul class="b">
                ${lis(j.bullets).replace(/<\/li><li>/g, '</li>\n                <li>')}
              </ul>
              <ul class="chips">${lis(j.chips)}</ul>
            </div>
          </article>`).join('\n')}
        </div>
      </section>`;
}

function stack() {
  const chip = (/** @type {{ name: string, years: string }} */ s) =>
    `<li>${esc(s.name)}${s.years ? `<small>${s.years}</small>` : ''}</li>`;
  return `
      <!-- 04 — TECH STACK -->
      <section class="sec" aria-labelledby="h-stack">${head('04', 'h-stack', 'Tech stack', 'The tools behind the data-driven approach')}
        <div class="stack-groups">
          <div class="reveal">
            <p class="sub">Professional · years used at work</p>
            <ul class="stack">
              ${P.stack.professional.map(chip).join('\n              ')}
            </ul>
          </div>
          <div class="reveal" style="--rd:.08s">
            <p class="sub">Academic / personal</p>
            <ul class="stack quiet">
              ${P.stack.academic.map(chip).join('\n              ')}
            </ul>
          </div>
        </div>
      </section>`;
}

function projects() {
  const featured = P.projects.filter(p => p.featured), other = P.projects.filter(p => !p.featured);
  const card = (/** @type {typeof P.projects[number]} */ p, /** @type {number} */ i) => {
    const media = p.media.video
      ? `<video muted loop playsinline preload="none" poster="${p.media.poster}" src="${p.media.video}" aria-label="${esc(p.alt)}"></video>`
      : pic(/** @type {string} */ (p.media.img), p.alt);
    return `
          <a class="proj${p.wide ? ' wide' : ''} reveal"${rd(i % 2 ? 0.08 : 0)} href="${p.href}" ${ext}>
            <span class="go">${ICON.go}</span>
            <div class="media">${media}</div>
            <div class="info">
              <h4>${esc(p.title)} <span class="yr">${p.year}</span></h4>
              <p>${esc(p.text)}</p>
              <div class="tech">${p.tech.map(t => `<span>${esc(t)}</span>`).join('')}</div>
            </div>
          </a>`;
  };
  const mini = (/** @type {typeof P.projects[number]} */ p) => `
          <a class="proj-mini reveal" href="${p.href}" ${ext}>
            <span class="thumb">${pic(/** @type {string} */ (p.media.img), p.alt)}</span>
            <span class="txt"><b>${esc(p.title)} <span class="yr">${p.year}</span></b><span>${esc(p.text)}</span><em>${p.tech.map(esc).join(' · ')}</em></span>
          </a>`;
  return `
      <!-- 05 — PROJECTS -->
      <section class="sec" aria-labelledby="h-proj">${head('05', 'h-proj', 'Side projects', 'Algorithms &amp; game AI · code on GitHub')}
        <div class="projects">${featured.map(card).join('')}
        </div>
        <p class="sub other-h reveal">Other projects</p>
        <div class="proj-minis">${other.map(mini).join('')}
        </div>
      </section>`;
}

function engine() {
  const e = P.engine;
  const flow = [
    ['Input', 'Your pass, or Autoplay'],
    ['Match', 'Commands on a fixed 60 Hz tick'],
    ['AI', 'Utility scores → state machine, 4×/s'],
    ['Steering', 'Damped springs + top speed'],
    ['Ball', 'Bézier path + height arc'],
    ['Render', 'Perspective maths → CSS transforms'],
  ];
  return `
      <!-- 06 — HOW THIS MATCH WORKS -->
      <section class="sec" id="engine" aria-labelledby="h-engine">${head('06', 'h-engine', 'How this match works', 'Built from scratch · vanilla JS')}
        <p class="r-lede engine-lede reveal">${e.lede}</p>
        <ol class="flow reveal" aria-label="How one frame flows through the engine">
          ${flow.map(([b, t]) => `<li><b>${b}</b><span>${esc(t)}</span></li>`).join('\n          ')}
        </ol>
        <div class="engine-points">
          ${e.points.map((p, i) => `<div class="ep reveal"${rd(i * 0.05)}><b>${p.b}</b><p>${esc(p.t)}</p></div>`).join('\n          ')}
        </div>
        <p class="engine-links reveal">
          <a href="?debug=1#stadium">Open the debug view ${ICON.arrow}</a>
          <a href="${P.links.source.href}" ${ext}>${P.links.source.label} ${ICON.arrow}</a>
          <a href="${P.links.aiDoc.href}" ${ext}>${P.links.aiDoc.label} ${ICON.arrow}</a>
        </p>
      </section>`;
}

function education() {
  return `
      <!-- 07 — EDUCATION / CERTS / LANGUAGES -->
      <section class="sec" aria-labelledby="h-edu">${head('07', 'h-edu', 'Education &amp; certifications', 'Licenses · certifications · languages')}
        <div class="grid-3">
          <article class="panel-card reveal">
            <span class="pc-tag">Education</span>
            <div class="jobs" style="margin-top:4px">
              ${P.education.map(e => `<div class="job"><h4>${e.title}</h4><span class="when">${e.where}</span><p>${e.text}</p></div>`).join('\n              ')}
            </div>
          </article>
          <article class="panel-card reveal" style="--rd:.08s">
            <span class="pc-tag">Licenses &amp; certifications</span>
            <ul class="checks">
              ${P.certs.main.map(c => c.text
                ? `<li><span class="status">${c.status}</span><span><strong>${esc(c.title)}</strong><br>${esc(c.text)}</span></li>`
                : `<li><span class="status">${c.status}</span><strong>${esc(c.title)}</strong></li>`).join('\n              ')}
            </ul>
            <p class="sub">Udemy certifications</p>
            <ul class="mini-list">
              ${lis(P.certs.udemy).replace(/<\/li><li>/g, '</li>\n              <li>')}
            </ul>
          </article>
          <article class="panel-card reveal" style="--rd:.16s">
            <span class="pc-tag">Languages</span>
            <div class="langs" style="margin-top:6px">
              ${P.languages.map(l => `<div class="lang"><b>${l.name}</b><span class="meter"><i style="width:${l.pct}%"></i></span><small>${l.level}</small></div>`).join('\n              ')}
            </div>
          </article>
        </div>
      </section>`;
}

function contact() {
  const L = P.links, c = P.contact;
  return `
      <!-- CONTACT -->
      <section class="contact reveal" id="contact" aria-labelledby="h-contact">
        <p class="eyebrow">${c.eyebrow}</p>
        <h3 id="h-contact">${c.title}</h3>
        <p>${c.text}</p>
        <div class="socials">
          <a class="social primary" href="${L.cv.href}" download>${ICON.cv}${L.cv.label} <small>${L.cv.note}</small></a>
          <a class="social" href="${L.phone.href}">${ICON.phone}${L.phone.label}</a>
          <a class="social" href="${L.email.href}">${ICON.email}${L.email.label}</a>
          <a class="social" href="${L.linkedin.href}" ${ext}>${ICON.linkedin}${L.linkedin.label}</a>
          <a class="social" href="${L.github.href}" ${ext}>${ICON.github}${L.github.label}</a>
          <a class="social" href="${L.instagram.href}" ${ext}>${ICON.instagram}${L.instagram.label}</a>
        </div>
      </section>

      <footer class="site-foot">
        <span>${P.footer.left}</span>
        <span>${P.footer.built} · <a href="${L.source.href}" ${ext}>source</a> · <a href="#engine">how it works</a> · ${P.footer.tail}</span>
      </footer>`;
}

/** The full report body (everything inside <div class="wrap">). */
export function renderReport() {
  return [hero(), pitch(), toolkit(), career(), stack(), projects(), engine(), education(), contact()].join('\n') + '\n';
}
