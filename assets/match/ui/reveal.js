// @ts-check
/* Scroll reveal for the report, plus play-when-visible for project videos.
   Imported first by main.js and armed only here: if any script fails to load, the report
   simply stays visible (the CSS only hides .reveal under html.reveal-armed). */

if ('IntersectionObserver' in window) {
  const io = new IntersectionObserver(entries => {
    entries.forEach(en => { if (en.isIntersecting) { en.target.classList.add('in'); io.unobserve(en.target); } });
  }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
  document.documentElement.classList.add('reveal-armed');
  document.querySelectorAll('.reveal').forEach(el => io.observe(el));

  // project videos: no download until they scroll into view; pause when they leave
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const vio = new IntersectionObserver(entries => {
    entries.forEach(en => {
      const v = /** @type {HTMLVideoElement} */ (en.target);
      if (en.isIntersecting && !still) v.play().catch(() => { /* autoplay blocked: poster stays */ });
      else v.pause();
    });
  }, { threshold: 0.25 });
  document.querySelectorAll('video[preload="none"]').forEach(v => vio.observe(v));
} else {
  document.querySelectorAll('.reveal').forEach(el => el.classList.add('in'));
}
