/* P2 Becoming: the chapter nav as Mondrian blocks; a black partition slides to the hovered chapter.
   Links, text and order are untouched; new nodes carry data-enhance. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || E.page !== 'becoming') return;
  const RED = '#e7422d', YELLOW = '#f5ca24', BLUE = '#2857bb';

  /* ---------- 1. Mondrian chapter nav ---------- */
  const nav = document.querySelector('.case-nav');
  if (nav) {
    nav.classList.add('enh-mondrian');
    const links = [...nav.querySelectorAll('a')];
    const COLORS = [RED, YELLOW, BLUE, RED, YELLOW, BLUE];
    links.forEach((a, i) => {
      a.classList.add('enh-mond-link');
      a.style.setProperty('--enh-mond', COLORS[i % COLORS.length]);
      a.style.setProperty('--enh-mond-ink', COLORS[i % COLORS.length] === YELLOW ? '#20231f' : '#f7f8f5');
    });
    const wall = E.el('span', 'enh-mond-wall');
    nav.classList.add('enh-rel');
    nav.append(wall);
    let active = null;
    const moveWall = a => {
      if (!a) { wall.classList.remove('is-on'); return; }
      const n = nav.getBoundingClientRect(), r = a.getBoundingClientRect();
      wall.style.translate = (r.right - n.left + 10).toFixed(1) + 'px ' + (r.top - n.top - 8).toFixed(1) + 'px';
      wall.style.height = (r.height + 16) + 'px';
      wall.classList.add('is-on');
    };
    const enter = a => { active = a; links.forEach(l => l.classList.toggle('is-filled', l === a)); moveWall(a); };
    const leave = () => { active = null; links.forEach(l => l.classList.remove('is-filled')); moveWall(null); };
    links.forEach(a => {
      a.addEventListener('pointerenter', () => enter(a));
      a.addEventListener('focus', () => enter(a));
      a.addEventListener('blur', leave);
    });
    nav.addEventListener('pointerleave', leave);
    addEventListener('resize', () => active && moveWall(active), { passive: true });
  }

  /* ---------- 2. Square cursor, coloured by the current chapter (red / yellow / blue) ---------- */
  const root = document.documentElement;
  root.classList.add('enh-mond-cursor');
  const chapters = [...document.querySelectorAll('.case-chapter')];
  const navIds = nav ? [...nav.querySelectorAll('a')].map(a => (a.getAttribute('href') || '').replace(/^.*#/, '')) : [];
  const ORDER = [RED, YELLOW, BLUE];
  const colourOf = (sec, i) => {
    const k = sec.id ? navIds.indexOf(sec.id) : -1;
    return ORDER[(k >= 0 ? k : i) % ORDER.length];
  };
  const paint = c => {
    root.style.setProperty('--enh-cursor-bg', c);
    root.style.setProperty('--enh-cursor-ink', c === YELLOW ? '#20231f' : '#f7f8f5');
  };
  paint(RED);
  if (chapters.length && 'IntersectionObserver' in window) {
    const io = new IntersectionObserver(es => es.forEach(e => {
      if (e.isIntersecting) paint(colourOf(e.target, chapters.indexOf(e.target)));
    }), { rootMargin: '-50% 0px -50% 0px' });
    chapters.forEach(s => io.observe(s));
  }

})();
