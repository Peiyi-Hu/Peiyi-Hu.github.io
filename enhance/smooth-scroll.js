/* P0-10 Smooth scrolling with Lenis (loaded from jsDelivr; if it fails, native scrolling stays).
   In-page anchors (#work, #about, #final-film ...) are routed through Lenis and keep each page's
   scroll-padding-top offset. Scrolling pauses while a dialog or the image viewer is open. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || E.reduced) return;
  const SRC = 'https://cdn.jsdelivr.net/npm/lenis@1.1.20/dist/lenis.min.js';

  E.load(SRC).then(() => {
    if (typeof window.Lenis !== 'function') return;
    const root = document.documentElement;
    const scrollable = node => {
      for (let n = node; n && n !== document.body && n !== root; n = n.parentElement) {
        if (n.closest && n.closest('dialog, [data-enhance-noscroll]')) return true;
        const cs = getComputedStyle(n);
        if (/(auto|scroll)/.test(cs.overflowY) && n.scrollHeight > n.clientHeight + 2) return true;
      }
      return false;
    };
    const lenis = new window.Lenis({
      duration: 1.05,
      easing: t => 1 - Math.pow(1 - t, 4),
      smoothWheel: true,
      prevent: scrollable
    });
    E.lenis = lenis;
    const raf = time => { lenis.raf(time); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);

    // Pause under modals (existing viewers add body.modal-open and use <dialog>).
    const sync = () => {
      const locked = document.body.classList.contains('modal-open') || !!document.querySelector('dialog[open]');
      if (locked) lenis.stop(); else lenis.start();
    };
    new MutationObserver(sync).observe(document.body, { attributes: true, attributeFilter: ['class', 'open'], subtree: true });

    // Same-page anchors.
    const pad = () => parseFloat(getComputedStyle(root).scrollPaddingTop) || 0;

    // Arriving with an anchor (e.g. index.html#work from a project): the page's own smooth
    // scroll-behavior starts the jump and Lenis taking over would stop it near the top, so finish it.
    const arrive = location.hash && document.getElementById(decodeURIComponent(location.hash.slice(1)));
    const nav = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
    if (arrive && (!nav || nav.type !== 'back_forward')) {
      requestAnimationFrame(() => lenis.scrollTo(arrive, { offset: -pad(), immediate: true, force: true }));
    }
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href*="#"]');
      if (!a || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const url = new URL(a.href, location.href);
      if (url.pathname !== location.pathname || url.search !== location.search || !url.hash) return;
      const id = decodeURIComponent(url.hash.slice(1));
      const target = id ? document.getElementById(id) : null;
      if (!target) return;
      e.preventDefault();
      if (location.hash !== url.hash) history.pushState(null, '', url.hash);
      lenis.scrollTo(target, {
        offset: -pad(),
        onComplete: () => {
          // Keep keyboard focus where a native anchor jump would put it.
          if (!target.hasAttribute('tabindex') && !/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(target.tagName)) {
            target.setAttribute('tabindex', '-1');
            target.addEventListener('blur', () => target.removeAttribute('tabindex'), { once: true });
          }
          target.focus({ preventScroll: true });
        }
      });
    });
  }).catch(err => console.warn(err.message));
})();
