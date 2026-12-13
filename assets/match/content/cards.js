// @ts-check
/* Everything the match shows as text: player cards, pitch tags, commentary, LED board.
   Facts come from profile.js, so a fact is edited in one place. */
import { profile as P, LICENCE } from './profile.js';
import { FORMATION } from '../sim/world.js';
import { ICON } from '../ui/icons.js';

/** Pitch tag (above the player) and topic (subtitle on the pass button) for each card. */
export const TAGS = {
  gk:  { tag: 'Intro',         topic: 'Kick-off: who I am' },
  lcb: { tag: 'Coaching',      topic: 'Coaching at Academia Soccer Campos' },
  rcb: { tag: 'Licenses',      topic: 'UNAFUT C Licence & certifications' },
  lb:  { tag: 'Development',   topic: 'Player development & student-athletes' },
  rb:  { tag: 'Education',     topic: 'Education: TEC → ULACIT' },
  cdm: { tag: 'Toolkit',       topic: 'The coaching toolkit' },
  lcm: { tag: 'Dev · Now',     topic: 'Now: Konrad Group, React & applied AI' },
  rcm: { tag: 'Dev · Career',  topic: 'Full software career: 5 clubs' },
  lw:  { tag: 'Soccer × Tech', topic: 'Soccer platforms I build end to end' },
  rw:  { tag: 'Tech Stack',    topic: 'Tech stack & side projects' },
  st:  { tag: 'The Finish',    topic: 'What I bring & languages' },
};

export const PASS_LABEL = {
  short: 'Short pass', driven: 'Driven pass', long: 'Long ball', inside: 'Inside pass',
  line: 'Down the line', through: 'Through ball', cross: 'Cross',
};

/** @type {Record<string, (n: string) => string>} */
export const COMM = {
  short:   n => `Calm on the ball. A short pass into ${n}.`,
  driven:  n => `Firm, driven pass through the lines to ${n}.`,
  long:    n => `Long ball from the keeper! ${n} brings it down beautifully.`,
  inside:  n => `Cuts it inside to ${n}. Patient build-up.`,
  line:    n => `Down the line! ${n} is away.`,
  through: n => `Through ball! ${n} is in behind!`,
  cross:   n => `Whipped cross into the box. ${n} is there!`,
};

/** @type {Record<string, { label: string, sub: string, pre: string, post: string }>} */
export const SHOT_TEXT = {
  curl:  { label: 'Curl it top corner', sub: 'Precision · bend it around the keeper', pre: 'Opens the body… shapes to curl it…', post: 'TOP CORNER! Bent around the keeper. ¡GOOOOL!' },
  drive: { label: 'Drill it low & hard', sub: 'Power · near post, no chance', pre: 'Winds up from the edge of the box…', post: 'Low and hard into the bottom corner! ¡GOOOOL!' },
  chip:  { label: 'Chip it, Panenka-style', sub: 'Nerve · wait for the dive, float it in', pre: 'Wait… is this a chip?!', post: 'A Panenka! The keeper dives, the ball floats in. ¡GOOOOL!' },
};

export const TICKER = {
  start: 'Floodlights on at Estadio Pura Vida…',
  out: 'Floodlights on at Estadio Pura Vida. Both teams are out.',
  prompt: 'The keeper has the ball. Press Kick off to start the play.',
  kickoff: 'Kick-off! The keeper has it. Build from the back.',
  striker: 'The striker has it on the edge of the box. Pick your finish.',
  replay: 'Back to the keeper. Try a different route to scout new cards.',
};

export const BOARD_TEXT = `${P.name.first} ${P.name.last} ● <em>Soccer Coach</em> ● ${LICENCE} ● <em>Academia Soccer Campos</em> ● Full-Stack Developer ● <em>San José · Costa Rica</em> ● ¡Pura vida! ● `;
export const BOARD_GOAL = '¡GOOOOL! ● <em>Sebastián Gamboa</em> ● ¡GOOOOL! ● <em>Pura vida</em> ● ';

