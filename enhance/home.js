/* Home page only.
   P0-5 Project card tilt (max 4deg, grid view).
   P0-6 Index view floating cover preview that follows the pointer.
   P0-7 Draggable "Always in process" sticker with inertia and scroll spin. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || E.page !== 'home') return;
  const projects = document.getElementById('projects');
  if (!projects) return;
  const isList = () => projects.classList.contains('is-list');

  /* ---------- P0-5 tilt ---------- */
  if (E.fine && !E.reduced) {
    projects.querySelectorAll('.project-link').forEach(link => {
      const art = link.querySelector('.art');
      if (!art) return;
      art.classList.add('enh-tilt');
      let rx = 0, ry = 0, trx = 0, try_ = 0, raf = 0;
      const step = () => {
        rx = E.lerp(rx, trx, 0.14); ry = E.lerp(ry, try_, 0.14);
        const done = Math.abs(rx - trx) + Math.abs(ry - try_) < 0.01;
        art.style.transform = done && trx === 0 && try_ === 0 ? '' :
          'perspective(1100px) rotateX(' + rx.toFixed(3) + 'deg) rotateY(' + ry.toFixed(3) + 'deg)';
        raf = done ? 0 : requestAnimationFrame(step);
      };
      link.addEventListener('pointermove', e => {
        if (e.pointerType !== 'mouse' || isList()) return;
        const r = art.getBoundingClientRect();
        const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
        try_ = E.clamp(nx * 8, -4, 4); trx = E.clamp(-ny * 8, -4, 4);
        if (!raf) raf = requestAnimationFrame(step);
      });
      link.addEventListener('pointerleave', () => { trx = 0; try_ = 0; if (!raf) raf = requestAnimationFrame(step); });
    });
  }

  /* ---------- P0-6 Index floating preview ---------- */
  if (E.fine) {
    const box = E.el('div', 'enh-preview');
    const img = document.createElement('img');
    img.alt = ''; img.decoding = 'async';
    box.append(img);
    document.body.append(box);
    let x = 0, y = 0, cx = 0, cy = 0, rot = 0, raf = 0, on = false;
    const step = () => {
      const vx = x - cx;
      cx = E.lerp(cx, x, 0.16); cy = E.lerp(cy, y, 0.16);
      rot = E.reduced ? 0 : E.lerp(rot, E.clamp(vx * 0.12, -9, 9), 0.2);
      box.style.translate = cx.toFixed(1) + 'px ' + cy.toFixed(1) + 'px';
      box.style.rotate = rot.toFixed(2) + 'deg';
      raf = on || Math.abs(vx) > 0.2 ? requestAnimationFrame(step) : 0;
    };
    projects.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      x = e.clientX; y = e.clientY;
      const row = isList() && e.target.closest('.project');
      if (row) {
        const src = row.querySelector('.art img');
        if (src && img.getAttribute('src') !== src.getAttribute('src')) img.src = src.currentSrc || src.src;
        if (!on) { cx = x; cy = y; on = true; box.classList.add('is-on'); }
      } else if (on) { on = false; box.classList.remove('is-on'); }
      if (!raf) raf = requestAnimationFrame(step);
    });
    projects.addEventListener('pointerleave', () => { on = false; box.classList.remove('is-on'); });
  }

  /* ---------- P0-7 sticker ---------- */
  const sticker = document.querySelector('.hero-sticker');
  if (sticker && E.fine) {
    sticker.classList.add('enh-sticker');
    let ox = 0, oy = 0, vx = 0, vy = 0, spin = 0, dragging = false, sx = 0, sy = 0, lx = 0, ly = 0, lt = 0, raf = 0;
    const apply = () => {
      sticker.style.translate = ox || oy ? ox.toFixed(1) + 'px ' + oy.toFixed(1) + 'px' : '';
      sticker.style.rotate = Math.abs(spin) > 0.05 ? spin.toFixed(2) + 'deg' : '';
    };
    const glide = () => {
      if (!dragging && !E.reduced) {
        ox += vx; oy += vy; vx *= 0.92; vy *= 0.92;
        // Keep it on screen.
        const r = sticker.getBoundingClientRect();
        if (r.left < 0) { ox -= r.left; vx = Math.abs(vx) * 0.5; }
        if (r.right > innerWidth) { ox -= r.right - innerWidth; vx = -Math.abs(vx) * 0.5; }
      }
      spin *= 0.94;
      apply();
      raf = dragging || Math.abs(vx) + Math.abs(vy) > 0.05 || Math.abs(spin) > 0.05 ? requestAnimationFrame(glide) : 0;
    };
    const run = () => { if (!raf) raf = requestAnimationFrame(glide); };
    sticker.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0) return;
      dragging = true; sticker.classList.add('is-dragging');
      sticker.setPointerCapture(e.pointerId);
      sx = e.clientX - ox; sy = e.clientY - oy; lx = e.clientX; ly = e.clientY; lt = performance.now();
      vx = vy = 0; e.preventDefault(); run();
    });
    sticker.addEventListener('pointermove', e => {
      if (!dragging) return;
      const now = performance.now(), dt = Math.max(8, now - lt);
      vx = (e.clientX - lx) / dt * 16; vy = (e.clientY - ly) / dt * 16;
      lx = e.clientX; ly = e.clientY; lt = now;
      ox = e.clientX - sx; oy = e.clientY - sy;
    });
    const end = () => { dragging = false; sticker.classList.remove('is-dragging'); run(); };
    sticker.addEventListener('pointerup', end);
    sticker.addEventListener('pointercancel', end);
    if (!E.reduced) {
      let last = scrollY;
      addEventListener('scroll', () => {
        const d = scrollY - last; last = scrollY;
        spin = E.clamp(spin + d * 0.25, -40, 40); run();
      }, { passive: true });
    }
  }
})();
