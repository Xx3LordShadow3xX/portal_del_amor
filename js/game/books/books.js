/* ========================================
   BOOKS
   She writes: a cover, a name, and pages that turn. It opens from the desk, from a bookcase, and from
   every book of hers that stands in the house.

     Books.open(id)    the first page, or that book         Books.close()
     Books.seated()    somebody sits at the desk: may it open now?        Books.fresh    none written yet

   What is kept, and the covers: shelf.js. The paper: js/ui/open-book.js. His words: js/data/book-words.js.
   He, the table and its light: js/game/chess/table.js. Cards: css/chess.css and css/paint.css, the rest is
   css/books.css.

   The letters are as large as the leaf is wide, so that every line ends at the same word in every window.
   What does not fit goes on to the next page by itself.
   ======================================== */

const Books = (function () {
  const N = {}, W = BOOK_WORDS, L = WOL.Library, A = KitchenArt, one = l => l[Math.random() * l.length | 0], WIDE = 22, LINES = 15;
  let el = null, book = null, view = '', place = null, dpr = 1, first = true, waiting = null, jobs = [], G = null, goBack = () => {}, still = null, quiet = 0, spreads = [], leafs = {};

  A.define('b-cover', 150, 200, (c, o) => L.cover(c, o, 150, 200));
  A.define('b-ink', 170, 190, (c, o, b) => {
    b.shade(80, 172, 74, 15, 0.55); b.path([[34, 112], [126, 112], [140, 166], [80, 182, 20, 166]], b.linear(20, 110, 140, 180, '#7fa0c8', '#3c5a8c', '#1d2f58')); b.oval(80, 112, 46, 11, '#c4d8ee'); b.oval(80, 112, 36, 8, '#1a1c3a'); b.line([[36, 126], [30, 160]], 5, 'rgba(255,255,255,.55)');
    b.path([[82, 108], [92, 60, 150, 10], [158, 60, 104, 92], [92, 100, 86, 110]], b.linear(80, 10, 160, 100, '#fff4e4', '#f0a8b8', '#c85a7c')); b.line([[80, 114], [104, 66, 148, 16]], 3.500, '#8a3450'); for (const [x0, y0, x1, y1] of [[98, 78, 120, 76], [110, 60, 134, 56], [122, 44, 146, 38], [102, 66, 104, 48], [116, 48, 122, 32]]) b.line([[x0, y0], [x1, y1]], 2, 'rgba(138,52,80,.55)');
  });
  A.define('b-pile', 220, 150, (c, o, b) => { b.shade(110, 132, 106, 16, 0.55); (o.l || []).forEach((q, i) => { const y = 106 - i * 27, x = 14 + (i & 1) * 12, w = 184 - i * 8, d = A.mix(q, '#1c0a18', 0.4), l = A.mix(q, '#fff2dc', 0.35); b.box(x + 6, y + 4, w - 10, 20, 2, '#e9d9b8'); for (const k of [10, 15]) b.line([[x + 12, y + k], [x + w - 8, y + k]], 1.500, 'rgba(120,80,50,.4)'); b.box(x, y, w, 6, 3, [d, q, l]); b.box(x, y + 21, w, 6, 3, [d, q, q]); b.box(x, y, 16, 27, 6, [d, q, l]); b.line([[x + 4, y + 8], [x + 12, y + 8]], 2, '#f0c874'); }); });

  /* ---------- The page ---------- */

  const sound = (n, o) => { const S = Weather.scene && Weather.scene.S; if (S) S.sound(n, Object.assign({ x: 0.4 }, o)); };
  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; }, button = (cls, parent, text, fn) => { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; }, svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  function build(root) {
    el = { root }; el.table = make('canvas', 'write-table', root); el.table.setAttribute('aria-hidden', 'true'); el.say = make('div', 'chess-say', root); el.words = make('p', '', el.say); el.words.setAttribute('role', 'status'); el.asks = make('div', 'chess-asks', el.say); el.card = make('aside', 'chess-card', root); const top = make('header', 'chess-top', el.card); el.back = button('round chess-back', top, '', () => goBack()); el.back.setAttribute('aria-label', 'Volver'); el.back.title = 'Volver'; el.back.innerHTML = svg('M14.500 5.500 8 12l6.500 6.500'); el.title = make('h2', '', top); const x = button('round', top, '', () => Stage.close()); x.setAttribute('aria-label', 'Cerrar los libros'); x.title = 'Cerrar'; x.innerHTML = svg('m6.500 6.500 11 11M17.500 6.500l-11 11');
    el.body = make('div', 'chess-body', el.card); Shell.pane({ el: el.card, name: 'libros', radius: 26, alpha: () => Shell.value('stage') }, [-0.07, -0.09, -0.04], 0.2); el.test = make('textarea', 'write-page write-test', root); el.test.tabIndex = -1; el.test.setAttribute('aria-hidden', 'true');
    book = makeOpenBook(root, { pages: () => spreads, place: spot, fill, turn(again) { sound('page'); if (!again) say(''); }, done: s => { if (G) { G.b.at = s.i; later(); } }, cover: '#8a2748', ribbon: '#f0c874' });
    const safe = () => { if (Stage.name === 'libros') store(); }; addEventListener('pagehide', safe); document.addEventListener('visibilitychange', () => { if (document.hidden) safe(); });
  }
  function size(w, h) {
    dpr = Math.min(2, Weather.renderer.dpr || 1); const wide = el.wide = w >= 900, card = wide ? Math.max(280, Math.min(330, w * 0.225)) : w - 24, gap = Math.max(18, w * 0.022); el.root.classList.toggle('narrow', !wide); el.card.style.width = card + 'px'; el.cardX = w - card - gap; el.card.style.right = wide ? gap + 'px' : '12px'; const room = wide ? el.cardX - 14 : w, foot = wide ? h : h * 0.62, edge = Math.round(foot * 0.2); place = { room, foot, edge }; ChessTable.set({ x: room / 2, edge, size: foot * 0.52, half: room * 0.36, foot });
    A.cell = Math.max(4, Math.round(innerWidth * dpr / Weather.renderer.cols || 5 * dpr)); A.forget(); const c = el.table; c.width = Math.round(room * dpr); c.height = Math.round((foot - edge) * dpr); Object.assign(c.style, { left: 0, top: edge + 'px', width: room + 'px', height: foot - edge + 'px' }); if (view === 'write') { const f = caret(); measure(); book.size(); if (f) focusAt(f[0], f[1]); } else whole(); bubble();
  }
  function say(text, buttons, mood) {
    el.words.textContent = text; el.say.classList.toggle('on', !!text); el.asks.replaceChildren(); el.asks.hidden = !buttons; if (buttons) for (const [name, fn, main] of buttons) button('chess-ask' + (main ? ' main' : ''), el.asks, name, fn); el.say.classList.remove('fresh'); void el.say.offsetWidth; el.say.classList.add('fresh'); if (text && mood !== null) ChessTable.mood(mood || 'talk', Math.min(4, 1.4 + text.length / 30)); jobs = jobs.filter(j => !j.hush); bubble();
  }
  const murmur = (text, mood) => { say(text, null, mood); quiet = 50 + Math.random() * 45; jobs.push({ t: 5 + text.length / 22, hush: 1, fn: () => say('') }); };
  function bubble() { if (!el) return; const h = ChessTable.head(); el.say.style.visibility = h ? '' : 'hidden'; if (!h) return; const left = h.x + h.s * 0.12, room = el.wide ? el.cardX - left - 14 : innerWidth - left - 10; el.say.style.maxWidth = Math.round(Math.max(150, Math.min(340, room))) + 'px'; el.say.style.left = Math.round(left) + 'px'; el.say.style.top = Math.round(Math.max(12, h.y - h.s * 0.045)) + 'px'; }
  function page(name, title, back) { store(); view = name; jobs = []; goBack = back || (() => {}); el.title.textContent = title; el.back.hidden = !back; el.body.replaceChildren(); el.body.className = 'chess-body ' + name; el.body.scrollTop = 0; if (name !== 'write') { book.close(); leafs = {}; G = null; } el.table.hidden = name === 'write'; }

  /* ---------- A closed book on the table ---------- */

  // The title on the label, up to three lines
  function title(g, text, x, y, k) {
    if (!text) return; const font = getComputedStyle(el.words).fontFamily; g.fillStyle = '#5a2036'; g.textAlign = 'center'; g.textBaseline = 'middle'; for (let s = 17; s >= 8; s--) { g.font = '400 ' + s * k + 'px ' + font; const lines = []; let l = ''; for (const w of text.split(' ')) { const n = l ? l + ' ' + w : w; if (l && g.measureText(n).width > 78 * k) { lines.push(l); l = w; } else l = n; } lines.push(l); if (s > 8 && (lines.length * s * 1.15 > 48 || lines.some(q => g.measureText(q).width > 80 * k))) continue; lines.slice(0, 5).forEach((q, i) => g.fillText(q, x + 84 * k, y + (52 + (i - (Math.min(5, lines.length) - 1) / 2) * s * 1.15) * k, 80 * k)); return; }
  }
  function whole() {
    if (!place || !el || view === 'write') return; const c = el.table, g = c.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); const b = still || { n: '', c: 'wine', k: 'heart' }, h = c.height * 0.84, w = h * 0.75, x = Math.round((c.width - w) / 2), y = Math.round((c.height - h) * 0.42), sh = g.createRadialGradient(0, 0, 0.5, 0, 0, 1); sh.addColorStop(0, 'rgba(24,6,14,.7)'); sh.addColorStop(1, 'rgba(24,6,14,0)'); g.save(); g.translate(x + w / 2 + 5 * dpr, y + h / 2 + 12 * dpr); g.scale(w * 0.74, h * 0.66); g.fillStyle = sh; g.fillRect(-1, -1, 2, 2); g.restore();
    const s = A.get('b-cover', w, { c: b.c, k: b.k }); g.drawImage(s, x, y); title(g, b.n, x, y, s.width / 150); const room = x; if (room < 110 * dpr) return; const iw = Math.min(room * 0.5, 150 * dpr), pw = Math.min(room * 0.66, 210 * dpr); g.drawImage(A.get('b-ink', iw), Math.round((room - iw) / 2), Math.round(c.height * 0.2)); const others = L.list.filter(q => q !== still && q.id !== b.id).slice(-3).map(q => L.COLORS[q.c][0]); g.drawImage(A.get('b-pile', pw, { l: others.length ? others : ['#3c7050', '#cf9238'] }), Math.round(c.width - room + (room - pw) / 2), Math.round(c.height * 0.46));
  }

  /* ---------- What she has ---------- */

  function menu() {
    page('menu', 'Tus libros'); const list = L.list.slice().reverse(); still = list[0] || null; const last = still, big = (name, about, fn, main) => { const b = button('chess-big' + (main ? ' main' : ''), el.body, '', fn); make('b', '', b, name); if (about) make('span', '', b, about); return b; }; let b = null;
    if (last) b = big('Seguir con «' + L.title(last) + '»', count(last), () => write(last), true); const n = big('Escribir un libro nuevo', 'Escoge la portada y ponle nombre', () => { if (L.full()) say(W.most.replace('{n}', L.MOST)); else cover(L.make(), true); }, !last);
    const who = make('div', 'paint-who', el.body); make('span', '', who, 'O que escriba'); for (const k of ['he', 'she']) button('pill', who, k === 'he' ? 'Él' : 'Ella', () => { WOL.Easel.ask(k, 'study'); Stage.close(); });
    if (list.length) { make('h3', '', el.body, 'En el estante'); const grid = make('div', 'paint-shelf', el.body); for (const q of list) { const t = button('chess-tile', grid, '', () => write(q)); small(make('canvas', '', t), q, 74); make('b', '', t, L.title(q)); make('span', '', t, count(q)); } }
    whole(); (b || n).focus({ preventScroll: true }); say(last ? one(W.open) : W.first);
  }
  const count = b => { const n = L.words(b); return n ? n.toLocaleString('es-CO') + (n === 1 ? ' palabra' : ' palabras') : 'Todavía en blanco'; };
  function small(c, b, w) { const s = A.get('b-cover', w * dpr, { c: b.c, k: b.k }); c.width = s.width; c.height = s.height; c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); g.drawImage(s, 0, 0); }

  function cover(b, isNew) {
    page('cover', isNew ? 'Un libro nuevo' : 'La portada', () => isNew ? menu() : write(b)); still = b; const keep = () => { if (!isNew) L.keep(b); whole(); };
    const f = make('label', 'paint-name', el.body); make('span', '', f, 'Se llama'); const i = make('input', '', f); i.type = 'text'; i.maxLength = 40; i.value = b.n; i.placeholder = 'Ponle un nombre'; i.autocomplete = 'off'; i.spellcheck = false; i.addEventListener('input', () => { b.n = L.clear(i.value); whole(); }); i.addEventListener('change', keep); i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); go.focus({ preventScroll: true }); } if (e.key === 'Escape') i.blur(); });
    const pots = make('div', 'write-colors', el.body), grid = make('div', 'write-covers', el.body), marks = () => { for (const q of pots.children) q.setAttribute('aria-pressed', q.dataset.c === b.c); for (const q of grid.children) { q.setAttribute('aria-pressed', q.dataset.k === b.k); small(q.firstChild, { c: b.c, k: q.dataset.k }, 50); } };
    for (const k in L.COLORS) { const [c, n] = L.COLORS[k], q = button('write-color', pots, '', () => { b.c = k; sound('tap', { power: 0.5 }); marks(); keep(); }); q.dataset.c = k; q.title = n; q.setAttribute('aria-label', n); const s = A.get('p-blob', 34 * dpr, { c, i: 2 }), v = make('canvas', '', q); v.width = s.width; v.height = s.height; v.getContext('2d').drawImage(s, 0, 0); }
    for (const k in L.COVERS) { const q = button('write-cover', grid, '', () => { b.k = k; sound('tap', { power: 0.5 }); marks(); keep(); }); q.dataset.k = k; q.title = L.COVERS[k]; q.setAttribute('aria-label', L.COVERS[k]); make('canvas', '', q); } marks();
    const acts = make('div', 'chess-acts', el.body), go = button('pill main', acts, isNew ? 'Empezar a escribir' : 'Volver al libro', () => { b.n = L.clear(i.value); L.keep(b); write(b, isNew); }); whole(); say(one(W.cover)); i.focus({ preventScroll: true });
  }

  /* ---------- Writing ---------- */

  const text = i => { const q = G.b.p[i]; return q && typeof q === 'object' ? null : q || ''; };
  // The last page with something on it
  const end = () => { let n = G.b.p.length; while (n && !G.b.p[n - 1]) n--; return n; };
  const spreadOf = i => Math.ceil(i / 2);           // page 0 lies beside the title
  function paper() { const n = Math.min(Math.ceil((L.PAGES - 1) / 2), Math.max(spreadOf(Math.max(0, end() - 1)), book.now ? book.now.i : 0) + 1); while (spreads.length <= n) spreads.push({ i: spreads.length }); if (book.now) book.ends(); }
  function write(b, isNew) {
    page('write', L.title(b), menu); G = { b, dirty: false, wait: 0, idle: 0, typed: 0, last: L.words(b), told: L.words(b) }; quiet = 30; spreads = []; paper(); const at = Math.max(0, Math.min(b.at | 0, spreadOf(Math.max(0, end() - 1)) + 1)); while (spreads.length <= at + 1) spreads.push({ i: spreads.length }); still = b; book.cover(L.COLORS[b.c][0]);
    el.count = make('p', 'hint write-count', el.body, count(b)); const inks = make('div', 'write-inks', el.body); inks.setAttribute('role', 'group'); inks.setAttribute('aria-label', 'La tinta'); W.inks.forEach(([c, n], i) => { const q = button('write-ink', inks, '', () => { b.i = i; mark(); ink(); touch(); }); q.title = n; q.setAttribute('aria-label', n); q.style.setProperty('--ink-now', c); make('i', '', q); }); const mark = () => Array.from(inks.children).forEach((q, i) => q.setAttribute('aria-pressed', i === (b.i | 0))); mark();
    const row = (name, fn) => { const q = button('chess-big', el.body, '', fn); make('b', '', q, name); return q; }; row('Portada y nombre', () => cover(b)); if (GameState.isPlaced(b.id)) make('p', 'chess-sure write-here', el.body, W.stands); else { row('Ponerlo en la casa', () => { Stage.close(); setTimeout(() => { if (!Cabin.mine) return; Cabin.decorate(true, b.id); setTimeout(() => Cabin.bring(b.id), 260); }, 520); }); }
    row('Borrarlo', () => say(W.sure, [['Sí, borrarlo', () => { G.dirty = false; const id = b.id; G = null; L.drop(id); menu(); say(W.gone); }], ['No, déjalo', () => say(''), true]], 'shy')); const acts = make('div', 'chess-acts', el.body); button('pill main', acts, 'Guardar', () => { store(); menu(); say(one(W.saved), null, 'cheer'); });
    measure(); book.open(spreads[at]); say(isNew ? one(W.blank) : one(W.back)); jobs.push({ t: 7, hush: 1, fn: () => say('') }); const i = isNew ? 0 : at ? end() > at * 2 ? at * 2 : at * 2 - 1 : 0; if (leafs[i]) focusAt(i, leafs[i].value.length); else el.body.querySelector('.pill.main').focus({ preventScroll: true });
  }
  // As large as fits, always the same 22 letters m wide and 15 lines tall
  // Where the open book lies: clear of the music button at the left
  function spot() { const s = place, y = s.edge + 14, tall = s.foot - y - 10, left = s.room > 760 ? 140 : 12, w = Math.min(s.room - left - 12, tall * 1.75), h = w / 1.75; return { x: Math.max(left, s.room / 2 - w / 2), y: y + Math.max(0, (tall - h) * 0.4), w, h }; }
  function measure() { const { w, h } = spot(), fs = Math.min((w / 2 - 74) / (WIDE + 0.2), (h - 46 - 26) / (LINES * 1.5 + 0.2)); el.root.style.setProperty('--fs', fs.toFixed(2) + 'px'); el.fs = fs; }
  const ink = () => el.root.style.setProperty('--pen', W.inks[G.b.i | 0] ? W.inks[G.b.i | 0][0] : W.inks[0][0]);
  function fill(s, Lf, Rt) { ink(); if (!s.i) { titlePage(Lf); leaf(0, Rt); } else { leaf(s.i * 2 - 1, Lf); leaf(s.i * 2, Rt); } for (const k in leafs) if (!leafs[k].isConnected) delete leafs[k]; }
  function titlePage(p) {
    const b = G.b, box = make('div', 'write-title', p), c = make('canvas', '', box), s = A.get('b-cover', Math.round(el.fs * 6.500 * dpr), { c: b.c, k: b.k }); c.width = s.width; c.height = s.height; c.style.width = s.width / dpr + 'px'; c.getContext('2d').drawImage(s, 0, 0); make('h3', '', box, L.title(b)); make('p', '', box, 'Escrito por ti'); if (/^\d{4}-\d\d-\d\d$/.test(b.d)) make('p', 'write-day', box, 'Empezado el ' + (+b.d.slice(8)) + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][+b.d.slice(5, 7) - 1]);
  }
  function leaf(i, p) {
    if (i >= L.PAGES) return; const q = G.b.p[i], pic = q && typeof q === 'object', box = make('div', 'write-leaf', p), t = make('textarea', 'write-page' + (pic ? ' write-under' : ''));
    if (pic) { const P = WOL.Paintings.get(q.m), f = make('figure', 'write-pic', box); if (P) { const [w, h] = WOL.Paintings.SIZES[P.s], k = Math.min(el.fs * 20 / w, el.fs * 16.500 / h), c = make('canvas', '', f), g = c.getContext('2d', { willReadFrequently: true }); c.width = Math.round(w * k * dpr); c.height = Math.round(h * k * dpr); c.style.width = w * k + 'px'; g.imageSmoothingQuality = 'high'; g.drawImage(WOL.Paintings.canvas(P, 3), 0, 0, c.width, c.height); const d = g.getImageData(0, 0, c.width, c.height); ChessSets.typed(d, A.cell, { between: 0.93, ink: 1.06, own: 0.62 }); g.putImageData(d, 0, 0); } else make('p', 'book-tip', f, W.lost); }
    box.append(t); t.value = pic ? q.t : q || ''; t.spellcheck = false; t.setAttribute('aria-label', 'Página ' + (i + 1)); if (pic) { t.maxLength = 90; t.placeholder = 'Escribe algo debajo'; } leafs[i] = t; const foot = make('div', 'write-foot', box); make('span', '', foot, i + 1); const add = pic ? button('book-ink', foot, 'Quitar el cuadro', () => { G.b.p[i] = q.t; touch(); book.fill(); focusAt(i, 0); }) : button('book-ink', foot, 'Pegar un cuadro', () => glue(i)), see = () => { add.hidden = !pic && (!!t.value.trim() || !WOL.Paintings.list.some(x => x.ok)); }; see();
    t.addEventListener('input', () => { G.idle = 0; if (pic) { q.t = t.value.replace(/\n/g, ' '); touch(); return; } flow(i, t); see(); }); t.addEventListener('focus', () => { G.idle = 0; }); t.addEventListener('keydown', e => keys(e, i, t, pic)); t.addEventListener('scroll', () => { t.scrollTop = 0; });
  }
  // From one page to the next with the keys, as if it were one long sheet
  function keys(e, i, t, pic) {
    e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); t.blur(); el.body.querySelector('.pill.main').focus({ preventScroll: true }); return; } if (e.key === 'PageDown' || e.key === 'PageUp') { e.preventDefault(); book.step(e.key === 'PageDown' ? 1 : -1); return; } if (e.shiftKey || e.ctrlKey || e.metaKey || e.altKey || t.selectionStart !== t.selectionEnd) return; const at = t.selectionStart, n = t.value.length;
    if (!at && i && (e.key === 'Backspace' || e.key === 'ArrowLeft' || e.key === 'ArrowUp')) { e.preventDefault(); if (e.key === 'Backspace' && !pic && !t.value && G.b.p.length === i + 1) G.b.p.pop(); focusAt(i - 1, 1e9); } else if (at === n && i < L.PAGES - 1 && (e.key === 'ArrowRight' || e.key === 'ArrowDown' || pic && e.key === 'Enter') && (n || pic)) { e.preventDefault(); focusAt(i + 1, 0); }
  }
  const fits = s => { el.test.value = s; return el.test.scrollHeight <= el.test.clientHeight + 1; };
  function cut(s) { let a = 0, b = s.length; while (a < b) { const m = a + b + 1 >> 1; if (fits(s.slice(0, m))) a = m; else b = m - 1; } if (/\s/.test(s[a] || '')) return a; const w = Math.max(s.lastIndexOf(' ', a), s.lastIndexOf('\n', a)); return w > a * 0.3 ? w : Math.max(1, a); }
  function flow(i, t) {
    const p = G.b.p, was = p.slice(); while (p.length <= i) p.push(''); p[i] = t.value; let at = t.selectionStart, here = i; touch(); if (fits(t.value)) { if (G.b.p.length - 1 === i) paper(); return; }
    for (let j = i; text(j) !== null && !fits(p[j]);) { const c = cut(p[j]), gap = /\s/.test(p[j][c] || '') ? 1 : 0, tail = p[j].slice(c + gap); let k = j + 1; while (k < L.PAGES && p[k] && typeof p[k] === 'object') k++; if (k >= L.PAGES) { G.b.p = was; t.value = typeof was[i] === 'string' ? was[i] : ''; say(W.full); return; } while (p.length <= k) p.push(''); p[j] = p[j].slice(0, c); p[k] = tail + (p[k] ? (/\s$/.test(tail) || !tail ? '' : ' ') + p[k] : ''); if (here === j && at > c) { here = k; at = Math.max(0, at - c - gap); } j = k; }
    paper(); for (const k in leafs) if (leafs[k].isConnected && text(+k) !== null && leafs[k].value !== text(+k)) { leafs[k].value = text(+k); const b = leafs[k].parentNode.querySelector('.write-foot button'); if (b) b.hidden = b.hidden || !!text(+k); } focusAt(here, at);
  }
  function caret() { for (const k in leafs) if (document.activeElement === leafs[k]) return [+k, leafs[k].selectionStart]; return null; }
  function focusAt(i, at) { const s = spreadOf(i); while (spreads.length <= s) spreads.push({ i: spreads.length }); if (book.now !== spreads[s] || book.turn && !leafs[i]) book.flip(spreads[s]); const t = leafs[i]; if (!t) return; t.focus({ preventScroll: true }); at = Math.min(at, t.value.length); t.setSelectionRange(at, at); }
  function touch() { if (!G) return; G.dirty = true; G.wait = 0; const n = L.words(G.b); el.count.textContent = count(G.b); if (n !== G.last) { if (n > G.last && ++G.typed % 3 === 0) sound('pen', { power: 0.5 }); for (const k in W.many) if (G.told < k && n >= k && +k > 0) { G.told = +k; murmur(W.many[k], 'cheer'); } G.last = n; } }
  const later = () => { G.dirty = true; G.wait = 0; };
  function store() { if (!G || !G.dirty) return; G.dirty = false; G.wait = 0; const b = G.b; while (b.p.length && !b.p[b.p.length - 1]) b.p.pop(); L.keep(b); if (L.words(b) >= 40) GameState.reward('write', b.id); }

  // One of her pictures in the middle of the story
  function glue(i) {
    const was = Array.from(el.body.children), box = make('div', 'write-glue'); const back = () => { el.body.replaceChildren(...was); goBack = menu; }; make('h3', '', box, 'Tus cuadros'); const grid = make('div', 'paint-shelf', box); for (const p of WOL.Paintings.list.filter(p => p.ok).reverse()) { const t = button('chess-tile', grid, '', () => { const b = G.b; while (b.p.length <= i) b.p.push(''); b.p[i] = { m: p.id, t: '' }; back(); touch(); paper(); book.fill(); focusAt(i, 0); say(W.glued, null, 'clap'); sound('place', { power: 0.5 }); }), c = make('canvas', '', t), s = WOL.Paintings.canvas(p, 2); c.width = s.width; c.height = s.height; c.style.width = Math.round(s.width * 0.48) + 'px'; c.getContext('2d').drawImage(s, 0, 0); make('b', '', t, WOL.Paintings.title(p)); }
    el.body.replaceChildren(box); goBack = back; say(one(W.glue)); grid.firstChild.focus({ preventScroll: true });
  }

  function key(e) { if (view === 'write' && book.key(e)) return true; if (e.key === 'Escape' && !el.back.hidden) { goBack(); return true; } return false; }
  function update(dt) {
    for (const j of jobs.slice()) if ((j.t -= dt) <= 0) { jobs.splice(jobs.indexOf(j), 1); j.fn(); } bubble(); if (view !== 'write' || !G) return; book.tick(dt); G.idle += dt; if (G.dirty && (G.wait += dt) > 1.500) store(); if ((quiet -= dt) > 0 || el.say.classList.contains('on')) return; if (G.idle > 25) { if (G.idle < 90) murmur(one(W.idle), 'think'); else quiet = 60; } else if (G.typed) murmur(one(W.watch), Math.random() < 0.4 ? 'laugh' : 'look');
  }

  N.open = function (id) {
    if (Stage.on) return false; waiting = id || null; return Stage.open('libros', { build, open() { ChessTable.reset(); ChessTable.decor = null; ChessTable.bare = true; ChessTable.seat('him', first); first = false; size(innerWidth, innerHeight); const b = waiting && L.get(waiting); if (b) write(b); else menu(); }, close() { if (view === 'write' && WOL.Clues) WOL.Clues.count('libro'); store(); G = null; leafs = {}; ChessTable.bare = false; say(''); jobs = []; book.close(); view = ''; }, draw(fb, S, dt) { ChessTable.draw(fb, S, dt); if (view === 'write') book.draw(fb, S); }, update, size, key });
  };
  N.seated = () => !(Panels.current || Stage.on || !Cabin.mine || Cabin.decorating || Weather.cover) && N.open(); N.close = () => Stage.close(); Object.defineProperty(N, 'fresh', { get: () => !L.list.length }); Object.defineProperty(N, 'now', { get: () => ({ view, G, el, book, leafs, spreads, fits }) });
  GameState.on('games', q => { if (q.all && Stage.name === 'libros') { if (G) G.dirty = false; Stage.close(); } });
  return N;
})();
