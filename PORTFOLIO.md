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
- **Audience:** coaching / football recruiters first, tech recruiters second.

Live URL (GitHub Pages, deploys on push to `master`): https://sebasgamboa27.github.io

---

## 2. Preview locally

```bash
cd sebasgamboa27.github.io
python3 -m http.server 8000
# open http://localhost:8000
```

Sound starts after the first click (browser rule). `localStorage` keys used:
`sgb-scouted` (which cards a visitor has seen), `sgb-muted`.
To reset the "Scouted x/11" counter: DevTools → Application → Local Storage → clear.

---

## 3. File map

| File | What it holds |
|---|---|
| `index.html` | Page skeleton: scoreboard, pitch containers, card panel, **the whole scouting report (static HTML)**, contact block, footer. |
| `assets/match/app.js` | Everything interactive: **play card content (`CARDS`)**, squad/pass graph, 3D projection, player & ball physics, camera, goal celebration, confetti, synthesized crowd sound. |
| `assets/match/style.css` | All styles: stadium, pitch, sprites, card panel, goal FX, scouting report, responsive rules. |
| `images/*.jpg`, `images/pathfinder.mp4` | Side-project thumbnails used in the report and the RW card. |
| `assets/css`, `assets/js`, `assets/sass`, `assets/webfonts`, `images/bg.jpg`, `images/overlay.png`, `images/pathfinder*.gif` | **Unused** leftovers from the old HTML5 UP template. Safe to delete. |

---

## 4. Where content lives — ⚠️ two places

Most facts appear **twice**: once in a play card (`app.js`) and once in the report (`index.html`).
When a fact changes, update both. Use this table:

| Topic | Play card (`app.js` → `CARDS.<id>`) | Report section (`index.html`) |
|---|---|---|
| Intro / summary | `gk` | `.r-hero` (name, role line, lede, chips, stats) |
| Academia Soccer Campos | `lcb` | 01 On the pitch → "Soccer Coach" feature card |
| Licencia C, AI-103, Udemy certs | `rcb` | 01 → "Licencia C — UNAFUT" card · 06 → "Licenses & certifications" card |
| Player development / student-athletes | `lb` | 02 Coaching toolkit → "Student-athlete support" |
| Education (TEC → ULACIT) | `rb` | 06 → "Education" card |
| Coaching toolkit (skills) | `cdm` | 02 Coaching toolkit (3 columns) |
| Konrad Group (current job, detail) | `lcm` | 03 → Konrad Group timeline entry |
| Full software career (5 jobs) | `rcm` | 03 Off the pitch: software career (timeline) |
| Mundo Soccer & 2 Toques, WC 2026 Predictor | `lw` | 01 → two "Creator" cards |
| Tech stack + side projects | `rw` | 04 Tech stack · 05 Side projects |
| What I bring + languages | `st` | 06 → "Languages" card |
| Contact | `goal` card (built in `CARDS.goal`) | `.contact` block |

Other places text appears:
- **LED board** scrolling text → `BOARD_TEXT` / `BOARD_GOAL` in `app.js`.
- **Card option labels / pitch tags** → `SQUAD.<id>.tag` (short tag above the player) and
  `SQUAD.<id>.topic` (subtitle on the pass button).
- **Commentary ticker** → `COMM` (per pass type) and `SHOTS[].pre/.post` in `app.js`.
- **Contact links** → `LINKS` in `app.js` **and** the `.contact .socials` block in `index.html`.
- **Page title / meta description** → `<head>` of `index.html`.

---

## 5. The play: squad, cards & pass graph

Positions are in metres on a 105 × 68 pitch (`a` = distance up the pitch, `c` = across).
Defined in `SQUAD` (`app.js`).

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

Pass graph (`EDGES`), each arrow is a clickable option:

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

**Coaching**
- Soccer Coach, Academia Soccer Campos — 2026–Present, Costa Rica. Led by Andrey Campos
  (former Costa Rican First Division player). Plans and runs team/individual practice, training
  and competition sessions; designs age-appropriate drills; monitors each player's progress;
  promotes discipline, sportsmanship and a safe environment; communicates with parents.
