/* P2 DOCK ZERO: the page as a game interface.
   1. Start screen built from main-menu.png, shown once per session, with Skip.
   2. Fixed HUD: current chapter (read from each chapter's h2) and scroll progress.
   3. Crosshair cursor; over an enlargeable image it reads "[E] View" and E opens it
      through the page's own viewer (dock-zero.js clicks).
   4. Tower minimap (tower-section.png) with a dot for the scroll position.
   5. Scan-line before/after comparison next to the existing concept pair.
   Every new node carries data-enhance; existing markup is only read. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || E.page !== 'dock-zero') return;
  const root = document.documentElement;
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* storage blocked */ } }
  };
  // "Game<br><i>showcase.</i>" -> "Game showcase."
  const textOf = h => {
    const c = h.cloneNode(true);
    c.querySelectorAll('br').forEach(b => b.replaceWith(' '));
    c.querySelectorAll('[data-enhance]').forEach(n => n.remove());
    return c.textContent.replace(/\s+/g, ' ').trim();
  };

  /* ---------- 1. Start screen ---------- */
  const startScreen = () => {
    if (store.get('enhance:dz-start') === '1' || location.hash) return;
    store.set('enhance:dz-start', '1');
    const layer = E.el('div', 'enh-dz-start', false);
    layer.setAttribute('role', 'dialog');
    layer.setAttribute('aria-modal', 'true');
    layer.setAttribute('aria-label', 'DOCK ZERO start screen');
    layer.innerHTML =
      // A 355 KB JPEG of the original 2.2 MB main-menu.png, so it is not drawn line by line.
      '<img alt="DOCK ZERO main menu design" decoding="async">' +
      '<p class="enh-dz-press">Press any key / Click to start</p>' +
      '<button type="button" class="enh-dz-skip">Skip</button>';
    document.body.append(layer);
    const opener = document.activeElement;
    const skip = layer.querySelector('.enh-dz-skip');
    // body.modal-open is the page's own scroll lock; smooth-scroll.js pauses Lenis on it too.
    document.body.classList.add('modal-open');
    requestAnimationFrame(() => { layer.classList.add('is-on'); skip.focus({ preventScroll: true }); });
    let closed = false;
    const close = () => {
      if (closed) return; closed = true;
      removeEventListener('keydown', onKey, true);
      layer.classList.remove('is-on'); layer.classList.add('is-off');
      if (!document.querySelector('dialog[open]')) document.body.classList.remove('modal-open');
      setTimeout(() => layer.remove(), E.reduced ? 0 : 600);
      if (opener && opener.focus && opener !== document.body) opener.focus({ preventScroll: true });
    };
    const onKey = e => {
      if (e.key === 'Tab') { e.preventDefault(); skip.focus(); return; } // one control: keep focus inside
      if (['Shift', 'Control', 'Alt', 'Meta'].includes(e.key)) return;
      e.preventDefault(); close();
    };
    addEventListener('keydown', onKey, true);
    layer.addEventListener('click', close);
    // The picture appears only once it is fully decoded; if it cannot load, the screen closes itself.
    const pic = layer.querySelector('img');
    pic.src = 'assets/enhance/dock-zero/main-menu.jpg';
    const ready = () => layer.classList.add('is-ready');
    if (pic.decode) pic.decode().then(ready, () => (pic.complete && pic.naturalWidth ? ready() : close()));
    else { pic.onload = ready; pic.onerror = close; }
  };
  startScreen();

  /* ---------- 2. HUD + 4. minimap ---------- */
  const boards = [...document.querySelectorAll('section.dock-board, section.dock-hero')];
  const names = boards.map(s => {
    const h = s.querySelector('h2, h1');
    return h ? textOf(h) : '';
  });
  const hud = E.el('div', 'enh-dz-hud');
  hud.innerHTML =
    '<span class="enh-dz-hud-k">CH <b class="enh-dz-n">00</b> / ' + String(boards.length - 1).padStart(2, '0') + '</span>' +
    '<span class="enh-dz-hud-t"></span>' +
    '<span class="enh-dz-bar"><i></i></span><span class="enh-dz-pct">0%</span>';
  const map = E.el('div', 'enh-dz-map');
  map.innerHTML = '<img alt="" decoding="async"><i class="enh-dz-dot"></i>';
  document.body.append(hud, map);
  const nEl = hud.querySelector('.enh-dz-n'), tEl = hud.querySelector('.enh-dz-hud-t');
  const bar = hud.querySelector('.enh-dz-bar i'), pct = hud.querySelector('.enh-dz-pct');
  const dot = map.querySelector('.enh-dz-dot');
  // The minimap image is only fetched once the page has settled.
  const loadMap = () => { map.querySelector('img').src = 'assets/dock-zero/tower-section.png'; };
  // Phones hide the minimap, so they never download it.
  const wide = matchMedia('(min-width: 761px)');
  const whenWide = () => { if (!wide.matches) return; wide.removeEventListener('change', whenWide); if ('requestIdleCallback' in window) requestIdleCallback(loadMap, { timeout: 2500 }); else setTimeout(loadMap, 1500); };
  wide.addEventListener('change', whenWide); whenWide();

  let current = -1, ticking = false;
  const update = () => {
    ticking = false;
    const max = Math.max(1, document.documentElement.scrollHeight - innerHeight);
    const p = E.clamp(scrollY / max, 0, 1);
    bar.style.transform = 'scaleX(' + p.toFixed(4) + ')';
    pct.textContent = Math.round(p * 100) + '%';
    // Climb the tower: the dot starts at the base and rises with the page.
    dot.style.top = ((1 - p) * 100).toFixed(2) + '%';
    const mid = innerHeight * 0.4;
    let idx = 0;
    boards.forEach((s, i) => { if (s.getBoundingClientRect().top <= mid) idx = i; });
    if (idx !== current) {
      current = idx;
      nEl.textContent = String(idx).padStart(2, '0');
      tEl.textContent = names[idx] || '';
      hud.classList.remove('is-glitch'); void hud.offsetWidth; hud.classList.add('is-glitch');
    }
  };
  const onScroll = () => { if (!ticking) { ticking = true; requestAnimationFrame(update); } };
  addEventListener('scroll', onScroll, { passive: true });
  addEventListener('resize', onScroll, { passive: true });
  update();

  /* ---------- 3. Crosshair + E to inspect ---------- */
  let aimed = null;
  if (E.fine && !E.reduced) {
    root.classList.add('enh-dz-crosshair');
    E.cursorState = el => {
      const b = el.closest('.image-open');
      aimed = b || null;
      return b ? '[E] View' : null;
    };
    document.addEventListener('pointerleave', () => { aimed = null; });
  }
  addEventListener('keydown', e => {
    if (e.key !== 'e' && e.key !== 'E') return;
    if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
    if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
    if (document.querySelector('dialog[open], .enh-dz-start')) return;
    const focused = document.activeElement && document.activeElement.closest && document.activeElement.closest('.image-open');
    const target = focused || aimed;
    if (!target || !target.isConnected) return;
    e.preventDefault();
    target.click();
  });

  /* ---------- 5. Scan-line comparison ---------- */
  const panel = document.getElementById('concept-compare-panel');
  const pair = panel && panel.querySelector('.concept-comparison');
  if (panel && pair) {
    const before = pair.querySelector('img[src*="concept-before"]');
    const after = pair.querySelector('img[src*="concept-after"]');
    const caps = [...pair.querySelectorAll('figcaption')].map(f => f.textContent.trim());
    if (before && after) {
      const tools = E.el('div', 'enh-dz-scan-tools', false);
      tools.innerHTML = '<button type="button" class="enh-dz-scan-toggle" aria-pressed="false">Scan compare</button>';
      const fig = E.el('figure', 'enh-dz-scan', false);
      fig.hidden = true;
      fig.innerHTML =
        '<div class="enh-dz-scan-stage">' +
          '<img class="enh-dz-scan-a" alt="" loading="lazy" decoding="async">' +
          '<div class="enh-dz-scan-b"><img alt="" loading="lazy" decoding="async"></div>' +
          '<div class="enh-dz-scan-line" role="slider" tabindex="0" aria-label="Scan line between the initial scene and the developed concept" aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"><i></i></div>' +
          '<span class="enh-dz-scan-tag enh-dz-scan-tag-a"></span><span class="enh-dz-scan-tag enh-dz-scan-tag-b"></span>' +
        '</div>';
      fig.querySelector('.enh-dz-scan-a').src = before.getAttribute('src');
      fig.querySelector('.enh-dz-scan-b img').src = after.getAttribute('src');
      fig.querySelector('.enh-dz-scan-tag-a').textContent = caps[0] || '';
      fig.querySelector('.enh-dz-scan-tag-b').textContent = caps[1] || '';
      panel.prepend(tools);
      pair.after(fig);
      const toggle = tools.querySelector('button');
      toggle.addEventListener('click', () => {
        const on = toggle.getAttribute('aria-pressed') !== 'true';
        toggle.setAttribute('aria-pressed', String(on));
        toggle.textContent = on ? 'Side by side' : 'Scan compare';
        fig.hidden = !on;
        panel.classList.toggle('enh-dz-scanning', on);
      });
      const stage = fig.querySelector('.enh-dz-scan-stage');
      const line = fig.querySelector('.enh-dz-scan-line');
      let pos = 50;
      const set = p => {
        pos = E.clamp(p, 0, 100);
        stage.style.setProperty('--enh-scan', pos + '%');
        line.setAttribute('aria-valuenow', String(Math.round(pos)));
      };
      set(50);
      const fromEvent = e => { const r = stage.getBoundingClientRect(); set(((e.clientY - r.top) / r.height) * 100); };
      stage.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        stage.setPointerCapture(e.pointerId); stage.classList.add('is-dragging'); fromEvent(e); e.preventDefault();
      });
      stage.addEventListener('pointermove', e => { if (stage.classList.contains('is-dragging')) fromEvent(e); });
      const stop = () => stage.classList.remove('is-dragging');
      stage.addEventListener('pointerup', stop); stage.addEventListener('pointercancel', stop);
      line.addEventListener('keydown', e => {
        const step = e.shiftKey ? 10 : 2;
        const keys = { ArrowUp: pos - step, ArrowDown: pos + step, ArrowLeft: pos - step, ArrowRight: pos + step, Home: 0, End: 100 };
        if (!(e.key in keys)) return;
        e.preventDefault(); set(keys[e.key]);
      });
    }
  }
})();