/** @param {number} n @param {boolean} [gk] */
export const kit = (n, gk) => `<span class="kit${gk ? ' gk' : ''}">${n}</span>`;
/** @param {string} id */
const kitOf = id => kit(FORMATION[id].n, FORMATION[id].gk);
const esc = (/** @type {string} */ s) => s.replace(/&(?![a-z#0-9]+;)/gi, '&amp;');
const lis = (/** @type {string[]} */ xs) => xs.map(x => `<li>${esc(x)}</li>`).join('');
const lang = (/** @type {{ name: string, pct: number, level: string }} */ l) =>
  `<div class="lang"><b>${l.name}</b><span class="meter"><i style="width:${l.pct}%"></i></span><small>${l.level}</small></div>`;
const [konrad] = P.jobs;

/** @typedef {{ route: string[], scouted: Set<string>, total: number, minute: number }} CardCtx */

/** @type {Record<string, (ctx: CardCtx) => string>} */
export const CARDS = {
  gk: () => `
    <p class="k">${kitOf('gk')}Goalkeeper · Kick-off</p>
    <h2 class="t" tabindex="-1">${P.name.first} <em>Gamboa</em> Bolaños</h2>
    <p class="m">${P.role} — ${P.location}</p>
    <p class="p"><strong>${LICENCE}</strong> coach at <strong>Academia Soccer Campos</strong>, developing players’ technique, game understanding and character.</p>
    <p class="p">Five-plus years engineering software at IBM, Kyndryl, Granicus and Konrad Group taught me to plan structured sessions, communicate clearly, set measurable goals and track progress with data. I bring that same rigor to every training session.</p>
    <div class="facts">
      <div class="fact"><b>C Licence</b><span>UNAFUT coaching license (Licencia C)</span></div>
      <div class="fact"><b>2026</b><span>Coaching at Academia Soccer Campos</span></div>
      <div class="fact"><b>5+ yrs</b><span>Professional software engineering</span></div>
      <div class="fact"><b>EN · ES</b><span>Bilingual, French in progress</span></div>
    </div>`,

  lcb: () => `
    <p class="k">${kitOf('lcb')}Center-Back · The foundation</p>
    <h2 class="t" tabindex="-1">Coaching at <em>${P.coaching.org}</em></h2>
    <p class="m">${P.coaching.title} · ${P.coaching.when.replace('—', '–')} · ${P.coaching.where}</p>
    <p class="quote">${P.coaching.quote}</p>
    <ul class="b">${lis(P.coaching.bullets)}</ul>`,

  rcb: () => `
    <p class="k">${kitOf('rcb')}Center-Back · Credentials</p>
    <h2 class="t" tabindex="-1">Licenses &amp; <em>certifications</em></h2>
    <p class="m">Coaching license · technical certifications</p>
    <ul class="checks">
      ${P.certs.main.map(c => `<li><span class="status">${c.status}</span><span><strong>${c.title}</strong>${c.text ? `<br>${c.text}` : ''}</span></li>`).join('')}
      <li><span class="status ready">Udemy</span><span>${esc(P.certs.udemy.join(' · '))}</span></li>
    </ul>`,

  lb: () => `
    <p class="k">${kitOf('lb')}Left-Back · Player development</p>
    <h2 class="t" tabindex="-1">Developing players, <em>not just teams</em></h2>
    <p class="m">Student-athlete support</p>
    <p class="p">${P.toolkit.studentAthleteNote}</p>
    <ul class="chips hl">${lis(['Individual player development', ...P.toolkit.studentAthlete].map(esc))}</ul>`,

  rb: () => `
    <p class="k">${kitOf('rb')}Right-Back · Education</p>
    <h2 class="t" tabindex="-1">From TEC <em>to ULACIT</em></h2>
    <p class="m">Computer science &amp; engineering</p>
    <div class="jobs">${P.education.map(e => `<div class="job"><h4>${e.title}</h4><span class="when">${e.where}</span><p>${e.text}</p></div>`).join('')}</div>`,

  cdm: () => `
    <p class="k">${kitOf('cdm')}Holding Midfield · The anchor</p>
    <h2 class="t" tabindex="-1">The coaching <em>toolkit</em></h2>
    <p class="m">Core skills</p>
    <p class="sub">On the pitch</p>
    <ul class="chips hl">${lis(P.toolkit.coaching.map(esc))}</ul>
    <p class="sub">Transferable</p>
    <ul class="chips">${lis(P.toolkit.transferable.map(esc))}</ul>`,

  lcm: () => `
    <p class="k">${kitOf('lcm')}Central Midfield · Playing now</p>
    <h2 class="t" tabindex="-1">Konrad <em>Group</em></h2>
    <p class="m">${konrad.title} · ${konrad.when.replace('—', '–')} · San José</p>
    <ul class="b">${lis(konrad.bullets)}</ul>
    <ul class="chips hl">${lis(konrad.chips)}</ul>`,

  rcm: () => `
    <p class="k">${kitOf('rcm')}Playmaker · Career</p>
    <h2 class="t" tabindex="-1">Where I learned <em>the game</em></h2>
    <p class="m">${P.jobs.map(j => j.short || j.company).join(' · ')}</p>
    <div class="jobs">${P.jobs.map(j => `<div class="job"><h4>${j.title} · ${j.short || j.company}</h4><span class="when">${j.when.replace('—', '–')}</span><p>${j.summary}</p></div>`).join('')}</div>`,

  lw: () => `
    <p class="k">${kitOf('lw')}Left Wing · Creativity</p>
    <h2 class="t" tabindex="-1">Soccer <em>×</em> tech</h2>
    <p class="m">Platforms I build end to end</p>
    <div class="jobs">${P.footballProjects.map(f => `<div class="job"><h4>Creator · ${esc(f.title)}</h4><span class="when">${f.when.replace('—', '–')} · ${f.kind}</span><p>${f.text}</p></div>`).join('')}</div>`,

  rw: () => `
    <p class="k">${kitOf('rw')}Right Wing · Skills</p>
    <h2 class="t" tabindex="-1">Tech stack &amp; <em>side projects</em></h2>
    <p class="m">The data side of my coaching</p>
    <p class="sub">Professional</p>
    <ul class="chips">${lis(P.stack.professional.map(s => s.name))}</ul>
    <p class="sub">Academic / personal</p>
    <ul class="chips">${lis(P.stack.academic.map(s => s.years === 'University' ? `${s.name} (university)` : s.name))}</ul>
    <div class="minis">${P.projects.filter(p => p.featured).map(p => {
      const img = p.media.poster || `${p.media.img}.jpg`;
      return `<a class="mini" href="${p.href}" target="_blank" rel="noopener"><img src="${img}" alt="" loading="lazy"><span>${p.title}</span></a>`;
    }).join('')}</div>`,

  st: () => `
    <p class="k">${kitOf('st')}Striker · The finish</p>
    <h2 class="t" tabindex="-1">Ready to make <em>the difference</em></h2>
    <p class="m">What I bring · languages</p>
    <p class="p">${P.toolkit.closing}</p>
    <div class="langs">${P.languages.map(lang).join('')}</div>`,

  goal: ({ route, scouted, total, minute }) => {
    const routeHTML = route.map(kitOf).join('<i></i>') + '<i></i>' + ICON.ball;
    const n = scouted.size;
    const pips = Object.keys(FORMATION).map(id => `<i class="${scouted.has(id) ? 'on' : ''}"></i>`).join('');
    const L = P.links;
    return `
    <p class="k">${kitOf('st')}Goal · ${P.name.short} ${minute}’</p>
    <h2 class="t" tabindex="-1">${P.contact.title}</h2>
    <p class="p">${P.contact.text}</p>
    <div class="route" aria-label="Your passing route">${routeHTML}</div>
    <div class="socials">
      <a class="social wide primary" href="${L.cv.href}" download>${ICON.cv}${L.cv.label} <small>${L.cv.note}</small></a>
      <a class="social wide" href="${L.phone.href}">${ICON.phone}${L.phone.label}</a>
      <a class="social" href="${L.email.href}">${ICON.email}${L.email.label}</a>
      <a class="social" href="${L.linkedin.href}" target="_blank" rel="noopener">${ICON.linkedin}${L.linkedin.label}</a>
      <a class="social" href="${L.github.href}" target="_blank" rel="noopener">${ICON.github}${L.github.label}</a>
      <a class="social" href="${L.instagram.href}" target="_blank" rel="noopener">${ICON.instagram}${L.instagram.label}</a>
    </div>
    <div class="scouted"><b>${n}/${total}</b><div>${n >= total ? 'Full squad scouted. You’ve seen every card.' : 'Player cards scouted. Try a different route to discover the rest.'}<div class="pips">${pips}</div></div></div>`;
  },
};
