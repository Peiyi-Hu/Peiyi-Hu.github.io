/* P1 Section-house homepage (home page only).
   Adds a third project view, "Section": a building section where each project is a room.
   Grid and Index stay exactly as they were; switching to them clicks the existing buttons.
   Room captions and link labels are read from the existing cards, never written here. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || E.page !== 'home') return;
  const work = document.getElementById('work');
  const projects = document.getElementById('projects');
  const controls = work && work.querySelector('.view-controls');
  const gridBtn = document.getElementById('grid-view');
  const listBtn = document.getElementById('list-view');
  if (!projects || !controls || !gridBtn || !listBtn) return;

  const root = document.documentElement;
  const SVGNS = 'http://www.w3.org/2000/svg';
  const store = {
    get(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { /* ignore */ } }
  };
  const narrow = matchMedia('(max-width: 760px)');

  /* ---------- drawings (our own construction lines, not project artwork) ---------- */
  const scaffoldSVG = (w, h, cols, rows) => {
    const cw = w / cols, rh = h / rows;
    let d = '';
    for (let c = 0; c <= cols; c++) d += `M${(c * cw).toFixed(1)} 0V${h}`;
    for (let r = 0; r <= rows; r++) d += `M0 ${(r * rh).toFixed(1)}H${w}`;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const x = c * cw, y = r * rh;
      d += (r + c) % 2 ? `M${x.toFixed(1)} ${y.toFixed(1)}L${(x + cw).toFixed(1)} ${(y + rh).toFixed(1)}`
                       : `M${(x + cw).toFixed(1)} ${y.toFixed(1)}L${x.toFixed(1)} ${(y + rh).toFixed(1)}`;
    }
    return `<svg viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.2" vector-effect="non-scaling-stroke"/></svg>`;
  };
  const sectionSVG = () => {
    // A simple building section: slabs, walls, a stair, and a roof under construction.
    const W = 520, H = 600, floors = [560, 420, 280, 140];
    let d = `M20 ${H}V40M500 ${H}V140`;
    floors.forEach(y => { d += `M8 ${y}H512`; });
    for (let i = 0; i < 3; i++) { const y0 = floors[i], y1 = floors[i + 1]; for (let s = 0; s < 8; s++) { const x = 380 + s * 12, y = y0 - s * ((y0 - y1) / 8); d += `M${x} ${y}h12v${-(y0 - y1) / 8}`; } }
    d += 'M80 560V420M80 280V140M240 420V280M140 140V40M240 140V40M340 140V60M140 40H340M140 90H340M140 40L240 90M240 40L340 90';
    return `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="1.4"/></svg>`;
  };


  /* ---------- rooms, read from the existing page ---------- */
  const fromCard = href => {
    const a = projects.querySelector(`.project-link[href="${href}"]`);
    if (!a) return null;
    const cap = a.querySelector('.project-caption');
    const p = cap && cap.querySelector('p');
    const img = a.querySelector('.art img');
    return {
      href, label: a.getAttribute('aria-label') || '',
      name: cap ? [cap.querySelector('h3').cloneNode(true)] : [],
      year: p ? [...p.childNodes].filter(n => n.nodeType === 3).map(n => n.textContent).join('').trim() : '',
      roles: p && p.querySelector('span') ? p.querySelector('span').textContent : '',
      img: img ? img.getAttribute('src') : ''
    };
  };
  const ROOMS = [
    { floor: '3F', kind: 'rhapsody', data: fromCard('rhapsody.html') },
    { floor: '2F', kind: 'dock', data: fromCard('dock-zero.html') },
    { floor: '1F', kind: 'becoming', data: fromCard('becoming.html') }
  ].filter(r => r.data);
  if (!ROOMS.length) return;

  const el = (tag, cls, hidden) => E.el(tag, cls, hidden);
  const house = el('div', 'enh-house', false);
  const bar = el('div', 'enh-house-bar', false);
  const barLabel = el('span', '', true);
  barLabel.textContent = 'Section A–A';
  bar.append(barLabel);

  const body = el('div', 'enh-house-body', false);
  const floorsNav = el('nav', 'enh-floors', false);
  floorsNav.setAttribute('aria-label', 'Floors');
  const shaft = el('button', 'enh-shaft', false);
  shaft.type = 'button';
  shaft.setAttribute('aria-label', 'Switch to Index view');
  const car = el('span', 'enh-car');
  const shaftLabel = el('span', 'enh-shaft-label');
  shaftLabel.textContent = 'Index';
  shaft.append(car, shaftLabel);
  const stack = el('div', 'enh-stack', false);
  body.append(floorsNav, shaft, stack);
  house.append(bar, body);

  const rooms = [];
  ROOMS.forEach(r => {
    const floor = el('div', 'enh-floor enh-floor-' + r.floor.toLowerCase(), false);
    const a = el('a', 'enh-room enh-room-' + r.kind, false);
    a.href = r.data.href;
    if (r.data.label) a.setAttribute('aria-label', r.data.label);
    const box = el('span', 'enh-room-box');
    const code = el('span', 'enh-floor-code');
    code.textContent = r.floor;
    if (r.kind === 'rf') {
      box.innerHTML = scaffoldSVG(600, 240, 8, 4).replace('<svg ', '<svg class="enh-scaffold" ');
      const note = el('span', 'enh-rf-note');
      note.textContent = 'Under construction';
      box.append(note);
    } else {
      const photo = new Image(); photo.alt = ''; photo.decoding = 'async'; photo.loading = 'lazy'; photo.src = r.data.img; photo.className = 'enh-photo';
      box.append(photo);
      const fx = el('span', 'enh-fx enh-fx-' + ({ becoming: 'blocks', rhapsody: 'chandelier', dock: 'hud' })[r.kind]);
      if (r.kind === 'becoming') fx.append(document.createElement('canvas'));
      if (r.kind === 'rhapsody') fx.innerHTML = '<svg viewBox="0 0 72 60" aria-hidden="true"><path d="M36 0v14M20 26h32M14 26c0 10 10 16 22 16s22-6 22-16M36 14l-16 12M36 14l16 12M24 42v8M36 42v10M48 42v8" fill="none" stroke="#ffd98a" stroke-width="1.6"/><circle cx="24" cy="52" r="2.2" fill="#ffe9b0"/><circle cx="36" cy="54" r="2.2" fill="#ffe9b0"/><circle cx="48" cy="52" r="2.2" fill="#ffe9b0"/></svg>';
      if (r.kind === 'dock') { fx.innerHTML = '<i></i><i></i><i></i><i></i><b>SYS ONLINE</b>'; }
      box.append(fx);
    }
    box.append(code);
    const tag = el('span', 'enh-tag');
    const fl = el('span', 'enh-tag-floor', false); fl.textContent = r.floor;
    const name = el('strong', '', false);
    r.data.name.forEach(n => [...n.childNodes].forEach(c => name.append(c.cloneNode(true))));
    const year = el('span', 'enh-tag-year', false); year.textContent = r.data.year;
    const roles = el('span', 'enh-tag-roles', false); roles.textContent = r.data.roles;
    tag.append(fl, name, year, roles);
    a.append(box, tag);
    floor.append(a);
    stack.append(floor);
    // 1F stands on the ground line.
    if (r.floor === '1F') {
      const ground = el('div', 'enh-ground');
      const gl = el('span', '', false); gl.textContent = 'GL ±0.00';
      ground.append(gl);
      stack.append(ground);
    }

    const btn = el('button', '', false);
    btn.type = 'button'; btn.textContent = r.floor;
    btn.setAttribute('aria-label', 'Go to floor ' + r.floor);
    floorsNav.append(btn);
    rooms.push({ ...r, floor: r.floor, el: floor, a, box, btn });
  });

  const heading = work.querySelector('.section-heading');
  (heading || projects).after(house);

  /* ---------- view switching ---------- */
  const sectionBtn = el('button', 'enh-view-btn', false);
  sectionBtn.type = 'button';
  sectionBtn.textContent = 'Section';
  const sep = el('span', '');
  sep.textContent = '/';
  controls.prepend(sectionBtn, sep);

  const setSection = on => {
    root.classList.toggle('enh-view-section', on);
    sectionBtn.classList.toggle('active', on);
    sectionBtn.setAttribute('aria-pressed', String(on));
    if (on) {
      [gridBtn, listBtn].forEach(b => { b.classList.remove('active'); b.setAttribute('aria-pressed', 'false'); });
      store.set('enhance:view', 'section');
      requestAnimationFrame(updateBuild);
    }
  };
  sectionBtn.addEventListener('click', () => setSection(true));
  [gridBtn, listBtn].forEach(b => b.addEventListener('click', () => {
    if (root.classList.contains('enh-view-section')) setSection(false);
    store.set('enhance:view', b === gridBtn ? 'grid' : 'index');
  }));
  shaft.addEventListener('click', () => listBtn.click());

  /* ---------- Becoming room: toy blocks fall in and pile up ----------
     Flat red / yellow / blue rectangles, triangles and quarter circles, the same colours and
     shapes as the block playground on the Becoming page (blocks.js). */
  const TOY = ['#e7422d', '#f5ca24', '#2857bb'];
  const toys = new WeakMap();
  function toyBlocks(box, on) {
    const cv = box.querySelector('.enh-fx-blocks canvas');
    if (!cv) return;
    let s = toys.get(box);
    if (!s) { s = { blocks: [], surf: null, raf: 0, on: false, next: 0, last: 0, clearT: 0, W: 0, H: 0, u: 30 }; toys.set(box, s); }
    s.on = on;
    clearTimeout(s.clearT);
    if (!on) {
      // The layer fades out (CSS), then the pile is cleared for next time.
      s.clearT = setTimeout(() => { if (!s.on) { cancelAnimationFrame(s.raf); s.raf = 0; s.blocks = []; s.surf = null; paint(s, cv); } }, 650);
      return;
    }
    const r = box.getBoundingClientRect();
    const dpr = Math.min(devicePixelRatio || 1, 2);
    if (!s.surf || Math.round(r.width) !== s.W || Math.round(r.height) !== s.H) {
      s.W = Math.round(r.width); s.H = Math.round(r.height);
      cv.width = Math.round(s.W * dpr); cv.height = Math.round(s.H * dpr);
      cv.getContext('2d').setTransform(dpr, 0, 0, dpr, 0, 0);
      s.u = E.clamp(s.W / 16, 18, 46);
      s.blocks = []; s.surf = new Float32Array(Math.ceil(s.W / 4) + 1).fill(s.H);
    }
    if (E.reduced) { // no falling: the pile simply appears
      for (let i = 0; i < 16; i++) { const b = spawn(s); b.y = landing(s, b); settle(s, b); }
      paint(s, cv);
      return;
    }
    s.last = 0; s.next = 0;
    if (!s.raf) s.raf = requestAnimationFrame(t => step(s, cv, t));
  }
  function spawn(s) {
    const u = s.u, k = Math.random();
    const shape = k < 0.55 ? 'rect' : k < 0.78 ? 'tri' : 'quarter';
    let w, h;
    if (shape === 'rect') { const long = Math.random() < 0.35; w = long ? u * (2.2 + Math.random()) : u * (0.9 + Math.random() * 0.5); h = long ? u * 0.5 : u * (0.9 + Math.random() * 0.5); }
    else if (shape === 'tri') { w = u * 1.6; h = u * 1.3; }
    else { w = h = u * 1.4; }
    const b = { shape, w, h, color: TOY[Math.floor(Math.random() * 3)], x: Math.random() * (s.W - w), y: -h - Math.random() * u, vy: 0, rot: (Math.random() - 0.5) * 1.2, spin: (Math.random() - 0.5) * 5, done: false, flip: Math.random() < 0.5 };
    s.blocks.push(b);
    return b;
  }
  const cols = (s, b) => [Math.max(0, Math.floor(b.x / 4)), Math.min(s.surf.length - 1, Math.ceil((b.x + b.w) / 4))];
  function landing(s, b) {
    const [a, z] = cols(s, b);
    let top = s.H;
    for (let i = a; i <= z; i++) top = Math.min(top, s.surf[i]);
    return top - b.h;
  }
  function settle(s, b) {
    b.done = true; b.rot = 0; b.vy = 0;
    const [a, z] = cols(s, b);
    // Triangles and quarter circles only carry a block near their middle / their flat side.
    const lo = b.shape === 'rect' ? a : b.shape === 'tri' ? Math.round((a + z) / 2) - 1 : (b.flip ? Math.round((a + z) / 2) : a);
    const hi = b.shape === 'rect' ? z : b.shape === 'tri' ? Math.round((a + z) / 2) + 1 : (b.flip ? z : Math.round((a + z) / 2));
    for (let i = a; i <= z; i++) s.surf[i] = Math.min(s.surf[i], (i >= lo && i <= hi) ? b.y : b.y + b.h * 0.7);
  }
  function step(s, cv, t) {
    const dt = s.last ? Math.min((t - s.last) / 1000, 0.05) : 0.016;
    s.last = t;
    let falling = false;
    if (s.on && t >= s.next && s.blocks.length < 26 && Math.min(...s.surf) > s.H * 0.55) { spawn(s); s.next = t + 140 + Math.random() * 160; }
    for (const b of s.blocks) {
      if (b.done) continue;
      falling = true;
      b.vy += 2600 * dt; b.y += b.vy * dt; b.rot += b.spin * dt;
      const floor = landing(s, b);
      if (b.y >= floor) {
        b.y = floor;
        if (b.vy > 520) { b.vy *= -0.18; b.spin *= -0.4; } else settle(s, b);
      }
    }
    paint(s, cv);
    s.raf = (s.on || falling) ? requestAnimationFrame(n => step(s, cv, n)) : 0;
  }
  function paint(s, cv) {
    const ctx = cv.getContext('2d');
    ctx.clearRect(0, 0, s.W, s.H);
    for (const b of s.blocks) {
      ctx.save();
      ctx.translate(b.x + b.w / 2, b.y + b.h / 2);
      ctx.rotate(b.rot);
      if (b.flip && b.shape === 'quarter') ctx.scale(-1, 1);
      ctx.fillStyle = b.color;
      ctx.beginPath();
      const L = -b.w / 2, T = -b.h / 2;
      if (b.shape === 'rect') ctx.rect(L, T, b.w, b.h);
      else if (b.shape === 'tri') { ctx.moveTo(0, T); ctx.lineTo(-L, -T); ctx.lineTo(L, -T); }
      else { ctx.moveTo(L, -T); ctx.lineTo(L, T); ctx.ellipse(L, -T, b.w, b.h, 0, -Math.PI / 2, 0); }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
  }

  /* ---------- lighting (hover / focus; no video) ---------- */
  const light = (r, on) => {
    r.a.classList.toggle('is-lit', on);
    if (r.kind === 'becoming') toyBlocks(r.box, on);
    if (on) moveCar(r);
  };
  rooms.forEach(r => {
    r.a.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') light(r, true); });
    r.a.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && document.activeElement !== r.a) light(r, false); });
    r.a.addEventListener('focus', () => light(r, true));
    r.a.addEventListener('blur', () => light(r, false));
  });
  if ('IntersectionObserver' in window) {
    // Touch / narrow screens: the room crossing the middle of the screen lights up.
    const middle = new IntersectionObserver(es => es.forEach(e => {
      if (E.fine && !narrow.matches) return;
      const r = rooms.find(x => x.el === e.target);
      if (r) light(r, e.isIntersecting);
    }), { rootMargin: '-45% 0px -45% 0px' });
    rooms.forEach(r => middle.observe(r.el));

    // Current floor for the indicator and the elevator car.
    const current = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return;
      const r = rooms.find(x => x.el === e.target);
      if (!r) return;
      rooms.forEach(x => x.btn.classList.toggle('is-current', x === r));
      moveCar(r);
    }), { rootMargin: '-40% 0px -55% 0px' });
    rooms.forEach(r => current.observe(r.el));
  }
  function moveCar(r) {
    const top = r.box.offsetTop + r.el.offsetTop - stack.offsetTop;
    car.style.setProperty('--enh-car-y', Math.max(0, top + r.box.offsetHeight / 2 - 22) + 'px');
  }

  rooms.forEach(r => r.btn.addEventListener('click', () => {
    const offset = -Math.max(90, (innerHeight - r.box.offsetHeight) / 2);
    if (E.lenis) E.lenis.scrollTo(r.el, { offset });
    else scrollTo({ top: r.el.getBoundingClientRect().top + scrollY + offset, behavior: E.reduced ? 'auto' : 'smooth' });
    r.a.focus({ preventScroll: true });
  }));

  /* ---------- scaffolding that builds with scroll (RF room and #next) ---------- */
  const next = document.getElementById('next');
  let nextLayer = null;
  if (next) {
    if (getComputedStyle(next).position === 'static') next.classList.add('enh-rel');
    next.classList.add('enh-isolate');
    nextLayer = el('div', 'enh-next-scaffold');
    nextLayer.innerHTML = scaffoldSVG(600, 700, 5, 7);
    next.append(nextLayer);
  }
  const progress = node => {
    const r = node.getBoundingClientRect();
    return E.clamp((innerHeight - r.top) / (innerHeight * 0.85), 0, 1);
  };
  function updateBuild() {
    const rf = rooms.find(r => r.kind === 'rf');
    if (rf) house.style.setProperty('--enh-build', E.reduced ? 1 : progress(rf.el).toFixed(3));
    if (nextLayer) nextLayer.style.setProperty('--enh-build', E.reduced ? 1 : progress(next).toFixed(3));
  }
  let ticking = false;
  addEventListener('scroll', () => { if (!ticking) { ticking = true; requestAnimationFrame(() => { ticking = false; updateBuild(); }); } }, { passive: true });
  addEventListener('resize', updateBuild);

  /* ---------- entering a room: an ordinary link, straight to the page ---------- */
  addEventListener('pageshow', () => rooms.forEach(r => light(r, false)));

  /* ---------- hero: outlined name fills in, and a torch over the house lines ---------- */
  const hero = document.querySelector('.hero');
  const name = document.getElementById('name');
  if (name && !E.reduced && name.getBoundingClientRect().bottom > 0 && scrollY < innerHeight / 2) {
    root.classList.add('enh-name-draw');
    setTimeout(() => root.classList.remove('enh-name-draw'), 1300);
  }
  if (hero && E.fine && !E.reduced) {
    if (getComputedStyle(hero).position === 'static') hero.classList.add('enh-rel');
    hero.classList.add('enh-isolate');
    const torch = el('div', 'enh-hero-lines');
    torch.innerHTML = sectionSVG();
    hero.append(torch);
    hero.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse') return;
      const r = hero.getBoundingClientRect();
      torch.style.setProperty('--enh-mx', (e.clientX - r.left).toFixed(0) + 'px');
      torch.style.setProperty('--enh-my', (e.clientY - r.top).toFixed(0) + 'px');
      torch.classList.add('is-on');
    });
    hero.addEventListener('pointerleave', () => torch.classList.remove('is-on'));
  }

  /* ---------- start in the remembered view (Grid, the page's own default, when none) ---------- */
  const saved = store.get('enhance:view');
  if (saved === 'index') listBtn.click();
  else if (saved === 'section') setSection(true);
  updateBuild();
})();
