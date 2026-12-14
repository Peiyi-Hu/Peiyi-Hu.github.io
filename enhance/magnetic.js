/* P0-3 Magnetic buttons and P0-4 navigation text roll.
   Magnetic: within 80px a button is pulled toward the pointer (at most 30% of its size)
   and Klein blue floods in from the side the pointer entered.
   Roll: on hover a nav link's text slides up and is replaced by the same words.
   Both add only aria-hidden [data-enhance] children; link text and addresses are untouched. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || !E.fine || E.reduced) return;

  const ensurePositioned = el => {
    if (getComputedStyle(el).position === 'static') el.classList.add('enh-rel');
  };

  /* ---------- Magnetic ---------- */
  const MAG = '.round-link, .notebook-link, .final-film-heading a, .dock-text-link, .text-link';
  const RANGE = 80;
  const PULL = E.page === 'home' || E.page === 'notebook';
  const items = [...document.querySelectorAll(MAG)].map(el => {
    ensurePositioned(el);
    el.classList.add('enh-mag');
    if (!el.matches('.round-link')) el.classList.add('enh-mag-text');
    const fill = E.el('span', 'enh-fill');
    const blob = E.el('i', '');
    fill.append(blob);
    el.prepend(fill);
    return { el, blob, tx: 0, ty: 0, x: 0, y: 0, inside: false };
  });

  let px = -1e4, py = -1e4, raf = 0;
  const frame = () => {
    let moving = false;
    for (const it of items) {
      const r = it.el.getBoundingClientRect();
      // Rect without our own translate, so the pull doesn't feed back into itself.
      const left = r.left - it.x, top = r.top - it.y;
      const cx = left + r.width / 2, cy = top + r.height / 2;
      const dx = Math.max(left - px, 0, px - (left + r.width));
      const dy = Math.max(top - py, 0, py - (top + r.height));
      // Project pages: buttons stay put (no pull), only the colour fill remains.
      const near = PULL && Math.hypot(dx, dy) < RANGE;
      if (near) {
        const pull = 0.35;
        it.tx = E.clamp((px - cx) * pull, -r.width * 0.3, r.width * 0.3);
        it.ty = E.clamp((py - cy) * pull, -r.height * 0.3, r.height * 0.3);
      } else { it.tx = 0; it.ty = 0; }
      it.x = E.lerp(it.x, it.tx, 0.18);
      it.y = E.lerp(it.y, it.ty, 0.18);
      if (Math.abs(it.x - it.tx) + Math.abs(it.y - it.ty) > 0.05) moving = true;
      it.el.style.translate = Math.abs(it.x) + Math.abs(it.y) < 0.05 ? '' : it.x.toFixed(2) + 'px ' + it.y.toFixed(2) + 'px';
    }
    raf = moving ? requestAnimationFrame(frame) : 0;
  };
  addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    px = e.clientX; py = e.clientY;
    if (!raf) raf = requestAnimationFrame(frame);
  }, { passive: true });
  addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(frame); }, { passive: true });

  // Fill floods in from the entry point and drains toward the exit point.
  const place = (it, e) => {
    const r = it.el.getBoundingClientRect();
    const fr = it.blob.parentElement.getBoundingClientRect();
    const d = Math.hypot(fr.width, fr.height) * 2.1;
    it.blob.style.width = it.blob.style.height = d + 'px';
    it.blob.style.left = (e.clientX - fr.left - d / 2) + 'px';
    it.blob.style.top = (e.clientY - fr.top - d / 2) + 'px';
    return r;
  };
  for (const it of items) {
    it.el.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      place(it, e);
      it.el.classList.add('is-filled');
    });
    it.el.addEventListener('pointerleave', e => {
      if (e.pointerType !== 'mouse') return;
      place(it, e);
      it.el.classList.remove('is-filled');
    });
  }

  /* ---------- Navigation text roll ---------- */
  const ROLL = '.topbar nav a, .dock-header nav a, .rhapsody-header nav a, .enh-page-notebook .topbar > a:not(.brand)';
  document.querySelectorAll(ROLL).forEach(link => {
    const firstText = [...link.childNodes].find(n => n.nodeType === 3 && n.textContent.trim());
    if (!firstText) return;
    ensurePositioned(link);
    link.classList.add('enh-roll');
    const layer = E.el('span', 'enh-roll-layer');
    const track = E.el('span', 'enh-roll-track', false);
    const copy = () => {
      const c = E.el('span', 'enh-roll-copy', false);
      link.childNodes.forEach(n => { if (!(n.nodeType === 1 && n.hasAttribute('data-enhance'))) c.append(n.cloneNode(true)); });
      return c;
    };
    const a = copy(), b = copy();
    track.append(a, b);
    layer.append(track);
    link.append(layer);

    let up = false;
    const measure = () => {
      const range = document.createRange();
      range.selectNodeContents(firstText);
      const t = range.getBoundingClientRect();
      const l = link.getBoundingClientRect();
      const cs = getComputedStyle(link);
      const bl = parseFloat(cs.borderLeftWidth) || 0, bt = parseFloat(cs.borderTopWidth) || 0;
      const pad = Math.round(t.height * 0.45);
      const h = t.height;
      Object.assign(layer.style, {
        left: (t.left - l.left - bl) + 'px', top: (t.top - l.top - bt - pad) + 'px',
        height: (h + pad * 2) + 'px', color: cs.color
      });
      [a, b].forEach((c, i) => {
        c.style.lineHeight = h + 'px';
        c.style.top = (pad + i * (h + pad * 2)) + 'px';
      });
      layer.style.setProperty('--enh-roll-shift', -(h + pad * 2) + 'px');
      layer.style.textDecorationLine = cs.textDecorationLine;
    };
    link.addEventListener('pointerenter', e => {
      if (e.pointerType !== 'mouse') return;
      measure();
      link.classList.add('is-rolling');
      up = true;
      requestAnimationFrame(() => { if (up) link.classList.add('is-up'); });
    });
    link.addEventListener('pointerleave', () => { up = false; link.classList.remove('is-up'); });
    track.addEventListener('transitionend', () => { if (!up) link.classList.remove('is-rolling'); });
  });
})();