- **Licencia C — UNAFUT** (coaching license, held).
- Core skills, coaching: practice & training planning, individual player development, game
  strategy & tactics, competition preparation, conditioning programs, performance monitoring.
- Core skills, student-athlete support: academic progress monitoring, mentoring & motivation,
  sportsmanship & team culture, safe practice environment, communication with families & staff.
- Transferable: leadership & teamwork, organization & scheduling, data-driven performance
  tracking, bilingual communication, video-analysis tools.

**Soccer × tech projects**
- Mundo Soccer & 2 Toques (2026–Present, independent): soccer news/community site + field-booking
  platform. **Sebastián does everything: product design, full-stack development and architecture
  decisions.**
- World Cup 2026 Predictor (2026, personal): score-prediction web app.

**Software career**
- Full-Stack Developer II, Konrad Group — Mar 2026–Present, San José. React, Angular, Python;
  AI development; completed Microsoft's Azure AI training and passed the AI-103 exam; agile team.
- Web Developer, Granicus — May 2025–Feb 2026. Vanilla HTML/JS/advanced CSS, Figma, Docker, Scrum.
- Software Engineer, Kyndryl — Sep 2022–May 2025. Python, Go, MongoDB, Docker, Kubernetes,
  HashiCorp Vault cluster admin, cross-functional teams.
- Software Developer, IBM — Jun 2021–Sep 2022. Angular, Python, MongoDB, SQL, Docker, client-facing.
- Web Developer, Presidencia de la República — Nov 2020–Jun 2021. Angular + SQL Server,
  Azure AD, Python cron automation.

**Certifications**
- Microsoft Certified: Azure AI Apps and Agents Developer Associate (AI-103)
- Udemy: Complete Python Developer in 2021 · Python REST APIs with Flask, Docker & AWS DevOps ·
  Unit Testing & TDD in Python · Kubernetes Mastery · Microservices Architecture

**Education** (in this order)
1. Computer Science — TEC (Instituto Tecnológico de Costa Rica)
2. Bachelor's in Computer Engineering — ULACIT, San José — in progress (current)

**Languages:** Spanish (native) · English (professional / fluent) · French (beginner)

**Side projects (GitHub):** PathFinding Visualizer, Poker Tournament Results, Tic Tac Toe AI,
Online Piano, Genetic Maze Solver, Ray Tracing Illumination, Sorting Visualizer.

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
| `--accent` | `#dcaacb` (dusty mauve) | **Only** interactive/key highlights: pass rings, pass trail, CTA buttons, title highlight words, stat numbers, clock |
| `--on-accent` | `#2a0a22` | Text on accent backgrounds |
| `--red` / `--red-d` | `#7a1a52` / `#3f0c31` | Badges: LIVE, "New" (wine, despite the name) |
| `--ink`, `--ink-2`, `--ink-3` | off-white with a pink cast | Text, secondary text, muted labels |

Colour coding on the pitch (`KITS` in `app.js`):
- **Our team** = wine shirts `#8c215f`, white numbers.
- **Our keeper** = accent mauve (the start of every play).
- **Opponents** = yellow `#e8c23f` with dark numbers; their keeper in black `#24202a` with yellow
  numbers. Scorebug crest for RIV is yellow too (`.crest.away` in `style.css`). Yellow is the one
  deliberate extra hue: it only lives on the opposition.
- Pitch = dark violet `#3a1442 → #250c2b` with soft pink-white lines. Ball stays white.
- Skin/hair tones are the only other colours (natural, not decorative).

Images: project screenshots get a **light wine tint** (overlay `opacity: 0.5`, image
`grayscale(0.45)`) so their own colours still show through, and full colour on hover
(`.proj .media::before`, `.mini::before`). Raise the opacity/grayscale to tint harder, lower to soften.

---

## 8. How to make common changes

