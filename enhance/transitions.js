/* P0-8 Page transitions.
   - Home -> project: a plain page change (the shared-cover morph was removed at the user's request).
   - Project -> home: a Klein blue curtain rises from the bottom with the project number
     (01 / 02 / 03), then wipes away upward on the home page.
   No cross-document View Transitions: they held the home page's first paint for up to 4 s. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E) return;
  const KEY = 'enhance:curtain';
  const store = {
    get() { try { return sessionStorage.getItem(KEY); } catch (e) { return null; } },
    set(v) { try { sessionStorage.setItem(KEY, v); } catch (e) { /* ignore */ } },
    clear() { try { sessionStorage.removeItem(KEY); } catch (e) { /* ignore */ } }
  };
  const NUMBERS = { becoming: '01', 'dock-zero': '02', rhapsody: '03' };

  const makeCurtain = num => {
    const c = E.el('div', 'enh-curtain');
    const n = E.el('span', 'enh-curtain-num', false);
    n.textContent = num || '';
    const s = E.el('span', 'enh-curtain-sub', false);
    s.textContent = 'Back to selected work';
    c.append(n, s);
    document.body.append(c);
    return c;
  };

  /* Home */
  if (E.page === 'home') {
    // Arriving from a project: the curtain, already covering, wipes away upward here.
    const pending = store.get();
    store.clear();
    if (pending !== null && !E.reduced) {
      const c = makeCurtain(pending);
      c.classList.add('is-covering', 'is-instant');
      c.getBoundingClientRect();
      c.classList.remove('is-instant');
      c.getBoundingClientRect();
      c.classList.add('is-leaving');
      setTimeout(() => c.remove(), 900);
    }
  }

  /* Project pages: curtain on the way back home. */
  if (NUMBERS[E.page]) {
    let leaving = false;
    document.addEventListener('click', e => {
      const a = e.target.closest('a[href]');
      if (!a || leaving || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (a.target && a.target !== '_self') return;
      const url = new URL(a.href, location.href);
      if (url.origin !== location.origin || !/(^|\/)(index\.html)?$/.test(url.pathname)) return;
      e.preventDefault();
      leaving = true;
      document.documentElement.classList.add('enh-leaving');
      store.set(NUMBERS[E.page]);
      const go = () => { location.href = a.href; };
      if (E.reduced) { const c = makeCurtain(NUMBERS[E.page]); c.classList.add('is-fade'); setTimeout(go, 200); return; }
      const c = makeCurtain(NUMBERS[E.page]);
      c.getBoundingClientRect(); // commit the start position, then animate (no rAF: works in any tab state)
      c.classList.add('is-covering');
      setTimeout(go, 620);
    });
    // Coming back through the back/forward cache: drop the finished curtain.
    addEventListener('pageshow', ev => {
      if (!ev.persisted) return;
      leaving = false;
      document.documentElement.classList.remove('enh-leaving');
      document.querySelectorAll('.enh-curtain').forEach(c => c.remove());
    });
  }
})();
