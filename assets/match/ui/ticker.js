// @ts-check
/* Commentary ticker and match clock. The ticker is not announced to screen readers during the
   walk-out (aria-live="off" in the HTML); it becomes a polite live region at kick-off. */

/** @param {HTMLElement} el @param {HTMLElement} clockEl @param {boolean} rm */
export function createTicker(el, clockEl, rm) {
  let lastClock = '';
  const region = /** @type {HTMLElement} */ (el.closest('[role="status"]'));
  return {
    /** @param {string} text @param {number} minute */
    say(text, minute) {
      el.innerHTML = `<span class="min">${String(minute).padStart(2, '0')}’</span><span>${text}</span>`;
      if (!rm) el.animate(
        [{ opacity: 0, transform: 'translateY(60%)' }, { opacity: 1, transform: 'none' }],
        { duration: 450, easing: 'cubic-bezier(.2,.8,.2,1)' },
      );
    },
    live() { region?.setAttribute('aria-live', 'polite'); },
    /** @param {number} gameSeconds */
    clock(gameSeconds) {
      const txt = gameSeconds >= 90 * 60 ? '90+' : `${String(Math.floor(gameSeconds / 60)).padStart(2, '0')}:${String(gameSeconds % 60).padStart(2, '0')}`;
      if (txt !== lastClock) { clockEl.textContent = txt; lastClock = txt; }
    },
  };
}
