/* ========================================
   UI / OPEN BOOK
   An open book on a table. The paper is painted into the picture, in characters; the words and
   small pictures on it are parts of the page. She turns it by the corners, with the arrow keys,
   or by hand: she takes a page at its edge, or anywhere, and leads it over.

     const book = makeOpenBook(root, {
       pages: () => [...],         the things that have a page (left and right leaf together)
       place: () => ({ x, y, w, h }),   where it lies, in pixels
       fill(p, left, right, rect), writes them. rect.leaf and rect.tall: how much room there is
       keep() -> state, back(state)     what belongs to the leaves of the page before, if she lets go early
       turn(),                     a page begins to turn        done(p)   it has come down
       cover: '#7c2440', ribbon: '#d8486f'
     })
     book.open(p)  book.flip(p)  book.step(1)  book.close()  book.size()  book.fill() writes it again
     book.cover('#7c2440')  another colour     book.ends()  there are more or fewer pages now
     book.tick(dt)  book.draw(fb, S)  book.key(e) -> was it for the book?      every frame, every key
     book.now  book.rect  book.el

   Used by the chess notebook (js/game/chess/book.js), the cookbook (js/game/kitchen/) and her own books (js/game/books/).
   ======================================== */

const makeOpenBook = function (root, o) {
  const N = {}, { clamp, lerp } = WOL, { hash2, noise2 } = WOL.Noise, calm = matchMedia('(prefers-reduced-motion: reduce)'), make = (tag, cls, parent) => { const n = document.createElement(tag); n.className = cls; parent.append(n); return n; };
  let rect = null, now = null, turn = null, press = null, peel = null; const el = make('div', 'open-book', root); el.hidden = true; el.pairs = [0, 1].map(() => ['left', 'right'].map(c => make('article', 'book-leaf ' + c, el))); [el.left, el.right] = el.pairs[0];
  el.edges = [-1, 1].map(d => { const e = make('i', 'book-edge ' + (d < 0 ? 'left' : 'right'), el); e.setAttribute('aria-hidden', 'true'); e.addEventListener('pointerenter', () => { if (!turn && beside(d)) peel = { d, e: peel && peel.d === d ? peel.e : 0, to: 0.085 }; }); e.addEventListener('pointerleave', () => { if (peel) peel.to = 0; }); return e; });
  [el.prev, el.next] = [['Página anterior', 'M14.5 5.5 8 12l6.5 6.5', -1, 'prev'], ['Página siguiente', 'M9.5 5.5 16 12l-6.5 6.5', 1, 'next']].map(([t, d, n, c]) => { const b = make('button', 'book-corner ' + c, el); b.type = 'button'; b.title = t; b.setAttribute('aria-label', t); b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; b.addEventListener('click', () => step(n)); return b; });
  function beside(d) { return o.pages()[o.pages().indexOf(now) + d]; }
  function step(d) { const p = beside(d); if (p) flip(p); }
  function fill(p) { now = p; el.left.replaceChildren(); el.right.replaceChildren(); el.left.scrollTop = el.right.scrollTop = 0; ends(); o.fill(p, el.left, el.right, rect); }

  /* ---------- Turning a page ----------
     There are two pairs of leaves. While a page turns, the new pair already lies under it: `e` goes
     from 0 (nothing yet) to 1 (over), and all that is written is folded and covered along with the paper */

  function flip(p) { if (turn) settle(true); if (p === now) return; if (calm.matches) { o.turn(); fill(p); o.done(p); return; } lift(p); aim(1, 0.55); }
  function lift(p) {
    const all = o.pages(), old = { now, own: o.keep && o.keep(), pair: [el.left, el.right] }, d = all.indexOf(p) > all.indexOf(now) ? 1 : -1; o.turn(); [el.left, el.right] = el.pairs.find(q => q[0] !== el.left); turn = { e: peel && peel.d === d ? peel.e : 0, d, p, old }; peel = null; fill(p); pose();
  }
  const aim = (to, dur) => { turn.go = { from: turn.e, to, t: 0, dur: Math.max(0.12, dur * Math.sqrt(Math.abs(to - turn.e))), soft: turn.e < 0.12 }; };
  // Where the free edge of the leaf is, seen from the middle: 1 at its own side, -1 at the other
  const reach = q => Math.cos(q.e * Math.PI);
  function pose() {
    const r = reach(turn), d = turn.d, half = rect.w / 2, cut = v => Math.max(0, v * half - 30) + 'px', side = d > 0 ? 1 : 0, was = turn.old.pair, is = [el.left, el.right], fold = (n, k) => { n.style.opacity = k > 0.02 ? '' : 0; n.style.transform = 'scaleX(' + Math.max(0, k).toFixed(4) + ')'; n.style.zIndex = 2; }, hide = (n, k) => { n.style.clipPath = k > 0 ? n.classList.contains('left') ? 'inset(0 ' + cut(k) + ' 0 0)' : 'inset(0 0 0 ' + cut(k) + ')' : ''; };
    fold(was[side], r); fold(is[1 - side], -r); hide(is[side], r); hide(was[1 - side], -r);
  }
  const plain = n => { n.style.opacity = n.style.transform = n.style.zIndex = n.style.clipPath = ''; };
  // The leaf has come down: on the new side, or back where it was
  function settle(yes) {
    const q = turn; if (!q) return; turn = null; press = null; el.classList.remove('held'); if (!yes) { now = q.old.now; [el.left, el.right] = q.old.pair; ends(); if (o.back) o.back(q.old.own, now); } for (const n of el.pairs.flat()) { plain(n); if (n !== el.left && n !== el.right) n.replaceChildren(); } if (yes) o.done(q.p);
  }
  function drop() { if (turn) { turn = null; for (const n of el.pairs.flat()) { plain(n); if (n !== el.left && n !== el.right) n.replaceChildren(); } } press = peel = null; if (el) el.classList.remove('held'); }
  const ends = () => { el.prev.disabled = !beside(-1); el.next.disabled = !beside(1); el.edges[0].hidden = !beside(-1); el.edges[1].hidden = !beside(1); };
  // Taken by the hand: at the edge, or anywhere on the paper. The place she holds stays under her finger
  function grabs() {
    const middle = () => rect.x + rect.w / 2;
    el.addEventListener('pointerdown', e => {
      if (e.button || press || !now || e.target.closest('button, textarea') || !e.target.closest('.book-leaf, .book-edge')) return; if (turn) settle(turn.go ? turn.go.to > 0 : false); const x = e.clientX - middle(), d = x > 0 ? 1 : -1, edge = e.target.classList.contains('book-edge'); if (!beside(d)) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, d, s: clamp(Math.abs(x) / (rect.w / 2), 0.3, 1), edge, path: [[e.timeStamp, 1]] }; if (edge) { e.preventDefault(); hold(e); }
    });
    const hold = e => { try { el.setPointerCapture(e.pointerId); } catch (x) { void x; } el.classList.add('held'); };
    el.addEventListener('pointermove', e => {
      const q = press; if (!q || e.pointerId !== q.id) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; if (!q.on) { if (dx * q.d > -(q.edge ? 3 : 9) || !q.edge && Math.abs(dy) > Math.abs(dx)) return; if (!q.edge) hold(e); q.on = true; lift(beside(q.d)); } e.preventDefault();
      const r = clamp((e.clientX - middle()) * q.d / (rect.w / 2) / q.s, -1, 1); q.path.push([e.timeStamp, r]); turn.e = Math.acos(r) / Math.PI; pose();
    });
    const up = (e, off) => { const q = press; if (!q || e.pointerId !== q.id) return; press = null; el.classList.remove('held'); if (!q.on) { if (q.edge && !off) flip(beside(q.d)); return; } if (!turn) return; const l = q.path, b = l[l.length - 1], a = l.slice(0, -1).reverse().find(x => e.timeStamp - x[0] > 90) || l[0], v = a !== b && e.timeStamp - b[0] < 160 ? (b[1] - a[1]) / (Math.max(20, e.timeStamp - a[0]) / 1000) : 0, yes = !off && (v < -0.8 || turn.e > 0.45 && v < 0.8); if (calm.matches) { settle(yes); return; } if (yes && turn.e < 0.7) o.turn(true); aim(yes ? 1 : 0, 0.42); };
    el.addEventListener('pointerup', e => up(e)); el.addEventListener('pointercancel', e => up(e, true)); el.addEventListener('dragstart', e => e.preventDefault());
  }

  function size() {
    if (turn) settle(true); const q = o.place(), { x, y, w, h } = q; rect = Object.assign(q, { leaf: Math.round(w / 2 - 74), tall: Math.round(h - 46) }); const put = (n, l) => Object.assign(n.style, { left: Math.round(l) + 'px', top: Math.round(y + 26) + 'px', width: rect.leaf + 'px', height: rect.tall + 'px' });
    for (const [a, b] of el.pairs) { put(a, x + 44); put(b, x + w / 2 + 30); } el.edges.forEach((n, i) => Object.assign(n.style, { left: (i ? x + w - 46 : x - 6) + 'px', top: y + 6 + 'px', height: h - 12 + 'px' })); el.prev.style.left = x + 12 + 'px'; el.next.style.left = x + w - 48 + 'px'; el.prev.style.top = el.next.style.top = y + h - 48 + 'px'; if (now) fill(now);
  }
  N.tick = function (dt) {
    if (peel && (peel.e += (peel.to - peel.e) * Math.min(1, dt * 9)) < 0.004 && !peel.to) peel = null;
    if (turn && turn.go) { const g = turn.go; g.t = Math.min(1, g.t + dt / g.dur); const k = g.soft ? g.t * g.t * (3 - 2 * g.t) : 1 - Math.pow(1 - g.t, 2.4); turn.e = lerp(g.from, g.to, k); if (g.t >= 1) settle(g.to > 0); else pose(); }
  };

  /* ---------- Paper, in characters ---------- */

  let COVER = WOL.Color.hex(o.cover || '#7c2440'); N.cover = c => { COVER = WOL.Color.hex(c); };
  const PAPER = WOL.Color.hex('#f7e8d3'), GOLD = WOL.Color.hex('#e8b86a'), PINK = WOL.Color.hex(o.ribbon || '#d8486f'), MARKS = Array.from('·∙:-~').map(WOL.glyph);
  N.draw = function (fb, S) {
    if (!rect || !el || el.hidden) return; const Rr = Weather.renderer, [x0, y0] = Rr.toCells(rect.x, rect.y), [x1, y1] = Rr.toCells(rect.x + rect.w, rect.y + rect.h), { cols, rows: n } = fb, cx = (x0 + x1) / 2, half = (x1 - x0) / 2, tall = y1 - y0, light = 0.95 + 0.02 * Math.sin(S.t * 6.3);
    // Its shadow, the cover, the leaves. In half cells, so that the edges are fine
    const at = (c, r) => { const v = (r - y0) / tall, w = half * (0.955 + 0.045 * v), u = (c - cx) / w, a = Math.abs(u), sag = 0.75 * Math.exp(-a * 9) - 0.35 * Math.sin(Math.min(1, a) * Math.PI); return { u, a, top: r - y0 - 0.9 - sag, end: y1 - 0.9 - r + sag * 0.6, v }; };
    // The leaf that turns: it goes up from one side, over the middle, and down on the other
    const leaf = turn || peel, up = leaf ? Math.sin(leaf.e * Math.PI) : 0, far = leaf ? (reach(leaf) || 1e-3) * leaf.d * (1 - 1.5 / half) : 0;
    const tone = (o, c, r, out) => {
      const { u, a, v } = o, side = (1 - a) * half, x = far ? u / far : -1, rise = x > 0 && x < 1 ? up * x * 1.7 : 0, top = o.top + rise, end = o.end + rise * 1.2; if (top < -0.9 || end < -0.9 || side < 0) return 0; const k = noise2(c * 0.8, r * 1.3);
      if (top < 0 || end < 0 || side < 1.5 && !rise) { const g = side < 0.7 || top < -0.5 || end < -0.5 ? 0.7 : 1, l = g * (0.9 + k * 0.22) * light; out[0] = COVER[0] * l; out[1] = COVER[1] * l; out[2] = COVER[2] * l; return 1; }
      let l = 1 - 0.34 * Math.exp(-a * half * 0.34) - 0.1 * Math.exp(-(1 - a) * half * 0.5) - 0.05 * v + k * 0.018; if (u > 0 && a < 0.12) l -= 0.04; if (side < 3.2) l *= Math.floor(side * 2.2) & 1 ? 0.8 : 0.93; if (Math.abs(c - cx) < 0.5) l *= 0.7;
      if (x > 0 && x < 1) l = (0.98 - 0.3 * up * (0.35 + 0.65 * x)) * (x > 0.965 ? 0.84 : 1); else if (x >= 1 && x < 1 + 0.5 * up) l *= 1 - 0.3 * up * (1 - (x - 1) / (0.5 * up + 0.001));
      l *= light; out[0] = PAPER[0] * l; out[1] = PAPER[1] * l * (0.985 + 0.015 * l); out[2] = PAPER[2] * l * (0.95 + 0.05 * l); return 2;
    }, A = [0, 0, 0], B = [0, 0, 0];
    for (let r = Math.max(0, Math.floor(y0 - 1)); r < Math.min(n, y1 + 3); r++) for (let c = Math.max(0, Math.floor(x0 - 3)); c < Math.min(cols, x1 + 4); c++) {
      const i = r * cols + c, dx = Math.max(x0 - c, c - x1, 0), dy = Math.max(y0 - r, r - y1, 0) * 2, sh = 0.55 * Math.exp(-Math.hypot(dx, dy) * 0.55); fb.halves(i, 0.05, 0.015, 0.03, sh, 0.05, 0.015, 0.03, sh); const o = at(c + 0.5, r + 0.25), q = at(c + 0.5, r + 0.75), a = tone(o, c, r, A), b = tone(q, c, r + 0.5, B); if (!a && !b) continue; fb.halves(i, A[0], A[1], A[2], a ? 1 : 0, B[0], B[1], B[2], b ? 1 : 0); if (a && b) { fb.gl[i] = 0; fb.ia[i] = 0; }
      const h = hash2(c * 3 + 1, r * 7 + 2); if (a === 2 && b === 2) { if (h < 0.34) fb.ink(i, MARKS[h * 14.7 | 0], A[0] * 0.86, A[1] * 0.8, A[2] * 0.74, 0.5); } else if (a === 1 && b === 1) { const g = Math.abs((o.a * half | 0) - (half - 1 | 0)) < 1 && h < 0.5; fb.ink(i, MARKS[h * 4.9 | 0], (g ? GOLD : A)[0] * (g ? 0.7 : 1.4), (g ? GOLD : A)[1] * (g ? 0.7 : 1.4), (g ? GOLD : A)[2] * (g ? 0.7 : 1.4), 0.7); }
    }
    // A ribbon keeps the place
    const rx = Math.round(cx + 2); for (let r = Math.floor(y1 - 3); r < Math.min(n, y1 + 1.6); r++) { const i = r * cols + rx, l = r & 1 ? 0.9 : 1; if (fb.inside(rx, r)) { fb.back(i, PINK[0] * l, PINK[1] * l, PINK[2] * l, 0.95); fb.ink(i, WOL.glyph('≈'), 1, 0.7, 0.78, 0.5); } }
  };
  N.key = e => { if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return false; if (!turn) step(e.key === 'ArrowRight' ? 1 : -1); return true; };
  N.open = p => { el.hidden = false; drop(); now = null; size(); fill(p); }; N.close = () => { drop(); el.hidden = true; now = null; for (const n of el.pairs.flat()) n.replaceChildren(); };
  N.ends = () => { if (now) ends(); }; N.flip = flip; N.step = step; N.size = size; N.fill = () => { if (now) { if (turn) settle(true); fill(now); } }; N.el = el; for (const k of ['now', 'rect', 'turn']) Object.defineProperty(N, k, { get: () => ({ now, rect, turn })[k] });
  grabs(); return N;
};
