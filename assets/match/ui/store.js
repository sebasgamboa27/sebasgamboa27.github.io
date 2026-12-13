// @ts-check
/* localStorage with JSON and a safe fallback (private mode, blocked storage). */
export const store = {
  /** @param {string} k @param {any} d */
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
  /** @param {string} k @param {any} v */
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* private mode */ } },
};
