/* Interaction layer bootstrap (P0-1).
   Adds html.enhance-on, reads the viewer's motion and pointer preferences,
   then loads the other enhance modules. Removing this script tag leaves the
   site exactly as it was: every enhance style is scoped under html.enhance-on. */
(() => {
  'use strict';
  if (window.Enhance) return;
  const root = document.documentElement;
  const script = document.currentScript;
  const base = script ? script.src.replace(/[^/]*$/, '') : 'enhance/';

  let forcedReduce = false;
  try { forcedReduce = localStorage.getItem('enhance:reduce') === '1'; } catch (e) { /* storage may be blocked */ }
  const reduced = forcedReduce || matchMedia('(prefers-reduced-motion: reduce)').matches;
  const fine = matchMedia('(hover: hover) and (pointer: fine)').matches;

  // Light or dark page, read from the body's own background.
  const bg = getComputedStyle(document.body).backgroundColor.match(/\d+(\.\d+)?/g) || [255, 255, 255];
  const lum = (0.2126 * bg[0] + 0.7152 * bg[1] + 0.0722 * bg[2]) / 255;
  const dark = lum < 0.45;

  const page = (() => {
    const p = location.pathname.split('/').pop() || 'index.html';
    if (document.getElementById('projects')) return 'home';
    if (/becoming/.test(p) || document.querySelector('.becoming-hero-art')) return 'becoming';
    if (/dock-zero/.test(p) || document.querySelector('.dock-key-art')) return 'dock-zero';
    if (/rhapsody/.test(p) || document.querySelector('.rhapsody-header')) return 'rhapsody';
    if (document.querySelector('.room-tab')) return 'notebook';
    return 'other';
  })();

  const Enhance = {
    base, reduced, fine, dark, page,
    ease: 'cubic-bezier(.22,1,.36,1)',
    lerp: (a, b, t) => a + (b - a) * t,
    clamp: (v, lo, hi) => Math.min(hi, Math.max(lo, v)),
    /** Make an element that belongs to the layer: marked data-enhance, hidden from readers by default. */
    el(tag, cls, hidden = true) {
      const n = document.createElement(tag);
      if (cls) n.className = cls;
      n.setAttribute('data-enhance', '');
      if (hidden) n.setAttribute('aria-hidden', 'true');
      return n;
    },
    load(src) {
      return new Promise((resolve, reject) => {
        const s = document.createElement('script');
        s.src = /^https?:/.test(src) ? src : base + src;
        s.async = false;
        s.setAttribute('data-enhance', '');
        s.onload = () => resolve();
        s.onerror = () => { s.remove(); reject(new Error('enhance: failed to load ' + src)); };
        document.body.append(s);
      });
    }
  };
  window.Enhance = Enhance;

  root.classList.add('enhance-on', 'enh-page-' + page);
  root.classList.toggle('enh-reduced', reduced);
  root.classList.toggle('enh-fine', fine);
  root.classList.toggle('enh-dark', dark);

  const modules = ['transitions.js', 'reveal.js'];
  if (fine && !reduced) modules.push('cursor.js', 'magnetic.js');
  if (page === 'home') modules.push('home.js');
  if (!reduced) modules.push('smooth-scroll.js');
  // Each module fails on its own; the page keeps working without it.
  modules.forEach(m => Enhance.load(m).catch(err => console.warn(err.message)));

  /* Seekable videos. A host that serves video without byte ranges leaves only the downloaded
     part seekable, so clicking or dragging the seek bar snaps back. When the viewer plays or
     seeks such a video, it is fetched once in full and played from memory, keeping its position
     and play state. On hosts that do serve ranges nothing changes. */
  const fullySeekable = v => {
    const s = v.seekable;
    return isFinite(v.duration) && v.duration > 0 && s.length > 0 && s.end(s.length - 1) >= v.duration - 0.25;
  };
  const ensureSeekable = (v, want) => {
    if (v.dataset.enhSeek === 'loading' || v.dataset.enhSeek === 'blob') { if (want != null) v.dataset.enhWant = want; return; }
    // Decide only once the metadata is in: a host with byte ranges is fully seekable by then.
    if (v.readyState < 1) {
      if (v.dataset.enhSeek !== 'waiting') {
        v.dataset.enhSeek = 'waiting';
        v.addEventListener('loadedmetadata', () => { delete v.dataset.enhSeek; ensureSeekable(v); }, { once: true });
        if (v.preload === 'none') v.preload = 'metadata';
      }
      return;
    }
    if (fullySeekable(v)) return;
    const src = v.currentSrc;
    if (!src || /^(blob|data):/.test(src)) return;
    v.dataset.enhSeek = 'loading';
    if (want != null) v.dataset.enhWant = want;
    fetch(src).then(r => (r.ok ? r.blob() : Promise.reject(new Error(r.status)))).then(b => {
      const playing = !v.paused;
      const t = v.dataset.enhWant != null ? +v.dataset.enhWant : v.currentTime;
      v.addEventListener('loadedmetadata', () => {
        v.currentTime = t;
        delete v.dataset.enhWant;
        if (playing) { const p = v.play(); if (p) p.catch(() => {}); }
      }, { once: true });
      v.dataset.enhSeek = 'blob';
      v.src = URL.createObjectURL(b); // the src attribute takes precedence over <source>
    }).catch(() => { v.dataset.enhSeek = 'failed'; });
  };
  // The browser clamps a seek into the downloaded part before telling anyone, so the full file is
  // requested as soon as the viewer reaches for a video (hover, focus, play), before the seek bar.
  const reach = e => {
    const v = e.target && e.target.closest && e.target.closest('video');
    if (v && v.controls) ensureSeekable(v);
  };
  document.addEventListener('pointerover', reach, { passive: true });
  document.addEventListener('focusin', reach);
  document.addEventListener('play', reach, true);
  document.addEventListener('seeking', reach, true);
})();