**Change a card's text** → edit `CARDS.<id>` in `app.js` (plain HTML template strings), then the
matching report block in `index.html` (see section 4).

Card building blocks (CSS classes already styled):
`p.k` kicker · `h2.t` title (`<em>` = accent highlight) · `p.m` meta line · `p.p` paragraph ·
`ul.b` bullets · `ul.chips` / `ul.chips.hl` (wine-highlighted) tags · `div.facts > div.fact` stat tiles ·
`div.jobs > div.job` (h4 + `.when` + p) · `ul.checks` with `span.status` pills ·
`div.langs` (use `lang(name, %, level)`) · `p.quote`.

**Change what a pass leads to** → `EDGES` in `app.js`. Pass types available: `short`, `driven`,
`long`, `inside`, `line`, `through`, `cross` (each has its own height/speed/commentary).

**Move a player** → `SQUAD.<id>.a / .c` (metres). Keep ~5 m from opponents (`OPPS`).

**Rename a pitch tag / pass-button subtitle** → `SQUAD.<id>.tag` / `.topic`.

**Add a contact method** → `LINKS` + `ICON` + `CARDS.goal` in `app.js`, and `.contact .socials`
in `index.html`.

**LED board text** → `BOARD_TEXT` in `app.js`.

**Colors** → CSS variables at the top of `style.css` (see section 7b). Kit colours are in `KITS`,
the pitch surface in `layout()` (`pitch.style.backgroundImage`), confetti in `confetti()` — all in `app.js`.
**Fonts:** Barlow Condensed (display) + Barlow (body) from Google Fonts.

**Sound levels** → `Sound` module in `app.js`: `ambience()` gain `0.36`, `cheer(p)`, `goal()`.
Master gain `0.72` → compressor → tanh soft-clip. Measured: ambience ≈ −26 dB, pass cheer
−14 to −16 dB, goal roar ≈ −13 dB, peak −2.9 dBFS (no clipping).

---

## 9. Technical notes & gotchas

- **Animate transforms/opacity only.** Players, ball and camera move via `transform` every frame;
  the loop pauses when the stadium is off-screen or the tab is hidden. Verified steady 60 fps
  (median & p95 16.7 ms) including the goal celebration.
- **Class names on pitch sprites must not collide with card/report classes.** A collision
  (`.opt` used for both card buttons and players) once gave every highlighted player the button's
  100%-wide styles → a lime band across the pitch. Pitch-only classes now: `pick`, `lit`,
  `holder`, `kick`, ball inner `.bb`.
- **No `backdrop-filter` on the card panel** — expensive over the animated pitch; the card is
  ~96% opaque instead.
- The pitch is a CSS 3D plane; sprites are 2D elements placed with the same perspective math
  (`project()` in `app.js`). If you change the tilt/perspective in `layout()`, sprites follow
  automatically.
- Responsive: phones get a flatter tilt, bigger players and a closer camera (`L.narrow`).
- `prefers-reduced-motion` shortens/disables motion; the game still works.
- Debug handle in the console: `SGB` (`SGB.kickoff()`, `SGB.pass('lcb')`, `SGB.shoot('chip')`,
  `SGB.replay()`, `SGB.state`).

---

## 10. Backlog / open items

- [ ] Add coaching-safety certifications **once completed** (previously listed as "to complete
      before hire": CPR/First Aid, Concussion Training, Heat Illness Prevention, Sudden Cardiac
      Arrest, NFHS Fundamentals of Coaching). Put them in `CARDS.rcb` and report section 06.
- [ ] TEC entry: add years / wording if wanted (currently "Computer Science — TEC", no dates).
- [ ] Konrad AI work: add specifics (what was built) if/when shareable.
- [ ] Optional: links for Mundo Soccer, 2 Toques and the WC 2026 Predictor once public.
- [ ] Optional: delete unused old-template assets (see section 3).
- [ ] Commit & push to `master` to publish (nothing pushed yet).

---

## Changelog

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
