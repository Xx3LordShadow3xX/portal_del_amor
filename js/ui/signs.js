/* ========================================
   UI / SIGNS
   A small round button floats over everything one can do something with: the
   stove, the chess set, the easel, the desk, the piano. Only in the houses.
   Under the mouse, or with Tab, it says what: "Cocinar", "Jugar ajedrez"...
   A touch on it is a touch on the thing itself (`touch` in js/themes/cabin.js):
   whoever is there walks over first, and a second touch opens it right away.

   What she never tried is pink. The signs stay away from heads, from what is
   being said and from each other, and they are gone while she decorates, on
   the map, in photo mode, with somebody chosen or with a panel open.
   Everything moves on the clock of the stage.

     Signs.picture('cook')   the little drawing, for other pages
     Signs.shown             what can be seen now
   ======================================== */

const Signs = (function () {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)'), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const PICTURE = {
    chess: '<path d="M12 4a2.7 2.7 0 0 1 1.700 4.800c.3 2.500 1.100 4 2.500 5.600H7.800c1.400-1.600 2.200-3.100 2.500-5.600A2.700 2.700 0 0 1 12 4ZM7.200 14.400h9.600M8 14.600l-1.500 4.900h11L16 14.600"/>',
    cook: '<path d="M5 10.500h14v5.300a3 3 0 0 1-3 3H8a3 3 0 0 1-3-3ZM2.800 12.300H5M19 12.300h2.200M9 7.600c-1-1.200 1-1.900 0-3.200M12.300 7.600c-1-1.200 1-1.900 0-3.200M15.600 7.600c-1-1.200 1-1.900 0-3.200"/>',
    paint: '<path d="M12 4.300c-4.600 0-8.200 3.300-8.200 7.600s3.500 7.700 7.700 7.700c1.500 0 2-.9 1.700-1.900-.5-1.400.3-2.500 1.800-2.500h2.300c1.800 0 2.900-1.200 2.900-3.100 0-4.500-3.700-7.800-8.200-7.800Z"/><path class="solid" d="M8 9.300h.01M12 7.800h.01M16 9.500h.01M7.300 13.200h.01"/>',
    write: '<path d="M19.300 4.300c-6.400.4-10.700 4-11.900 10.900l-.8 4.200M7.500 15.200c5.700.5 9.400-1.900 10-6.200l-2.600.1c2.200-.9 3.800-2.400 4.400-4.800M10.500 12.200l3.700-3.500"/>',
    garden: '<path d="M12 19.500v-8.300M12 12.700c-.3-3.700-2.700-5.700-6.700-5.600.1 3.900 2.500 5.900 6.700 5.600ZM12 10.700c.2-3.700 2.500-5.900 6.700-6-.1 4.100-2.400 6.200-6.700 6ZM7.500 19.500h9"/>',
    library: '<path d="M12 7c-1.900-1.400-4.500-1.900-7.700-1.700v12c3.200-.2 5.800.4 7.700 1.800 1.900-1.400 4.500-2 7.700-1.800v-12C16.500 5.100 13.900 5.600 12 7Zm0 0v12"/>',
    piano: '<path d="M4.500 5.500h15v13h-15ZM9.500 12.500v6M14.500 12.500v6M8 5.500h3v7H8ZM13 5.500h3v7h-3Z"/>',
    music: '<path d="M9.300 17.300V6.200l9-1.900v10.800"/><ellipse cx="7" cy="17.300" rx="2.300" ry="1.900"/><ellipse cx="16" cy="15.100" rx="2.300" ry="1.900"/>',
    screen: '<path d="M4 6.500h16v10.500H4ZM9 20h6M10.500 9.300v4.900l4-2.400Z"/>',
    closet: '<path d="M12 9.200V8c0-.7.4-1.100 1-1.500.7-.4 1.100-1 1.100-1.700a2.100 2.100 0 0 0-4.200 0"/><path d="m12 9.200 8.600 6.300c.9.7.5 2-.6 2H4c-1.100 0-1.500-1.300-.6-2z"/>',
    fish: '<path d="M4 12c2.300-3.700 5.300-5.300 8.300-5.300 2.800 0 5 1.700 6 5.300-1 3.600-3.200 5.300-6 5.300-3 0-6-1.600-8.300-5.300Z" transform="matrix(-1 0 0 1 22.300 0)"/><path d="m17.900 12 3.300-3.300v6.600ZM8.200 10.900h.01"/>',
    rain: '<path d="M5 13.200h14c0 3.800-2.700 6.300-7 6.300s-7-2.500-7-6.300ZM12 3.800c1.500 1.900 2.300 3 2.300 4.300a2.300 2.300 0 0 1-4.600 0c0-1.300.8-2.400 2.300-4.300ZM5.800 6.800v2.200M18.200 6.800v2.200"/>',
    parques: '<path d="M4.500 4.500h15v15h-15ZM9.700 4.500v15M14.300 4.500v15M4.500 9.700h15M4.500 14.300h15"/><path class="solid" d="M7 7h.01M17 7h.01M7 17h.01M17 17h.01"/>',
    clay: '<path d="M8.700 4.500h6.600M9.600 4.500c.6 2.700-3.300 4.200-3.300 8.200 0 2.200 1.200 3.700 2.700 4.300h6c1.500-.6 2.700-2.100 2.700-4.300 0-4-3.900-5.500-3.300-8.200M4.500 19.700h15M7 11.500c3 1.200 7 1.200 10 0"/>'
  };
  // For each `use`: its picture, its words, whether she never did it, and `small` for what is not a game
  const garden = () => !!(WOL.Garden && WOL.Garden.ready);
  const KIND = {
    chess: { word: () => 'Jugar ajedrez', fresh: () => Chess.fresh },
    cook: { word: () => 'Cocinar', fresh: () => Kitchen.fresh },
    paint: { word: () => 'Pintar', fresh: () => Paint.fresh },
    write: { word: () => 'Escribir un libro', fresh: () => Books.fresh },
    garden: { word: () => garden() ? 'Cosechar' : 'Sembrar', fresh: () => Garden.fresh },
    library: { word: () => 'Leer mis libros', small: true },
    piano: { word: () => 'Tocar el piano', small: true },
    music: { word: q => q.on ? 'Apagar la música' : q.id === 'guitar' ? 'Tocar la guitarra' : 'Poner música', small: true },
    screen: { word: () => 'Ver algo', small: true },
    'closet-her': { picture: 'closet', word: () => 'Abrir tu armario', small: true },
    'closet-him': { picture: 'closet', word: () => 'Abrir el armario de él', small: true }
  };
  const shown = new Map(); let box = null, since = 9, t = 0;

  const room = () => typeof Cabin !== 'undefined' && Cabin.inside && Weather.scene && Weather.scene.S.cabin || null;
  // The things that want a sign now, in pixels: x is the middle, y the upper edge
  function wanted(px, py) {
    if (Panels.current || Weather.cover || typeof Stage !== 'undefined' && Stage.on || LoveNotes.open) return [];
    const R = room();
    // Only in the houses: the weathers stay clean. The rod says its own word under the mouse (js/game/fishing/fishing.js)
    return !R ? [] : Cabin.mine && !Cabin.decorating && !Cabin.busy && !R.map && !R.playing && R.view === 'room' && !R.chosen && !Family.open ? R.signs().filter(q => KIND[q.use] && (q.use !== 'garden' || WOL.Story.has('jardin'))).map(q => ({ key: q.key, use: q.use, id: q.id, on: q.on, x: q.x * px, y: q.y * py, w: q.w * px })) : [];
  }

  function make(q) {
    const k = KIND[q.use], b = document.createElement('button'), s = document.createElement('span'); b.type = 'button'; b.className = 'sign' + (k.small ? ' small' : ''); b.dataset.ui = ''; b.dataset.use = q.use;
    b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + PICTURE[k.picture || q.use] + '</svg>'; b.append(s); box.append(b);
    const n = { b, s, q, a: 0, x: null, y: null, size: k.small ? 32 : 40, phase: Math.random() * 6 };
    b.addEventListener('click', () => { const R = room(); if (R) R.touch(n.q.key); });
    b.addEventListener('pointerenter', () => { n.over = true; }); b.addEventListener('pointerleave', () => { n.over = false; });
    return n;
  }

  // Where nothing should be covered: heads, what is being said, the tag, the keys below
  function taken(R, px, py) {
    const out = []; if (R) for (const u of R.people()) { const h = R.head(u), w = u === 'two' ? 62 : 36; if (h) out.push([h.x * px - w, h.y * py - 34, h.x * px + w, h.y * py + 112]); }
    if (R) { const d = R.doorBox('pack-bowl'); if (d) out.push([d.x * px - 4, d.y * py - 4, (d.x + d.w) * px + 4, (d.y + d.h) * py + 4]); }
    for (const e of document.querySelectorAll((Shell.cardOpacity() > 0.05 ? '#card, ' : '') + '.arrival-sign.on, .family-bubble, .family-phone, .cabin-bar, .dock, .sound, .weather-button, .music-panel, .love-note')) { const r = e.getBoundingClientRect(); if (r.width && getComputedStyle(e).visibility !== 'hidden') out.push([r.left - 6, r.top - 6, r.right + 6, r.bottom + 6]); }
    return out;
  }
  // The first free place around the upper edge of the thing, or null
  function place(n, full) {
    const { x, y, w } = n.q, h = n.size / 2 + 4, up = y - h - 6, side = Math.min(w * 0.36, 90);
    for (const [cx, cy] of [[x, up], [x - side, up], [x + side, up], [x, up - 44], [x - side - 40, up + 20], [x + side + 40, up + 20], [x, y + 46], [x - side, y + 60], [x + side, y + 60]]) {
      const X = clamp(cx, h + 10, innerWidth - h - 10), Y = clamp(cy, h + 12, innerHeight - h - 90), q = [X - h, Y - h, X + h, Y + h];
      if (Math.abs(X - cx) < 60 && Math.abs(Y - cy) < 60 && !full.some(f => f[0] < q[2] && f[2] > q[0] && f[1] < q[3] && f[3] > q[1])) return { X, Y, q };
    }
    return null;
  }

  function tick(S) {
    const r = Weather.renderer, px = r.cw / r.dpr, py = r.ch / r.dpr, dt = S.dt, R = room(), list = wanted(px, py), one = new Set(); t += dt; since += dt;
    if (!list.length && !shown.size) return;
    if (!box) { box = document.createElement('div'); box.className = 'signs'; document.getElementById('dock').before(box); }          // with Tab: after the people, before the dock
    const now = new Map(); for (const q of list) { if (one.has(q.use)) continue; one.add(q.use); now.set(q.use + '|' + q.key, q); }
    for (const [k, q] of now) { let n = shown.get(k); if (!n) shown.set(k, n = make(q)); if (n.x !== null) { n.x += q.x - n.q.x; n.y += q.y - n.q.y; if (n.to) { n.to.X += q.x - n.q.x; n.to.Y += q.y - n.q.y; } } n.q = q; }
    // Twice a second they look for a free place. The one under the mouse stays where it is
    if (since > 0.45) {
      since = 0; const full = taken(R, px, py), busy = n => n.over || n.b === document.activeElement;
      for (const n of shown.values()) if (busy(n) && n.to) full.push([n.to.X - 22, n.to.Y - 22, n.to.X + 22, n.to.Y + 22]);
      for (const [k, n] of shown) { if (!now.has(k) || busy(n) && n.to) continue; const p = place(n, full); n.to = p; if (p) full.push(p.q);
        const K = KIND[n.q.use], word = K.word(n.q); if (n.s.textContent !== word) { n.s.textContent = word; n.b.setAttribute('aria-label', word); } n.b.classList.toggle('fresh', !!(K.fresh && K.fresh())); }
    }
    for (const [k, n] of shown) {
      const on = now.has(k) && !!n.to; n.a = still.matches ? on ? 1 : 0 : clamp(n.a + (on ? dt / 0.35 : -dt / 0.16), 0, 1);
      if (!now.has(k) && n.a <= 0) { n.b.remove(); shown.delete(k); continue; }
      if (n.to) { const g = still.matches || n.x === null ? 1 : 1 - Math.exp(-dt * 7); n.x = n.x === null ? n.to.X : n.x + (n.to.X - n.x) * g; n.y = n.y === null ? n.to.Y : n.y + (n.to.Y - n.y) * g; }
      const o = n.a * (1 - Shell.value('panel')), bob = still.matches || n.over ? 0 : Math.sin(t * 2.1 + n.phase) * 3; if (n.o !== o) { n.o = o; n.b.style.opacity = o; n.b.style.visibility = o < 0.01 ? 'hidden' : 'visible'; n.b.inert = !on; }
      if (n.x !== null) { n.b.style.transform = 'translate(' + (n.x - n.size / 2).toFixed(1) + 'px,' + (n.y - n.size / 2 + bob).toFixed(1) + 'px)'; n.b.classList.toggle('left', n.x > innerWidth - 120); n.b.classList.toggle('right', n.x < 120); }
    }
  }

  Weather.overlays.push({ update: tick });
  return { picture: use => '<svg viewBox="0 0 24 24" aria-hidden="true">' + PICTURE[use] + '</svg>', get shown() { return Array.from(shown.values()).filter(n => n.a > 0.5).map(n => n.q.use); } };
})();
