/* ==========================================================================
   Sebastián Gamboa Bolaños — Matchday portfolio engine
   Pitch is a CSS 3D plane; players/ball are 2D sprites placed with the same
   perspective math, so everything lines up and animates on transforms only.
   ========================================================================== */
(() => {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (a, b) => a + Math.random() * (b - a);
  const EASE = {
    out: t => 1 - (1 - t) * (1 - t),
    outCubic: t => 1 - Math.pow(1 - t, 3),
    lin: t => t,
    inOut: t => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2),
  };
  const RM = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const COARSE = matchMedia('(pointer: coarse)').matches;
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
  };

  const stadium = $('#stadium');
  const arena = $('#arena');
  const camera = $('#camera');
  const stage = $('#stage');
  const pitch = $('#pitch');
  const linesSvg = $('#lines');
  const trailSvg = $('#trail');
  const sprites = $('#sprites');
  const cardBody = $('#cardBody');
  const cardFoot = $('#cardFoot');
  const tickerEl = $('#ticker');
  const clockEl = $('#clock');
  const SVGNS = 'http://www.w3.org/2000/svg';
  const M = 4; // run-off margin around the pitch, metres

  /* ------------------------------------------------------------------------
     Icons
     ------------------------------------------------------------------------ */
  const ICON = {
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.6v14.8a1 1 0 0 0 1.53.85l11.8-7.4a1 1 0 0 0 0-1.7L8.53 3.75A1 1 0 0 0 7 4.6z"/></svg>',
    replay: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12a8.5 8.5 0 1 0 2.8-6.3"/><path d="M3.5 4v5h5"/></svg>',
    down: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1 1 .4 1.9.7 2.8a2 2 0 0 1-.5 2.1L8 9.9a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.8.7a2 2 0 0 1 1.7 2z"/></svg>',
    mail: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2.5"/><path d="m4 7 8 6 8-6"/></svg>',
    linkedin: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M20.45 20.45h-3.56v-5.57c0-1.33-.02-3.04-1.85-3.04-1.85 0-2.14 1.45-2.14 2.94v5.67H9.35V9h3.41v1.56h.05c.48-.9 1.64-1.85 3.37-1.85 3.6 0 4.27 2.37 4.27 5.46v6.28zM5.34 7.43a2.06 2.06 0 1 1 0-4.13 2.06 2.06 0 0 1 0 4.13zM7.12 20.45H3.56V9h3.56z"/></svg>',
    github: '<svg viewBox="0 0 16 16" fill="currentColor"><path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27.68 0 1.36.09 2 .27 1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.013 8.013 0 0 0 16 8c0-4.42-3.58-8-8-8z"/></svg>',
    instagram: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4.2"/><circle cx="17.4" cy="6.6" r=".6" fill="currentColor"/></svg>',
    ball: '<svg class="ball-ico" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10.5" fill="#fff"/><path d="M12 7.4l4 2.9-1.5 4.7h-5L8 10.3z" fill="#2a0a22"/><path d="M12 1.6v3.2M21.8 9.2l-3 1M18.3 20.3l-1.9-2.6M5.7 20.3l1.9-2.6M2.2 9.2l3 1" stroke="#2a0a22" stroke-width="1.6"/></svg>',
  };

  const LINKS = {
    phone: 'tel:+50683903321',
    email: 'mailto:gamboasebas@gmail.com',
    linkedin: 'https://www.linkedin.com/in/sebasti%C3%A1n-gamboa-bola%C3%B1os-32a310212/',
    github: 'https://github.com/sebasgamboa27',
    instagram: 'https://www.instagram.com/sebastian_gamboa27/',
  };

  /* ------------------------------------------------------------------------
     Squad, pass graph & cards
     ------------------------------------------------------------------------ */
  const SQUAD = {
    gk:  { n: 1,  pos: 'Goalkeeper',   short: 'GK', a: 5,  c: 34, gk: true, tag: 'Intro',        topic: 'Kick-off: who I am' },
    lcb: { n: 4,  pos: 'Center-Back',  short: 'CB', a: 19, c: 22, tag: 'Coaching',     topic: 'Coaching at Academia Soccer Campos' },
    rcb: { n: 5,  pos: 'Center-Back',  short: 'CB', a: 19, c: 46, tag: 'Licenses',     topic: 'Licencia C UNAFUT & certifications' },
    lb:  { n: 3,  pos: 'Left-Back',    short: 'LB', a: 31, c: 8,  tag: 'Development',  topic: 'Player development & student-athletes' },
    rb:  { n: 2,  pos: 'Right-Back',   short: 'RB', a: 31, c: 60, tag: 'Education',    topic: 'Education: TEC → ULACIT' },
    cdm: { n: 6,  pos: 'Holding Mid',  short: 'DM', a: 37, c: 34, tag: 'Toolkit',      topic: 'The coaching toolkit' },
    lcm: { n: 8,  pos: 'Central Mid',  short: 'CM', a: 53, c: 21, tag: 'Dev · Now',    topic: 'Now: Konrad Group, React & Azure AI' },
    rcm: { n: 10, pos: 'Playmaker',    short: 'AM', a: 53, c: 47, tag: 'Dev · Career', topic: 'Full software career: 5 clubs' },
    lw:  { n: 11, pos: 'Left Wing',    short: 'LW', a: 72, c: 9,  tag: 'Soccer × Tech', topic: 'Soccer platforms I build end to end' },
    rw:  { n: 7,  pos: 'Right Wing',   short: 'RW', a: 72, c: 59, tag: 'Tech Stack',   topic: 'Tech stack & side projects' },
    st:  { n: 9,  pos: 'Striker',      short: 'ST', a: 80, c: 34, tag: 'The Finish',   topic: 'What I bring & languages' },
  };
  const TOTAL = Object.keys(SQUAD).length;

  const OPPS = [
    { id: 'ogk', n: 1, a: 101.5, c: 34, gk: true },
    { id: 'o2', n: 2, a: 89, c: 55 }, { id: 'o5', n: 5, a: 89, c: 41 }, { id: 'o4', n: 4, a: 89, c: 27 }, { id: 'o3', n: 3, a: 89, c: 13 },
    { id: 'o7', n: 7, a: 76, c: 53 }, { id: 'o8', n: 8, a: 76, c: 40 }, { id: 'o6', n: 6, a: 76, c: 28 }, { id: 'o11', n: 11, a: 76, c: 15 },
    { id: 'o9', n: 9, a: 61, c: 41 }, { id: 'o10', n: 10, a: 61, c: 27 },
  ];

  const EDGES = {
    gk:  [['lcb', 'short'], ['rcb', 'short'], ['cdm', 'long']],
    lcb: [['lb', 'short'], ['cdm', 'driven']],
    rcb: [['rb', 'short'], ['cdm', 'driven']],
    lb:  [['lcm', 'inside'], ['lw', 'line']],
    rb:  [['rcm', 'inside'], ['rw', 'line']],
    cdm: [['lcm', 'short'], ['rcm', 'short']],
    lcm: [['lw', 'through'], ['st', 'through']],
    rcm: [['rw', 'through'], ['st', 'through']],
    lw:  [['st', 'cross']],
    rw:  [['st', 'cross']],
    st:  [],
  };

  const PASS = {
    short:   { label: 'Short pass',     h: 0.2, speed: 23, curve: 1.2 },
    driven:  { label: 'Driven pass',    h: 0.9, speed: 30, curve: 1.6 },
    long:    { label: 'Long ball',      h: 9,   speed: 24, curve: 2.5 },
    inside:  { label: 'Inside pass',    h: 0.3, speed: 24, curve: -2 },
    line:    { label: 'Down the line',  h: 1.4, speed: 27, curve: 2 },
    through: { label: 'Through ball',   h: 0.3, speed: 29, curve: 2.4 },
    cross:   { label: 'Cross',          h: 6.5, speed: 25, curve: 3.5 },
  };

  const SHOTS = [
    { id: 'curl',  label: 'Curl it top corner',   sub: 'Precision · bend it around the keeper', c: 29.4, h: 3.1,  peak: 1.4, dur: 1.05, curve: -6, ease: 'out', keeperC: 37.6, pre: 'Opens the body… shapes to curl it…', post: 'TOP CORNER! Bent around the keeper. ¡GOOOOL!' },
    { id: 'drive', label: 'Drill it low & hard',  sub: 'Power · near post, no chance',          c: 38.8, h: 0.35, peak: 0.2, dur: 0.6,  curve: 0.8, ease: 'out', keeperC: 30.2, pre: 'Winds up from the edge of the box…',   post: 'Low and hard into the bottom corner! ¡GOOOOL!' },
    { id: 'chip',  label: 'Chip it, Panenka-style', sub: 'Nerve · wait for the dive, float it in', c: 34.3, h: 2.2, peak: 6.2, dur: 1.45, curve: 0, ease: 'lin', keeperC: 29.6, pre: 'Wait… is this a chip?!',                post: 'A Panenka! The keeper dives, the ball floats in. ¡GOOOOL!' },
  ];

  const COMM = {
    short:   n => `Calm on the ball. A short pass into ${n}.`,
    driven:  n => `Firm, driven pass through the lines to ${n}.`,
    long:    n => `Long ball from the keeper! ${n} brings it down beautifully.`,
    inside:  n => `Cuts it inside to ${n}. Patient build-up.`,
    line:    n => `Down the line! ${n} is away.`,
    through: n => `Through ball! ${n} is in behind!`,
    cross:   n => `Whipped cross into the box. ${n} is there!`,
  };

  const kit = (n, gk) => `<span class="kit${gk ? ' gk' : ''}">${n}</span>`;
  const lang = (name, pct, lvl) => `<div class="lang"><b>${name}</b><span class="meter"><i style="width:${pct}%"></i></span><small>${lvl}</small></div>`;

  const CARDS = {
    gk: () => `
      <p class="k">${kit(1, true)}Goalkeeper · Kick-off</p>
      <h2 class="t">Sebastián <em>Gamboa</em> Bolaños</h2>
      <p class="m">Soccer Coach · Athletic Specialist · Full-Stack Developer — San José, Costa Rica</p>
      <p class="p">UNAFUT <strong>Licencia C</strong> coach at <strong>Academia Soccer Campos</strong>, developing players’ technique, game understanding and character.</p>
      <p class="p">Five-plus years engineering software at IBM, Kyndryl and Konrad Group taught me to plan structured sessions, communicate clearly, set measurable goals and track progress with data. I bring that same rigor to every training session.</p>
      <div class="facts">
        <div class="fact"><b>Lic. C</b><span>UNAFUT coaching license</span></div>
        <div class="fact"><b>2026</b><span>Coaching at Academia Soccer Campos</span></div>
        <div class="fact"><b>5+ yrs</b><span>Professional software engineering</span></div>
        <div class="fact"><b>EN · ES</b><span>Bilingual, French in progress</span></div>
      </div>`,

    lcb: () => `
      <p class="k">${kit(4)}Center-Back · The foundation</p>
      <h2 class="t">Coaching at <em>Academia Soccer Campos</em></h2>
      <p class="m">Soccer Coach · 2026 – Present · Costa Rica</p>
      <p class="quote">Coaching under Andrey Campos, former Costa Rican First Division player.</p>
      <ul class="b">
        <li>Organize, prepare and run team and individual practice, training and competition sessions.</li>
        <li>Design age-appropriate drills, technical exercises and conditioning routines for ball control, passing and game understanding.</li>
        <li>Monitor each player’s progress and give individual feedback, as athletes and as students.</li>
        <li>Promote discipline, sportsmanship and a safe, positive environment; keep parents updated on progress and schedules.</li>
      </ul>`,

    rcb: () => `
      <p class="k">${kit(5)}Center-Back · Credentials</p>
      <h2 class="t">Licenses &amp; <em>certifications</em></h2>
      <p class="m">Coaching license · technical certifications</p>
      <ul class="checks">
        <li><span class="status">Licensed</span><span><strong>Licencia C — UNAFUT</strong><br>Soccer coaching license.</span></li>
        <li><span class="status">Certified</span><span><strong>Microsoft Certified: Azure AI Apps and Agents Developer Associate (AI-103)</strong></span></li>
        <li><span class="status ready">Udemy</span><span>Complete Python Developer · Python REST APIs with Flask, Docker &amp; AWS · Unit Testing &amp; TDD in Python · Kubernetes Mastery · Microservices Architecture</span></li>
      </ul>`,

    lb: () => `
      <p class="k">${kit(3)}Left-Back · Player development</p>
      <h2 class="t">Developing players, <em>not just teams</em></h2>
      <p class="m">Student-athlete support</p>
      <p class="p">I study, work full-time and coach, so I understand the balance between academics and athletics that student-athletes manage every week.</p>
      <ul class="chips hl">
        <li>Individual player development</li><li>Academic progress monitoring</li><li>Mentoring &amp; motivation</li>
        <li>Sportsmanship &amp; team culture</li><li>Safe practice environment</li><li>Communication with families &amp; staff</li>
      </ul>`,

    rb: () => `
      <p class="k">${kit(2)}Right-Back · Education</p>
      <h2 class="t">From TEC <em>to ULACIT</em></h2>
      <p class="m">Computer science &amp; engineering</p>
      <div class="jobs">
        <div class="job"><h4>Computer Science · TEC</h4><span class="when">Instituto Tecnológico de Costa Rica</span><p>Where my engineering foundations were built.</p></div>
        <div class="job"><h4>Bachelor’s in Computer Engineering · ULACIT</h4><span class="when">San José · In progress</span><p>Studying alongside full-time work and coaching.</p></div>
      </div>`,

    cdm: () => `
      <p class="k">${kit(6)}Holding Midfield · The anchor</p>
      <h2 class="t">The coaching <em>toolkit</em></h2>
      <p class="m">Core skills</p>
      <p class="sub">On the pitch</p>
      <ul class="chips hl">
        <li>Practice &amp; training planning</li><li>Individual player development</li><li>Game strategy &amp; tactics</li>
        <li>Competition preparation</li><li>Conditioning programs</li><li>Performance monitoring</li>
      </ul>
      <p class="sub">Transferable</p>
      <ul class="chips">
        <li>Leadership &amp; teamwork</li><li>Organization &amp; scheduling</li><li>Data-driven performance tracking</li>
        <li>Bilingual communication</li><li>Video-analysis tools</li>
      </ul>`,

    lcm: () => `
      <p class="k">${kit(8)}Central Midfield · Playing now</p>
      <h2 class="t">Konrad <em>Group</em></h2>
      <p class="m">Full-Stack Developer II · Mar 2026 – Present · San José</p>
      <ul class="b">
        <li>Full-stack development of client web solutions with React, Angular and Python.</li>
        <li>AI development: completed Microsoft’s Azure AI training and passed the AI-103 exam, earning <strong>Azure AI Apps and Agents Developer Associate</strong>.</li>
        <li>Agile delivery in short cycles with constant feedback, the same rhythm as a weekly training plan.</li>
      </ul>
      <ul class="chips hl"><li>React</li><li>Angular</li><li>Python</li><li>Azure AI</li></ul>`,

    rcm: () => `
      <p class="k">${kit(10)}Playmaker · Career</p>
      <h2 class="t">Where I learned <em>the game</em></h2>
      <p class="m">Konrad Group · Granicus · Kyndryl · IBM · Presidencia</p>
      <div class="jobs">
        <div class="job"><h4>Full-Stack Developer II · Konrad Group</h4><span class="when">Mar 2026 – Present</span><p>Client web solutions with React, Angular and Python; Azure AI (AI-103 certified).</p></div>
        <div class="job"><h4>Web Developer · Granicus</h4><span class="when">May 2025 – Feb 2026</span><p>Client websites in HTML, JavaScript and advanced CSS; Figma designs to production; Docker; Scrum.</p></div>
        <div class="job"><h4>Software Engineer · Kyndryl</h4><span class="when">Sep 2022 – May 2025</span><p>Automated complex workflows with Python, Go and MongoDB; Docker + Kubernetes; administered a HashiCorp Vault cluster under strict compliance.</p></div>
        <div class="job"><h4>Software Developer · IBM</h4><span class="when">Jun 2021 – Sep 2022</span><p>Angular frontends, Python services with MongoDB and SQL, Docker deployments; explained solutions clearly to non-technical clients.</p></div>
        <div class="job"><h4>Web Developer · Presidencia</h4><span class="when">Nov 2020 – Jun 2021</span><p>Angular + SQL Server app for personnel and inventory data, Azure AD sign-in, Python cron automation.</p></div>
      </div>`,

    lw: () => `
      <p class="k">${kit(11)}Left Wing · Creativity</p>
      <h2 class="t">Soccer <em>×</em> tech</h2>
      <p class="m">Platforms I build end to end</p>
      <div class="jobs">
        <div class="job"><h4>Creator · Mundo Soccer &amp; 2 Toques</h4><span class="when">2026 – Present · Independent project</span><p>A soccer news and community website and a field-booking platform for local players and teams. I own both end to end: product design, full-stack development and architecture decisions.</p></div>
        <div class="job"><h4>Creator · World Cup 2026 Predictor</h4><span class="when">2026 · Personal project</span><p>A score-prediction web app combining knowledge of teams, form and tactics with match analysis for fans.</p></div>
      </div>`,

    rw: () => `
      <p class="k">${kit(7)}Right Wing · Skills</p>
      <h2 class="t">Tech stack &amp; <em>side projects</em></h2>
      <p class="m">The data side of my coaching</p>
      <ul class="chips">
        <li>Python</li><li>JavaScript / TypeScript</li><li>React</li><li>Angular</li><li>Node.js</li><li>Go</li>
        <li>Java</li><li>C / C++</li><li>SQL</li><li>MongoDB</li><li>Docker</li><li>Kubernetes</li><li>Azure AI</li>
      </ul>
      <div class="minis">
        <a class="mini" href="https://github.com/sebasgamboa27/PathFinding-Visualizer-Angular" target="_blank" rel="noopener"><img src="images/pathfinder.jpg" alt=""><span>PathFinding Visualizer</span></a>
        <a class="mini" href="https://github.com/sebasgamboa27/Tic-Tac-Toe-Angular" target="_blank" rel="noopener"><img src="images/tictac.jpg" alt=""><span>Tic Tac Toe AI</span></a>
        <a class="mini" href="https://github.com/sebasgamboa27/Beat-Maker-Angular" target="_blank" rel="noopener"><img src="images/beat.jpg" alt=""><span>Online Piano</span></a>
        <a class="mini" href="https://github.com/sebasgamboa27/Genetic_Algorithm_PathFinding" target="_blank" rel="noopener"><img src="images/maze.jpg" alt=""><span>Genetic Maze Solver</span></a>
      </div>`,

    st: () => `
      <p class="k">${kit(9)}Striker · The finish</p>
      <h2 class="t">Ready to make <em>the difference</em></h2>
      <p class="m">What I bring · languages</p>
      <p class="p">A licensed coach with an engineer’s discipline: structured sessions, clear communication, measurable goals and data-driven player development.</p>
      <div class="langs">${lang('Spanish', 100, 'Native')}${lang('English', 92, 'Fluent')}${lang('French', 25, 'Beginner')}</div>`,

    goal: () => {
      const routeHTML = route.map(id => kit(SQUAD[id].n, SQUAD[id].gk)).join('<i></i>') + '<i></i>' + ICON.ball;
      const n = scouted.size;
      const pips = Object.keys(SQUAD).map(id => `<i class="${scouted.has(id) ? 'on' : ''}"></i>`).join('');
      return `
      <p class="k">${kit(9)}Goal · Sebas ${gameMinute()}’</p>
      <h2 class="t">Let’s talk <em>football.</em></h2>
      <p class="p">Looking for a coach who plans sessions like an engineer and supports players like a mentor? I’d love to hear about your program.</p>
      <div class="route" aria-label="Your passing route">${routeHTML}</div>
      <div class="socials">
        <a class="social wide" href="${LINKS.phone}">${ICON.phone}+506 8390-3321</a>
        <a class="social" href="${LINKS.email}">${ICON.mail}Email</a>
        <a class="social" href="${LINKS.linkedin}" target="_blank" rel="noopener">${ICON.linkedin}LinkedIn</a>
        <a class="social" href="${LINKS.github}" target="_blank" rel="noopener">${ICON.github}GitHub</a>
        <a class="social" href="${LINKS.instagram}" target="_blank" rel="noopener">${ICON.instagram}Instagram</a>
      </div>
      <div class="scouted"><b>${n}/${TOTAL}</b><div>${n >= TOTAL ? 'Full squad scouted. You’ve seen every card.' : 'Player cards scouted. Try a different route to discover the rest.'}<div class="pips">${pips}</div></div></div>`;
    },
  };

  /* ------------------------------------------------------------------------
     Sound — everything synthesized with Web Audio, no files
     ------------------------------------------------------------------------ */
  const Sound = (() => {
    let ctx = null, master = null, noiseBuf = null, clapBufs = [], applauseBuf = null, ambGain = null, clapBus = null;
    let muted = store.get('sgb-muted', false);

    function pink(sec) {
      const len = Math.floor(ctx.sampleRate * sec);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
        for (let i = 0; i < len; i++) {
          const w = Math.random() * 2 - 1;
          b0 = 0.99886 * b0 + w * 0.0555179; b1 = 0.99332 * b1 + w * 0.0750759;
          b2 = 0.969 * b2 + w * 0.153852;    b3 = 0.8665 * b3 + w * 0.3104856;
          b4 = 0.55 * b4 + w * 0.5329522;    b5 = -0.7616 * b5 - w * 0.016898;
          d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
          b6 = w * 0.115926;
        }
      }
      return buf;
    }

    // one "clap" = a couple dozen people clapping at slightly different moments
    function clapBuffer(people) {
      const sr = ctx.sampleRate, len = Math.floor(sr * 0.16);
      const buf = ctx.createBuffer(1, len, sr), d = buf.getChannelData(0);
      for (let p = 0; p < people; p++) {
        const start = Math.floor(rand(0, 0.05) * sr), amp = rand(0.25, 0.6), tau = rand(0.004, 0.009) * sr;
        for (let i = 0; i < 0.04 * sr && start + i < len; i++) d[start + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / tau);
      }
      return buf;
    }

    function applause(sec, rate) {
      const sr = ctx.sampleRate, len = Math.floor(sr * sec);
      const buf = ctx.createBuffer(2, len, sr);
      for (let ch = 0; ch < 2; ch++) {
        const d = buf.getChannelData(ch);
        const n = Math.floor(sec * rate);
        for (let k = 0; k < n; k++) {
          const start = Math.floor(Math.random() * len), amp = rand(0.1, 0.35), tau = rand(0.003, 0.008) * sr;
          for (let i = 0; i < 0.03 * sr && start + i < len; i++) d[start + i] += (Math.random() * 2 - 1) * amp * Math.exp(-i / tau);
        }
      }
      return buf;
    }

    function unlock() {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return false;
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = muted ? 0 : 0.72;
        const comp = ctx.createDynamicsCompressor();
        comp.threshold.value = -16; comp.knee.value = 8; comp.ratio.value = 8;
        comp.attack.value = 0.004; comp.release.value = 0.25;
        // gentle tanh soft-clip as a final safety net
        const clip = ctx.createWaveShaper(), curve = new Float32Array(1024);
        for (let i = 0; i < 1024; i++) { const x = (i / 1023) * 2 - 1; curve[i] = Math.tanh(x); }
        clip.curve = curve;
        master.connect(comp); comp.connect(clip); clip.connect(ctx.destination);
        noiseBuf = pink(4);
        clapBufs = [clapBuffer(26), clapBuffer(30), clapBuffer(22)];
        applauseBuf = applause(3, 260);
        clapBus = ctx.createBiquadFilter();
        clapBus.type = 'bandpass'; clapBus.frequency.value = 1500; clapBus.Q.value = 0.8;
        const cg = ctx.createGain(); cg.gain.value = 0.55;
        clapBus.connect(cg); cg.connect(master);
        ambience();
      }
      if (ctx.state === 'suspended') ctx.resume();
      return true;
    }

    const live = () => ctx && !muted && ctx.state !== 'closed';

    function noiseSrc(t) {
      const s = ctx.createBufferSource();
      s.buffer = noiseBuf; s.loop = true;
      return s;
    }

    function biquad(type, f, q) {
      const b = ctx.createBiquadFilter();
      b.type = type; b.frequency.value = f; if (q) b.Q.value = q;
      return b;
    }

    function ambience() {
      const src = noiseSrc();
      const bp = biquad('bandpass', 520, 0.5);
      const lp = biquad('lowpass', 2000);
      ambGain = ctx.createGain();
      ambGain.gain.value = 0;
      ambGain.gain.setTargetAtTime(0.36, ctx.currentTime, 1.5);
      const lfo = ctx.createOscillator(), lg = ctx.createGain();
      lfo.frequency.value = 0.11; lg.gain.value = 0.1;
      lfo.connect(lg); lg.connect(ambGain.gain); lfo.start();
      src.connect(bp); bp.connect(lp); lp.connect(ambGain); ambGain.connect(master);
      src.start(0, Math.random() * 3);
      // the odd murmur of a crowd that is paying attention
      setInterval(() => {
        if (live() && ctx.state === 'running' && Math.random() < 0.45) crowd({ dur: rand(2, 3.4), peak: 0.16, voices: 8, vowel: 'oh', rise: 0.03, attack: 0.9, noise: 0.6 });
      }, 4300);
    }

    function crowd({ dur = 1.8, peak = 0.5, voices = 12, vowel = 'oh', rise = 0.08, attack = 0.35, noise = 1, delay = 0, bright = 1 }) {
      if (!live()) return;
      const t0 = ctx.currentTime + delay + 0.01, t1 = t0 + dur;
      const out = ctx.createGain();
      out.gain.setValueAtTime(0.0001, t0);
      out.gain.linearRampToValueAtTime(peak, t0 + attack);
      out.gain.linearRampToValueAtTime(peak * 0.62, t0 + Math.max(attack + 0.05, dur * 0.55));
      out.gain.exponentialRampToValueAtTime(0.0001, t1);
      const lp = biquad('lowpass', 2700 * bright);
      lp.connect(out); out.connect(master);

      const F = vowel === 'ah'
        ? [[760, 1.3, 1], [1180, 2, 0.55], [2500, 3, 0.18]]
        : [[470, 1.3, 1], [840, 2, 0.5], [2450, 3, 0.12]];
      const formIn = ctx.createGain();
      F.forEach(([f, q, g]) => {
        const bp = biquad('bandpass', f, q), gg = ctx.createGain();
        gg.gain.value = g;
        formIn.connect(bp); bp.connect(gg); gg.connect(lp);
      });

      const vg = 1.5 / Math.sqrt(voices);
      for (let i = 0; i < voices; i++) {
        const o = ctx.createOscillator();
        o.type = 'sawtooth';
        const base = Math.random() < 0.55 ? rand(105, 175) : rand(190, 330);
        o.frequency.setValueAtTime(base, t0);
        o.frequency.linearRampToValueAtTime(base * (1 + rise * rand(0.6, 1.4)), t0 + dur * 0.7);
        const vib = ctx.createOscillator(), vgn = ctx.createGain();
        vib.frequency.value = rand(4, 7.5); vgn.gain.value = base * rand(0.012, 0.03);
        vib.connect(vgn); vgn.connect(o.frequency);
        const g = ctx.createGain(), on = t0 + rand(0, attack * 0.8);
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(vg * rand(0.6, 1), on + 0.12);
        o.connect(g); g.connect(formIn);
        o.start(t0); o.stop(t1 + 0.05); vib.start(t0); vib.stop(t1 + 0.05);
      }

      const n = noiseSrc(), nb = biquad('bandpass', 950, 0.7), ng = ctx.createGain();
      ng.gain.value = 0.9 * noise;
      n.connect(nb); nb.connect(ng); ng.connect(lp);
      n.start(t0, Math.random() * 3); n.stop(t1 + 0.05);
    }

    function applaud(peak = 0.4, dur = 2.2, delay = 0) {
      if (!live()) return;
      const t0 = ctx.currentTime + delay, s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = applauseBuf;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.linearRampToValueAtTime(peak, t0 + 0.15);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      s.connect(g); g.connect(clapBus);
      s.start(t0, Math.random() * 0.5); s.stop(t0 + dur + 0.05);
    }

    function claps(start = 0) {
      if (!live()) return;
      const beats = [0, 0.36, 0.72, 1.44, 1.8, 2.16, 2.88, 3.24, 3.6, 4.32, 4.68, 5.04];
      const t0 = ctx.currentTime + start;
      beats.forEach((b, i) => {
        const s = ctx.createBufferSource(), g = ctx.createGain();
        s.buffer = clapBufs[i % clapBufs.length];
        g.gain.value = 0.9 * (1 - i / beats.length * 0.5);
        s.connect(g); g.connect(clapBus);
        s.start(t0 + b);
      });
    }

    function kick(power = 1) {
      if (!live()) return;
      const t = ctx.currentTime;
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(130 + power * 40, t);
      o.frequency.exponentialRampToValueAtTime(48, t + 0.13);
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.75 * power, t + 0.006);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      o.connect(g); g.connect(master);
      o.start(t); o.stop(t + 0.25);
      const n = noiseSrc(), hp = biquad('highpass', 1300), ng = ctx.createGain();
      ng.gain.setValueAtTime(0.4 * power, t);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      n.connect(hp); hp.connect(ng); ng.connect(master);
      n.start(t, Math.random() * 3); n.stop(t + 0.08);
    }

    function touch() { kick(0.38); }

    function whistle(pattern = [[0, 0.16], [0.24, 0.6]]) {
      if (!live()) return;
      pattern.forEach(([st, len]) => {
        const t = ctx.currentTime + st + 0.02;
        const o = ctx.createOscillator(), fm = ctx.createOscillator(), fmg = ctx.createGain(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = rand(2680, 2780);
        fm.type = 'sine'; fm.frequency.value = rand(28, 34); fmg.gain.value = 140;
        fm.connect(fmg); fmg.connect(o.frequency);
        g.gain.setValueAtTime(0.0001, t);
        g.gain.exponentialRampToValueAtTime(0.16, t + 0.02);
        g.gain.setValueAtTime(0.16, t + len - 0.05);
        g.gain.exponentialRampToValueAtTime(0.0001, t + len);
        o.connect(g); g.connect(master);
        o.start(t); fm.start(t); o.stop(t + len + 0.05); fm.stop(t + len + 0.05);
        const n = noiseSrc(), bp = biquad('bandpass', 2750, 3), ng = ctx.createGain();
        ng.gain.setValueAtTime(0.0001, t);
        ng.gain.exponentialRampToValueAtTime(0.12, t + 0.02);
        ng.gain.setValueAtTime(0.12, t + len - 0.05);
        ng.gain.exponentialRampToValueAtTime(0.0001, t + len);
        n.connect(bp); bp.connect(ng); ng.connect(master);
        n.start(t, Math.random() * 3); n.stop(t + len + 0.05);
      });
    }

    function net() {
      if (!live()) return;
      const t = ctx.currentTime;
      const n = noiseSrc(), lp = biquad('lowpass', 1400), g = ctx.createGain();
      g.gain.setValueAtTime(0.6, t);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.45);
      n.connect(lp); lp.connect(g); g.connect(master);
      n.start(t, Math.random() * 3); n.stop(t + 0.5);
      const o = ctx.createOscillator(), og = ctx.createGain();
      o.frequency.setValueAtTime(90, t); o.frequency.exponentialRampToValueAtTime(45, t + 0.25);
      og.gain.setValueAtTime(0.5, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(og); og.connect(master); o.start(t); o.stop(t + 0.32);
    }

    // crowd reaction to a completed pass — louder the closer to goal
    function cheer(p) {
      crowd({ dur: 1.5 + p * 0.9, peak: 0.32 + p * 0.5, voices: 10 + Math.round(p * 8), vowel: 'oh', rise: 0.05 + p * 0.12, attack: 0.28 });
      applaud(0.18 + p * 0.3, 1.6 + p);
    }

    function anticipation() {
      crowd({ dur: 1.8, peak: 0.75, voices: 16, vowel: 'oh', rise: 0.32, attack: 1.2, noise: 1.1 });
    }

    function goal() {
      net();
      crowd({ dur: 6.5, peak: 1.25, voices: 26, vowel: 'ah', rise: 0.22, attack: 0.22, noise: 1.4, bright: 1.25 });
      crowd({ dur: 4.5, peak: 0.85, voices: 16, vowel: 'oh', rise: 0.1, attack: 0.6, delay: 2.4 });
      applaud(0.85, 6.5, 0.2);
      claps(2.7);
    }

    function setMuted(m) {
      muted = m;
      store.set('sgb-muted', m);
      if (ctx) master.gain.setTargetAtTime(m ? 0 : 0.72, ctx.currentTime, 0.08);
    }

    function duck(v) { if (ctx && ambGain) ambGain.gain.setTargetAtTime(0.36 * v, ctx.currentTime, 0.5); }
    function pause() { if (ctx && ctx.state === 'running') ctx.suspend(); }
    function resume() { if (ctx && ctx.state === 'suspended') ctx.resume(); }

    return { unlock, kick, touch, whistle, cheer, anticipation, goal, setMuted, duck, pause, resume, crowd, get muted() { return muted; } };
  })();

  /* ------------------------------------------------------------------------
     Layout & projection
     ------------------------------------------------------------------------ */
  let L = null;

  function project(a, c, h = 0) {
    let lx, ly;
    if (L.portrait) { lx = c - 34; ly = 52.5 - a; } else { lx = a - 52.5; ly = c - 34; }
    const x = lx * L.u, y = ly * L.u, z = h * L.u;
    const yr = y * L.cos - z * L.sin;
    const zr = y * L.sin + z * L.cos;
    const s = L.P / (L.P - zr);
    return { x: L.cx + x * s, y: L.cy + (L.dy * L.u + yr) * s, s };
  }

  function layout() {
    const SW = arena.clientWidth, SH = arena.clientHeight;
    if (!SW || !SH) return false;
    const reserve = SW < 620 ? 46 : 70; // ticker
    const AH = SH - reserve;
    const portrait = SW / AH < 1.02;
    const narrow = SW < 700;
    const th = (portrait || narrow ? 34 : 42) * Math.PI / 180;
    const sin = Math.sin(th), cos = Math.cos(th);
    const ew = (portrait ? 68 : 105) + 2 * M, eh = (portrait ? 105 : 68) + 2 * M;
    const Pm = (portrait ? 2.0 : 1.55) * ew;
    const hy = eh / 2;
    const sF = Pm / (Pm + hy * sin), sN = Pm / (Pm - hy * sin);
    const head = portrait ? 10 : 8;
    const dy = (hy * cos * (sF - sN) + head * sF) / (sF + sN);
    const top = (dy - hy * cos) * sF - head * sF, bottom = (dy + hy * cos) * sN;
    const hM = bottom - top, wM = ew * sN;
    const u = Math.min(SW * 0.97 / wM, AH * 0.94 / hM);

    const changed = !L || L.portrait !== portrait;
    L = {
      SW, SH, AH, portrait, narrow, th, sin, cos, u, dy, ew, eh,
      P: Pm * u, cx: SW / 2, cy: AH / 2,
      fu: u * (portrait ? 1.8 : narrow ? 2.1 : 1.6),
      flat: cos, head,
    };

    stage.style.perspective = `${L.P.toFixed(1)}px`;
    stage.style.perspectiveOrigin = `${L.cx}px ${L.cy}px`;
    const W = ew * u, H = eh * u;
    pitch.style.width = `${W}px`;
    pitch.style.height = `${H}px`;
    pitch.style.left = `${L.cx - W / 2}px`;
    pitch.style.top = `${L.cy + dy * u - H / 2}px`;
    pitch.style.transform = `rotateX(${th}rad)`;
    const sw = 7.5 * u, off = M * u;
    const lightA = portrait ? '50% 0%' : '22% 0%', lightB = portrait ? '50% 100%' : '78% 0%';
    pitch.style.backgroundImage = [
      `radial-gradient(60% 55% at ${lightA}, rgba(255,228,246,.11), transparent 70%)`,
      `radial-gradient(60% 55% at ${lightB}, rgba(255,228,246,.08), transparent 70%)`,
      `radial-gradient(90% 80% at 50% 50%, transparent 55%, rgba(8,2,10,.4))`,
      `repeating-linear-gradient(${portrait ? '0deg' : '90deg'}, rgba(255,235,248,.035) 0 ${sw}px, rgba(0,0,0,.05) ${sw}px ${2 * sw}px)`,
      `linear-gradient(180deg, #3a1442, #250c2b)`,
    ].join(',');
    pitch.style.backgroundPosition = `0 0, 0 0, 0 0, ${portrait ? `0 ${off}px` : `${off}px 0`}, 0 0`;

    sprites.style.setProperty('--fu', `${L.fu.toFixed(2)}px`);
    sprites.style.setProperty('--flat', L.flat.toFixed(3));

    if (changed) { drawLines(); rebuildTrailGroup(); }

    // projected pitch bounds for camera clamping
    const cs = [[-M, -M], [105 + M, -M], [-M, 68 + M], [105 + M, 68 + M]].map(([a, c]) => project(a, c, 0));
    L.bounds = {
      l: Math.min(...cs.map(p => p.x)), r: Math.max(...cs.map(p => p.x)),
      t: Math.min(...cs.map(p => p.y)) - head * u * 0.8, b: Math.max(...cs.map(p => p.y)),
    };

    placeBoard();
    goals.forEach(drawGoal);
    placeAims();
    return true;
  }

  function svgEl(tag, attrs, parent) {
    const el = document.createElementNS(SVGNS, tag);
    for (const k in attrs) el.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(el);
    return el;
  }

  function orient() {
    return L.portrait ? `translate(${M},${105 + M}) rotate(-90)` : `translate(${M},${M})`;
  }

  function drawLines() {
    linesSvg.setAttribute('viewBox', `0 0 ${L.ew} ${L.eh}`);
    linesSvg.setAttribute('preserveAspectRatio', 'none');
    linesSvg.innerHTML = `<g transform="${orient()}">
      <rect x="0" y="0" width="105" height="68"/>
      <line x1="52.5" y1="0" x2="52.5" y2="68"/>
      <circle cx="52.5" cy="34" r="9.15"/>
      <circle class="dot" cx="52.5" cy="34" r=".4"/>
      <rect x="0" y="13.84" width="16.5" height="40.32"/>
      <rect x="88.5" y="13.84" width="16.5" height="40.32"/>
      <rect x="0" y="24.84" width="5.5" height="18.32"/>
      <rect x="99.5" y="24.84" width="5.5" height="18.32"/>
      <circle class="dot" cx="11" cy="34" r=".35"/>
      <circle class="dot" cx="94" cy="34" r=".35"/>
      <path d="M16.5 26.68A9.15 9.15 0 0 1 16.5 41.32"/>
      <path d="M88.5 26.68A9.15 9.15 0 0 0 88.5 41.32"/>
      <path d="M1 0A1 1 0 0 1 0 1"/><path d="M104 0A1 1 0 0 0 105 1"/>
      <path d="M0 67A1 1 0 0 1 1 68"/><path d="M105 67A1 1 0 0 0 104 68"/>
    </g>`;
  }

  /* ------------------------------------------------------------------------
     Trail (passing map drawn on the grass)
     ------------------------------------------------------------------------ */
  let trailG = null, previewPath = null, liveTrail = null;

  function rebuildTrailGroup() {
    trailSvg.setAttribute('viewBox', `0 0 ${L.ew} ${L.eh}`);
    trailSvg.setAttribute('preserveAspectRatio', 'none');
    if (!trailG) {
      trailG = svgEl('g', {}, trailSvg);
      previewPath = svgEl('path', { class: 'preview', d: '' }, trailG);
    }
    trailG.setAttribute('transform', orient());
  }

  const qd = (sa, sc, ca, cc, ea, ec) => `M${sa.toFixed(2)} ${sc.toFixed(2)}Q${ca.toFixed(2)} ${cc.toFixed(2)} ${ea.toFixed(2)} ${ec.toFixed(2)}`;

  function trailStart(f) {
    const d = qd(f.sa, f.sc, f.ca, f.cc, f.ea0, f.ec0);
    const glow = svgEl('path', { class: 'glow', d, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 });
    const core = svgEl('path', { class: 'core', d, pathLength: 1, 'stroke-dasharray': '1 1', 'stroke-dashoffset': 1 });
    trailG.insertBefore(glow, previewPath);
    trailG.insertBefore(core, previewPath);
    svgEl('circle', { class: 'node', cx: f.sa.toFixed(2), cy: f.sc.toFixed(2), r: 0.7 }, trailG);
    liveTrail = { glow, core };
  }

  function trailUpdate(d, prog) {
    if (!liveTrail) return;
    const off = (1 - prog).toFixed(4);
    liveTrail.glow.setAttribute('d', d); liveTrail.core.setAttribute('d', d);
    liveTrail.glow.setAttribute('stroke-dashoffset', off); liveTrail.core.setAttribute('stroke-dashoffset', off);
  }

  function trailClear() {
    trailSvg.classList.add('fade');
    setTimeout(() => {
      [...trailG.querySelectorAll('.glow,.core,.node')].forEach(n => n.remove());
      trailSvg.classList.remove('fade', 'pulse');
    }, 800);
  }

  function preview(id) {
    if (!previewPath) return;
    if (!id || !ball.owner) { previewPath.setAttribute('d', ''); return; }
    let ea, ec;
    if (id.startsWith('shot:')) {
      const S = SHOTS.find(s => s.id === id.slice(5));
      ea = 105; ec = S.c;
    } else {
      const e = ents[id]; ea = e.a; ec = e.c;
    }
    previewPath.setAttribute('d', `M${ball.a.toFixed(2)} ${ball.c.toFixed(2)}L${ea.toFixed(2)} ${ec.toFixed(2)}`);
  }

  /* ------------------------------------------------------------------------
     Entities: players, ball, goals, LED board
     ------------------------------------------------------------------------ */
  // colour coding: our team = wine, our keeper = mauve accent, opponents = yellow (keeper in black)
  const KITS = {
    home: { shirt: '#8c215f', shorts: '#2e0a25', socks: '#eadde5', num: '#ffffff', trim: '#eadde5' },
    gk:   { shirt: '#dcaacb', shorts: '#2a0a22', socks: '#dcaacb', num: '#2a0a22', trim: '#2a0a22' },
    away: { shirt: '#e8c23f', shorts: '#26212b', socks: '#e8c23f', num: '#2a1f06', trim: '#2a1f06' },
    agk:  { shirt: '#24202a', shorts: '#24202a', socks: '#24202a', num: '#e8c23f', trim: '#e8c23f' },
  };
  const SKINS = ['#c98e66', '#a8714f', '#e0ac86', '#7d5137', '#d39b73', '#8c5a3c'];
  const HAIRS = ['#1b130e', '#2a1a10', '#3b2716', '#0f0f10', '#5a3a22'];
  const SHIRT = 'M13 11 5 15.5 1.6 24.5 8 27.2 10 23V35h20V23l2 4.2 6.4-2.7L35 15.5 27 11c-1.6 2.6-4.1 3.8-7 3.8S14.6 13.6 13 11z';

  function kitSVG(k, n, skin, hair) {
    return `<svg viewBox="0 0 40 58" aria-hidden="true">
      <rect x="13.2" y="40" width="4.6" height="12" rx="2" fill="${skin}"/>
      <rect x="22.2" y="40" width="4.6" height="12" rx="2" fill="${skin}"/>
      <rect x="12.9" y="45" width="5.2" height="9" rx="1.6" fill="${k.socks}"/>
      <rect x="21.9" y="45" width="5.2" height="9" rx="1.6" fill="${k.socks}"/>
      <ellipse cx="15.2" cy="55.4" rx="3.7" ry="2.1" fill="#0b0e14"/>
      <ellipse cx="24.8" cy="55.4" rx="3.7" ry="2.1" fill="#0b0e14"/>
      <path d="M11 32h18l1.2 10.5h-8.2L20 38l-1.9 4.5H9.8z" fill="${k.shorts}"/>
      <circle cx="4.6" cy="27.3" r="2" fill="${skin}"/><circle cx="35.4" cy="27.3" r="2" fill="${skin}"/>
      <path d="${SHIRT}" fill="${k.shirt}"/>
      <path d="${SHIRT}" fill="url(#gShade)"/>
      <path d="M15.4 11.4c1.2 1.7 2.8 2.6 4.6 2.6s3.4-.9 4.6-2.6" stroke="${k.trim}" stroke-width="1.5" fill="none" opacity=".85"/>
      <circle cx="20" cy="6.2" r="5" fill="${skin}"/>
      <path d="M15 5.4c.4-3 2.4-4.6 5-4.6s4.6 1.6 5 4.6c-1.4-1.1-3-1.7-5-1.7s-3.6.6-5 1.7z" fill="${hair}"/>
      <text x="20" y="28.6" text-anchor="middle" class="num" fill="${k.num}">${n}</text>
    </svg>`;
  }

  const ents = {};
  const all = [];

  function makePlayer(id, def, side) {
    const k = side === 'home' ? (def.gk ? KITS.gk : KITS.home) : (def.gk ? KITS.agk : KITS.away);
    const skin = side === 'home' ? '#c98e66' : SKINS[Math.floor(Math.random() * SKINS.length)];
    const hair = side === 'home' ? '#1b130e' : HAIRS[Math.floor(Math.random() * HAIRS.length)];
    const el = document.createElement('div');
    el.className = `spr pl ${side}`;
    el.innerHTML = `<div class="shadow"></div><div class="ring2"></div><div class="ring"></div>
      <div class="fig"><div class="pop"><div class="body">${kitSVG(k, def.n, skin, hair)}</div></div></div>
      ${side === 'home' ? `<div class="tag"><span>#${def.n} · ${def.short}</span><b>${def.tag}</b></div><div class="hit" data-id="${id}"></div>` : ''}`;
    sprites.appendChild(el);
    const e = {
      id, side, def, el,
      body: el.querySelector('.body'), pop: el.querySelector('.pop'),
      a: def.a, c: def.c, ta: def.a, tc: def.c, va: 0, vc: 0,
      h: 0, rot: 0, trot: 0, run: 0, phase: Math.random() * 6,
      f1: rand(0.25, 0.55), f2: rand(0.25, 0.55), p1: rand(0, 6.3), p2: rand(0, 6.3),
      k: 4, maxV: 7.5, z: -1, jump: null, opt: false, still: false,
    };
    ents[id] = e;
    all.push(e);
    return e;
  }

  Object.entries(SQUAD).forEach(([id, def]) => makePlayer(id, def, 'home'));
  OPPS.forEach(def => makePlayer(def.id, def, 'away'));

  // ball
  const ballEl = document.createElement('div');
  ballEl.className = 'spr ball hidden';
  ballEl.innerHTML = '<div class="bb"><div class="skin"></div><div class="shine"></div></div>';
  const ballSkin = ballEl.querySelector('.skin');
  const ballShadowEl = document.createElement('div');
  ballShadowEl.className = 'spr ball-shadow hidden';
  ballShadowEl.innerHTML = '<div class="s"></div>';
  sprites.appendChild(ballShadowEl);
  sprites.appendChild(ballEl);
  ballShadowEl.style.zIndex = 60;
  const ball = { a: 5.9, c: 34.25, h: 0, spin: 0, owner: 'gk', flight: null, fall: null, inNet: false, z: -1 };

  // goals
  const goals = [{ a: 105, dir: 1 }, { a: 0, dir: -1 }].map(g => {
    g.back = svgEl('svg', { class: 'goal-svg' });
    g.front = svgEl('svg', { class: 'goal-svg' });
    g.netFill = svgEl('path', { class: 'net-fill' }, g.back);
    g.net = svgEl('path', { class: 'net' }, g.back);
    g.sh = svgEl('path', { class: 'post-sh' }, g.front);
    g.frame = svgEl('path', { class: 'post' }, g.front);
    sprites.appendChild(g.back);
    sprites.appendChild(g.front);
    g.bulge = 0; g.hitC = 34; g.hitH = 1.5;
    return g;
  });

  function drawGoal(g) {
    const d = g.dir, A0 = g.a, A1 = g.a + d * 2.4;
    const C0 = 28.5, C1 = 39.5, H = 3.7, HB = 2.7;
    const b = g.bulge, hc = g.hitC, hh = g.hitH;
    const off = (c, h) => (b ? b * Math.exp(-((c - hc) * (c - hc)) / 16 - ((h - hh) * (h - hh)) / 2.4) : 0);
    const P = (a, c, h) => { const p = project(a, c, h); return `${p.x.toFixed(1)} ${p.y.toFixed(1)}`; };
    const cs = i => C0 + (C1 - C0) * i / 10;
    let net = '';
    for (let i = 0; i <= 10; i++) {
      const c = cs(i);
      net += `M${P(A0, c, H)}`;
      for (let j = 1; j <= 3; j++) { const f = j / 3, h = lerp(H, HB, f); net += `L${P(lerp(A0, A1, f) + d * off(c, h) * f, c, h)}`; }
      for (let j = 1; j <= 4; j++) { const h = HB * (1 - j / 4); net += `L${P(A1 + d * off(c, h), c, h)}`; }
    }
    for (let j = 0; j < 4; j++) {
      const h = HB * j / 4;
      for (let i = 0; i <= 10; i++) net += `${i ? 'L' : 'M'}${P(A1 + d * off(cs(i), h), cs(i), h)}`;
    }
    for (let j = 1; j < 3; j++) {
      const f = j / 3, h = lerp(H, HB, f);
      for (let i = 0; i <= 10; i++) net += `${i ? 'L' : 'M'}${P(lerp(A0, A1, f) + d * off(cs(i), h) * f, cs(i), h)}`;
    }
    for (const c of [C0, C1]) {
      for (let j = 0; j <= 3; j++) net += `M${P(A0, c, H * j / 3)}L${P(A1, c, HB * j / 3)}`;
      net += `M${P(A1, c, 0)}L${P(A1, c, HB)}`;
    }
    g.net.setAttribute('d', net);
    g.netFill.setAttribute('d', `M${P(A1, C0, 0)}L${P(A1, C1, 0)}L${P(A1, C1, HB)}L${P(A1, C0, HB)}ZM${P(A0, C0, H)}L${P(A0, C1, H)}L${P(A1, C1, HB)}L${P(A1, C0, HB)}Z`);
    const frame = `M${P(A0, C0, 0)}L${P(A0, C0, H)}L${P(A0, C1, H)}L${P(A0, C1, 0)}`;
    g.frame.setAttribute('d', frame);
    g.sh.setAttribute('d', frame);
    const w = Math.max(1.6, L.u * 0.3);
    g.frame.setAttribute('stroke-width', w.toFixed(2));
    g.sh.setAttribute('stroke-width', (w + 1.6).toFixed(2));
    const yf = Math.max(project(A0, C0, 0).y, project(A0, C1, 0).y);
    const yb = Math.min(project(A1, C0, 0).y, project(A1, C1, 0).y, project(A1, 34, 0).y);
    g.front.style.zIndex = 100 + Math.round(yf);
    g.back.style.zIndex = 100 + Math.round(yb) - 1;
  }

  // LED advertising board along the far edge
  const board = document.createElement('div');
  board.className = 'board';
  const BOARD_TEXT = 'Sebastián Gamboa Bolaños ● <em>Soccer Coach</em> ● Licencia C · UNAFUT ● <em>Academia Soccer Campos</em> ● Full-Stack Developer ● <em>San José · Costa Rica</em> ● ¡Pura vida! ● ';
  const BOARD_GOAL = '¡GOOOOL! ● <em>Sebastián Gamboa</em> ● ¡GOOOOL! ● <em>Pura vida</em> ● ';
  function setBoard(text) {
    board.innerHTML = `<div class="board-track"><span>${text.repeat(2)}</span><span>${text.repeat(2)}</span></div>`;
  }
  setBoard(BOARD_TEXT);
  board.style.zIndex = 1;
  sprites.appendChild(board);

  function placeBoard() {
    const bh = L.portrait ? 6.5 : 4.4;
    let p0, p1, pt;
    if (L.portrait) { p0 = project(105 + M, -M + 1, 0); p1 = project(105 + M, 68 + M - 1, 0); pt = project(105 + M, -M + 1, bh); }
    else { p0 = project(-M + 1, -M, 0); p1 = project(105 + M - 1, -M, 0); pt = project(-M + 1, -M, bh); }
    const h = Math.max(10, p0.y - pt.y);
    board.style.width = `${(p1.x - p0.x).toFixed(1)}px`;
    board.style.height = `${h.toFixed(1)}px`;
    board.style.transform = `translate3d(${p0.x.toFixed(1)}px, ${(p0.y - h).toFixed(1)}px, 0)`;
    board.style.setProperty('--board-fs', `${(h * 0.62).toFixed(1)}px`);
  }

  // shot target markers
  const aims = SHOTS.map(S => {
    const el = document.createElement('div');
    el.className = 'spr aim';
    el.innerHTML = `<button class="ret" type="button" data-shot="${S.id}" aria-label="${S.label}" tabindex="-1"></button><span>${S.label}</span>`;
    sprites.appendChild(el);
    return { S, el };
  });

  function placeAims() {
    aims.forEach(({ S, el }) => {
      const p = project(105, S.c, S.h);
      el.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`;
      el.classList.toggle('portrait', L.portrait);
    });
  }

  /* ------------------------------------------------------------------------
     Simulation
     ------------------------------------------------------------------------ */
  let state = 'intro';
  let holder = 'gk';
  let route = ['gk'];
  let score = 0;
  let scouted = new Set(store.get('sgb-scouted', ['gk']));
  scouted.add('gk');
  let clockMs = 0, clockOn = false, lastClockText = '';
  let ripple = null;
  let hotId = null;

  function jump(e, amp, dur, freq, delay = 0) {
    const now = performance.now() + delay * 1000;
    e.jump = { start: now, end: now + dur * 1000, amp, freq };
  }

  function stepEnt(e, dt, now) {
    const k = e.k, d = 2 * Math.sqrt(k);
    e.va += (k * (e.ta - e.a) - d * e.va) * dt;
    e.vc += (k * (e.tc - e.c) - d * e.vc) * dt;
    const v = Math.hypot(e.va, e.vc);
    if (v > e.maxV) { e.va *= e.maxV / v; e.vc *= e.maxV / v; }
    e.a += e.va * dt; e.c += e.vc * dt;
    e.run += (clamp(Math.min(v, e.maxV) / 5, 0, 1) - e.run) * (1 - Math.exp(-dt * 8));
    e.phase += dt * (1.5 + e.run * 10);
    e.rot += (e.trot - e.rot) * (1 - Math.exp(-dt * 11));
    if (e.jump && now >= e.jump.start) {
      if (now < e.jump.end) e.h = e.jump.amp * Math.abs(Math.sin(Math.PI * e.jump.freq * (now - e.jump.start) / 1000));
      else { e.jump = null; }
    }
    if (!e.jump) e.h *= Math.exp(-dt * 12);
  }

  function renderEnt(e, t) {
    const idle = RM || e.still ? 0 : 1;
    const da = Math.sin(t * e.f1 + e.p1) * 0.32 * idle, dc = Math.cos(t * e.f2 + e.p2) * 0.32 * idle;
    const p = project(e.a + da, e.c + dc, 0);
    e.sx = p.x; e.sy = p.y; e.ss = p.s;
    e.el.style.transform = `translate3d(${p.x.toFixed(2)}px,${p.y.toFixed(2)}px,0) scale(${p.s.toFixed(4)})`;
    const z = 100 + Math.round(p.y) + (e.opt ? 4000 : 0);
    if (z !== e.z) { e.el.style.zIndex = z; e.z = z; }
    const bob = Math.abs(Math.sin(e.phase)) * (0.04 + e.run * 0.32) * L.fu;
    const lift = e.h * L.u * L.sin * 1.4;
    e.body.style.transform = `translate3d(0,${(-bob - lift).toFixed(2)}px,0) rotate(${e.rot.toFixed(1)}deg)`;
  }

  function stepBall(dt) {
    const f = ball.flight;
    if (f) {
      f.t = Math.min(1, f.t + dt / f.dur);
      const te = f.ease(f.t);
      let ea = f.ea0, ec = f.ec0;
      if (f.to) { const r = ents[f.to]; ea = r.a + feet().a; ec = r.c + feet().c; }
      const ca = f.ca + (ea - f.ea0) * 0.5, cc = f.cc + (ec - f.ec0) * 0.5;
      const u1 = 1 - te;
      ball.a = u1 * u1 * f.sa + 2 * u1 * te * ca + te * te * ea;
      ball.c = u1 * u1 * f.sc + 2 * u1 * te * cc + te * te * ec;
      ball.h = f.peak * 4 * f.t * (1 - f.t) + lerp(f.sh, f.eh, f.t);
      ball.spin += dt * f.spin;
      trailUpdate(qd(f.sa, f.sc, ca, cc, ea, ec), te);
      if (f.t >= 1) { ball.flight = null; liveTrail = null; f.done && f.done(); }
    } else if (ball.fall) {
      const F = ball.fall;
      F.t = Math.min(1, F.t + dt / 0.75);
      const t = F.t;
      ball.a = lerp(F.a0, F.a1, EASE.outCubic(t));
      ball.h = Math.max(0, F.h0 * (1 - t) * (1 - t) + Math.abs(Math.sin(t * Math.PI * 2.2)) * 0.5 * (1 - t));
      ball.spin += dt * 200 * (1 - t);
      if (t >= 1) ball.fall = null;
    } else if (ball.owner) {
      const o = ents[ball.owner], fo = feet();
      const k = 1 - Math.exp(-dt * 14);
      ball.a += (o.a + fo.a - ball.a) * k;
      ball.c += (o.c + fo.c - ball.c) * k;
      ball.h *= Math.exp(-dt * 10);
      ball.spin += dt * Math.hypot(o.va, o.vc) * 45;
    }
  }

  // where the ball sits relative to the holder's feet (towards camera-right so it reads)
  function feet() { return L && L.portrait ? { a: 0.9, c: 0.9 } : { a: 1.0, c: 0.5 }; }

  function renderBall() {
    const g = project(ball.a, ball.c, 0), b = project(ball.a, ball.c, ball.h + 0.55);
    ballEl.style.transform = `translate3d(${b.x.toFixed(2)}px,${b.y.toFixed(2)}px,0) scale(${b.s.toFixed(4)})`;
    ballSkin.style.transform = `rotate(${(ball.spin % 360).toFixed(1)}deg)`;
    const k = 1 - Math.min(ball.h / 14, 0.55);
    ballShadowEl.style.transform = `translate3d(${g.x.toFixed(2)}px,${g.y.toFixed(2)}px,0) scale(${(g.s * k).toFixed(4)})`;
    const z = 102 + Math.round(g.y) + (ball.inNet ? 0 : 4500);
    if (z !== ball.z) { ballEl.style.zIndex = z; ball.z = z; }
  }

  /* ------------------------------------------------------------------------
     Team shape — the block moves with the ball
     ------------------------------------------------------------------------ */
  function updateShape(focus) {
    const f = ents[focus];
    const ba = SQUAD[focus].a + clamp((SQUAD[focus].a - 18) * 0.3, 0, 16) * (['lw', 'rw', 'st'].includes(focus) ? 0.35 : 1);
    const bc = SQUAD[focus].c;
    const push = clamp((ba - 18) * 0.3, 0, 16);
    Object.keys(SQUAD).forEach(id => {
      const d = SQUAD[id], e = ents[id];
      if (id === 'gk') { e.ta = d.a + push * 0.35; e.tc = 34 + (bc - 34) * 0.15; return; }
      const fac = ['lw', 'rw', 'st'].includes(id) ? 0.35 : 1;
      e.ta = d.a + push * fac;
      e.tc = d.c + (bc - 34) * 0.07;
    });
    const sc = clamp((bc - 34) * 0.22, -6, 6), drop = clamp((ba - 35) * 0.1, 0, 4);
    const outfield = OPPS.filter(o => !o.gk).map(o => ents[o.id]);
    OPPS.forEach(o => {
      const e = ents[o.id];
      if (o.gk) { e.ta = o.a; e.tc = 34 + (bc - 34) * 0.12; return; }
      e.ta = o.a + drop; e.tc = o.c + sc;
    });
    // nearest opponent presses the ball
    const fa = f.ta, fc = f.tc;
    let best = null, bd = 1e9;
    outfield.forEach(e => { const dd = Math.hypot(e.ta - fa, e.tc - fc); if (dd < bd) { bd = dd; best = e; } });
    if (best && bd < 24) {
      const dx = best.ta - fa, dy = best.tc - fc, l = Math.hypot(dx, dy) || 1;
      best.ta = fa + (dx / l) * 6; best.tc = fc + (dy / l) * 6;
    }
    // keep clear of our players
    for (let it = 0; it < 3; it++) {
      outfield.forEach(o => {
        Object.keys(SQUAD).forEach(id => {
          const e = ents[id];
          const dx = o.ta - e.ta, dy = o.tc - e.tc, dd = Math.hypot(dx, dy);
          if (dd < 5.5 && dd > 0.001) { const k = (5.5 - dd) / dd; o.ta += dx * k; o.tc += dy * k; }
        });
        o.ta = clamp(o.ta, 2, 103); o.tc = clamp(o.tc, 2, 66);
      });
    }
  }

  /* ------------------------------------------------------------------------
     Camera
     ------------------------------------------------------------------------ */
  let camT = { x: 0, y: 0, z: 1 };

  function frame(points, maxZ, snap) {
    if (!L) return;
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    points.forEach(({ a, c, h = 0 }) => {
      const g = project(a, c, h), t = project(a, c, h + 6.5);
      x0 = Math.min(x0, g.x); x1 = Math.max(x1, g.x);
      y0 = Math.min(y0, t.y); y1 = Math.max(y1, g.y);
    });
    const padX = Math.max(50, L.SW * 0.12), padY = Math.max(40, L.AH * 0.1);
    const w = x1 - x0 + padX * 2, h = y1 - y0 + padY * 2;
    const z = RM ? 1 : clamp(Math.min(L.SW / w, L.AH / h), 1, maxZ);
    const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
    const B = L.bounds;
    const ax = (t, lo, hi, S) => {
      const span = z * (hi - lo);
      if (span <= S) return S / 2 - z * (lo + hi) / 2;
      return clamp(t, S - z * hi, -z * lo);
    };
    const tx = ax(L.SW / 2 - z * cx, B.l, B.r, L.SW);
    const ty = ax(L.AH / 2 - z * cy, B.t, B.b, L.AH);
    camT = { x: tx, y: ty, z };
    if (snap) camera.classList.add('snap');
    camera.style.transform = `translate3d(${tx.toFixed(1)}px,${ty.toFixed(1)}px,0) scale(${z.toFixed(4)})`;
    if (snap) { void camera.offsetWidth; camera.classList.remove('snap'); }
  }

  const maxZoom = () => (L.narrow ? 1.75 : L.portrait ? 1.5 : 1.12);

  function frameHolder(snap) {
    const pts = [{ a: ents[holder].ta, c: ents[holder].tc }];
    if (holder === 'st') pts.push({ a: 105, c: 28 }, { a: 105, c: 40 });
    else EDGES[holder].forEach(([to]) => pts.push({ a: ents[to].ta, c: ents[to].tc }));
    frame(pts, maxZoom(), snap);
  }

  function frameAll(snap) { frame([{ a: 0, c: 0 }, { a: 105, c: 68 }], 1, snap); }

  /* ------------------------------------------------------------------------
     UI: card, options, ticker, clock, score
     ------------------------------------------------------------------------ */
  const label = id => `#${SQUAD[id].n} ${SQUAD[id].pos}`;
  const passVerb = (type, id) => `${PASS[type].label} → ${SQUAD[id].pos}`;

  function footHTML(id) {
    if (state === 'pre') {
      return `<button class="cta" type="button" data-act="kickoff">${ICON.play}Kick off</button>
        <p class="hint">Build the play from the back. Every pass reveals more of my game.</p>`;
    }
    if (id === 'goal') {
      return `<div class="duo">
        <button class="cta" type="button" data-act="replay">${ICON.replay}New route</button>
        <a class="cta ghost" href="#report">${ICON.down}Full report</a>
      </div>`;
    }
    const passNo = route.length;
    const head = `<div class="foot-h"><span>${id === 'st' ? 'Take the shot' : `Pass ${passNo}`}</span><em>Scouted ${scouted.size}/${TOTAL}</em></div>`;
    if (id === 'st') {
      return head + `<div class="opts">${SHOTS.map((S, i) => `
        <button class="opt" type="button" data-shot="${S.id}" data-key="${i + 1}">
          ${ICON.ball.replace('class="ball-ico"', 'class="ball-ico" style="width:28px;height:28px;flex:none"')}
          <span class="txt"><b>${S.label}</b><small>${S.sub}</small></span>
          <span class="arr">${ICON.arrow}</span>
        </button>`).join('')}</div>`;
    }
    return head + `<div class="opts">${EDGES[id].map(([to, type], i) => `
      <button class="opt" type="button" data-pass="${to}" data-type="${type}" data-key="${i + 1}">
        ${kit(SQUAD[to].n, SQUAD[to].gk)}
        <span class="txt"><b>${passVerb(type, to)}</b><small>${SQUAD[to].topic}</small></span>
        <span class="arr">${ICON.arrow}</span>
        ${scouted.has(to) ? '' : '<span class="new">New</span>'}
      </button>`).join('')}</div>
      <p class="hint" style="margin-top:9px">…or ${COARSE ? 'tap' : 'click'} a glowing teammate on the pitch</p>`;
  }

  let cardTimer = 0;
  function showCard(id, instant) {
    const body = CARDS[id](), foot = footHTML(id);
    const swap = () => {
      cardBody.innerHTML = body;
      cardFoot.innerHTML = foot;
      [...cardBody.children].forEach((c, i) => c.style.setProperty('--i', i));
      [...cardFoot.children].forEach((c, i) => c.style.setProperty('--i', i + 1));
      cardBody.scrollTop = 0;
      cardBody.classList.remove('out');
      cardFoot.classList.remove('out', 'busy');
    };
    clearTimeout(cardTimer);
    if (instant) { swap(); return; }
    cardBody.classList.add('out');
    cardFoot.classList.add('out');
    cardTimer = setTimeout(swap, 240);
  }

  function refreshFoot(id) {
    cardFoot.innerHTML = footHTML(id);
    [...cardFoot.children].forEach((c, i) => c.style.setProperty('--i', i));
    cardFoot.classList.remove('out', 'busy');
  }

  function say(text) {
    const min = `${String(gameMinute()).padStart(2, '0')}’`;
    tickerEl.innerHTML = `<span class="min">${min}</span><span>${text}</span>`;
    if (!RM) tickerEl.animate(
      [{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }],
      { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' }
    );
  }

  function gameMinute() { return Math.min(90, Math.floor(clockMs * 20 / 60000)); }

  function tickClock(dt) {
    if (clockOn) clockMs += dt * 1000;
    const gs = Math.floor(clockMs * 20 / 1000);
    const txt = gs >= 90 * 60 ? '90+' : `${String(Math.floor(gs / 60)).padStart(2, '0')}:${String(gs % 60).padStart(2, '0')}`;
    if (txt !== lastClockText) { clockEl.textContent = txt; lastClockText = txt; }
  }

  function setScore(n) {
    const d = $('#scoreHome'), old = d.firstElementChild, nw = document.createElement('span');
    nw.textContent = n;
    d.appendChild(nw);
    if (RM) { old.remove(); return; }
    old.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-110%)' }], { duration: 450, easing: 'cubic-bezier(.5,0,.2,1)', fill: 'forwards' }).onfinish = () => old.remove();
    nw.animate([{ transform: 'translateY(110%)' }, { transform: 'translateY(0)' }], { duration: 650, easing: 'cubic-bezier(.2,1.5,.4,1)' });
    $('.bug').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.12)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(.2,1.4,.4,1)' });
  }

  function popAnim(e, kind) {
    if (RM) return;
    const kf = kind === 'kick'
      ? [{ transform: 'none' }, { transform: 'scale(1.06,.9) rotate(-7deg)' }, { transform: 'scale(.97,1.05) rotate(5deg)' }, { transform: 'none' }]
      : [{ transform: 'none' }, { transform: 'scale(1.16,.86)' }, { transform: 'scale(.95,1.07)' }, { transform: 'none' }];
    e.pop.animate(kf, { duration: 440, easing: 'ease-out' });
  }

  function popup(e, text) {
    const p = project(e.a, e.c, 6.6);
    const d = document.createElement('div');
    d.className = 'popup';
    d.textContent = text;
    sprites.appendChild(d);
    const base = `translate3d(${p.x.toFixed(1)}px,${p.y.toFixed(1)}px,0) translate(-50%,-100%)`;
    d.style.transform = base;
    d.animate([
      { opacity: 0, transform: `${base} translateY(12px) scale(.7)` },
      { opacity: 1, transform: `${base} translateY(0) scale(1)`, offset: 0.18 },
      { opacity: 1, transform: `${base} translateY(-12px) scale(1)`, offset: 0.75 },
      { opacity: 0, transform: `${base} translateY(-24px) scale(.96)` },
    ], { duration: 1800, easing: 'cubic-bezier(.2,.8,.2,1)' }).onfinish = () => d.remove();
  }

  function clearOptions() {
    all.forEach(e => { if (e.opt) { e.opt = false; e.el.classList.remove('pick', 'lit'); } e.el.classList.remove('holder'); });
    aims.forEach(a => a.el.classList.remove('on', 'lit'));
    ballEl.classList.remove('live');
    setHot(null);
  }

  function showOptions() {
    clearOptions();
    ents[holder].el.classList.add('holder');
    ballEl.classList.add('live');
    if (holder === 'st') {
      aims.forEach((a, i) => setTimeout(() => { if (state === 'ready') a.el.classList.add('on'); }, i * 90));
      return;
    }
    EDGES[holder].forEach(([to], i) => {
      const e = ents[to];
      e.opt = true;
      e.el.style.setProperty('--tag-delay', `${i * 0.08}s`);
      e.el.classList.add('pick');
    });
  }

  function setHot(id) {
    if (id === hotId) return;
    hotId = id;
    all.forEach(e => e.el.classList.toggle('lit', e.id === id));
    aims.forEach(a => a.el.classList.toggle('lit', `shot:${a.S.id}` === id));
    cardFoot.querySelectorAll('.opt').forEach(b => {
      const key = b.dataset.pass || (b.dataset.shot && `shot:${b.dataset.shot}`);
      b.classList.toggle('hot', key === id);
    });
    preview(state === 'ready' ? id : null);
  }

  /* ------------------------------------------------------------------------
     Game flow
     ------------------------------------------------------------------------ */
  function kickoff() {
    if (state !== 'pre') return;
    Sound.unlock();
    Sound.whistle();
    state = 'ready';
    clockOn = true;
    ents.gk.el.classList.remove('kick');
    say('Kick-off! The keeper has it. Build from the back.');
    refreshFoot('gk');
    setTimeout(showOptions, 250);
    frameHolder();
  }

  function progressOf(id) { return clamp((SQUAD[id].a - 5) / 75, 0, 1); }

  function pass(to, type) {
    if (state !== 'ready' || holder === 'st') return;
    const edge = EDGES[holder].find(([t]) => t === to);
    if (!edge) return;
    type = type || edge[1];
    Sound.unlock();
    state = 'flight';
    const from = ents[holder], te = ents[to];
    clearOptions();
    cardFoot.classList.add('busy');
    route.push(to);
    holder = to;
    updateShape(to);

    const conf = PASS[type], fo = feet();
    const sa = ball.a, sc = ball.c, ea = te.ta + fo.a, ec = te.tc + fo.c;
    const dist = Math.max(1, Math.hypot(ea - sa, ec - sc));
    const dur = clamp(dist / conf.speed, 0.55, 1.5) * (RM ? 0.5 : 1);
    const na = -(ec - sc) / dist, nc = (ea - sa) / dist;
    ball.owner = null;
    ball.flight = {
      t: 0, dur, sa, sc, ea0: ea, ec0: ec,
      ca: (sa + ea) / 2 + na * conf.curve, cc: (sc + ec) / 2 + nc * conf.curve,
      to, peak: conf.h, sh: 0, eh: 0, ease: EASE.out, spin: dist * 55 / dur,
      done: () => arrive(to),
    };
    trailStart(ball.flight);
    popAnim(from, 'kick');
    Sound.kick(conf.h > 3 ? 1.15 : 0.85);
    say(COMM[type](label(to)));
    frameHolder();
  }

  function arrive(to) {
    state = 'ready';
    ball.owner = to;
    const e = ents[to];
    popAnim(e, 'control');
    Sound.touch();
    Sound.cheer(progressOf(to));
    const fresh = !scouted.has(to);
    scouted.add(to);
    store.set('sgb-scouted', [...scouted]);
    popup(e, fresh ? `+ ${SQUAD[to].tag}` : SQUAD[to].tag);
    showCard(to);
    setTimeout(() => { if (state === 'ready' && holder === to) showOptions(); }, 380);
    if (to === 'st') say('The striker has it on the edge of the box. Pick your finish.');
  }

  function shoot(id) {
    if (state !== 'ready' || holder !== 'st') return;
    const S = SHOTS.find(s => s.id === id);
    if (!S) return;
    Sound.unlock();
    state = 'shot';
    clearOptions();
    cardFoot.classList.add('busy');
    const st = ents.st;
    popAnim(st, 'kick');
    Sound.kick(1.5);
    Sound.anticipation();
    ball.owner = null;
    const sa = ball.a, sc = ball.c, ea = 106.4, ec = S.c;
    const dist = Math.hypot(ea - sa, ec - sc);
    const na = -(ec - sc) / dist, nc = (ea - sa) / dist;
    ball.flight = {
      t: 0, dur: S.dur * (RM ? 0.6 : 1), sa, sc, ea0: ea, ec0: ec,
      ca: (sa + ea) / 2 + na * S.curve, cc: (sc + ec) / 2 + nc * S.curve,
      to: null, peak: S.peak, sh: 0, eh: S.h, ease: EASE[S.ease], spin: 1100,
      done: () => goal(S),
    };
    trailStart(ball.flight);
    say(S.pre);
    // keeper guesses wrong
    setTimeout(() => {
      const k = ents.ogk, p0 = project(k.a, k.c, 0), p1 = project(k.a, S.keeperC, 0);
      const dx = p1.x - p0.x, dy = p1.y - p0.y;
      const dir = Math.abs(dx) > 4 ? Math.sign(dx) : (Math.sign(dy) || 1);
      k.k = 40; k.maxV = 15; k.tc = S.keeperC; k.trot = dir * 80; k.still = true;
      jump(k, 0.9, 0.45, 1.1);
    }, S.dur * 1000 * (S.id === 'chip' ? 0.15 : 0.3));
    frame([{ a: 106, c: 28 }, { a: 106, c: 40 }, { a: st.a, c: st.c }], L.narrow ? 2.2 : L.portrait ? 2.1 : 1.32);
  }

  function goal(S) {
    state = 'goal';
    clockOn = false;
    ball.inNet = true;
    ball.fall = { t: 0, a0: ball.a, a1: 107.1, h0: ball.h };
    const g = goals[0];
    g.hitC = ball.c; g.hitH = ball.h;
    ripple = { start: performance.now(), g };
    Sound.goal();
    score += 1;
    setScore(score);
    say(S.post);
    trailSvg.classList.add('pulse');
    goalFx();
    celebrate();
    setTimeout(() => { frameAll(); }, 2300);
    setTimeout(() => { showCard('goal'); }, 2900);
  }

  function goalFx() {
    const fx = $('#goalFx');
    $('#goalSub').textContent = `Sebas · ${gameMinute()}’`;
    fx.classList.remove('show', 'out');
    void fx.offsetWidth;
    fx.classList.add('show');
    stadium.classList.add('celebrate');
    setBoard(BOARD_GOAL);
    board.classList.add('goal');
    confetti();
    setTimeout(() => fx.classList.add('out'), 2550);
    setTimeout(() => fx.classList.remove('show', 'out'), 3200);
    setTimeout(() => stadium.classList.remove('celebrate'), 6500);
  }

  function celebrate() {
    const st = ents.st;
    const corner = { a: 98, c: L.portrait ? 58 : 60 };
    st.ta = corner.a; st.tc = corner.c; st.maxV = 9;
    jump(st, 1.4, 3.6, 2.1, 1.2);
    const mates = ['lw', 'rw', 'lcm', 'rcm', 'cdm', 'lb', 'rb'];
    mates.forEach((id, i) => {
      const e = ents[id], ang = (i / mates.length) * Math.PI * 2;
      setTimeout(() => {
        e.ta = corner.a - 5 + Math.cos(ang) * 3.6;
        e.tc = corner.c - 2 + Math.sin(ang) * 3.6;
        e.maxV = 8.5;
      }, 300 + i * 110);
      jump(e, rand(0.9, 1.3), 3, rand(1.8, 2.3), 1.6 + i * 0.12);
    });
    ['gk', 'lcb', 'rcb'].forEach((id, i) => jump(ents[id], 1, 2.2, 2, 0.3 + i * 0.1));
  }

  function replay() {
    if (state !== 'goal') return;
    Sound.unlock();
    Sound.whistle([[0, 0.5]]);
    state = 'ready';
    holder = 'gk';
    route = ['gk'];
    ripple = null;
    goals[0].bulge = 0;
    drawGoal(goals[0]);
    trailClear();
    board.classList.remove('goal');
    setBoard(BOARD_TEXT);
    stadium.classList.remove('celebrate');
    all.forEach(e => { e.k = 4; e.maxV = 9; e.trot = 0; e.still = false; e.jump = null; });
    ballEl.classList.add('hidden');
    ballShadowEl.classList.add('hidden');
    setTimeout(() => {
      ball.inNet = false; ball.fall = null; ball.flight = null; ball.owner = 'gk';
      ball.a = ents.gk.a + feet().a; ball.c = ents.gk.c + feet().c; ball.h = 0;
      ballEl.classList.remove('hidden');
      ballShadowEl.classList.remove('hidden');
    }, 550);
    updateShape('gk');
    clockOn = true;
    say('Back to the keeper. Try a different route to scout new cards.');
    showCard('gk');
    setTimeout(() => { if (state === 'ready' && holder === 'gk') showOptions(); }, 700);
    frameHolder();
  }

  /* ------------------------------------------------------------------------
     Confetti (canvas)
     ------------------------------------------------------------------------ */
  function confetti() {
    if (RM) return;
    const cv = $('#confetti'), cx = cv.getContext('2d');
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const W = stadium.clientWidth, H = stadium.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr;
    cx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const cols = ['#dcaacb', '#ffffff', '#8c215f', '#4f1240', '#efdbe7', '#dcaacb'];
    const N = W < 700 ? 120 : 200;
    const P = [];
    for (let i = 0; i < N; i++) {
      const top = i < N * 0.4, side = i % 2 ? 1 : -1;
      P.push({
        x: top ? rand(0, W) : (side < 0 ? -10 : W + 10),
        y: top ? rand(-H * 0.5, -10) : H * rand(0.55, 0.9),
        vx: top ? rand(-60, 60) : -side * rand(W * 0.35, W * 0.75),
        vy: top ? rand(40, 160) : -rand(H * 0.9, H * 1.5),
        w: rand(6, 11), h: rand(10, 17), r: rand(0, 6.28), vr: rand(-7, 7), t: rand(0, 6.28), vt: rand(5, 11),
        col: cols[i % cols.length], delay: top ? rand(0, 0.5) : rand(0, 0.25),
      });
    }
    let last = performance.now();
    const t0 = last;
    function frameFn(now) {
      const dt = Math.min(0.033, (now - last) / 1000);
      last = now;
      const el = (now - t0) / 1000;
      cx.clearRect(0, 0, W, H);
      let alive = 0;
      for (const p of P) {
        if (el < p.delay) { alive++; continue; }
        p.vy += 620 * dt;
        p.vx *= 1 - 1.5 * dt;
        p.vy *= 1 - 1.4 * dt;
        p.x += (p.vx + Math.sin(p.t) * 40) * dt;
        p.y += p.vy * dt;
        p.r += p.vr * dt; p.t += p.vt * dt;
        if (p.y < H + 30) alive++;
        cx.save();
        cx.translate(p.x, p.y);
        cx.rotate(p.r);
        cx.scale(1, Math.cos(p.t));
        cx.fillStyle = p.col;
        cx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        cx.restore();
      }
      if (alive && el < 8) requestAnimationFrame(frameFn);
      else cx.clearRect(0, 0, W, H);
    }
    requestAnimationFrame(frameFn);
  }

  /* ------------------------------------------------------------------------
     Input
     ------------------------------------------------------------------------ */
  function onPlayer(id) {
    if (state === 'pre' && id === 'gk') return kickoff();
    if (state === 'ready') pass(id);
  }

  sprites.addEventListener('click', ev => {
    const hit = ev.target.closest('.hit');
    if (hit) return onPlayer(hit.dataset.id);
    const ret = ev.target.closest('.ret');
    if (ret) shoot(ret.dataset.shot);
  });

  sprites.addEventListener('pointerover', ev => {
    const hit = ev.target.closest('.hit');
    if (hit && ents[hit.dataset.id].opt) return setHot(hit.dataset.id);
    const ret = ev.target.closest('.ret');
    if (ret) setHot(`shot:${ret.dataset.shot}`);
  });
  sprites.addEventListener('pointerout', ev => {
    if (ev.target.closest('.hit, .ret')) setHot(null);
  });

  cardFoot.addEventListener('click', ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    if (b.dataset.act === 'kickoff') kickoff();
    else if (b.dataset.act === 'replay') replay();
    else if (b.dataset.pass) pass(b.dataset.pass, b.dataset.type);
    else if (b.dataset.shot) shoot(b.dataset.shot);
  });

  const hoverKey = b => b.dataset.pass || (b.dataset.shot ? `shot:${b.dataset.shot}` : null);
  cardFoot.addEventListener('pointerover', ev => { const b = ev.target.closest('.opt'); if (b) setHot(hoverKey(b)); });
  cardFoot.addEventListener('pointerout', ev => { if (ev.target.closest('.opt')) setHot(null); });
  cardFoot.addEventListener('focusin', ev => { const b = ev.target.closest('.opt'); if (b) setHot(hoverKey(b)); });
  cardFoot.addEventListener('focusout', () => setHot(null));

  document.addEventListener('keydown', ev => {
    if (ev.metaKey || ev.ctrlKey || ev.altKey) return;
    if (/^[1-3]$/.test(ev.key)) {
      const b = cardFoot.querySelector(`.opt[data-key="${ev.key}"]`);
      if (b) { b.click(); ev.preventDefault(); }
    }
  });

  const soundBtn = $('#soundBtn');
  function syncSoundBtn() {
    soundBtn.classList.toggle('muted', Sound.muted);
    soundBtn.setAttribute('aria-pressed', String(Sound.muted));
    soundBtn.setAttribute('aria-label', Sound.muted ? 'Unmute crowd sound' : 'Mute crowd sound');
  }
  soundBtn.addEventListener('click', () => {
    Sound.unlock();
    Sound.setMuted(!Sound.muted);
    syncSoundBtn();
  });
  syncSoundBtn();

  // first gesture anywhere starts the crowd
  const firstGesture = () => { Sound.unlock(); window.removeEventListener('pointerdown', firstGesture); window.removeEventListener('keydown', firstGesture); };
  window.addEventListener('pointerdown', firstGesture);
  window.addEventListener('keydown', firstGesture);

  /* ------------------------------------------------------------------------
     Stadium dressing
     ------------------------------------------------------------------------ */
  (function flashes() {
    const host = $('#flashes');
    let html = '';
    for (let i = 0; i < 34; i++) {
      html += `<i style="left:${rand(1, 99).toFixed(1)}%;top:${rand(16, 72).toFixed(1)}%;--d:${rand(3.5, 9).toFixed(2)}s;--delay:${(-rand(0, 9)).toFixed(2)}s"></i>`;
    }
    host.innerHTML = html;
  })();

  /* ------------------------------------------------------------------------
     Main loop, visibility & resize
     ------------------------------------------------------------------------ */
  let last = performance.now(), running = false, visible = true;

  function loop(now) {
    if (!running) return;
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const t = now / 1000;
    for (const e of all) { stepEnt(e, dt, now); renderEnt(e, t); }
    stepBall(dt);
    renderBall();
    if (ripple) {
      const el = (now - ripple.start) / 1000;
      ripple.g.bulge = 1.8 * Math.exp(-3.6 * el) * Math.cos(el * 11);
      drawGoal(ripple.g);
      if (el > 1.6) { ripple.g.bulge = 0; drawGoal(ripple.g); ripple = null; }
    }
    tickClock(dt);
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
      if (!layout()) return;
      if (state === 'pre' || state === 'intro' || state === 'goal') frameAll(true);
      else frameHolder(true);
    });
  }).observe(arena);

  /* ------------------------------------------------------------------------
     Intro: teams line up, then jog out to their positions
     ------------------------------------------------------------------------ */
  function intro() {
    layout();
    const homeIds = Object.keys(SQUAD);
    if (!RM) {
      homeIds.forEach((id, i) => {
        const e = ents[id];
        if (L.portrait) { e.a = 50; e.c = 6 + i * 2.6; } else { e.a = 24 + i * 2.6; e.c = 52; }
      });
      OPPS.forEach((o, i) => {
        const e = ents[o.id];
        if (L.portrait) { e.a = 55; e.c = 35 + i * 2.6; } else { e.a = 55 + i * 2.6; e.c = 52; }
      });
      all.forEach(e => { e.ta = e.a; e.tc = e.c; e.maxV = 13; });
    }
    updateShape('gk');
    const targets = all.map(e => [e, e.ta, e.tc]);
    if (!RM) {
      all.forEach(e => { e.ta = e.a; e.tc = e.c; });
      targets.forEach(([e, ta, tc], i) => setTimeout(() => { e.ta = ta; e.tc = tc; }, 700 + i * 45));
      setTimeout(() => all.forEach(e => { e.maxV = 9; }), 4200);
    }
    ball.a = SQUAD.gk.a + feet().a; ball.c = SQUAD.gk.c + feet().c;
    setTimeout(() => { ballEl.classList.remove('hidden'); ballShadowEl.classList.remove('hidden'); }, RM ? 0 : 2600);

    // camera eases out from a tight shot
    frame([{ a: 45, c: 40 }, { a: 65, c: 60 }], L.portrait ? 1.6 : 1.25, true);
    requestAnimationFrame(() => requestAnimationFrame(() => frameAll()));

    state = 'pre';
    ents.gk.el.classList.add('kick');
    showCard('gk', true);
    stadium.classList.add('ready');
    setTimeout(() => say('Floodlights on at Estadio Pura Vida. Both teams are out.'), 600);
    setTimeout(() => { if (state === 'pre') say('The keeper has the ball. Press Kick off to start the play.'); }, 3600);
    start();
  }

  /* ------------------------------------------------------------------------
     Scouting report reveal
     ------------------------------------------------------------------------ */
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', intro);
  else intro();

  // handy for debugging in the console
  window.SGB = { Sound, ents, ball, get state() { return state; }, pass, shoot, kickoff, replay, layout: () => L };
})();
