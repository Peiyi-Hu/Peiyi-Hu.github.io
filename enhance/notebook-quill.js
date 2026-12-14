/* Rowan's Alchemy Shop notebook: an ink blot where the quill touches the page (user request).
   The quill cursor itself is pure CSS (enhance/notebook-theme.css); this only adds the click mark.
   Mouse only, and skipped when the viewer prefers reduced motion. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || E.page !== 'notebook' || !E.fine || E.reduced) return;

  addEventListener('pointerdown', e => {
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    const blot = E.el('span', 'enh-ink');
    blot.style.left = e.clientX + 'px';
    blot.style.top = e.clientY + 'px';
    blot.style.rotate = Math.round(Math.random() * 360) + 'deg';
    document.body.append(blot);
    setTimeout(() => blot.remove(), 900);
  }, { passive: true });
})();
