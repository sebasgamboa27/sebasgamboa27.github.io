// @ts-check
/* Static match data: timing, formations, the pass graph and ball physics per pass type.
   Positions are metres on a 105 × 68 pitch: `a` = distance up the pitch (we attack towards
   a = 105), `c` = across. Text shown to visitors lives in content/, not here. */

export const HZ = 60;                 // movement / physics ticks per second
export const DT = 1 / HZ;
export const DECIDE_EVERY = 15;       // AI decision "slice": every 15 ticks = 4 times a second
/** seconds → whole ticks @param {number} s */
export const ticks = s => Math.round(s * HZ);

export const PITCH = { len: 105, wid: 68 };
export const AWAY_GOAL = { a: 105, c: 34 };   // the goal the opponents defend
export const FEET = { a: 1.0, c: 0.5 };       // where the ball sits relative to the holder

/** @typedef {{ n: number, pos: string, short: string, a: number, c: number, gk?: boolean }} Slot */

/** Our team (the visitor plays these). Order matters: it is the iteration order everywhere.
 * @type {Record<string, Slot>} */
export const FORMATION = {
  gk:  { n: 1,  pos: 'Goalkeeper',  short: 'GK', a: 5,  c: 34, gk: true },
  lcb: { n: 4,  pos: 'Center-Back', short: 'CB', a: 19, c: 22 },
  rcb: { n: 5,  pos: 'Center-Back', short: 'CB', a: 19, c: 46 },
  lb:  { n: 3,  pos: 'Left-Back',   short: 'LB', a: 31, c: 8 },
  rb:  { n: 2,  pos: 'Right-Back',  short: 'RB', a: 31, c: 60 },
  cdm: { n: 6,  pos: 'Holding Mid', short: 'DM', a: 37, c: 34 },
  lcm: { n: 8,  pos: 'Central Mid', short: 'CM', a: 53, c: 21 },
  rcm: { n: 10, pos: 'Playmaker',   short: 'AM', a: 53, c: 47 },
  lw:  { n: 11, pos: 'Left Wing',   short: 'LW', a: 72, c: 9 },
  rw:  { n: 7,  pos: 'Right Wing',  short: 'RW', a: 72, c: 59 },
  st:  { n: 9,  pos: 'Striker',     short: 'ST', a: 80, c: 34 },
};
export const HOME_IDS = Object.keys(FORMATION);
export const FORWARDS = ['lw', 'rw', 'st'];

/** The opposition (AI-controlled). */
export const OPPS = [
  { id: 'ogk', n: 1, a: 101.5, c: 34, gk: true },
  { id: 'o2', n: 2, a: 89, c: 55 }, { id: 'o5', n: 5, a: 89, c: 41 }, { id: 'o4', n: 4, a: 89, c: 27 }, { id: 'o3', n: 3, a: 89, c: 13 },
  { id: 'o7', n: 7, a: 76, c: 53 }, { id: 'o8', n: 8, a: 76, c: 40 }, { id: 'o6', n: 6, a: 76, c: 28 }, { id: 'o11', n: 11, a: 76, c: 15 },
  { id: 'o9', n: 9, a: 61, c: 41 }, { id: 'o10', n: 10, a: 61, c: 27 },
];

/** Pass graph: who can pass to whom, and with which pass type.
 * @type {Record<string, [string, string][]>} */
export const EDGES = {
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

/** Ball flight per pass type: peak height (m), speed (m/s), sideways curve (m).
 * @type {Record<string, { h: number, speed: number, curve: number }>} */
export const PASS = {
  short:   { h: 0.2, speed: 23, curve: 1.2 },
  driven:  { h: 0.9, speed: 30, curve: 1.6 },
  long:    { h: 9,   speed: 24, curve: 2.5 },
  inside:  { h: 0.3, speed: 24, curve: -2 },
  line:    { h: 1.4, speed: 27, curve: 2 },
  through: { h: 0.3, speed: 29, curve: 2.4 },
  cross:   { h: 6.5, speed: 25, curve: 3.5 },
};

/** Finishes: target across the goal (c), height at the line (h), arc peak, duration (s), curve,
 * easing, and where the keeper dives (keeperC). */
export const SHOTS = [
  { id: 'curl',  c: 29.4, h: 3.1,  peak: 1.4, dur: 1.05, curve: -6,  ease: 'out', keeperC: 37.6 },
  { id: 'drive', c: 38.8, h: 0.35, peak: 0.2, dur: 0.6,  curve: 0.8, ease: 'out', keeperC: 30.2 },
  { id: 'chip',  c: 34.3, h: 2.2,  peak: 6.2, dur: 1.45, curve: 0,   ease: 'lin', keeperC: 29.6 },
];
