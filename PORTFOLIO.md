# Portfolio — working notes

Living document for **sebasgamboa27.github.io**. Read this first before changing anything:
it explains what the site is, where every piece of content lives, the rules the content follows,
and what has changed so far. **Add an entry to the [Changelog](#changelog) with every change.**

---

## 1. What the site is

A one-page portfolio aimed at **football / soccer coaching jobs** that still shows the full
software career.

- **The match (top of page):** a night-match pitch in 3D. The visitor kicks off with the
  goalkeeper and passes up the pitch. Each player they pass to opens a **card** about Sebastián.
  Different pass choices lead to different cards. The striker shoots, a goal is scored
  (crowd roar, confetti, "¡GOOOL!") and the final card is the contact card.
- **The scouting report (below):** the full CV as a normal scrolling page, for recruiters who
  skip the game. Everything in the cards is also here, in more detail.
- **The match is a real simulation:** deterministic, with utility-AI opponents. Section 06 of the
  report explains it briefly; `?debug=1` shows it working.
- **Audience:** coaching / football recruiters first, tech recruiters second.

Live URL (GitHub Pages, deploys on push to `master`): https://sebasgamboa27.github.io

---

## 2. Preview locally

```bash
cd sebasgamboa27.github.io
python3 -m http.server 8000 --bind 127.0.0.1
# open http://localhost:8000         (add ?debug=1 for the debug view)
npm test                             # engine + content tests (Node 22+, no install needed)
```

Sound starts after the first click (browser rule). `localStorage` keys used:
`sgb-scouted` (which cards a visitor has seen), `sgb-muted`.
To reset the "Scouted x/11" counter: DevTools → Application → Local Storage → clear.

The page uses ES modules, so it must be served over http (opening `index.html` as a file won't run the match).

---

## 3. File map

| File | What it holds |
|---|---|
| `index.html` | Page skeleton: scoreboard + HUD, pitch containers, card panel, **generated** report and modulepreload list (between `<!-- … :start -->` / `:end` markers; don't hand-edit those parts). |
| `assets/match/content/profile.js` | **All facts** (single source of truth): role, jobs, stack, projects, certs, education, engine blurb, contact. |
| `assets/match/content/cards.js` | Play cards, pitch tags/topics, commentary, shot labels, LED board text. Reads facts from `profile.js`. |
| `assets/match/content/report.js` | Renders the scouting report from `profile.js` (used by the build script, not by the browser). |
| `assets/match/main.js` | Boot, fixed-timestep loop, input → commands, sim events → sound/cards/ticker. |
| `assets/match/sim/` | The simulation (pure logic, no DOM; runs in Node). See `README.md`. |
| `assets/match/render/` | Perspective maths, pitch/goals/LED board, sprites, camera, trail, effects. |
| `assets/match/ui/`, `audio/` | Card panel, ticker, scroll reveal, icons, storage; synthesized sound. |
| `assets/match/debug/` | `?debug=1` overlay + panel (downloaded only in debug mode). |
| `assets/match/style.css` | All styles. |
| `tools/build-report.mjs` | Writes the report + modulepreload list into `index.html`. `--check` fails if stale. |
| `tools/cv/cv.html` | Source of `Sebastian-Gamboa-Bolanos-CV.pdf` (print to PDF from Chrome: A4, no margins, background graphics on). |
| `Sebastian-Gamboa-Bolanos-CV.pdf` | The CV linked from the HUD, the report hero, the contact block and the goal card. |
| `tests/*.test.mjs` | `node --test`: determinism (golden hashes), AI rules, projection, content. |
| `.github/workflows/test.yml` | Runs the tests on Linux, Windows and macOS on every push. Pages still deploys from `master`. |
| `docs/ai-refactor.md` | Write-up: from if/else to utility AI, and how determinism works. |
| `images/*.jpg` + `*.avif` | Project thumbnails (resized; AVIF with JPEG fallback). `pathfinder.mp4` (≈450 KB, plays only when in view). `og.jpg` = link preview. |

---

## 4. Where content lives — one place

Facts live **only** in `assets/match/content/profile.js`. The play cards (`cards.js`) and the
report (`report.js`) both read from it. After editing `profile.js`:

```bash
node tools/build-report.mjs     # regenerates the report inside index.html
npm test                        # includes a check that index.html is up to date
```

| Topic | `profile.js` key | Play card (`CARDS.<id>`) | Report section |
|---|---|---|---|
| Intro / summary | `hero`, `role` | `gk` | hero (name, role, lede, chips, CV button, stats) |
| Academia Soccer Campos | `coaching` | `lcb` | 01 On the pitch → feature card |
| UNAFUT C Licence, AI-103, Udemy | `licence`, `certs` | `rcb` | 01 → licence card · 07 → certifications |
| Player development | `toolkit.studentAthleteNote`, `toolkit.studentAthlete` | `lb` | 02 Coaching toolkit |
| Education (TEC → ULACIT) | `education` | `rb` | 07 → Education |
| Coaching toolkit | `toolkit` | `cdm` | 02 Coaching toolkit |
| Konrad Group | `jobs[0]` | `lcm` | 03 timeline |
| Full software career | `jobs` (`summary` for cards) | `rcm` | 03 timeline |
| Mundo Soccer & 2 Toques, WC Predictor | `footballProjects` | `lw` | 01 → creator cards |
| Tech stack + featured projects | `stack`, `projects` | `rw` | 04 Tech stack · 05 Side projects |
| What I bring + languages | `toolkit.closing`, `languages` | `st` | 07 → Languages |
| How the match works | `engine` | — | 06 How this match works |
| Contact | `contact`, `links` | `goal` | contact block + footer |

Text that isn't a fact (in `cards.js`): pitch tags/topics `TAGS`, pass labels, commentary `COMM`,
shot texts `SHOT_TEXT`, ticker lines `TICKER`, LED board `BOARD_TEXT` / `BOARD_GOAL`.
Page `<title>` / meta / og tags: `<head>` of `index.html` (hand-edited).

---

## 5. The play: squad, cards & pass graph

Positions are in metres on a 105 × 68 pitch (`a` = distance up the pitch, `c` = across).
Defined in `FORMATION` (`sim/world.js`); tags/topics in `TAGS` (`content/cards.js`).

| id | # | Position | Pitch tag | Card |
|---|---|---|---|---|
| gk | 1 | Goalkeeper | Intro | Who I am (start) |
| lcb | 4 | Center-Back | Coaching | Coaching at Academia Soccer Campos |
| rcb | 5 | Center-Back | Licenses | Licenses & certifications |
| lb | 3 | Left-Back | Development | Developing players, not just teams |
| rb | 2 | Right-Back | Education | From TEC to ULACIT |
| cdm | 6 | Holding Mid | Toolkit | The coaching toolkit |
| lcm | 8 | Central Mid | Dev · Now | Konrad Group |
| rcm | 10 | Playmaker | Dev · Career | Where I learned the game (all 5 jobs) |
| lw | 11 | Left Wing | Soccer × Tech | Soccer × tech |
| rw | 7 | Right Wing | Tech Stack | Tech stack & side projects |
| st | 9 | Striker | The Finish | Ready to make the difference → shot |

Pass graph (`EDGES` in `sim/world.js`), each arrow is a clickable option:

```
gk  → lcb (short) | rcb (short) | cdm (long ball)
lcb → lb  (short) | cdm (driven)
rcb → rb  (short) | cdm (driven)
lb  → lcm (inside) | lw (down the line)
rb  → rcm (inside) | rw (down the line)
cdm → lcm (short) | rcm (short)
lcm → lw  (through) | st (through)
rcm → rw  (through) | st (through)
lw  → st  (cross)
rw  → st  (cross)
st  → shot: curl top corner | drill low & hard | Panenka chip
```

A route shows ~5–6 of the 11 cards; the "Scouted x/11" counter and "New" badges encourage replays.

---

## 6. Facts sheet (source of truth)

Only facts listed here go on the site. If something is not here, ask before adding it.
`content/profile.js` must match this list.

**Identity**
- Sebastián Gamboa Bolaños — goal scorer name in the game: **"Sebas"**
- Role line: **Soccer Coach · Athletic Specialist · Full-Stack Developer**
- San José, Costa Rica

**Contact**
- Phone: +506 8390-3321 (`tel:+50683903321`)
- Email: gamboasebas@gmail.com
- LinkedIn: https://www.linkedin.com/in/sebasti%C3%A1n-gamboa-bola%C3%B1os-32a310212/
- GitHub: https://github.com/sebasgamboa27
- Instagram: https://www.instagram.com/sebastian_gamboa27/
- CV: `Sebastian-Gamboa-Bolanos-CV.pdf` (software-engineer CV, see `tools/cv/cv.html`)

**Coaching**
- Soccer Coach, Academia Soccer Campos — 2026–Present, Costa Rica. Led by Andrey Campos
  (former Costa Rican First Division player). Plans and runs team/individual practice, training
  and competition sessions; designs age-appropriate drills; monitors each player's progress;
  promotes discipline, sportsmanship and a safe environment; communicates with parents.
- **UNAFUT C Licence (Licencia C)** — soccer coaching license, held. Written this way (UK spelling
  for the licence name) so non-Costa Rican readers understand it. Don't claim it equals any
  UEFA licence.
- Core skills, coaching: practice & training planning, individual player development, game
  strategy & tactics, competition preparation, conditioning programs, performance monitoring.
- Core skills, student-athlete support: academic progress monitoring, mentoring & motivation,
  sportsmanship & team culture, safe practice environment, communication with families & staff.
- Transferable: leadership & teamwork, organization & scheduling, data-driven performance
  tracking, bilingual communication, video-analysis tools.

**Soccer × tech projects**
- Mundo Soccer & 2 Toques (2026–Present, independent): soccer news/community site + field-booking
  platform. **Sebastián does everything: product design, full-stack development and architecture
  decisions.** Not public yet (no links/screenshots).
- World Cup 2026 Predictor (2026, personal): score-prediction web app. Not public yet.

**Software career**
- Full-Stack Developer II, Konrad Group — Mar 2026–Present, San José. React, Angular, Python;
  **Applied AI (Azure AI, LLM agents)**; completed Microsoft's Azure AI training and passed the
  AI-103 exam; agile team.
- Web Developer, Granicus — May 2025–Feb 2026. Vanilla HTML/JS/advanced CSS, Figma, Docker, Scrum.
- Software Engineer, Kyndryl — Sep 2022–May 2025. Python, Go, MongoDB, Docker, Kubernetes,
  HashiCorp Vault cluster admin, cross-functional teams.
- Software Developer, IBM — Jun 2021–Sep 2022. Angular, Python, MongoDB, SQL, Docker, client-facing.
- Web Developer, Presidencia de la República — Nov 2020–Jun 2021. Angular + SQL Server,
  Azure AD, Python cron automation.

**Tech stack** (years used at work come from the jobs above)
- Professional: Python 2020–now · TypeScript/JavaScript 2020–now · Angular 2020–22, 2026–now ·
  React 2026–now · Go 2022–25 · MongoDB 2021–25 · SQL/SQL Server 2020–22 · Docker 2021–26 ·
  Kubernetes 2022–25 · HashiCorp Vault 2022–25 · Azure AD 2020–21 · Azure AI 2026–now · Figma 2025–26
- Academic / personal: **C / C++ (university coursework)** · Java · Node.js

**Certifications**
- Microsoft Certified: Azure AI Apps and Agents Developer Associate (AI-103)
- Udemy: Complete Python Developer in 2021 · Python REST APIs with Flask, Docker & AWS DevOps ·
  Unit Testing & TDD in Python · Kubernetes Mastery · Microservices Architecture

**Education** (in this order)
1. Computer Science — TEC (Instituto Tecnológico de Costa Rica)
2. Bachelor's in Computer Engineering — ULACIT, San José — in progress (current)

**Languages:** Spanish (native) · English (professional / fluent) · French (beginner)

**Side projects (GitHub, all 2020)** — descriptions checked against the code
- Featured: **PathFinding Visualizer** (4-connected grid; A* with Euclidean heuristic, Dijkstra,
  BFS, DFS; random-wall mazes — the "recursive division" in the repo is an empty stub, don't claim
  it) · **Tic Tac Toe AI** (minimax; difficulty = search-depth limit; no alpha-beta) ·
  **Genetic Maze Solver** (genome = 4×4 next-move weights given the last move, a first-order
  Markov chain, + battery/camera levels; fitness = closeness to the exit, (30 − d) / 30;
  mating pool weighted by fitness²; single-point crossover; no mutation) · **2D Ray-Traced Lighting** (repo/PDF say "Path
  Tracing"; rays from the player against wall segments, distance falloff, a reflection pass).
- Other: Online Piano · Poker Tournament Results · Sorting Visualizer.

---

## 7. Content rules (from Sebastián's feedback)

1. **Only things actually done.** No "ready to complete", "planned", "able to pass" items.
   Pending items wait in the [Backlog](#10-backlog--open-items) until they're done.
2. **Recruiter-relevant, not personal.** Nothing about personal fitness routines, triathlon
   training, Strava/Apple Health, etc. Every line should matter to someone hiring a coach.
3. **Dev is part of the identity.** The role line includes Full-Stack Developer; the software
   career stays complete (all 5 jobs).
4. **Own the work accurately.** Mundo Soccer & 2 Toques are fully his (design + dev + architecture).
5. Don't invent descriptions of credentials (e.g. what the license "teaches"). State the fact.
6. **Ask, don't assume.** If a fact or a scope call isn't clear, ask Sebastián first.
7. The **coaching site stays coaching-first**. The engineer-first items from the recruiter review
   (a separate engineering page, football/UK spelling everywhere, relocation lines) were
   deliberately left out.

---

## 7b. Palette & colour coding — "sangre de toro"

One primal tone (deep wine-violet), one accent, neutrals. **Everything returns to the wine.**
Don't introduce new hues; if something needs to stand out, use the accent, and use it sparingly.

| Token (`style.css :root`) | Value | Used for |
|---|---|---|
| `--bg` / `--bg-2` | `#0d0510` / `#150818` | Page and section backgrounds (near-black violet) |
| `--wine` | `#4f1240` | **Primal tone**: glows, gradients, duotones |
| `--wine-d` | `#33092a` | Deep wine shadows |
| `--wine-hi` | `#8c215f` | Structure: bullets, timeline, tag pills, section numbers, commentary label, our kits |
| `--accent` | `#dcaacb` (dusty mauve) | **Only** interactive/key highlights: pass rings, pass trail, CTA buttons (Kick off, Scouting report, Download CV), title highlight words, stat numbers, clock |
| `--on-accent` | `#2a0a22` | Text on accent backgrounds |
| `--red` / `--red-d` | `#7a1a52` / `#3f0c31` | Badges: LIVE, "New" (wine, despite the name) |
| `--ink`, `--ink-2`, `--ink-3` | off-white with a pink cast | Text, secondary text, muted labels |

Colour coding on the pitch (`KITS` in `render/sprites.js`):
- **Our team** = wine shirts `#8c215f`, white numbers.
- **Our keeper** = accent mauve (the start of every play).
- **Opponents** = yellow `#e8c23f` with dark numbers; their keeper in black `#24202a` with yellow
  numbers. Scorebug crest for RIV is yellow too (`.crest.away` in `style.css`). Yellow is the one
  deliberate extra hue: it only lives on the opposition.
- Pitch = dark violet `#3a1442 → #250c2b` with soft pink-white lines. Ball stays white.
- Skin/hair tones are the only other colours (natural, not decorative).
- The debug view (`?debug=1` only) uses extra signal colours (red press, orange cover, blue
  velocity); they never appear on the normal page.

Images: project screenshots get a **light wine tint** (overlay `opacity: 0.5`, image
`grayscale(0.45)`) so their own colours still show through, and full colour on hover
(`.proj .media::before`, `.mini::before`, `.proj-mini .thumb::after`).

---

## 8. How to make common changes

**Change a fact** → edit `content/profile.js`, run `node tools/build-report.mjs`, then `npm test`.

**Change a card's layout or card-only wording** → `CARDS.<id>` in `content/cards.js` (plain HTML
template strings). Card building blocks (CSS classes already styled):
`p.k` kicker · `h2.t` title (`<em>` = accent highlight; keep `tabindex="-1"` for keyboard focus) ·
`p.m` meta line · `p.p` paragraph · `ul.b` bullets · `ul.chips` / `ul.chips.hl` tags ·
`div.facts > div.fact` stat tiles · `div.jobs > div.job` · `ul.checks` with `span.status` pills ·
`div.langs` · `p.quote` · `p.sub` small heading.

**Change what a pass leads to** → `EDGES` in `sim/world.js`. Pass types: `short`, `driven`,
`long`, `inside`, `line`, `through`, `cross` (physics in `PASS`, labels in `cards.js`).
⚠️ Any change in `sim/` changes the golden hashes in `tests/determinism.test.mjs`: if the change is
intended, update the three values.

**Move a player** → `FORMATION.<id>.a / .c` in `sim/world.js` (metres). Keep ~5 m from opponents (`OPPS`).

**Rename a pitch tag / pass-button subtitle** → `TAGS.<id>.tag` / `.topic` in `content/cards.js`.

**Add a contact method** → `links` in `profile.js` + `ICON` in `ui/icons.js` + `CARDS.goal` in
`cards.js` + `contact()` in `report.js`.

**Tune the AI** → `TUNE` in `sim/utility.js` (press distance/range, cover/mark distances,
hysteresis). Try values live with the sliders in `?debug=1` first.

**Update the CV** → edit `tools/cv/cv.html`, serve the site, open `/tools/cv/cv.html` in Chrome,
Print → Save as PDF (A4, margins None, Background graphics on) → overwrite
`Sebastian-Gamboa-Bolanos-CV.pdf`. Check it's still one page.

**Colors** → CSS variables at the top of `style.css` (see section 7b). Kit colours in `KITS`
(`render/sprites.js`), pitch surface in `applyPitch()` (`render/pitch.js`), confetti in
`render/fx.js`. **Fonts:** Barlow Condensed (display) + Barlow (body) from Google Fonts.

**Sound levels** → `audio/sound.js`: `ambience()` gain `0.36`, `cheer(p)`, `goal()`.
Master gain `0.72` → compressor → tanh soft-clip.

---

## 9. Technical notes & gotchas

- **Determinism rules for `sim/`:** no DOM, no `Math.random`, no `Math.sin/cos/exp/pow/hypot/…`
  (use `sim/dmath.js`), no `setTimeout` (use `match.after()`), no wall-clock time. A test enforces
  the `Math.*` rule. Golden hashes are identical in V8 (Node/Chrome) and JavaScriptCore (Safari).
- **Fixed timestep:** `main.js` runs as many 1/60 s ticks as real time allows (max 8 per frame;
  beyond that it drops the backlog so the page doesn't freeze) and draws with interpolation.
- **Decisions run at 4 Hz** (every 15 ticks) and immediately after events. Movement runs at 60 Hz.
- **Animate transforms/opacity only.** The loop pauses when the stadium is off-screen or the tab
  is hidden. The sim itself costs ≈10 µs per tick (Apple M4, Node).
- **Measuring fps:** headless Chrome throttles `requestAnimationFrame` (10 fps even on
  `about:blank`), so it can't measure frame rate. Use a real browser: `?debug=1` shows median/p95
  frame time live.
- **Class names on pitch sprites must not collide with card/report classes.** Pitch-only classes:
  `pick`, `lit`, `holder`, `kick`, ball inner `.bb`.
- **No `backdrop-filter` on the card panel** — expensive over the animated pitch.
- The pitch is a CSS 3D plane; sprites are 2D elements placed with the same perspective maths
  (`render/projection.js`). The trail and the debug overlay are SVGs *on* the plane, so they use
  pitch coordinates directly.
- **Report reveal can't hide content if JS fails:** `.reveal` is only hidden under
  `html.reveal-armed`, which `ui/reveal.js` (imported first) adds when it starts observing.
- **`modulepreload`** links in `<head>` are generated by the build script from `main.js`'s imports,
  so phones fetch all modules in parallel. Re-run the build after adding a module.
- Responsive: phones get a flatter tilt, bigger players and a closer camera (`L.narrow`).
  At ≤440 px wide the HUD hides the team crests and shows CV/Report as icons.
- `prefers-reduced-motion` shortens/disables motion; the game still works.
- Accessibility: the ticker is `aria-live="off"` during the walk-out and becomes `polite` at
  kick-off; keyboard users (1–3 keys, Enter) get focus moved to each new card's title.
- Console handle: `SGB` (`SGB.kickoff()`, `SGB.pass('lcb')`, `SGB.shoot('chip')`, `SGB.replay()`,
  `SGB.state`, `SGB.match.hash()`). URL params: `?debug=1`, `?seed=123`, `?autoplay=1`.
- GitHub Pages runs Jekyll, which publishes `.md` files as pages (e.g. `/PORTFOLIO.html`).
  The repo is public too: **don't commit anything private** (the recruiter review stays local,
  listed in `.git/info/exclude`).

---

## 10. Backlog / open items

- [ ] Add coaching-safety certifications **once completed** (previously listed as "to complete
      before hire": CPR/First Aid, Concussion Training, Heat Illness Prevention, Sudden Cardiac
      Arrest, NFHS Fundamentals of Coaching). Put them in `profile.js` → `certs`.
- [ ] TEC entry: add years / wording if wanted (currently "Computer Science — TEC", no dates).
- [ ] Konrad AI work: add specifics (what was built) if/when shareable.
- [ ] Links, stack and screenshots for Mundo Soccer, 2 Toques and the WC 2026 Predictor once
      public (and how the Predictor makes its predictions).
- [ ] CV summary still says "Most recently I have acquired experience in the DevOps field…"
      (kept from the October 2025 CV). Update it if Sebastián wants it to reflect Konrad.
- [ ] Real-device frame times: open `?debug=1` on a phone and a desktop and note median/p95;
      publish them in `profile.js` → `engine` if wanted.
- [ ] GitHub profile clean-up (review P1-7): drafts are in `../github-drafts/` for Sebastián to apply.
- [ ] C++ match-AI sandbox (review N1): **done** (phases 1–7, except the optional Unity viewer),
      public at https://github.com/sebasgamboa27/match-ai-sandbox, local copy in
      `~/Documents/Programming/match-ai-sandbox`. Not on this site yet: Sebastián decides whether to
      add it (and whether to publish its WebAssembly viewer with GitHub Pages).
- [x] ~~Delete unused old-template assets~~ (done 2026-12-13).
- [x] ~~Commit & push to `master` to publish~~ (already published as `03e6b77`).
- [x] Recruiter review (kept locally): everything except the role-specific items is done
      (see the 2026-12-13 v4 changelog).

---

## Changelog

### 2026-12-14 — C++ match-AI sandbox (separate repo)
- New public repo `match-ai-sandbox`: deterministic 11 v 11 simulation in C++20 (60 Hz physics and
  steering, 4 Hz decisions), a flat `decide()` refactored into a utility AI + state machines + a
  goalkeeper behaviour tree, Dear ImGui debug viewer, CLI, Catch2 tests, ASan/UBSan, clang-tidy,
  clang-format, WebAssembly build and a batch-statistics script. CI proves identical state hashes
  on GCC, Clang, MSVC, Apple Clang and WebAssembly. Nothing on this site changed; the GitHub
  profile drafts now list the repo.

### 2026-12-13 — v4: recruiter-review items applied (all except the role-specific ones)
Source: a recruiter-lens review (kept locally, not in the repo; item IDs like P1-4 refer to it).
Left out on purpose: a separate engineering page, engineer-first reframing, "soccer → football" /
UK spelling across the site, relocation lines, role-specific section order and stats.

**Engine (P1-3, P1-4, P1-5, P1-6)**
- `app.js` (1,633-line IIFE) split into ES modules: `sim/`, `render/`, `ui/`, `audio/`,
  `debug/`, `content/`, `main.js`. No build step to serve.
- **Deterministic sim:** fixed 60 Hz ticks with interpolated drawing, seeded mulberry32 RNG,
  sim-time timers instead of `setTimeout`, own polynomial sin/cos/exp, state hash (FNV-1a).
  Same golden hashes in V8 and JavaScriptCore. Layout no longer leaks into the sim (ball offset,
  line-up and celebration corner are fixed in pitch coordinates).
- **Utility AI + FSM:** opponents now press, cover, mark or hold shape, chosen 4×/s from
  response-curve scores, with one presser / one cover / one marker per receiver and hysteresis.
  Our receiver checks towards the passer. Optional **Autoplay** picks passes by safety,
  progression and space. Write-up: `docs/ai-refactor.md`.
- **Debug view `?debug=1`:** state labels, targets, velocities, press/cover/mark lines, pass
  graph, separation radii, ball Bézier control point; panel with seed, tick, hash, timers,
  pause / step / speed, live frame-time graph, tuning sliders (logged as inputs), utility tables,
  "Verify determinism" and shareable replay links that re-check the hash.
- Tests (`node --test`, 24) + GitHub Action on Linux/Windows/macOS. `README.md` rewritten.

**Content**
- Facts moved into one file (`content/profile.js`); the report is generated into `index.html`
  (`tools/build-report.mjs`), cards render from the same data. Fixes the old "two places" problem.
- Licence written as **UNAFUT C Licence (Licencia C)** everywhere (P1-9).
- Konrad: "AI development" → **Applied AI (Azure AI, LLM agents)** (P1-8).
- Tech stack grouped into **Professional** (with years from the jobs) and **Academic / personal**
  (C / C++ (university), Java, Node.js) (P0-3, P1-11).
- Side projects rewritten to match the code, with years; PathFinding, Tic Tac Toe AI, Genetic
  Maze Solver and **2D Ray-Traced Lighting** (renamed from "Ray Tracing Illumination") lead;
  Online Piano, Poker, Sorting moved to a compact "Other projects" row (P1-2). RW card minis now
  show the four featured projects.
- Intro card lists all four employers incl. Granicus (P2-6).
- New section **06 How this match works** (short: flow diagram + 4 points + links). Education is now 07.
- Footer: "Built with HTML, CSS & vanilla JS" (was "Hand-built…") + links to source and section 06.

**CV (P0-6)**
- `Sebastian-Gamboa-Bolanos-CV.pdf` rebuilt from the October 2025 software-engineer CV (same
  layout) with: Konrad Group (Mar 2026–Present), Granicus end date Feb 2026, Kyndryl end date
  May 2025, education TEC + ULACIT, AI-103, UNAFUT C Licence, tech stack grouped. One page.
- "Download CV" in the HUD, the report hero, the contact block and the goal card.

**UX, performance, hygiene (P2)**
- HUD: "Scouting report" is now the primary (accent) button, plus "Download CV" (P2-2).
  Phones ≤440 px: crests hidden, CV/Report as icons, so the scoreboard no longer overlaps.
- Name card visible ≈1 s after load on an emulated mid-range phone (card fade delay 0.5 s → 0.1 s,
  `modulepreload` for all modules) (P2-1).
- Report stays visible if JavaScript fails (`reveal-armed`) (P2-4).
- `og:image` (1200×630 screenshot), `og:url`, canonical, `twitter:card` (P2-5).
- Images resized + AVIF (poker 3.2 MB → 28 KB JPEG / 13 KB AVIF; tictac 718 → 63 / 14 KB);
  video 2.2 MB → 446 KB, downloads only when scrolled into view (P2-7).
- Deleted unused template files: `assets/css`, `assets/js`, `assets/sass`, `assets/webfonts`,
  `images/bg.jpg`, `images/overlay.png`, both `pathfinder*.gif` (≈32 MB) (P2-8).
- Accessibility: silent ticker during the walk-out, focus moves to each new card (P2-14).
- Backlog tidied (P2-13).

### 2026-12-13 — v3.1: lighter image tint, yellow opponents
- Project screenshots: wine tint made lighter (overlay 0.85 → 0.5, grayscale 1 → 0.45) so the
  images' own colours show through; still full colour on hover.
- Opposition kits changed from grey to **yellow** (keeper in black with yellow numbers); RIV
  scorebug crest yellow to match.

### 2026-12-13 — v3: "sangre de toro" colour scheme
- Whole site moved to one primal **wine-violet** with a single **dusty-mauve accent** and neutral
  greys (see section 7b). Removed lime, red, blue, green, orange and the rainbow tech-stack dots.
- Pitch is now dark violet with soft lines; our team in wine, our keeper in mauve, opponents grey.
- Crowd, floodlights, LED board, scoreboard, goal celebration and confetti recoloured to match.
- Structural details (bullets, timeline, tags, section numbers, commentary label) use `--wine-hi`
  so the accent stays rare.
- Project screenshots shown as a wine duotone; real colours on hover.
- CSS variable `--volt` renamed to `--accent`; card chip class `.chips.volt` renamed `.chips.hl`.

### 2026-12-12 — v2: content revision for recruiters
- Role line now **Soccer Coach · Athletic Specialist · Full-Stack Developer** (report hero, intro
  card, meta description, LED board).
- **Removed** all personal-fitness content: Strength & Conditioning card/section, "750 m swim leg"
  stat, triathlon, Strava/Apple Health, "own conditioning" from the summary.
- **Removed** unfinished items: "ready to complete before hire" certs, "able to pass background
  checks", "pursuing a coaching license", "Background-check ready" chip/fact.
- **Added Licencia C — UNAFUT** (held): stats strip, hero chip, intro card, "On the pitch" card,
  certifications card (play + report).
- Certifications now: Licencia C UNAFUT + Microsoft AI-103 + the 5 Udemy certs.
- **Konrad Group** expanded: React, Angular, Python, AI development, Azure AI training + AI-103
  exam. `lcm` card is now Konrad-only.
- Career card (`rcm`) now lists **all 5 jobs** incl. Konrad and Granicus.
- **Mundo Soccer & 2 Toques**: "Designer … with a developer" → "Creator … I own both end to end:
  product design, full-stack development and architecture decisions."
- **Education**: TEC (Computer Science) first, then ULACIT (Computer Engineering, in progress).
  Became its own card (`rb`, replacing Strength & Conditioning).
- `lb` card refocused on player development & student-athletes.
- **Phone added**: +506 8390-3321 on the goal card and the contact block.
- Summary rewritten for coaching recruiters (license, academy, 5+ yrs engineering at
  IBM/Kyndryl/Granicus/Konrad, builds soccer platforms).
- Created this file.

### 2026-12-12 — v1: matchday rebuild
- Replaced the HTML5 UP "Massively" template with the interactive match + scouting report.
- 3D pitch, 22 animated players, branching pass graph (11 cards), 3 shot types, goal
  celebration (net ripple, "¡GOOOL!", confetti, team celebration, scoreboard), replay.
- Synthesized crowd audio (ambience, pass cheers, goal roar, claps, whistle, kicks) + mute.
- Scouting report with all coaching + dev experience, side projects, contact.
- Tested in headless Chrome at 1440×900, 1280×720, 768×1024 and 390×844.
- Decisions: newer coaching CV used where CVs conflicted; Twitter/Facebook dropped; goal
  scorer shown as "Sebas".
