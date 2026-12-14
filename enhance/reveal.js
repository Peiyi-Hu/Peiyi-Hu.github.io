/* P0-9 Text reveal for headings and [data-reveal] blocks that no existing script animates.
   Each block rises out of a mask (clip-path + translate on the element itself), so no text is
   split or rewrapped and copy-paste gives the original words. Elements already handled by
   text-reveal.js, dock-zero.js, rhapsody.js or portfolio-ideas.js are left alone.
   The observer watches each element's parent: a fully clipped element never counts as
   intersecting in Chrome, so watching the element itself would leave it hidden. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || E.reduced || !('IntersectionObserver' in window)) return;

  const HANDLED = '.text-reveal, .dock-reveal, .reveal';
  const SKIP = 'header, dialog, [aria-hidden="true"], [data-enhance], .project-link, .portfolio-object, .art, [hidden]';
  const candidates = [...document.querySelectorAll('main h1, main h2, main h3, main [data-reveal]')].filter(el =>
    !el.closest(HANDLED) && !el.querySelector(HANDLED) && !el.closest(SKIP) &&
    // Start only below the first screen, so nothing visible on load flickers.
    el.getBoundingClientRect().top > innerHeight
  );
  const nodes = candidates.filter(el => !candidates.some(o => o !== el && o.contains(el)));
  if (!nodes.length) return;

  const done = el => { el.classList.remove('enh-rv', 'enh-rv-in'); el.style.removeProperty('--enh-rv-delay'); };
  const reveal = el => {
    if (!el.classList.contains('enh-rv') || el.classList.contains('enh-rv-in')) return;
    el.classList.add('enh-rv-in');
    const delay = parseFloat(el.style.getPropertyValue('--enh-rv-delay')) || 0;
    setTimeout(() => done(el), 900 + delay);
  };
  const byParent = new Map();
  nodes.forEach(el => {
    const p = el.parentElement;
    const list = byParent.get(p) || [];
    el.style.setProperty('--enh-rv-delay', Math.min(list.length, 4) * 90 + 'ms');
    list.push(el);
    byParent.set(p, list);
    el.classList.add('enh-rv');
  });
  const io = new IntersectionObserver(entries => entries.forEach(entry => {
    if (!entry.isIntersecting) return;
    io.unobserve(entry.target);
    (byParent.get(entry.target) || []).forEach(reveal);
  }), { threshold: 0, rootMargin: '0px 0px -12% 0px' });
  byParent.forEach((_, p) => io.observe(p));

  const showAll = () => { io.disconnect(); nodes.forEach(done); };
  document.addEventListener('focusin', e => { const t = e.target.closest('.enh-rv'); if (t) done(t); });
  addEventListener('beforeprint', showAll);
  // Anything still waiting after a jump to the bottom (End key, anchor) is shown, never stranded.
  // A fast jump (scrollbar drag) can carry a short parent past the viewport between two frames,
  // so the observer never sees it: anything already scrolled past is shown as well.
  let queued = false;
  addEventListener('scroll', () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) { nodes.forEach(reveal); return; }
      byParent.forEach((list, p) => { if (p.getBoundingClientRect().top < innerHeight * 0.88) { io.unobserve(p); list.forEach(reveal); } });
    });
  }, { passive: true });
})();
