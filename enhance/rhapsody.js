/* P2 RHAPSODY de JUAN: choose a point of view.
   1. Viewpoint picker (Rat / Cat / Fly) under the #perspective title: the chosen film is
      highlighted, scrolled into view and played muted; the others dim. Nothing is re-ordered.
      On fine pointers the cursor becomes that creature's line icon.
   2. Compound-eye fisheye lens over every enlargeable image (one WebGL fragment shader, this page only,
      off for reduced motion and touch).
   3. Decorative gilt initials on chapter titles (CSS ::first-letter on a new class).
   Ceiling panorama skipped: ceiling.jpg is a reference photo, not a 360° panorama. */
(() => {
  'use strict';
  const E = window.Enhance;
  if (!E || E.page !== 'rhapsody') return;
  const root = document.documentElement;

  /* ---------- line icons (also used as cursors) ---------- */
  const ICON = {
    cat: '<path d="M7 14 8.5 5l5 5h5l5-5L25 14c1.5 6.5-3 12-9 12S5.5 20.5 7 14Z"/><path d="M12.5 16.5h.01M19.5 16.5h.01M14.5 20.5l1.5 1 1.5-1M3 18l5 .5M3 22l5-1M29 18l-5 .5M29 22l-5-1"/>',
    fly: '<ellipse cx="16" cy="19" rx="4.5" ry="7"/><circle cx="16" cy="9.5" r="3"/><path d="M12 15C6 10 2 13 4 17s7 1 8-1M20 15c6-5 10-2 8 2s-7 1-8-1M12.5 21l-5 4M19.5 21l5 4M13 8l-3-3M19 8l3-3"/>',
    rat: '<path d="M5 21c0-6 5-10 12-10 4.5 0 8 2.5 9 6l2.5 2-3 1.5c-1 2-4 3.5-8.5 3.5H9c-2.5 0-4-1.2-4-3Z"/><circle cx="19" cy="11.5" r="2.6"/><path d="M23.5 17.5h.01M5 21c-2.5 0-3.5 2-2.5 4 1.5 3 6 2 9 4M12 24v3M19 24v3"/>',
  };
  const svg = (k, stroke, w) =>
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="32" height="32" fill="none" stroke="' + stroke +
    '" stroke-width="' + w + '" stroke-linecap="round" stroke-linejoin="round">' + ICON[k] + '</svg>';
  const cursorFor = k => {
    // Dark halo under a gold line keeps the icon visible on any frame.
    const body = svg(k, '#17130f', 4.2).replace('</svg>', '') + '<g stroke="#d9b86e" stroke-width="1.8">' + ICON[k] + '</g></svg>';
    return 'url("data:image/svg+xml,' + encodeURIComponent(body) + '") 16 16, auto';
  };

  /* ---------- 1. Viewpoint picker ---------- */
  const persp = document.getElementById('perspective');
  // The chapter heading column holds the picker; the film grid beside it is left as it is.
  const content = persp && persp.querySelector('.chapter-heading');
  const VIEWS = [
    ['rat', 'Rat', 'rat-perspective.mp4'],
    ['cat', 'Cat', 'cat-perspective.mp4'],
    ['fly', 'Fly', 'fly-perspective.mp4']
  ];
  const figOf = file => {
    const s = document.querySelector('video source[src$="' + file + '"]');
    return s ? s.closest('figure') || s.closest('video') : null;
  };
  if (content) {
    const figs = VIEWS.map(v => figOf(v[2]));
    const bar = E.el('div', 'enh-vp', false);
    bar.setAttribute('role', 'group');
    bar.setAttribute('aria-label', 'Choose a viewpoint');
    bar.innerHTML = '<span class="enh-vp-k">See it as</span>' + VIEWS.map(([k, label]) =>
      '<button type="button" class="enh-vp-btn" data-vp="' + k + '" aria-pressed="false">' +
      svg(k, 'currentColor', 1.8).replace('<svg ', '<svg aria-hidden="true" ') + '<span>' + label + '</span></button>').join('');
    content.append(bar);
    const btns = [...bar.querySelectorAll('.enh-vp-btn')];
    let chosen = null;
    const clear = () => {
      chosen = null;
      btns.forEach(b => b.setAttribute('aria-pressed', 'false'));
      figs.forEach(f => f && f.classList.remove('enh-vp-hit', 'enh-vp-dim'));
      root.classList.remove('enh-vp-on');
      root.style.removeProperty('--enh-vp-cursor');
    };
    const choose = k => {
      if (chosen === k) { clear(); return; }
      chosen = k;
      const i = VIEWS.findIndex(v => v[0] === k);
      btns.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.vp === k)));
      figs.forEach((f, j) => { if (!f) return; f.classList.toggle('enh-vp-hit', j === i); f.classList.toggle('enh-vp-dim', j !== i); });
      root.classList.add('enh-vp-on');
      if (E.fine) root.style.setProperty('--enh-vp-cursor', cursorFor(k));
      const f = figs[i];
      if (!f) return;
      const v = f.querySelector('video');
      const y = f.getBoundingClientRect().top + scrollY - Math.max(0, (innerHeight - f.offsetHeight) / 2);
      if (E.lenis) E.lenis.scrollTo(y, { duration: E.reduced ? 0 : 1.1 }); else scrollTo({ top: y, behavior: E.reduced ? 'auto' : 'smooth' });
      if (v && !E.reduced) { v.muted = true; const p = v.play(); if (p && p.catch) p.catch(() => {}); }
    };
    btns.forEach(b => b.addEventListener('click', () => choose(b.dataset.vp)));
    addEventListener('keydown', e => {
      if (e.key === 'Escape' && chosen && !document.querySelector('dialog[open]')) clear();
    });
  }

  /* ---------- 2. Compound-eye fisheye over storyboards ---------- */
  // Every enlargeable image on the page (the page's own .image-open buttons).
  const isStory = img => !!(img && img.tagName === 'IMG' && img.closest('.image-open'));
  if (E.fine && !E.reduced) {
    // Over an enlargeable image the big "Open" disc would cover the lens, so the cursor stays a dot there.
    E.cursorState = el => (isStory(el) ? '' : null);
    let gl = null, prog = null, canvas = null, U = {}, failed = false;
    const textures = new Map();
    const VS = 'attribute vec2 a;uniform vec2 res;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5)*res;gl_Position=vec4(a,0.,1.);}';
    const FS = [
      'precision mediump float;',
      'uniform sampler2D tex;uniform vec2 res;uniform vec2 m;uniform float r;uniform vec4 map;uniform vec3 bg;varying vec2 v;',
      'vec2 hexc(vec2 p,float s){vec2 q=vec2(1.,1.7320508)*s;vec2 h=q*.5;vec2 a=mod(p,q)-h;vec2 b=mod(p-h,q)-h;return p-(dot(a,a)<dot(b,b)?a:b);}',
      'vec4 look(vec2 p){vec2 d=p-m;float k=length(d)/r;vec2 q=m+d*(.32+.68*k*k);vec2 uv=q*map.xy+map.zw;',
      ' if(uv.x<0.||uv.y<0.||uv.x>1.||uv.y>1.)return vec4(bg,1.);vec4 s=texture2D(tex,uv);return vec4(mix(bg,s.rgb,s.a),1.);}',
      'void main(){vec2 d=v-m;float L=length(d);if(L>r)discard;float k=L/r;',
      ' float s=mix(9.,15.,k);vec2 c=hexc(v,s);',
      ' vec4 col=mix(look(v),look(c),.7);',
      ' float e=length(v-c)/s;col.rgb*=1.-smoothstep(.42,.6,e)*.22;',            // facet edges
      ' col.rgb=mix(col.rgb,col.rgb*vec3(1.08,.98,.82),.5);',                   // a warm insect eye
      ' col.rgb*=1.-smoothstep(.72,1.,k)*.55;',                                  // falloff towards the rim
      ' float ring=smoothstep(.955,.975,k)-smoothstep(.985,1.,k);col.rgb=mix(col.rgb,vec3(.85,.72,.43),ring);',
      ' gl_FragColor=vec4(col.rgb,1.);}'
    ].join('\n');
    const init = () => {
      if (gl || failed) return !!gl;
      canvas = E.el('canvas', 'enh-eye');
      gl = canvas.getContext('webgl', { premultipliedAlpha: true, alpha: true, antialias: true });
      if (!gl) { failed = true; return false; }
      const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
      try {
        prog = gl.createProgram();
        gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
        gl.linkProgram(prog);
        if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
      } catch (err) { console.warn('enhance: fisheye off', err.message); gl = null; failed = true; return false; }
      gl.useProgram(prog);
      const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const a = gl.getAttribLocation(prog, 'a'); gl.enableVertexAttribArray(a); gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
      ['res', 'm', 'r', 'map', 'tex', 'bg'].forEach(n => { U[n] = gl.getUniformLocation(prog, n); });
      document.body.append(canvas);
      return true;
    };
    const textureFor = img => {
      const key = img.currentSrc || img.src;
      if (textures.has(key)) return textures.get(key);
      const max = gl.getParameter(gl.MAX_TEXTURE_SIZE);
      let source = img;
      if (img.naturalWidth > max || img.naturalHeight > max) {
        const s = max / Math.max(img.naturalWidth, img.naturalHeight);
        const c = document.createElement('canvas');
        c.width = Math.floor(img.naturalWidth * s); c.height = Math.floor(img.naturalHeight * s);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        source = c;
      }
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);
      textures.set(key, t);
      return t;
    };
    // Where the picture really sits inside the <img> box (object-fit / object-position).
    const contentBox = (img, w, h) => {
      const cs = getComputedStyle(img);
      const nw = img.naturalWidth, nh = img.naturalHeight;
      let cw = w, ch = h;
      if (cs.objectFit === 'cover' || cs.objectFit === 'contain') {
        const s = cs.objectFit === 'cover' ? Math.max(w / nw, h / nh) : Math.min(w / nw, h / nh);
        cw = nw * s; ch = nh * s;
      } else if (cs.objectFit === 'none') { cw = nw; ch = nh; }
      const pos = cs.objectPosition.split(' ');
      const pct = (v, free) => v.endsWith('%') ? free * parseFloat(v) / 100 : parseFloat(v) || 0;
      return { cw, ch, ox: pct(pos[0] || '50%', w - cw), oy: pct(pos[1] || '50%', h - ch) };
    };
    // Colour behind the image, so transparent PNGs keep their ground inside the lens.
    const backdrop = node => {
      for (let n = node; n; n = n.parentElement) {
        const m = getComputedStyle(n).backgroundColor.match(/[\d.]+/g);
        if (m && (m.length < 4 || +m[3] > 0.5)) return m.slice(0, 3).map(Number);
      }
      return [23, 19, 15];
    };
    let target = null, mx = 0, my = 0, raf = 0;
    const draw = () => {
      raf = 0;
      if (!target || !target.isConnected || document.querySelector('dialog[open]')) { canvas.classList.remove('is-on'); return; }
      const rect = target.getBoundingClientRect();
      const dpr = Math.min(2, devicePixelRatio || 1);
      const w = Math.max(1, Math.round(rect.width)), h = Math.max(1, Math.round(rect.height));
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
        canvas.style.width = w + 'px'; canvas.style.height = h + 'px';
      }
      canvas.style.translate = rect.left + 'px ' + rect.top + 'px';
      const b = contentBox(target, rect.width, rect.height);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
      gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, textureFor(target));
      gl.uniform1i(U.tex, 0);
      gl.uniform2f(U.res, rect.width, rect.height);
      gl.uniform2f(U.m, mx - rect.left, my - rect.top);
      gl.uniform1f(U.r, E.clamp(Math.min(rect.width, rect.height) * 0.32, 56, 110));
      gl.uniform4f(U.map, 1 / b.cw, 1 / b.ch, -b.ox / b.cw, -b.oy / b.ch);
      const bg = backdrop(target);
      gl.uniform3f(U.bg, bg[0] / 255, bg[1] / 255, bg[2] / 255);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      canvas.classList.add('is-on');
    };
    const kick = () => { if (!raf) raf = requestAnimationFrame(draw); };
    document.addEventListener('pointerover', e => {
      if (e.pointerType !== 'mouse') return;
      const img = isStory(e.target) ? e.target : null;
      if (img === target) return;
      if (img && (!img.complete || !img.naturalWidth)) { target = null; kick(); return; }
      if (img && !init()) return;
      target = img;
      if (canvas) kick();
    });
    addEventListener('pointermove', e => { if (!target) return; mx = e.clientX; my = e.clientY; kick(); }, { passive: true });
    addEventListener('scroll', () => { if (target) kick(); }, { passive: true });
    document.addEventListener('pointerleave', () => { target = null; if (canvas) kick(); });
  }

  /* ---------- 3. Gilt initials ---------- */
  document.querySelectorAll('.chapter-heading h2').forEach(h => h.classList.add('enh-initial'));
})();
