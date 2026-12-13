// @ts-check
/* Compact, URL-safe encoding of an input log, so a match can be replayed from a link:
   "300-k,342-p.rcb.short,1100-s.curl" = kick-off at tick 300, pass at 342, shot at 1100. */

/** @typedef {import('./match.js').Command} Command */

/** @param {Command} c */
function encodeCmd(c) {
  switch (c.type) {
    case 'kickoff': return 'k';
    case 'pass': return `p.${c.to}${c.kind ? '.' + c.kind : ''}`;
    case 'shoot': return `s.${c.shot}`;
    case 'replay': return 'r';
    case 'autoplay': return `a.${c.on ? 1 : 0}`;
    case 'tune': return `t.${c.key}.${c.value}`;
  }
}

/** @param {string} s @returns {Command | null} */
function decodeCmd(s) {
  const [op, x, y] = s.split('.');
  switch (op) {
    case 'k': return { type: 'kickoff' };
    case 'p': return x ? { type: 'pass', to: x, ...(y ? { kind: y } : {}) } : null;
    case 's': return x ? { type: 'shoot', shot: x } : null;
    case 'r': return { type: 'replay' };
    case 'a': return { type: 'autoplay', on: x === '1' };
    case 't': {
      // values can contain a decimal point: t.key.1.5
      const [, key, ...rest] = s.split('.');
      const value = Number(rest.join('.'));
      return key && Number.isFinite(value) ? { type: 'tune', key, value } : null;
    }
  }
  return null;
}

/** @param {{ tick: number, cmd: Command }[]} log */
export const encodeInputs = log => log.map(({ tick, cmd }) => `${tick}-${encodeCmd(cmd)}`).join(',');

/** @param {string} str @returns {{ tick: number, cmd: Command }[]} */
export function decodeInputs(str) {
  /** @type {{ tick: number, cmd: Command }[]} */
  const out = [];
  for (const part of str.split(',')) {
    const i = part.indexOf('-');
    if (i < 1) continue;
    const tick = Number(part.slice(0, i)), cmd = decodeCmd(part.slice(i + 1));
    if (Number.isInteger(tick) && tick >= 0 && cmd) out.push({ tick, cmd });
  }
  return out.sort((a, b) => a.tick - b.tick);
}
