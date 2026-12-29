/* ========================================
   GARDEN / NOTEBOOK
   "Cuaderno del jardín": one page for everything she can grow. On the left what it is and how often she
   had it, on the right how it grows, again and again, and the rare one. What she has not seen yet is a dark shape and ???.
   Any page with a table can hold it.

     const n = makeFieldBook(root, { place: () => rect, sound(name), say(text) })
     n.open(body, id)     body: the card, where the list of pages goes       n.close()
     n.size()  n.tick(dt)  n.draw(fb, S)  n.key(e)  n.now

     o.sections, o.cover, o.ribbon: another book, with its own chapters, like the one of the fishing
     FieldBook.sections = { flores: { name, about, pages: [..], state(p), fill(p, left, right, kit), title(p) } }
        state: -1 closed, 0 open, 1 known, 2 known with its rarity. Others add their own section.
   ======================================== */

const FieldBook = { sections: {} };

const makeFieldBook = function (root, o) {
  const N = {}, A = KitchenArt, X = o.sections || FieldBook.sections, make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; }, button = (cls, parent, text, fn) => { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  let tabs = {}, tiles = new Map(), rows = null, part = '', loops = []; const dpr = () => Math.min(2, Weather.renderer.dpr || 1), all = () => Object.keys(X).flatMap(k => X[k].pages), of = p => Object.keys(X).find(k => X[k].pages.includes(p));
  const kit = {
    make, button, A, dpr, day: d => { const [, m, n] = String(d).split('-').map(Number); return n + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1]; },
    // A picture in characters. gone: only its shape
    art(parent, name, w, look, gone) { const s = A.get(name, w * dpr(), look), c = make('canvas', 'cook-art', parent); c.width = s.width; c.height = s.height; c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); g.drawImage(s, 0, 0); if (gone) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(94, 52, 60, .82)'; g.fillRect(0, 0, c.width, c.height); } return c; },
    // One that moves: draw(context, seconds, width, height), only while its page is there
    loop(parent, w, h, draw) { const c = make('canvas', 'cook-art', parent), k = dpr(); c.width = Math.round(w * k); c.height = Math.round(h * k); c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true'); loops.push({ c, draw, t: 0 }); return c; }
  };
  const book = makeOpenBook(root, { pages: all, place: o.place, fill(p, L, R, rect) { loops = loops.filter(l => l.c.isConnected); const s = X[of(p)]; s.fill(p, L, R, Object.assign({ leaf: rect.leaf, tall: rect.tall, state: s.state(p) }, kit)); mark(); }, turn(again) { o.sound('page'); if (!again) o.say(''); }, done() {}, cover: o.cover || '#4a7048', ribbon: o.ribbon || '#e8a83a' });

  function chapter(k) {
    if (part === k) return; part = k; tiles = new Map(); rows.replaceChildren(); rows.scrollTop = 0; for (const t in tabs) tabs[t].setAttribute('aria-selected', t === k); const s = X[k], n = s.pages.filter(p => s.state(p) > 0).length; make('p', 'hint', rows, n + ' de ' + s.pages.length + '. ' + s.about); const box = make('div', 'chess-pages', rows); for (const p of s.pages) tiles.set(p, make('span', '', button('chess-page', box, '', () => { if (book.now !== p) book.flip(p); })).parentNode);
  }
  function mark() { const p = book.now; if (!p || !rows) return; chapter(of(p)); const s = X[part]; for (const [q, b] of tiles) { const v = s.state(q); b.className = 'chess-page ' + ['closed', 'open', 'known', 'real'][v + 1]; b.lastChild.textContent = v < 1 && !s.named ? '???' : s.title(q); b.setAttribute('aria-pressed', q === p); } }
  N.open = function (body, id) {
    part = ''; tabs = {}; const bar = make('div', 'tabs chess-tabs', body); bar.setAttribute('role', 'tablist'); for (const k in X) { const b = tabs[k] = button('chip', bar, X[k].name, () => { if (part === k) return; o.sound('switch'); book.flip(X[k].pages[0]); }); b.setAttribute('role', 'tab'); } rows = make('div', 'chess-index', body);
    const p = id && all().find(q => q.id === id) || all().find(q => X[of(q)].state(q) > 0) || all()[0]; book.open(p); mark(); const t = tiles.get(p); if (t) t.focus({ preventScroll: true });
  };
  N.close = () => { loops = []; rows = null; book.close(); }; N.size = () => book.size(); N.key = e => book.key(e); N.draw = (fb, S) => book.draw(fb, S);
  N.tick = dt => { book.tick(dt); for (const l of loops) { if (!l.c.isConnected) continue; l.t += dt; const g = l.c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, l.c.width, l.c.height); l.draw(g, l.t, l.c.width, l.c.height); } };
  Object.defineProperty(N, 'now', { get: () => book.now }); N.fill = () => book.fill(); N.book = book; return N;
};

