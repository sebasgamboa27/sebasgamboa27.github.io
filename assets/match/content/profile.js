// @ts-check
/* Single source of truth for everything the site says about Sebastián.
   Both the play cards (cards.js, in the browser) and the scouting report (report.js, rendered
   into index.html by `node tools/build-report.mjs`) read from here.
   Rules (PORTFOLIO.md §7): only things actually done or held; recruiter-relevant; no guessing. */

export const LICENCE = 'UNAFUT C Licence (Licencia C)';

export const profile = {
  name: { first: 'Sebastián', last: 'Gamboa Bolaños', short: 'Sebas' },
  role: 'Soccer Coach · Athletic Specialist · Full-Stack Developer',
  location: 'San José, Costa Rica',

  links: {
    phone: { href: 'tel:+50683903321', label: '+506 8390-3321' },
    email: { href: 'mailto:gamboasebas@gmail.com', label: 'Email' },
    linkedin: { href: 'https://www.linkedin.com/in/sebasti%C3%A1n-gamboa-bola%C3%B1os-32a310212/', label: 'LinkedIn' },
    github: { href: 'https://github.com/sebasgamboa27', label: 'GitHub' },
    instagram: { href: 'https://www.instagram.com/sebastian_gamboa27/', label: 'Instagram' },
    cv: { href: 'Sebastian-Gamboa-Bolanos-CV.pdf', label: 'Download CV', note: 'PDF' },
    source: { href: 'https://github.com/sebasgamboa27/sebasgamboa27.github.io', label: 'Source code' },
    aiDoc: { href: 'https://github.com/sebasgamboa27/sebasgamboa27.github.io/blob/master/docs/ai-refactor.md', label: 'How the AI was rebuilt' },
  },

  hero: {
    eyebrow: 'Scouting report · 2026',
    lede: `Soccer coach at Academia Soccer Campos, holding the ${LICENCE}, committed to developing players’ technical skills,
      game understanding and character. Alongside the pitch, I bring 5+ years of software engineering at IBM, Kyndryl,
      Granicus and Konrad Group, where I learned to plan structured work, communicate clearly, set measurable goals and
      monitor performance with data. I also design and build soccer platforms end to end.`,
    chips: ['San José, Costa Rica', 'Bilingual · English / Spanish', LICENCE],
    stats: [
      { b: '2026', t: 'Coaching at Academia Soccer Campos' },
      { b: '5+', t: 'Years in professional agile, cross-functional teams' },
      { b: '3', t: 'Languages: Spanish, English, French' },
      { b: 'C Licence', t: 'UNAFUT soccer coaching license (Licencia C)' },
    ],
  },

  coaching: {
    when: '2026 — Present',
    title: 'Soccer Coach',
    org: 'Academia Soccer Campos',
    where: 'Costa Rica',
    quote: 'Led by Andrey Campos, former Costa Rican First Division player.',
    bullets: [
      'Organize, prepare and conduct team and individual practice, training and competition sessions under the guidance of a former first-division professional.',
      'Design and implement age-appropriate drills, technical exercises and conditioning routines to improve players’ athletic performance, ball control, passing and game understanding.',
      'Monitor each player’s progress and give individual feedback, supporting their development as athletes and as students.',
      'Promote discipline, sportsmanship and a safe, positive training environment; communicate with parents about player progress and schedules.',
    ],
  },

  licence: {
    name: LICENCE,
    issuer: 'UNAFUT',
    where: 'Costa Rica',
    text: 'Soccer coaching license issued by UNAFUT, Costa Rica.',
  },

  footballProjects: [
    {
      when: '2026 — Present',
      title: 'Mundo Soccer & 2 Toques',
      kind: 'Independent project',
      where: 'Costa Rica',
      text: 'A soccer news and community website and a soccer field-booking platform for local players and teams. I own both end to end: product design, full-stack development and architecture decisions.',
    },
    {
      when: '2026',
      title: 'World Cup 2026 Predictor',
      kind: 'Personal project',
      where: 'Online',
      text: 'Built a World Cup 2026 score-prediction web app, combining soccer knowledge of teams, form and tactics with match analysis for fans.',
    },
  ],

  toolkit: {
    studentAthleteNote: 'I study, work full-time and coach, so I understand the balance between academics and athletics that student-athletes manage every week.',
    closing: 'A licensed coach with an engineer’s discipline: structured sessions, clear communication, measurable goals and data-driven player development.',
    coaching: ['Team practice & training planning', 'Individual player development', 'Game strategy & tactics', 'Competition preparation', 'Conditioning programs & training routines', 'Athletic performance monitoring'],
    studentAthlete: ['Academic progress monitoring', 'Mentoring & motivation', 'Sportsmanship & team culture', 'Safe practice environment', 'Communication with families & staff'],
    transferable: ['Leadership & teamwork', 'Organization & scheduling', 'Data-driven performance tracking', 'Bilingual communication (English / Spanish)', 'Digital & video-analysis tools'],
  },

  jobs: [
    {
      when: 'Mar 2026 — Present', company: 'Konrad Group', loc: 'San José, Costa Rica', title: 'Full-Stack Developer II',
      bullets: [
        'Full-stack development of client web solutions with React, Angular and Python.',
        'Applied AI (Azure AI, LLM agents): completed Microsoft’s Azure AI training and passed the AI-103 exam, earning Microsoft Certified: Azure AI Apps and Agents Developer Associate.',
        'Work in an agile team, planning in short cycles and giving and receiving feedback constantly — the same rhythm used in weekly training plans.',
      ],
      chips: ['React', 'Angular', 'Python', 'Azure AI', 'LLM agents', 'Agile'],
      summary: 'Client web solutions with React, Angular and Python; applied AI with Azure AI and LLM agents (AI-103 certified).',
    },
    {
      when: 'May 2025 — Feb 2026', company: 'Granicus', loc: 'Costa Rica', title: 'Web Developer',
      bullets: [
        'Developed client websites using vanilla HTML, JavaScript and advanced CSS features.',
        'Used design tools like Figma to adapt and implement designs for new and existing client websites.',
        'Used Docker to set up containers and development environments.',
        'Followed Scrum methodology, organizing goals, sessions and reviews with the team to deliver client websites on schedule.',
      ],
      chips: ['HTML', 'JavaScript', 'CSS', 'Figma', 'Docker', 'Scrum'],
      summary: 'Client websites in HTML, JavaScript and advanced CSS; Figma designs to production; Docker; Scrum.',
    },
    {
      when: 'Sep 2022 — May 2025', company: 'Kyndryl', loc: 'Costa Rica', title: 'Software Engineer',
      bullets: [
        'Developed and automated complex workflows using Python, Golang and MongoDB, optimizing operational efficiency across multiple projects.',
        'Designed and implemented containerized applications with Docker, leveraging Kubernetes for orchestration and scalability.',
        'Managed and secured sensitive data by administering a HashiCorp Vault cluster, following strict security and compliance practices.',
        'Collaborated in cross-functional teams to deliver end-to-end solutions, integrating automation scripts with existing infrastructure and monitoring performance.',
      ],
      chips: ['Python', 'Go', 'MongoDB', 'Docker', 'Kubernetes', 'HashiCorp Vault'],
      summary: 'Automated complex workflows with Python, Go and MongoDB; Docker + Kubernetes; administered a HashiCorp Vault cluster under strict compliance.',
    },
    {
      when: 'Jun 2021 — Sep 2022', company: 'IBM', loc: 'Costa Rica', title: 'Software Developer',
      bullets: [
        'Designed and developed user-friendly frontend applications using Angular, enhancing client and internal workflows.',
        'Created and maintained backend services and automation scripts in Python, integrating MongoDB and SQL databases.',
        'Built and deployed containerized applications using Docker, streamlining the development and deployment process.',
        'Worked directly with clients and other developers to design scalable frontend solutions and explain them clearly to non-technical audiences.',
      ],
      chips: ['Angular', 'TypeScript', 'Python', 'MongoDB', 'SQL', 'Docker'],
      summary: 'Angular frontends, Python services with MongoDB and SQL, Docker deployments; explained solutions clearly to non-technical clients.',
    },
    {
      when: 'Nov 2020 — Jun 2021', company: 'Presidencia de la República', short: 'Presidencia', loc: 'San José, Costa Rica', title: 'Web Developer',
      bullets: [
        'Designed and developed a web application using Angular and SQL Server to manage and view personnel and inventory data efficiently.',
        'Integrated the application with the existing server environment, ensuring seamless deployment and compatibility.',
        'Implemented Azure Active Directory for secure user authentication and streamlined login management.',
        'Automated server-side processes with Python cron-job scripts for scheduled tasks and data synchronization.',
      ],
      chips: ['Angular', 'SQL Server', 'Azure AD', 'Python'],
      summary: 'Angular + SQL Server app for personnel and inventory data, Azure AD sign-in, Python cron automation.',
    },
  ],

  // Professional years come from the jobs above. Academic / personal: university coursework and own projects.
  stack: {
    professional: [
      { name: 'Python', years: '2020–now' },
      { name: 'TypeScript / JavaScript', years: '2020–now' },
      { name: 'Angular', years: '2020–22 · 2026–now' },
      { name: 'React', years: '2026–now' },
      { name: 'Go', years: '2022–25' },
      { name: 'MongoDB', years: '2021–25' },
      { name: 'SQL / SQL Server', years: '2020–22' },
      { name: 'Docker', years: '2021–26' },
      { name: 'Kubernetes', years: '2022–25' },
      { name: 'HashiCorp Vault', years: '2022–25' },
      { name: 'Azure AD', years: '2020–21' },
      { name: 'Azure AI', years: '2026–now' },
      { name: 'Figma', years: '2025–26' },
    ],
    academic: [
      { name: 'C / C++', years: 'University' },
      { name: 'Java', years: '' },
      { name: 'Node.js', years: '' },
    ],
  },

  projects: [
    {
      title: 'PathFinding Visualizer', year: 2020, featured: true, wide: true,
      href: 'https://github.com/sebasgamboa27/PathFinding-Visualizer-Angular',
      media: { video: 'images/pathfinder.mp4', poster: 'images/pathfinder.jpg' },
      alt: 'Pathfinding algorithm exploring a grid',
      text: 'Grid pathfinding on a 4-connected grid: A* with a Euclidean heuristic, Dijkstra, BFS and DFS, plus random-wall mazes. Draw walls, move the start and finish, and watch how each algorithm explores.',
      tech: ['Angular', 'TypeScript', 'A*', 'Dijkstra'],
    },
    {
      title: 'Tic Tac Toe AI', year: 2020, featured: true,
      href: 'https://github.com/sebasgamboa27/Tic-Tac-Toe-Angular',
      media: { img: 'images/tictac' }, alt: 'Tic Tac Toe game board',
      text: 'Game-tree search with minimax. The difficulty setting limits how deep the AI searches.',
      tech: ['Angular', 'Minimax'],
    },
    {
      title: 'Genetic Maze Solver', year: 2020, featured: true,
      href: 'https://github.com/sebasgamboa27/Genetic_Algorithm_PathFinding',
      media: { img: 'images/maze' }, alt: 'Maze solved by a genetic algorithm',
      text: 'Robots learn to escape a maze. Each genome is a 4×4 table of next-move weights given the last move (a first-order Markov chain) plus battery and camera levels. Fitness rewards ending close to the exit; parents come from a fitness-weighted mating pool and combine by single-point crossover.',
      tech: ['Python', 'Pygame', 'Genetic algorithm'],
    },
    {
      title: '2D Ray-Traced Lighting', year: 2020, featured: true, wide: true,
      href: 'https://github.com/sebasgamboa27/RayTracing-Analisis-de-Algoritmos',
      media: { img: 'images/pathtracing' }, alt: 'Top-down 2D scene lit by ray tracing',
      text: 'Lighting for a top-down 2D map: rays cast from the player against the map’s wall segments light the scene, with distance falloff and a reflection pass.',
      tech: ['Python', 'Pygame'],
    },
    {
      title: 'Online Piano', year: 2020,
      href: 'https://github.com/sebasgamboa27/Beat-Maker-Angular',
      media: { img: 'images/beat' }, alt: 'Online piano keyboard interface',
      text: 'A playable piano with effects; record a performance and hear it played back exactly as recorded.',
      tech: ['Angular', 'Tone.js'],
    },
    {
      title: 'Poker Tournament Results', year: 2020,
      href: 'https://github.com/sebasgamboa27/PokerStars_Tournaments',
      media: { img: 'images/poker' }, alt: 'Poker tournament results dashboard',
      text: 'Stores and displays tournament data for easy analysis, backed by a Node.js server and an MSSQL database.',
      tech: ['Angular', 'Node.js', 'MSSQL'],
    },
    {
      title: 'Sorting Visualizer', year: 2020,
      href: 'https://github.com/sebasgamboa27/Sorting-algorithms-visualizer',
      media: { img: 'images/sorting' }, alt: 'Sorting algorithm visualizer bars',
      text: 'Pick an algorithm and watch the bars sort by size and color.',
      tech: ['Python'],
    },
  ],

  education: [
    { title: 'Computer Science', where: 'TEC · Instituto Tecnológico de Costa Rica', text: 'Where my engineering foundations were built.' },
    { title: 'Bachelor’s in Computer Engineering', where: 'ULACIT · San José · In progress', text: 'Studying alongside full-time work and coaching.' },
  ],

  certs: {
    main: [
      { status: 'Licensed', title: LICENCE, text: 'Soccer coaching license.' },
      { status: 'Certified', title: 'Microsoft Certified: Azure AI Apps and Agents Developer Associate (AI-103)', text: '' },
    ],
    udemy: ['Complete Python Developer in 2021', 'Python REST APIs with Flask, Docker & AWS DevOps', 'Unit Testing & Test-Driven Development in Python', 'Kubernetes Mastery', 'Microservices Architecture'],
  },

  languages: [
    { name: 'Spanish', pct: 100, level: 'Native' },
    { name: 'English', pct: 92, level: 'Fluent' },
    { name: 'French', pct: 25, level: 'Beginner' },
  ],

  // "How this match works": kept deliberately short
  engine: {
    lede: 'The match at the top of this page is a small real-time simulation I built in vanilla JavaScript, without a game engine.',
    points: [
      { b: 'Deterministic', t: 'Fixed 60 Hz step, seeded randomness and sim-time events. Same seed and same passes give the same match, checked by a state hash in automated tests.' },
      { b: 'Decision-making', t: 'Four times a second, each opponent scores press, cover, mark and hold with response curves; a state machine carries out the winner.' },
      { b: 'Rendering', t: 'A CSS 3D pitch with sprites placed by the same perspective maths, transforms only. The simulation costs about 10 µs per tick on an Apple M4; live frame times are in the debug view.' },
      { b: 'Limits', t: 'The keeper’s dive is scripted to lose, and you choose the passes (Autoplay in the debug view lets the AI choose).' },
    ],
  },

  contact: {
    eyebrow: 'Full time · let’s talk',
    title: 'Let’s talk <em>football.</em>',
    text: 'Looking for a coach who plans sessions like an engineer and supports players like a mentor? I’d love to hear about your program.',
  },

  footer: { left: '© 2026 Sebastián Gamboa Bolaños', built: 'Built with HTML, CSS & vanilla JS', tail: '¡Pura vida!' },
};
