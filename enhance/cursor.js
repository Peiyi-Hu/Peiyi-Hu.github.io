/* P0-2 Custom cursor: an 8px dot that follows the pointer with a lerp.
   It grows to an 80px label over projects (View), videos (Play),
   enlargeable images (Open) and draggable surfaces (Drag).
   The system cursor stays visible. Loaded only for fine pointers without reduced motion. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || !E.fine || E.reduced) return;

  const dot = E.el('div', 'enh-cursor');
  const label = E.el('span', 'enh-cursor-label');
  dot.append(label);
  document.body.append(dot);

  let x = -100, y = -100, cx = -100, cy = -100, shown = false, raf = 0;

  const OPEN = '.case-gallery button, .image-open, .timeline-gallery button, [data-full-src]';
  const isDraggable = el => {
    for (let n = el; n && n !== document.body; n = n.parentElement) {
      if (n.tagName === 'CANVAS') return true;
      if (n.matches('.hero-sticker')) return true;
      const cs = getComputedStyle(n);
      if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 4) return true;
    }
    return false;
  };
  const stateFor = el => {
    if (!el || !el.closest) return '';
    if (el.closest('input, textarea, select, [contenteditable]')) return 'hide';
    // A page module may name its own state (P2), e.g. DOCK ZERO's "[E] View".
    if (typeof E.cursorState === 'function') { const own = E.cursorState(el); if (own != null) return own; }
    if (el.closest('.project-link')) return 'View';
    // Over a video the custom cursor steps aside, so the native controls (seek bar, volume) stay clear.
    if (el.closest('video')) return 'hide';
    if (el.closest(OPEN)) return 'Open';
    if (isDraggable(el)) return 'Drag';
    return '';
  };

  let current = '';
  const setState = s => {
    if (s === current) return;
    current = s;
    dot.classList.toggle('is-big', !!s && s !== 'hide');
    dot.classList.toggle('is-hidden', s === 'hide');
    label.textContent = s && s !== 'hide' ? s : '';
  };

  const tick = () => {
    cx = E.lerp(cx, x, 0.22);
    cy = E.lerp(cy, y, 0.22);
    dot.style.translate = cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px';
    raf = Math.abs(cx - x) + Math.abs(cy - y) > 0.1 ? requestAnimationFrame(tick) : 0;
  };
  const kick = () => { if (!raf) raf = requestAnimationFrame(tick); };

  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    x = e.clientX; y = e.clientY;
    if (!shown) { cx = x; cy = y; shown = true; dot.classList.add('is-on'); }
    kick();
  }, { passive: true });
  document.addEventListener('pointerover', e => { if (e.pointerType === 'mouse') setState(stateFor(e.target)); });
  document.documentElement.addEventListener('pointerleave', () => { shown = false; dot.classList.remove('is-on'); });
  addEventListener('blur', () => { shown = false; dot.classList.remove('is-on'); });

  // Click: shrink to 0.9, then spring back.
  addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') dot.classList.add('is-press'); });
  addEventListener('pointerup', () => {
    dot.classList.remove('is-press');
    // Video play state flips on click, so refresh its label.
    requestAnimationFrame(() => { const v = document.elementFromPoint(x, y); setState(stateFor(v)); });
  });
})();
