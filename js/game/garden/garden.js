/* ========================================
   GARDEN
   Her potting table: eight pots, bags of seeds, a can and a basket. It opens from the tables where one sows.

     Garden.open()     Garden.close()     Garden.seated()  somebody stands there with the can: may it open?
     Garden.fresh      she has not sown anything yet, or something is ready and waits
     Garden.now        for tests

   What grows and what she has: patch.js. How it looks: plants.js. Names, hours and his words: js/data/garden.js.
   The notebook: notebook.js. He, the table and its light: js/game/chess/table.js. Cards: css/chess.css, the rest css/garden.css.

   Nothing follows her hand before she has taken it: the can and the seeds lie still until then. Everything
   works with clicks alone, and with the keyboard on the pots.
   ======================================== */

const Garden = (function () {
  const N = {}, D = GARDEN, W = D.words, P = WOL.Garden, A = KitchenArt, X = GardenPlants, one = l => l[Math.random() * l.length | 0], calm = matchMedia('(prefers-reduced-motion: reduce)'), { sin, PI } = Math, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = k => k * k * (3 - 2 * k);
  // On a table of 1000 x 600: the pots, back row first (x, the earth), the can and the basket
  const SPOT = [[235, 215], [430, 215], [625, 215], [820, 215], [332, 470], [527, 470], [722, 470], [905, 470]], CAN = [92, 118, 160], BASKET = [94, 318, 168], WIDE = 185, POTW = 128, HIGH = [16, 46, 120, 190, 228];
  let el = null, view = '', place = null, dpr = 1, t = 0, first = true, jobs = [], puffs = [], flies = [], goBack = () => {}, book = null, sel = -1, hand = null, mouse = { x: 0, y: 0 }, pour = null, sowing = null, tug = null, drag = null, was = [], pop = [], quiet = 0, still = null, picks = null, font = '', tick = 0;

  const sound = (n, o) => { const S = Weather.scene && Weather.scene.S; if (S) S.sound(n, Object.assign({ x: 0.4 }, o)); }, later = (s, fn) => jobs.push({ t: s, fn });
  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; }, button = (cls, parent, text, fn) => { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; }, svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';

  function build(root) {
    el = { root }; el.table = make('canvas', 'cook-table grow-table', root); el.table.setAttribute('aria-hidden', 'true'); el.pots = make('div', 'grow-pots', root); el.tags = SPOT.map((_, i) => { const b = button('grow-pot', el.pots, '', () => touch(i)); b.addEventListener('focus', () => { b.scrollIntoView = () => {}; }); b.innerHTML = svg('M12 3.500c3.200 4 5.200 6.700 5.200 9.600a5.200 5.200 0 0 1-10.400 0c0-2.900 2-5.600 5.200-9.600Z'); make('span', '', b); return b; });
    el.say = make('div', 'chess-say', root); el.words = make('p', '', el.say); el.words.setAttribute('role', 'status'); el.asks = make('div', 'chess-asks', el.say); el.card = make('aside', 'chess-card', root); const top = make('header', 'chess-top', el.card); el.back = button('round chess-back', top, '', () => goBack()); el.back.setAttribute('aria-label', 'Volver'); el.back.title = 'Volver'; el.back.innerHTML = svg('M14.500 5.500 8 12l6.500 6.500'); el.title = make('h2', '', top); const x = button('round', top, '', () => Stage.close()); x.setAttribute('aria-label', 'Cerrar el jardín'); x.title = 'Cerrar'; x.innerHTML = svg('m6.500 6.500 11 11M17.500 6.500l-11 11');
    el.body = make('div', 'chess-body', el.card); Shell.pane({ el: el.card, name: 'jardin', radius: 26, alpha: () => Shell.value('stage') }, [-0.07, -0.09, -0.04], 0.2); hands();
    book = makeFieldBook(root, { place: () => { const s = place, y = s.edge + 8, tall = s.foot - y - 10, left = s.room > 760 ? 140 : 12, w = Math.min(s.room - left - 12, tall * 1.75), h = w / 1.75; return { x: Math.max(left, s.room / 2 - w / 2), y: y + Math.max(0, (tall - h) * 0.4), w, h }; }, sound, say: s => say(s) });
  }
  function size(w, h) {
    dpr = Math.min(2, Weather.renderer.dpr || 1); const wide = el.wide = w >= 900, card = wide ? Math.max(292, Math.min(350, w * 0.235)) : w - 24, gap = Math.max(18, w * 0.022); el.root.classList.toggle('narrow', !wide); el.card.style.width = card + 'px'; el.cardX = w - card - gap; el.card.style.right = wide ? gap + 'px' : '12px';
    const room = wide ? el.cardX - 14 : w, foot = wide ? h : h * 0.62, edge = Math.round(foot * 0.265), k = Math.min(room / 1000, (foot - edge) / 600); place = { room, foot, edge, k, x: room / 2 - 500 * k, y: edge + Math.max(0, (foot - edge - 600 * k) * 0.4) }; ChessTable.set({ x: room / 2, edge, size: foot * 0.62, half: room * 0.36, foot });
    A.cell = Math.max(4, Math.round(innerWidth * dpr / Weather.renderer.cols || 5 * dpr)); A.forget(); const c = el.table; c.width = Math.round(room * dpr); c.height = Math.round((foot - edge + 60) * dpr); Object.assign(c.style, { left: 0, top: edge - 60 + 'px', width: room + 'px', height: foot - edge + 60 + 'px' });
    el.tags.forEach((b, i) => { const [x, y] = SPOT[i]; b.style.left = place.x + x * k + 'px'; b.style.top = place.y + (y + 47) * k + 'px'; }); if (view === 'book') book.size(); bubble();
  }
  function say(text, buttons, mood) {
    el.words.textContent = text; el.say.classList.toggle('on', !!text); el.asks.replaceChildren(); el.asks.hidden = !buttons; if (buttons) for (const [name, fn, main] of buttons) button('chess-ask' + (main ? ' main' : ''), el.asks, name, fn); el.say.classList.remove('fresh'); void el.say.offsetWidth; el.say.classList.add('fresh'); if (text && mood !== null) ChessTable.mood(mood || 'talk', Math.min(4, 1.4 + text.length / 30)); jobs = jobs.filter(j => !j.hush); if (text && !buttons) jobs.push({ t: 6 + text.length / 20, hush: 1, fn: () => say('') }); quiet = 34 + Math.random() * 30; bubble();
  }
  function bubble() { if (!el) return; const h = ChessTable.head(); el.say.style.visibility = h ? '' : 'hidden'; if (!h) return; const left = h.x + h.s * 0.12, room = el.wide ? el.cardX - left - 14 : innerWidth - left - 10; el.say.style.maxWidth = Math.round(Math.max(150, Math.min(340, room))) + 'px'; el.say.style.left = Math.round(left) + 'px'; el.say.style.top = Math.round(Math.max(12, h.y - h.s * 0.045)) + 'px'; }
  function page(name, title, back) { const old = view; view = name; goBack = back || (() => {}); el.title.textContent = title; el.back.hidden = !back; el.body.replaceChildren(); el.body.className = 'chess-body ' + name; el.body.scrollTop = 0; el.table.hidden = name === 'book'; el.pots.hidden = !onTable(); if (old === 'book' && name !== 'book') book.close(); if (!onTable()) put(); if (name !== 'plant') sel = -1; still = null; if (name !== 'bunch') picks = null; }
  const onTable = () => view === 'home' || view === 'plant';
  // A picture in characters on a tile. gone: only its shape
  function picture(parent, name, w, look, gone) { const s = A.get(name, w * dpr, look), c = make('canvas', '', parent); c.width = s.width; c.height = s.height; c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); g.drawImage(s, 0, 0); if (gone) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(255, 246, 241, .3)'; g.fillRect(0, 0, c.width, c.height); } return c; }
  const split = key => [key.replace('!', ''), key.endsWith('!') ? 1 : 0], nameOf = key => { const [id, r] = split(key), p = P.plant(id); return r ? p.rare.name : p.name; };

  /* ---------- The seeds ---------- */

  function home(keep) {
    const top = keep ? el.body.scrollTop : 0; page('home', 'Tu jardín'); const row = make('div', 'grow-ways', el.body), have = Object.values(P.has).reduce((a, b) => a + b, 0); button('pill', row, 'Cuaderno', () => notebook()); button('pill', row, have ? 'Canasta (' + have + ')' : 'Canasta', basket);
    make('h3', '', el.body, 'Semillas'); const grid = make('div', 'paint-shelf three grow-seeds', el.body), shut = D.plants.filter(p => !P.open(p)).sort((a, b) => a.at - b.at); el.seeds = {};
    for (const p of D.plants.filter(P.open)) { const b = el.seeds[p.id] = button('chess-tile', grid, '', () => packet(p.id)); picture(b, 'g-crop', 58, { id: p.id }); make('b', '', b, p.name); make('span', '', b, P.clock(p.min)); b.setAttribute('aria-pressed', hand === p.id); }
    for (const p of shut.slice(0, 3)) { const b = make('div', 'chess-tile shut', grid), n = P.need(p); picture(b, 'g-crop', 58, { id: p.id }, true); make('b', '', b, '???'); make('span', '', b, n > 1 ? 'En ' + n + ' cosechas' : 'Con la próxima'); }
    const S = Weather.scene && Weather.scene.S, can = S && S.cabin && !S.tiny && ['he', 'she'].some(w => S.cabin.targets(w).some(m => m.acts.includes('water'))); if (can) { const who = make('div', 'paint-who', el.body); make('span', '', who, 'O que riegue'); for (const k of ['he', 'she']) button('pill', who, k === 'he' ? 'Él' : 'Ella', () => { WOL.Easel.ask(k, 'water'); Stage.close(); }); } el.body.scrollTop = top;
  }
  function packet(id) {
    sound('tap', { power: 0.5 }); if (hand === id) { put(); return; } const i = sel >= 0 && !P.pots[sel] ? sel : -1; if (i >= 0) { hand = id; sow(i, id); return; } if (P.pots.slice(0, P.room).every(Boolean)) { say(W.full); return; } hand = id; mark(); say(W.packet, null, 'look');
  }
  function mark() { if (el.seeds) for (const k in el.seeds) el.seeds[k].setAttribute('aria-pressed', hand === k); el.table.style.cursor = ''; }
  function put() { if (hand === 'can') sound('place', { power: 0.4 }); hand = pour = null; if (el) mark(); }

  /* ---------- One plant ---------- */

  function plant(i) {
    const q = P.pots[i]; if (!q) return home(); const p = P.plant(q.k); page('plant', P.count(p.id) ? p.name : 'Algo está creciendo', () => home()); sel = i; const s = P.step(q); picture(make('div', 'grow-look', el.body), 'g-plant', 150, { id: q.k, s, r: q.r && s === 4 ? 1 : 0, m: q.m }); el.left = make('p', 'grow-left', el.body); if (P.count(p.id)) make('p', 'hint', el.body, p.about); const acts = make('div', 'chess-acts', el.body); el.wet = button('pill main', acts, 'Regarla', () => { hand = 'can'; pour = { i, t: 0, auto: true }; mouse = { x: SPOT[i][0], y: SPOT[i][1] }; }); button('pill', acts, 'Volver a las semillas', () => home()); button('pill', acts, 'Sacarla', () => say(W.out, [['Sí, sacarla', () => { P.clear(i); sound('leaves'); home(); say(W.gone); }], ['No, déjala', () => say(''), true]], 'shy')); info();
  }
  function info() { const q = P.pots[sel]; if (view !== 'plant') return; if (!q || P.step(q) === 4) { home(); return; } el.left.textContent = 'Le ' + (P.left(q) < 2 && P.left(q) >= 1 ? 'falta ' : 'faltan ') + P.clock(P.left(q)); el.wet.disabled = !P.dry(q) || hand === 'can'; el.wet.textContent = P.dry(q) ? 'Regarla' : 'Ya tomó agua'; }

  /* ---------- What a touch on a pot does ----------
     at: where on the table, or nothing when it came from the keyboard */

  function touch(i, at) {
    if (sowing || i >= P.room) return; const q = P.pots[i]; if (hand === 'can') { pour = { i, t: 0, auto: true }; if (!at) mouse = { x: SPOT[i][0], y: SPOT[i][1] }; return; }
    if (!q) { if (hand) sow(i, hand); else { if (view !== 'home') home(); sel = i; sound('tap', { power: 0.4 }); say(W.nothing, null, 'look'); } return; }
    if (hand) { say(P.step(q) === 4 ? one(W.ready) : 'Ahí ya hay alguien. Busca una vacía.', null, 'shy'); return; }
    if (P.step(q) < 4) { sound('leaves', { power: 0.4 }); pop[i] = 0.5; plant(i); return; } harvest(i, at);
  }
  function sow(i, id) { hand = id; if (P.pots[i]) return; sowing = { i, id, t: 0, x: mouse.x, y: mouse.y }; sound('leaves', { power: 0.4 }); }
  function sown() { const { i, id } = sowing, none = !P.all && !P.pots.some(Boolean); sowing = null; if (!P.sow(i, id)) { put(); return; } was[i] = 0; pop[i] = 1; sound('plop', { power: 0.7 }); sel = -1; if (P.pots.slice(0, P.room).every(Boolean)) hand = null; mark(); if (none) say(W.firstSown, null, 'cheer'); else if (Math.random() < 0.5) say(one(W.sown)); }

  // Flowers are cut and fruits picked, each one by itself. What sits in the earth has to be pulled: three times, or up with it in one go
  function harvest(i, at, whole) {
    const q = P.pots[i], l = X.spots(q.k), [x0, y0] = SPOT[i], k = WIDE / 200; let best = -1, near = 1e9; l.forEach(([x, y], n) => { if (q.m >> n & 1) return; const d = at ? Math.hypot(x0 + (x - 100) * k - at.x, y0 + (y - 250) * k - at.y) : n; if (d < near) { near = d; best = n; } }); if (best < 0) return;
    if (X.pull(q.k) && !whole) { if (!tug || tug.i !== i || tug.n !== best) tug = { i, n: best, c: 0, t: 0 }; tug.t = 0.0001; tug.c++; sound('leaves', { power: 0.7 }); dirt(i, best, 4); if (tug.c < 3) { say(tug.c === 1 ? W.pull : one(W.tug), null, 'cheer'); return; } } tug = null;
    const key = q.k + (q.r ? '!' : ''), rare = q.r, [px, py] = l[best], r = P.take(i, best); if (!r) return; const x = x0 + (px - 100) * k, y = y0 + (py - 250) * k; flies.push({ key, x, y, t: 0 }); sound(X.pull(q.k) ? 'plop' : 'pop', { power: 0.7 }); if (X.pull(q.k)) dirt(i, best, 9); else for (let n = 0; n < 5; n++) puff(x, y, "'·", '#9ccb72'); if (rare || r.first) for (let n = 0; n < 12; n++) puff(x, y, '✦*·', rare ? '#ffe08a' : '#ffc4d4');
    if (r.all) { was[i] = undefined; pop[i] = 0; if (rare && r.rare) { say(W.rare.replace('{n}', P.plant(q.k).rare.name), null, 'cheer'); later(3.4, () => say(P.plant(q.k).rare.about, null, 'laugh')); } else say(r.open.length ? (r.open.length > 1 ? W.news2 : W.news).replace('{n}', r.open.map(p => p.name).join(' y ')) + (r.pots ? ' ' + W.pots : '') : one(W.got), null, 'cheer'); if (rare && r.open.length) later(8, () => say(W.news2.replace('{n}', r.open.map(p => p.name).join(' y ')))); sound('twinkle'); home(true); } else if (r.first) say(W.more, null, 'cheer');
  }
  const dirt = (i, n, c) => { const [x, y] = X.spots(P.pots[i] ? P.pots[i].k : 'rabano')[n] || [100, 240]; for (let j = 0; j < c; j++) puff(SPOT[i][0] + (x - 100) * 0.92, SPOT[i][1] + (y - 250) * 0.92, '·•.', '#a8764c'); };
  function puff(x, y, g, c, o) { const l = Array.from(g); puffs.push(Object.assign({ x: x + (Math.random() - 0.5) * 34, y: y + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * 110, vy: -50 - Math.random() * 80, w: 220, g: l[Math.random() * l.length | 0], c, t: 0, life: 0.6 + Math.random() * 0.6, s: 18 }, o)); if (puffs.length > 140) puffs.splice(0, puffs.length - 140); }

  /* ---------- The basket, and flowers for the house ---------- */

  function basket() {
    page('basket', 'Tu canasta', () => home()); const keys = Object.keys(P.has); if (keys.length) { button('chess-big main', el.body, '', bunch).append(make('b', '', null, 'Hacer un arreglo'), make('span', '', null, 'Un florero o una canastica para la casa')); make('p', 'hint grow-hint', el.body, 'O toca algo y me lo das a mí.'); const grid = make('div', 'paint-shelf three', el.body); for (const k of keys) { const [id, r] = split(k), b = button('chess-tile', grid, '', () => { if (!P.give(k)) return; const p = P.plant(id); sound(p.sec === 'huerta' ? 'munch' : 'twinkle'); say(p.sec === 'huerta' ? W.eat[id] : one(W.flower), null, p.sec === 'huerta' ? 'laugh' : 'shy'); const at = Object.keys(P.has).indexOf(k); basketAgain(at < 0 ? 0 : keys.indexOf(k)); }); picture(b, 'g-crop', 58, { id, r }); make('b', '', b, nameOf(k)); make('span', '', b, '×' + P.has[k]); } }
    if (P.vases.length) { make('h3', '', el.body, 'En floreros'); const grid = make('div', 'paint-shelf', el.body); for (const q of P.vases.slice().reverse()) { const b = button('chess-tile', grid, '', () => vase(q)); picture(b, 'g-vase', 78, { v: q.v, f: q.f }); make('b', '', b, P.title(q)); } } if (!basket.again) say(keys.length ? W.basket : W.empty);
  }
  function basketAgain(i) { const top = el.body.scrollTop; basket.again = true; basket(); basket.again = false; el.body.scrollTop = top; const b = el.body.querySelectorAll('.paint-shelf.three .chess-tile')[i] || el.body.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  function bunch() {
    page('bunch', 'Un arreglo', basket); picks = { v: 'barro', f: [] }; const chips = make('div', 'grow-vases', el.body); for (const v of X.VASES) { const b = button('chip', chips, W.vases[v], () => { picks.v = v; sound('place', { power: 0.4 }); show(); }); b.dataset.v = v; } const grid = make('div', 'paint-shelf three', el.body), keys = Object.keys(P.has).sort((a, b) => (P.plant(split(a)[0]).sec === 'flores' ? 0 : 1) - (P.plant(split(b)[0]).sec === 'flores' ? 0 : 1)), tiles = keys.map(k => { const [id, r] = split(k), b = button('chess-tile', grid, '', () => { if (picks.f.length >= 5 || left(k) < 1) return; picks.f.push(k); if (P.plant(id).sec === 'huerta') picks.v = 'canasta'; sound('leaves', { power: 0.5 }); show(); }); picture(b, 'g-crop', 58, { id, r }); make('b', '', b, nameOf(k)); make('span', '', b); return b; }), left = k => P.has[k] - picks.f.filter(x => x === k).length;
    const acts = make('div', 'chess-acts', el.body), done = button('pill main', acts, 'Listo', () => { const q = P.bunch(picks.v, picks.f); if (!q) { say(W.most, null, 'shy'); return; } sound('twinkle'); vase(q); say(one(W.made), null, 'cheer'); }), less = button('pill', acts, 'Quitar la última', () => { picks.f.pop(); sound('leaves', { power: 0.4 }); show(); });
    const show = () => { for (const b of chips.children) b.setAttribute('aria-pressed', b.dataset.v === picks.v); tiles.forEach((b, i) => { b.lastChild.textContent = '×' + left(keys[i]); b.disabled = left(keys[i]) < 1 || picks.f.length > 4; }); done.disabled = less.disabled = !picks.f.length; }; show(); tiles[0].focus({ preventScroll: true }); say(W.make);
  }
  function vase(q) {
    page('vase', P.title(q), basket); still = q; const acts = make('div', 'chess-acts', el.body); if (GameState.isPlaced(q.id)) make('p', 'chess-sure', acts, 'Ya está en tu casa.'); else button('pill main', acts, 'Ponerlo en la casa', () => { Stage.close(); setTimeout(() => { if (!Cabin.mine) return; Cabin.decorate(true, q.id); setTimeout(() => Cabin.bring && Cabin.bring(q.id), 260); }, 520); }).focus({ preventScroll: true }); button('pill', acts, 'Deshacerlo', () => { P.unbunch(q.id); sound('leaves'); basket(); say(W.undo); });
  }
  function notebook(id) { page('book', 'Cuaderno del jardín', () => home()); book.open(el.body, id); say(one(W.book)); }

  /* ---------- Her hand ---------- */

  const at = e => { const b = el.table.getBoundingClientRect(); return { x: (e.clientX - place.x) / place.k, y: (e.clientY - b.top - 60 - (place.y - place.edge)) / place.k }; }, over = (q, [x, y, w], h) => Math.abs(q.x - x) < w * 0.52 && Math.abs(q.y - y) < w * h * 0.55;
  function potAt(q, loose) { for (let i = 7; i >= 0; i--) { if (i >= P.room) continue; const [x, y] = SPOT[i], p = P.pots[i], up = Math.max(loose ? 60 : 22, p ? HIGH[P.step(p)] : 0); if (q.y > y - up && q.y < y + 92 && Math.abs(q.x - x) < (q.y > y - 14 ? 66 : p && P.step(p) > 1 ? 82 : 50)) return i; } return -1; }
  const canAt = q => over(q, CAN, 0.8), basketAt = q => over(q, BASKET, 0.78);
  function hands() {
    const c = el.table; c.addEventListener('pointerdown', e => {
      if (e.button || !onTable() || sowing) return; e.preventDefault(); const q = mouse = at(e), i = potAt(q, hand === 'can'); quiet = Math.max(quiet, 14); if (hand === 'can') { if (i >= 0) { try { c.setPointerCapture(e.pointerId); } catch (x) { void x; } pour = { i, t: 0, held: true }; } else put(); return; } if (i < 0) { if (hand && !canAt(q)) put(); else if (canAt(q)) { hand = 'can'; mark(); sound('cup', { power: 0.6 }); say(P.pots.some(p => p && P.dry(p)) ? W.can : P.pots.some(Boolean) ? W.wet : W.none, null, 'look'); } else if (basketAt(q)) { sound('tap', { power: 0.5 }); basket(); } return; }
      const p = P.pots[i]; if (p && !hand && P.step(p) === 4 && X.pull(p.k)) { drag = { i, q, id: e.pointerId, up: 0 }; try { c.setPointerCapture(e.pointerId); } catch (x) { void x; } return; } touch(i, q);
    });
    c.addEventListener('pointermove', e => { const q = mouse = at(e); if (!onTable()) return; if (drag) { drag.up = Math.max(0, drag.q.y - q.y); if (drag.up > 48) { const d = drag; drag = null; harvest(d.i, d.q, true); } return; } if (pour && pour.held) { const i = potAt(q, true); if (i !== pour.i) pour = { i, t: 0, held: true }; } c.style.cursor = hand ? 'none' : potAt(q) >= 0 || canAt(q) || basketAt(q) ? 'pointer' : ''; });
    const up = () => { if (drag) { const d = drag; drag = null; touch(d.i, d.q); } if (pour && pour.held) { pour.held = false; pour.auto = true; } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', () => { drag = null; if (pour) pour.held = false; });
  }
  function key(e) {
    if (view === 'book' && book.key(e)) return true; if (e.key === 'Escape') { if (hand) { put(); return true; } if (!el.back.hidden) { goBack(); return true; } return false; } const i = el.tags.indexOf(document.activeElement); if (i >= 0) { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key]; if (d) { const b = el.tags[i + d]; if (b && !b.hidden) b.focus({ preventScroll: true }); return true; } } return false;
  }

  /* ---------- Every frame ---------- */

  function pic(name, x, y, w, o, how) { const c = el.g, k = place.k * dpr, s = A.get(name, w * k, o); if (!s) return; how = how || {}; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (how.alpha !== undefined) c.globalAlpha = how.alpha; c.translate(Math.round(el.ox + x * k), Math.round(el.oy + y * k)); if (how.turn) c.rotate(how.turn); if (how.high) c.scale(1, how.high); c.drawImage(s, -Math.round(s.width * (how.ax === undefined ? 0.5 : how.ax)), -Math.round(s.height * (how.ay === undefined ? 0.5 : how.ay))); c.restore(); }
  function letters(g, x, y, s, col, a) { const c = el.g; c.globalAlpha = clamp(a, 0, 1); c.font = '700 ' + s + 'px ' + font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(g, x, y); c.globalAlpha = 1; }
  function paint() {
    const c = el.g = el.table.getContext('2d'), k = place.k * dpr; font = font || getComputedStyle(document.body).fontFamily; el.ox = place.x * dpr; el.oy = (60 + place.y - place.edge) * dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.table.width, el.table.height); c.setTransform(k, 0, 0, k, el.ox, el.oy); if (view === 'book') return;
    const has = Object.keys(P.has); if (view === 'bunch' || view === 'vase') { const q = still || picks; pic('g-vase', 500, 520, 330, { v: q.v, f: q.f }, { ay: 0.95 }); return; }
    pic('g-basket', BASKET[0], BASKET[1], BASKET[2], { l: has.slice(-4) }); if (hand !== 'can') pic('g-can', CAN[0], CAN[1], CAN[2]);
    for (let i = 0; i < P.room; i++) {
      const [x, y] = SPOT[i], q = P.pots[i], s = q ? P.step(q) : -1; pic('g-pot', x, y, POTW, { c: X.POTS[(i * 3 + (i > 3 ? 1 : 0)) % 4], wet: q && s < 4 && !P.dry(q) ? 1 : 0 }, { ay: 22 / 120 }); if (sel === i && !q) for (let n = 0; n < 9; n++) letters('·', x + Math.cos(n / 9 * PI * 2 + t) * 74, y + sin(n / 9 * PI * 2 + t) * 22, 26, '#ffe29a', 0.9); if (!q) continue;
      const wind = s > 1 && !calm.matches ? Math.round(sin(t * 0.9 + i * 1.7) * 1.2) : 0, b = pop[i] || 0, pull = tug && tug.i === i && tug.t ? sin(tug.t * 26) * (1 - tug.t / 0.5) * 0.09 : 0, up = drag && drag.i === i ? Math.min(1, drag.up / 48) : 0; pic('g-plant', x, y, WIDE, { id: q.k, s, r: q.r && s > 2 ? 1 : 0, m: q.m, w: wind }, { ay: 250 / 260, turn: pull, high: 1 + sin(b * PI) * 0.14 + up * 0.1 });
      if (s === 4 && !hand && !flies.length) { const l = X.spots(q.k), a = 0.5 + 0.5 * sin(t * 2.4 + i); l.forEach(([u, v], n) => { if (!(q.m >> n & 1)) letters('✦', x + (u - 100) * 0.92 + 13, y + (v - 250) * 0.92 - 16, 15 + a * 6, '#fff2b8', 0.35 + 0.5 * a); }); }
    }
    for (const f of flies) { const e = soft(Math.min(1, f.t / 0.75)), [id, r] = split(f.key); pic('g-crop', f.x + (BASKET[0] - f.x) * e, f.y + (BASKET[1] - 30 - f.y) * e - sin(e * PI) * 90, 84, { id, r }, { turn: e * 0.8 }); }
    if (sowing) { const [x, y] = SPOT[sowing.i], e = soft(Math.min(1, sowing.t / 0.3)); pic('g-seeds', sowing.x + (x + 40 - sowing.x) * e, sowing.y + (y - 84 - sowing.y) * e, 82, { id: sowing.id, up: 1 }, { turn: -1.9 * e }); }
    else if (hand === 'can') { const p = pour && pour.i >= 0 && SPOT[pour.i], e = pour ? soft(Math.min(1, pour.t / 0.2)) : 0, x = p ? p[0] + 86 : mouse.x + 40, y = p ? p[1] - 105 : mouse.y - 30; pic('g-can', mouse.x + 40 + (x - mouse.x - 40) * e, mouse.y - 30 + (y - mouse.y + 30) * e, CAN[2], { up: 1 }, { turn: -0.5 * e }); }
    else if (hand) pic('g-seeds', mouse.x + 24, mouse.y + 14, 82, { id: hand, up: 1 }, { turn: 0.12 });
    for (const p of puffs) letters(p.g, p.x, p.y, p.s, p.c, (1 - p.t / p.life) * 1.6);
  }
  function tags() { const n = P.room; el.tags.forEach((b, i) => { b.hidden = i >= n; if (b.hidden) return; const q = P.pots[i], s = q ? P.step(q) : -1, text = q ? P.clock(P.left(q)) : 'Vacía', name = q ? (P.count(q.k) ? P.plant(q.k).name : 'Algo creciendo') + ', ' + (s === 4 ? 'lista' : 'faltan ' + text) : 'Maceta vacía'; if (b.lastChild.textContent !== text) b.lastChild.textContent = text; if (b.getAttribute('aria-label') !== name) b.setAttribute('aria-label', name); b.className = 'grow-pot' + (s === 4 ? ' ready' : '') + (q ? '' : ' empty') + (q && P.dry(q) ? ' dry' : '') + (sel === i ? ' on' : ''); }); }
  function update(dt) {
    t += dt; for (const j of jobs.slice()) if ((j.t -= dt) <= 0) { jobs.splice(jobs.indexOf(j), 1); j.fn(); } bubble(); if (view === 'book') { book.tick(dt); return; }
    P.pots.forEach((q, i) => { const s = q ? P.step(q) : -1; if (q && was[i] !== undefined && s > was[i]) { pop[i] = 1; sound(s === 4 ? 'twinkle' : 'leaves', { power: 0.5 }); for (let n = 0; n < 7; n++) puff(SPOT[i][0], SPOT[i][1] - HIGH[s] * 0.7, s === 4 ? '✦*·' : "·'", s === 4 ? '#ffe08a' : '#9ccb72'); if (s === 4 && !el.say.classList.contains('on')) say(one(W.ready), null, 'cheer'); } was[i] = q ? s : undefined; if (pop[i]) pop[i] = Math.max(0, pop[i] - dt * 2.4); });
    if (sowing) { const q = sowing, [x, y] = SPOT[q.i]; q.t += dt; if (q.t > 0.32 && q.t < 0.8 && Math.random() < dt * 30) puff(x - 6, y - 58, '•·', '#e8c890', { vx: (Math.random() - 0.5) * 30, vy: 60, w: 260, life: 0.32, x: x + (Math.random() - 0.5) * 24, y: y - 62 }); if (q.t > 0.95) sown(); }
    if (pour && pour.i >= 0) { const q = pour, [x, y] = SPOT[q.i]; q.t += dt; if (q.t > 0.18) for (let n = 0; n < 2; n++) if (Math.random() < dt * 34) puff(x, y, "'", '#b4e4ff', { x: x + (Math.random() - 0.5) * 52 - 4, y: y - 96, vx: 0, vy: 130, w: 420, life: 0.34, s: 22 }); if (q.t > 0.2 && !q.on) { q.on = 1; sound('water', { power: 0.6 }); } if (q.t > 0.55 && !q.done) { q.done = 1; const p = P.pots[q.i]; if (P.water(q.i)) { pop[q.i] = 1; if (Math.random() < 0.5) say(one(W.watered), null, 'cheer'); } else say(!p ? W.none : P.step(p) === 4 ? W.ripe : W.wet, null, 'look'); info(); } if (q.t > 0.95 && q.auto) { pour = null; if (view === 'plant') { put(); info(); } } }
    if (tug && tug.t && (tug.t += dt) > 0.5) tug.t = 0; for (const f of flies.slice()) if ((f.t += dt) > 0.75) { flies.splice(flies.indexOf(f), 1); sound('place', { power: 0.35 }); } for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.w * dt; } puffs = puffs.filter(p => p.t < p.life);
    if ((tick -= dt) <= 0) { tick = 0.25; tags(); info(); } if ((quiet -= dt) <= 0 && !el.say.classList.contains('on')) say(P.ready ? one(W.ready) : one(W.idle), null, Math.random() < 0.5 ? 'laugh' : 'talk'); paint();
  }

  N.open = function () {
    if (Stage.on) return false; return Stage.open('jardin', { build, open() { ChessTable.reset(); ChessTable.decor = null; ChessTable.bare = true; ChessTable.seat('him', first); first = false; hand = pour = sowing = tug = drag = null; flies = []; puffs = []; was = []; pop = []; tick = 0; size(innerWidth, innerHeight); home(); tags(); say(P.ready ? one(W.ready) : P.all || P.pots.some(Boolean) ? one(W.open) : W.first); const b = el.body.querySelector('.grow-seeds button'); if (b) b.focus({ preventScroll: true }); }, close() { if (view === 'book') book.close(); view = ''; hand = pour = sowing = drag = null; ChessTable.bare = false; say(''); jobs = []; }, draw(fb, S, dt) { ChessTable.draw(fb, S, dt); if (view === 'book') book.draw(fb, S); }, update, size, key });
  };
  N.seated = () => !(Panels.current || Stage.on || !Cabin.mine || Cabin.decorating || Weather.cover) && N.open(); N.close = () => Stage.close(); Object.defineProperty(N, 'fresh', { get: () => P.ready > 0 || !P.all && !P.pots.some(Boolean) }); Object.defineProperty(N, 'now', { get: () => ({ view, el, hand, place, sel, SPOT, book, picks, notebook, pour, flies }) });
  GameState.on('games', q => { if (q.all && Stage.name === 'jardin') Stage.close(); });
  return N;
})();
