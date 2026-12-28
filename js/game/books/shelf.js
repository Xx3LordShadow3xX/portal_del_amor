/* ========================================
   BOOKS / SHELF
   The books she wrote: how they are kept, their covers, and that they are things of the house. Each
   one stands on any table or shelf, and a touch opens it.

     WOL.Library.list       [{ id, n: title, c: colour, k: drawing on the cover, i: ink, d: day, p: pages, at: where she was }]
                            a page: a text, or { m: id of one of her pictures, t: what it says below }
     WOL.Library.get(id)    make()    keep(b)    drop(id)    words(b) -> how many
     WOL.Library.cover(c, b, w, h)    draws the closed book, in any size (without its title)
     WOL.Library.COLORS  COVERS  MOST  PAGES

   Kept in GameState.bag('books'): { next, list }. Writing itself: books.js.
   ======================================== */

(function (root) {
  const WOL = root.WOL, N = WOL.Library = {}, ID = /^libro-\d+$/, TAU = Math.PI * 2; N.MOST = 40; N.PAGES = 80;
  N.COLORS = { wine: ['#8a2748', 'Vino'], rose: ['#d4748c', 'Rosado'], navy: ['#2e4884', 'Azul noche'], sky: ['#5f9cc4', 'Celeste'], green: ['#3c7050', 'Verde'], honey: ['#cf9238', 'Miel'], plum: ['#6b4690', 'Morado'], brown: ['#7a4a30', 'Cuero'] };
  N.COVERS = { heart: 'Corazón', stars: 'Estrellas', flowers: 'Flores', paws: 'Huellitas', moon: 'Luna', leaves: 'Hojas', butterfly: 'Mariposas', waves: 'Mar', classic: 'Clásico', dots: 'Puntitos' };

  /* ---------- What there is ---------- */

  const good = b => b && typeof b === 'object' && ID.test(b.id) && Array.isArray(b.p), clear = s => String(s || '').replace(/[<>&"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  const has = (o, k) => typeof k === 'string' && Object.prototype.hasOwnProperty.call(o, k), whole = (v, most) => Number.isInteger(v) && v >= 0 && v <= most ? v : 0, seen = new WeakSet();
  function tidy(b) { if (!has(N.COLORS, b.c)) b.c = 'wine'; if (!has(N.COVERS, b.k)) b.k = 'heart'; b.i = whole(b.i, 9); b.at = whole(b.at, N.PAGES); if (typeof b.d !== 'string') b.d = ''; b.n = clear(b.n); b.p = b.p.slice(0, N.PAGES).map(q => typeof q === 'string' ? q : q && typeof q === 'object' && typeof q.m === 'string' ? { m: q.m, t: String(q.t || '').slice(0, 90) } : ''); return b; }
  function bag() { const d = GameState.bag('books'); if (!Array.isArray(d.list)) d.list = []; if (!d.list.every(good)) d.list = d.list.filter(good); for (const b of d.list) if (!seen.has(b)) { tidy(b); seen.add(b); } if (!(d.next > 0)) d.next = 1; for (const b of d.list) d.next = Math.max(d.next, +b.id.slice(6) + 1); return d; }
  Object.defineProperty(N, 'list', { get: () => bag().list }); N.get = id => bag().list.find(b => b.id === id) || null; N.clear = clear; N.full = () => bag().list.length >= N.MOST; N.title = b => b.n || 'Sin título';
  const day = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
  N.make = () => ({ id: 'libro-' + bag().next, n: '', c: 'wine', k: 'heart', i: 0, d: day(), p: [], at: 0 });
  N.keep = function (b) { const d = bag(), i = d.list.findIndex(q => q.id === b.id); tidy(b); if (i < 0) { d.list.push(b); d.next = Math.max(d.next, +b.id.slice(6) + 1); } else d.list[i] = b; things(); GameState.keepBag('books', { id: b.id }); };
  N.drop = function (id) { const d = bag(); d.list = d.list.filter(b => b.id !== id); if (typeof HOUSES !== 'undefined') for (const h in HOUSES) for (const r in HOUSES[h].rooms) { const l = GameState.placed(h + '/' + r); if (l && l.some(q => q.id === id)) GameState.place(l.filter(q => q.id !== id), h + '/' + r); } things(); GameState.keepBag('books', { id }); };
  N.words = b => b.p.reduce((n, q) => n + ((typeof q === 'string' ? q : q.t).match(/\S+/g) || []).length, 0);

  /* ---------- The cover, drawn in 150 by 200 ---------- */

  const mix = (a, b, t) => { const p = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), x = p(a), y = p(b); return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
  const GOLD = '#f0c874', rnd = i => { const v = Math.sin(i * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); };
  const motif = {
    heart: s => s('heart', 82, 142, 32), stars: s => { s('star', 60, 128, 17); s('star', 108, 148, 22); s('star', 62, 172, 12); s('star', 118, 112, 8); s('star', 90, 178, 7); }, flowers: s => { s('flower', 58, 128, 20); s('flower', 108, 134, 17); s('flower', 78, 168, 18); s('leaf', 116, 170, 13); s('leaf', 40, 162, 10, Math.PI); }, paws: s => { s('paw', 52, 174, 13, 0.5); s('paw', 74, 146, 13, 0.9); s('paw', 100, 160, 13, 0.6); s('paw', 118, 126, 13, 0.8); },
    moon: s => { s('moon', 84, 144, 32, -0.4); s('star', 108, 134, 9); s('star', 50, 120, 6); s('star', 122, 168, 6); }, leaves: s => { for (let i = 0; i < 5; i++) { s('leaf', 48 + i * 17, 168 - i * 11, 11, -0.4); s('leaf', 54 + i * 17, 182 - i * 11, 10, 1.2); } }, butterfly: s => { s('butterfly', 66, 134, 21, -0.25); s('butterfly', 110, 164, 15, 0.35); s('butterfly', 118, 116, 9, 0.1); }
  };
  N.cover = function (c, b, w, h) {
    const base = (N.COLORS[b.c] || N.COLORS.wine)[0], dark = mix(base, '#1c0a18', 0.46), pale = mix(base, '#fff2dc', 0.62), stamps = typeof PaintBrush === 'undefined' ? null : PaintBrush.STAMPS; c.save(); c.scale(w / 150, h / 200); c.lineCap = c.lineJoin = 'round';
    // The leaves show at the right and below
    c.fillStyle = '#cbb796'; c.beginPath(); c.roundRect(10, 8, 137, 190, 4); c.fill(); c.strokeStyle = '#f7ead0'; c.lineWidth = 2; for (const y of [193, 196]) { c.beginPath(); c.moveTo(14, y); c.lineTo(144, y); c.stroke(); } const g = c.createLinearGradient(0, 0, 140, 190); g.addColorStop(0, mix(base, '#fff0d8', 0.2)); g.addColorStop(0.5, base); g.addColorStop(1, mix(base, '#1c0a18', 0.22)); c.fillStyle = g; c.beginPath(); c.roundRect(4, 3, 138, 187, 6); c.fill();
    const s = c.createLinearGradient(4, 0, 26, 0); s.addColorStop(0, dark); s.addColorStop(0.6, mix(base, '#1c0a18', 0.12)); s.addColorStop(0.8, dark); s.addColorStop(1, base); c.fillStyle = s; c.beginPath(); c.roundRect(4, 3, 24, 187, 6); c.fill(); c.strokeStyle = GOLD; c.lineWidth = 2; c.strokeRect(33, 10, 102, 173);
    if (b.k === 'waves') { c.save(); c.beginPath(); c.rect(34, 98, 100, 84); c.clip(); for (let j = 0; j < 5; j++) { c.strokeStyle = j & 1 ? GOLD : pale; c.lineWidth = 5; c.beginPath(); for (let x = 30; x <= 140; x += 4) { const y = 112 + j * 16 + Math.sin(x / 9 + j * 1.7) * 5; x === 30 ? c.moveTo(x, y) : c.lineTo(x, y); } c.stroke(); } c.restore(); }
    else if (b.k === 'classic') { c.strokeStyle = GOLD; c.lineWidth = 2.4; c.strokeRect(41, 98, 86, 77); for (const [x, y] of [[41, 98], [127, 98], [41, 175], [127, 175]]) { c.fillStyle = GOLD; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); } c.beginPath(); c.moveTo(84, 112); c.lineTo(108, 136.500); c.lineTo(84, 161); c.lineTo(60, 136.500); c.closePath(); c.stroke(); c.beginPath(); c.arc(84, 136.500, 9, 0, TAU); c.fill(); }
    else if (b.k === 'dots') { for (let j = 0; j < 5; j++) for (let i = 0; i < 6; i++) { c.fillStyle = rnd(i + j * 6) < 0.3 ? GOLD : pale; c.beginPath(); c.arc(46 + i * 16 + (j & 1) * 7 - 3, 108 + j * 16, 4.600, 0, TAU); c.fill(); } }
    else if (stamps) motif[b.k in motif ? b.k : 'heart']((id, x, y, r, t) => { const col = id === 'star' || id === 'moon' ? GOLD : id === 'leaf' ? mix(pale, '#8fc080', 0.4) : pale; c.save(); c.translate(x, y); c.rotate(t || 0); c.scale(r, r); c.fillStyle = col; stamps[id][1](c, col, mix(col, '#fffaf0', 0.6), id === 'flower' ? GOLD : mix(col, dark, 0.6)); c.restore(); });
    // The label for the title
    c.fillStyle = 'rgba(30,8,14,.3)'; c.beginPath(); c.roundRect(40, 24, 92, 62, 5); c.fill(); c.fillStyle = '#f8ecd4'; c.beginPath(); c.roundRect(38, 21, 92, 62, 5); c.fill(); c.strokeStyle = mix(base, '#f8ecd4', 0.35); c.lineWidth = 1.600; c.strokeRect(42, 25, 84, 54); c.restore();
  };

  /* ---------- Things of the house ---------- */

  function things() {
    if (typeof ITEMS === 'undefined') return; const list = bag().list, now = new Set(list.map(b => b.id)); let same = true; for (let i = ITEMS.length; i--;) if (ID.test(ITEMS[i].id) && !now.has(ITEMS[i].id)) { ITEMS.splice(i, 1); same = false; }
    for (const b of list) {
      let it = ITEMS.find(q => q.id === b.id); if (!it) { it = { id: b.id, en: 'a book she wrote herself', category: 'decor', tags: ['read', 'small', 'own'], rooms: ['sala', 'habitacion', 'estudio', 'taller'], free: 1, most: 1, mine: true, use: 'book', about: 'Lo escribiste tú.', w: 24, h: 32, on: ['table', 'shelf'] }; ITEMS.push(it); same = false; }
      it.name = N.title(b); it.rev = b.c + b.k; WOL.ItemArt.define(b.id, (c, w, h) => { const q = N.get(b.id); if (q) N.cover(c, q, w, h); });
    }
    if (!same) Catalog.refresh();
  }
  GameState.on('owned', q => { if (q.all) things(); }); things();
})(window);