/* ---------- What grows ---------- */

(function () {
  const G = WOL.Garden, W = GARDEN.words, need = n => n > 1 ? W.soon.replace('{n}', n) : n ? W.soon1 : W.sow;
  const state = p => G.count(p.id, true) ? 2 : G.count(p.id) ? 1 : G.open(p) ? 0 : -1;
  function fill(p, L, R, K) {
    const s = K.state, known = s > 0, big = Math.round(Math.min(K.leaf * 0.62, K.tall * 0.42)); K.art(L, 'g-crop', big, { id: p.id }, !known); K.make('h3', '', L, known ? p.name : '???'); K.make('p', '', L, known ? p.about : W.blank.replace('{w}', need(G.need(p)))); if (known) { const n = G.count(p.id); K.make('p', 'book-tip', L, (n === 1 ? 'Ya tuviste la primera cosecha.' : 'Has cosechado ' + n + ' ' + p.many + '.') + ' La primera vez fue el ' + K.day(G.first(p.id)) + '.'); }
    const h = Math.min(K.tall * 0.56, 330), w = Math.min(K.leaf, h * 0.72); if (known) K.loop(R, w, h, (g, t, W0, H0) => { const k = (t % 9) / 1.25, step = Math.min(4, Math.floor(k)), f = Math.min(1, (k - step) * 3), pop = step < 4 || k < 5 ? 1 + 0.09 * Math.sin(Math.min(1, f) * Math.PI) : 1, pw = Math.round(H0 * 0.42), vw = Math.round(H0 * 0.6), pot = K.A.get('g-pot', pw, { c: 'clay' }), v = K.A.get('g-plant', vw, { id: p.id, s: step, r: 0, w: step > 1 ? Math.round(Math.sin(t * 1.7)) : 0 }), y = H0 - pot.height; g.drawImage(pot, Math.round((W0 - pw) / 2), y); const by = y + pot.height * 0.19; g.save(); g.translate(Math.round(W0 / 2), Math.round(by)); if (pop !== 1) g.scale(1, pop); g.drawImage(v, -Math.round(vw / 2), -Math.round(v.height * 250 / 260)); g.restore(); }); else K.make('p', 'chess-blank', R, '?');
    const likes = known ? [...new Set(GARDEN.care[p.id].split(' ').map(v => W.likes[v]))] : [], best = G.best(p.id), top = G.top(p.id); K.make('p', 'cook-steps', R, 'Se demora ' + G.clock(p.min) + '.' + (known ? ' Le gusta que ' + likes.slice(0, -1).join(', ') + ' y que ' + likes[likes.length - 1] + '.' : '')); if (best) K.make('p', 'cook-steps field-best', R, 'La más grande: ' + G.size(p, best) + '.' + (top ? ' De concurso: ' + top + '.' : '')); const has = s > 1, row = K.make('div', 'field-rare', R); K.art(row, 'g-crop', Math.round(Math.min(74, K.tall * 0.16)), { id: p.id, r: 1 }, !has); const d = K.make('div', '', row); K.make('b', '', d, has ? p.rare.name : 'La rara: ???'); K.make('span', '', d, has ? p.rare.about : 'Sale muy de vez en cuando.');
  }
  for (const [k, name, about] of [['flores', 'Flores', 'Para la casa y para tu pelo.'], ['huerta', 'Huerta', 'Para la mesa y para robarse una.']]) FieldBook.sections[k] = { name, about, pages: GARDEN.plants.filter(p => p.sec === k), state, fill, title: p => p.name };
})();
