// @ts-check
/* FNV-1a (32-bit) over the exact bytes of the sim state. Two runs agree on the hash only if every
   float is bit-identical, so it is a strict check of determinism. */

const view = new DataView(new ArrayBuffer(8));

export function hasher() {
  let h = 0x811c9dc5;
  const byte = (/** @type {number} */ b) => { h ^= b; h = Math.imul(h, 0x01000193); };
  const api = {
    /** @param {number} x */
    num(x) {
      view.setFloat64(0, x, true);
      for (let i = 0; i < 8; i++) byte(view.getUint8(i));
      return api;
    },
    /** @param {number} n */
    int(n) {
      view.setInt32(0, n | 0, true);
      for (let i = 0; i < 4; i++) byte(view.getUint8(i));
      return api;
    },
    hex: () => (h >>> 0).toString(16).padStart(8, '0'),
  };
  return api;
}
