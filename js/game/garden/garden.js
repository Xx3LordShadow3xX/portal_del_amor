/* ========================================
   GARDEN
   Her potting table: eight pots, bags of seeds, a can and a basket. It opens from the tables where one sows.
   To sow, to look after a plant and to harvest it she goes close to the pot, and does it step by step.

     Garden.open()     Garden.close()     Garden.seated()  somebody stands there with the can: may it open?
     Garden.fresh      she has not sown anything yet, or something is ready and waits
     Garden.now        for tests

   What grows and what she has: patch.js. What her hands do from close by: work.js. How it looks: plants.js, tools.js. Names, hours and his words: js/data/garden.js.
   The notebook: notebook.js. He, the table and its light: js/game/chess/table.js. Cards: css/chess.css, the rest css/garden.css.

   Nothing follows her hand before she has taken it: the can and the seeds lie still until then. Everything
   works with clicks alone, and with the keyboard on the pots.
   ======================================== */

const Garden = (function () {
  const N = {}, D = GARDEN, W = D.words, P = WOL.Garden, A = KitchenArt, X = GardenPlants, H = GardenWork, one = l => l[Math.random() * l.length | 0], calm = matchMedia('(prefers-reduced-motion: reduce)'), { sin, PI } = Math, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), soft = k => k * k * (3 - 2 * k);
  // On a table of 1000 x 600: the pots, back row first (x, the earth), the can and the basket
  const SPOT = [[235, 215], [430, 215], [625, 215], [820, 215], [332, 470], [527, 470], [722, 470], [905, 470]], CAN = [92, 118, 160], BASKET = [94, 318, 168], WIDE = 185, POTW = 128, HIGH = [16, 46, 120, 190, 228];
  let el = null, view = '', place = null, dpr = 1, t = 0, first = true, jobs = [], puffs = [], flies = [], goBack = () => {}, held = false, book = null, sel = -1, hand = null, mouse = { x: 0, y: 0 }, pour = null, G = null, look = null, was = [], pop = [], quiet = 0, still = null, picks = null, font = '', tick = 0, tour = null;

  const sound = (n, o) => { const S = Weather.scene && Weather.scene.S; if (S) S.sound(n, Object.assign({ x: 0.4 }, o)); }, later = (s, fn) => jobs.push({ t: s, fn });
  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; }, button = (cls, parent, text, fn) => { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; }, svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';

  const LEAF = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.800 3.200c.6 7.200-1.400 12.400-5.600 14.600-2.700 1.400-5.700 1-8-.5l-2.700 3.300a1.100 1.100 0 0 1-1.700-1.400l2.800-3.400C3.800 13.300 3.900 10 6 7.500c2.900-3.400 8-4.600 14.800-4.300Zm-4.600 4.200c-3.500 1.500-6.200 3.900-8.100 7 3.500-1.900 6.200-4.200 8.100-7Z"/></svg>', some = n => n + (n === 1 ? ' hojita' : ' hojitas');
  const leaves = plus => { el.leaves.querySelector('b').textContent = P.leaves; if (plus) { const n = make('span', 'chess-plus', el.leaves, '+' + plus); n.addEventListener('animationend', () => n.remove()); } };
  function build(root) {
    el = { root }; el.table = make('canvas', 'cook-table grow-table', root); el.table.setAttribute('aria-hidden', 'true'); el.pots = make('div', 'grow-pots', root); el.tags = SPOT.map((_, i) => { const b = button('grow-pot', el.pots, '', () => touch(i)); b.addEventListener('focus', () => { b.scrollIntoView = () => {}; }); b.innerHTML = svg('M12 3.500c3.200 4 5.200 6.700 5.200 9.600a5.200 5.200 0 0 1-10.400 0c0-2.900 2-5.600 5.200-9.600Z'); make('span', '', b); make('i', '', b).innerHTML = LEAF; return b; });
    el.say = make('div', 'chess-say', root); el.words = make('p', '', el.say); el.words.setAttribute('role', 'status'); el.asks = make('div', 'chess-asks', el.say); el.card = make('aside', 'chess-card', root); const top = make('header', 'chess-top', el.card); el.back = button('round chess-back', top, '', () => goBack()); el.back.setAttribute('aria-label', 'Volver'); el.back.title = 'Volver'; el.back.innerHTML = svg('M14.500 5.500 8 12l6.500 6.500'); el.title = make('h2', '', top); el.leaves = make('span', 'chess-crowns grow-leaves', top); el.leaves.title = 'Hojitas'; el.leaves.innerHTML = LEAF + '<b></b>'; const x = button('round', top, '', () => Stage.close()); x.setAttribute('aria-label', 'Cerrar el jardín'); x.title = 'Cerrar'; x.innerHTML = svg('m6.500 6.500 11 11M17.500 6.500l-11 11');
    el.body = make('div', 'chess-body', el.card); Shell.pane({ el: el.card, name: 'jardin', radius: 26, alpha: () => Shell.value('stage') }, [-0.07, -0.09, -0.04], 0.2); hands();
    book = makeFieldBook(root, { place: () => { const s = place, y = s.edge + 8, tall = s.foot - y - 10, left = s.room > 760 ? 140 : 12, w = Math.min(s.room - left - 12, tall * 1.75), h = w / 1.75; return { x: Math.max(left, s.room / 2 - w / 2), y: y + Math.max(0, (tall - h) * 0.4), w, h }; }, sound, say: s => say(s) });
    tour = WOL.makeTour({ name: 'garden', root, card: el.card, K: T, say, surface: n => n === el.table, table: () => el.table, help: '.chess-acts .pill[title="Hago esta parte contigo"]', bag: P.bag, keep: P.keep, done: last });
  }
  function size(w, h) {
    dpr = Math.min(2, Weather.renderer.dpr || 1); const wide = el.wide = w >= 900, card = wide ? Math.max(292, Math.min(350, w * 0.235)) : w - 24, gap = Math.max(18, w * 0.022); el.root.classList.toggle('narrow', !wide); el.card.style.width = card + 'px'; el.cardX = w - card - gap; el.card.style.right = wide ? gap + 'px' : '12px';
    const room = wide ? el.cardX - 14 : w, foot = wide ? h : h * 0.62, edge = Math.round(foot * 0.265), k = Math.min(room / 1000, (foot - edge) / 600); place = { room, foot, edge, k, x: room / 2 - 500 * k, y: edge + Math.max(0, (foot - edge - 600 * k) * 0.4) }; ChessTable.set({ x: room / 2, edge, size: foot * 0.62, half: room * 0.36, foot });
    A.cell = Math.max(4, Math.round(innerWidth * dpr / Weather.renderer.cols || 5 * dpr)); A.forget(); const c = el.table; c.width = Math.round(room * dpr); c.height = Math.round((foot - edge + 60) * dpr); Object.assign(c.style, { left: 0, top: edge - 60 + 'px', width: room + 'px', height: foot - edge + 60 + 'px' });
    el.tags.forEach((b, i) => { const [x, y] = SPOT[i]; b.style.left = place.x + x * k + 'px'; b.style.top = place.y + (y + 77) * k + 'px'; }); if (view === 'book') book.size(); bubble();
  }
  function say(text, buttons, mood) {
    if (tour && tour.on && !tour.mine) return; el.words.textContent = text; el.say.classList.toggle('on', !!text); el.asks.replaceChildren(); el.asks.hidden = !buttons; if (buttons) for (const [name, fn, main] of buttons) button('chess-ask' + (main ? ' main' : ''), el.asks, name, fn); el.say.classList.remove('fresh'); void el.say.offsetWidth; el.say.classList.add('fresh'); if (text && mood !== null) ChessTable.mood(mood || 'talk', Math.min(4, 1.4 + text.length / 30)); jobs = jobs.filter(j => !j.hush); if (text && !buttons) jobs.push({ t: 6 + text.length / 20, hush: 1, fn: () => say('') }); quiet = 34 + Math.random() * 30; bubble();
  }
  function bubble() { if (!el) return; const h = ChessTable.head(); el.say.style.visibility = h ? '' : 'hidden'; if (!h) return; const left = h.x + h.s * 0.12, room = el.wide ? el.cardX - left - 14 : innerWidth - left - 10; el.say.style.maxWidth = Math.round(Math.max(150, Math.min(340, room))) + 'px'; el.say.style.left = Math.round(left) + 'px'; el.say.style.top = Math.round(Math.max(12, h.y - h.s * 0.045)) + 'px'; }
  function page(name, title, back) { const old = view; view = name; goBack = back || (() => {}); el.title.textContent = title; el.back.hidden = !back; el.body.replaceChildren(); el.body.className = 'chess-body ' + name; el.body.scrollTop = 0; el.table.hidden = name === 'book'; el.pots.hidden = !onTable(); if (old === 'book' && name !== 'book') book.close(); if (!onTable()) put(); if (name !== 'plant') sel = -1; still = null; if (name !== 'bunch') picks = null; if (name !== 'shed') look = null; if (name !== 'work') G = null; el.table.tabIndex = name === 'work' ? 0 : -1; el.table.style.cursor = ''; leaves(); }
  const onTable = () => view === 'home' || view === 'plant' || view === 'shed' || view === 'front';
  // A picture in characters on a tile. gone: only its shape
  function picture(parent, name, w, look, gone) { const s = A.get(name, w * dpr, look), c = make('canvas', '', parent); c.width = s.width; c.height = s.height; c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); g.drawImage(s, 0, 0); if (gone) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(255, 246, 241, .3)'; g.fillRect(0, 0, c.width, c.height); } return c; }
  const split = key => [key.replace('!', ''), key.endsWith('!') ? 1 : 0], nameOf = key => { const [id, r] = split(key), p = P.plant(id); return r ? p.rare.name : p.name; };

  /* ---------- The seeds ---------- */

  function home(keep) {
    const top = keep ? el.body.scrollTop : 0; page('home', 'Tu jardín'); const row = make('div', 'grow-ways', el.body), have = Object.values(P.has).reduce((a, b) => a + b, 0); button('pill', row, 'Cuaderno', () => notebook()); button('pill', row, have ? 'Canasta ' + have : 'Canasta', basket); button('pill', row, 'Materiales', () => shed()); wish();
    make('h3', '', el.body, 'Semillas'); const grid = make('div', 'paint-shelf three grow-seeds', el.body), shut = D.plants.filter(p => !P.open(p)).sort((a, b) => a.at - b.at); el.seeds = {};
    for (const p of D.plants.filter(P.open)) { const b = el.seeds[p.id] = button('chess-tile', grid, '', () => packet(p.id)); picture(b, 'g-crop', 58, { id: p.id }); make('b', '', b, p.name); make('span', '', b, P.clock(p.min)); b.setAttribute('aria-pressed', hand === p.id); }
    for (const p of shut.slice(0, 3)) { const b = make('div', 'chess-tile shut', grid), n = P.need(p); picture(b, 'g-crop', 58, { id: p.id }, true); make('b', '', b, '???'); make('span', '', b, n > 1 ? 'En ' + n + ' cosechas' : 'Con la próxima'); }
    const S = Weather.scene && Weather.scene.S, can = S && S.cabin && !S.tiny && ['he', 'she'].some(w => S.cabin.targets(w).some(m => m.acts.includes('water'))); if (can) { const who = make('div', 'paint-who', el.body); make('span', '', who, 'O que riegue'); for (const k of ['he', 'she']) button('pill', who, k === 'he' ? 'Él' : 'Ella', () => { WOL.Easel.ask(k, 'water'); Stage.close(); }); } tour.link(el.body, () => { if (P.pots.slice(0, P.room).every(Boolean)) say(W.fullTour, null, 'shy'); else tour.start(0, true); }); el.body.scrollTop = top;
  }
  // What somebody would like. She gives it when she has it
  function wish() {
    const a = P.ask; if (!a || !P.all) return; const box = make('section', 'grow-ask', el.body), ready = P.ready4(a); make('b', '', box, a.who === 'Yo' ? 'Un encargo mío' : 'Un encargo de ' + a.who); make('p', '', box, a.text); const row = make('div', 'grow-want', box);
    for (const id in a.want) { const w = make('span', P.held(id) >= a.want[id] ? 'has' : '', row); picture(w, 'g-crop', 38, { id }); make('i', '', w, Math.min(P.held(id), a.want[id]) + ' de ' + a.want[id]); } if (ready) button('pill main', row, 'Entregar', () => { const n = P.answer(); if (!n) return; sound('win'); home(true); leaves(n); say(a.thanks, null, 'laugh'); }); else { const w = make('span', 'pays', row); w.innerHTML = '+' + ECONOMY.garden.leaves.ask + ' ' + LEAF + ' +' + ECONOMY.garden.ask + ' ♥\uFE0E'; }
  }
  // What hojitas buy: pots, things for the earth, cans, and company for the table
  const PARTS = [['looks', 'Macetas'], ['foods', 'Tierra'], ['cans', 'Regaderas'], ['things', 'Adornos']]; let part = 'looks';
  function shed(keep, which) {
    const old = el.body.querySelector('.shop-list'), top = keep ? (old || el.body).scrollTop : 0; if (which) part = which; page('shed', 'Materiales', () => home()); const bar = make('div', 'tabs chess-tabs', el.body); bar.setAttribute('role', 'tablist'); for (const [k, n] of PARTS) { const b = button('chip', bar, n, () => { sound('tap', { power: 0.4 }); look = null; shed(false, k); el.body.querySelector('[aria-selected="true"]').focus({ preventScroll: true }); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', part === k); }
    const C = WOL.counter(el.body, { coin: LEAF, have: () => P.leaves, lack: 'Se juntan cosechando y con los encargos.', poor() { say(W.poor, null, 'shy'); } }), L = C.list;
    // Not hers yet: a touch shows it, the button takes it
    const take = (x, then, fem) => { const b = el.body.querySelector('[data-id="' + x.id + '"]'); if (P.owns(x.id)) { C.show(null); then(); return; } sound('tap', { power: 0.5 }); look = null; shed.mark(); C.show(b, { name: x.name, price: x.leaves, fem, take() { if (P.buy(x.id) === 'poor') return; sound('twinkle'); say(one(W.bought), null, 'cheer'); then(); } }); }, back = id => { shed(true); const b = el.body.querySelector('[data-id="' + id + '"]'); if (b) b.focus({ preventScroll: true }); };
    shed.mark = () => {};
    if (part === 'looks') {
      const grid = make('div', 'paint-shelf three grow-looks', L), price = (b, x) => { const i = make('span', '', b); if (P.owns(x.id)) i.textContent = look === x.id ? 'En la mano' : 'Tuya'; else i.innerHTML = x.leaves + ' ' + LEAF; };
      for (const l of D.looks) { const b = button('chess-tile', grid, '', () => { if (look === l.id) { look = null; shed.mark(); return; } take(l, () => { shed(true); look = l.id; mark(); shed.mark(); say(W.pot, null, 'look'); const n = el.body.querySelector('[data-id="' + l.id + '"]'); if (n) n.focus({ preventScroll: true }); }, true); }); b.dataset.id = l.id; picture(b, 'g-pot', 62, { c: l.id }); make('b', '', b, l.name); price(b, l); }
      shed.mark = () => { for (const b of grid.children) { b.setAttribute('aria-pressed', b.dataset.id === look); if (P.owns(b.dataset.id)) b.lastChild.textContent = b.dataset.id === look ? 'En la mano' : 'Tuya'; } }; shed.mark();
    } else {
      const list = make('div', 'grow-foods', L), row = (x, art, w, o, state, on, fn) => { const b = fn ? button('fish-rod', list, '', fn) : make('div', 'fish-rod', list); b.dataset.id = x.id; picture(b, art, w, o); const d = make('div', '', b); make('b', '', d, x.name); make('span', '', d, x.about); if (!P.owns(x.id)) make('em', '', d, '').innerHTML = x.leaves + ' ' + LEAF; else if (state) make('em', '', d, state); if (fn) b.setAttribute('aria-pressed', !!on); };
      if (part === 'foods') for (const id in D.foods) { const f = Object.assign({ id }, D.foods[id]); row(f, 'g-jar', 54, { f: id }, '', false, P.owns(id) ? null : () => take(f, () => back(id))); }
      else if (part === 'cans') for (const q of D.cans) { const on = P.can === q.id; row(q, 'g-can', 74, { c: q.id }, on ? 'La de ahora' : '', on, () => { if (on) return; take(q, () => { P.hold(q.id); A.forget(); say(one(W.can), null, 'cheer'); sound('place', { power: 0.5 }); back(q.id); }, true); }); }
      else for (const q of D.things) { const on = P.out(q.id); row(q, 'y-' + q.id, q.id === 'molino' || q.id === 'pajarera' ? 44 : q.id === 'gnomo' ? 52 : 70, q.id === 'molino' ? { shop: 1 } : q.id === 'pajarera' ? { b: 2 } : {}, on ? 'En la mesa' : 'Guardado', on, () => take(q, () => { P.out(q.id, !on); sound('place', { power: 0.6 }); say(on ? W.away : one(W.thing), null, on ? 'talk' : 'cheer'); back(q.id); })); }
    }
    L.scrollTop = top; if (!keep) say(W.shed);
  }
  function packet(id) {
    sound('tap', { power: 0.5 }); if (hand === id) { put(); return; } const i = sel >= 0 && !P.pots[sel] ? sel : -1; if (i >= 0) { sow(i, id); return; } if (P.pots.slice(0, P.room).every(Boolean)) { say(W.full); return; } hand = id; mark(); say(W.packet, null, 'look');
  }
  function mark() { if (el.seeds) for (const k in el.seeds) el.seeds[k].setAttribute('aria-pressed', hand === k); el.table.style.cursor = ''; }
  function put() { if (hand === 'can') sound('place', { power: 0.4 }); hand = pour = null; if (el) mark(); }

  /* ---------- One plant ---------- */

  function plant(i) {
    const q = P.pots[i]; if (!q) return home(); const p = P.plant(q.k), ready = P.step(q) === 4; page('plant', P.count(p.id) ? p.name : ready ? '¡Ya está!' : 'Algo está creciendo', () => home()); sel = i; el.saw = P.step(q); picture(make('div', 'grow-look s' + el.saw, el.body), 'g-plant', 150, { id: q.k, s: el.saw, r: q.r && ready ? 1 : 0, m: q.m }); el.left = make('p', 'grow-left', el.body); const row = make('div', 'grow-care', el.body); row.setAttribute('role', 'img'); const n = 4 - [0, 1, 2, 3].filter(s => !(q.c >> s & 1)).length; row.setAttribute('aria-label', 'Cuidada ' + n + ' de 4 veces'); for (let k = 0; k < 4; k++) make('i', k < n ? 'on' : '', row).innerHTML = LEAF; make('span', '', row, n === 4 ? 'De concurso' : 'Cuidada ' + n + ' de 4');
    const l = P.wants(q); el.wish = make('p', 'hint', el.body, l.length ? W.wants.replace('{t}', name(p, l[0], q).toLowerCase()) : W.nocare); const acts = make('div', 'chess-acts', el.body); if (ready) button('pill main', acts, 'Cosechar', () => harvest(i)); if (l.length) button('pill' + (ready ? '' : ' main'), acts, ready ? 'Cuidarla antes' : 'Cuidarla', () => care(i)); el.wet = ready ? null : button('pill', acts, 'Regarla', () => { hand = 'can'; pour = { i, t: 0, auto: true }; mouse = { x: SPOT[i][0], y: SPOT[i][1] }; }); button('pill', acts, 'Volver a las semillas', () => home()); if (!ready) button('pill', acts, 'Sacarla', () => say(W.out, [['Sí, sacarla', () => { P.clear(i); sound('leaves'); home(); say(W.gone); }], ['No, déjala', () => say(''), true]], 'shy')); info();
  }
  const name = (p, s, q) => { const l = H.caring(p, s, P.step(q), false); return l[0].t; };
  function info() { const q = P.pots[sel]; if (view !== 'plant') return; if (!q) { home(); return; } if (P.step(q) !== el.saw) { plant(sel); return; } if (el.saw === 4) { el.left.textContent = q.m ? 'Ya empezaste a cosecharla' : 'Lista para cosechar'; return; } el.left.textContent = 'Le ' + (P.left(q) < 2 && P.left(q) >= 1 ? 'falta ' : 'faltan ') + P.clock(P.left(q)); el.wet.disabled = !P.dry(q) || hand === 'can'; el.wet.textContent = P.dry(q) ? 'Solo regarla' : 'Ya tomó agua'; }

  /* ---------- Close to the pot ----------
     G: { kind: sow care harvest, i: the pot, p: the plant, list, at, step, .. }. Nothing is lost when she leaves: what
     she had taken is in the basket, and a seed that was not finished goes back into its packet */

  const E = {
    c: null, Z: {}, t: 0, beat: 0, plant: null, foods: [], still: calm.matches, sound: n => sound(n), say: x => tour.on ? tour.aside(x, null, 'look') : say(x, null, 'look'), ask: (x, l, m) => tour.on ? tour.aside(x, l, m || 'look') : say(x, l || null, m || 'look'), basket: () => Object.keys(P.has).slice(-4),
    pic(n, x, y, w, o, how) { const c = el.g, k = place.k * dpr, s = A.get(n, w * k, o || undefined); if (!s) return; how = how || {}; const cut = how.crop > 0 ? 1 - Math.min(0.95, how.crop) : 1, foot = (how.foot || 0) * s.height; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (how.alpha !== undefined) c.globalAlpha = clamp(how.alpha, 0, 1); let X0 = el.ox + x * k, Y0 = el.oy + y * k; if (!how.turn && !how.flip) { X0 = Math.round(X0 - s.width / 2) + s.width / 2; Y0 = Math.round(Y0 - s.height / 2) + s.height / 2; } c.translate(X0, Y0 + foot); if (how.turn) c.rotate(how.turn); if (how.flip) c.scale(-1, 1); if (cut < 1) c.drawImage(s, 0, 0, s.width, Math.max(1, s.height * cut), -s.width / 2, -s.height / 2 - foot, s.width, s.height * cut); else c.drawImage(s, -s.width / 2, -s.height / 2 - foot); c.restore(); },
    letters(g, x, y, s, col, a, plain) { const c = el.g; c.globalAlpha = a === undefined ? 1 : clamp(a, 0, 1); c.font = (plain ? '600 ' : '700 ') + s + 'px ' + font; c.textAlign = 'center'; c.textBaseline = 'middle'; if (plain) { c.fillStyle = 'rgba(38,12,16,.75)'; c.fillText(g, x + 1.2, y + 1.6); } c.fillStyle = col; c.fillText(g, x, y); c.globalAlpha = 1; },
    puff(x, y, o) { if (calm.matches && o.soft) return; const l = Array.from(o.g); for (let i = 0; i < (o.n || 1); i++) puffs.push({ x: x + (Math.random() - 0.5) * (o.wide || 60), y: y + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * (o.soft ? 16 : 90), vy: -(o.up || 40) * (0.6 + Math.random() * 0.8), g: l[Math.random() * l.length | 0], c: o.c || '#fff', t: 0, life: o.soft ? 0.7 + Math.random() * 0.6 : 0.6 + Math.random() * 0.5, s: 17, w: o.soft ? 0 : 220 }); if (puffs.length > 160) puffs.splice(0, puffs.length - 160); },
    take(piece) { const g = G, r = P.take(g.i, piece); if (!r) return 0; E.Z.plant.m |= 1 << piece; if (r.first) g.first = true; g.hearts = (g.hearts || 0) + r.hearts; g.rare = g.rare || r.rare; if (r.first || r.rare) for (let n = 0; n < 12; n++) puff(500, 260, '✦*·', r.rare ? '#ffe08a' : '#ffc4d4'); if (r.all) g.end = r; return r; }
  };
  const lookAt = i => P.look(i);
  function work(kind, i, p, list, Z) {
    page('work', kind === 'sow' ? 'Sembrar: ' + (P.count(p.id) ? p.name : '???') : P.count(p.id) ? p.name : 'Algo está creciendo', () => leave()); sel = i; hand = null; puffs = []; E.plant = p; E.Z = Object.assign({ c: lookAt(i), level: 1, wet: 0, rough: 0 }, Z); E.foods = Object.keys(D.foods).filter(P.owns); G = { kind, i, p, list, at: -1, step: null, idle: 0, fade: 0, rest: 0 };
    el.steps = make('ol', 'cook-todo', el.body); G.rows = list.map(s => { const li = make('li', '', el.steps); make('span', '', li, s.t); make('i', '', li); return li; }); const acts = make('div', 'chess-acts', el.body); el.help = button('pill', acts, 'Ayúdame', () => { if (!G || G.over) return; G.helping = true; G.wait = 0; say(one(W.help), null, 'cheer'); el.table.focus({ preventScroll: true }); }); el.help.title = 'Hago esta parte contigo'; button('pill', acts, 'Dejarlo por ahora', () => leave()); el.table.setAttribute('aria-label', 'La maceta de cerca. Enter hace lo que sigue'); next(); el.table.focus({ preventScroll: true });
  }
  function next() {
    const g = G; g.at++; const s = g.list[g.at]; if (!s) { finish(); return; } g.idle = 0; g.told = g.helping = g.over = false; held = false; g.fade = g.at ? 1 : 0; g.rows.forEach((li, j) => { li.className = j < g.at ? 'done' : j === g.at ? 'now' : ''; if (j === g.at) { li.setAttribute('aria-current', 'step'); li.scrollIntoView({ block: 'nearest' }); } else li.removeAttribute('aria-current'); }); el.help.classList.remove('main'); if (s.say) say(s.say); g.step = H.make(s, E);
  }
  function leave() { const g = G; if (!g) return home(); const i = g.i; if (g.kind !== 'sow' && P.pots[i]) plant(i); else home(); say(W.back); }
  function care(i) { const q = P.pots[i], p = P.plant(q.k), s = P.step(q), w = P.wants(q)[0]; if (w === undefined) return; const dry = P.dry(q); work('care', i, p, H.caring(p, w, s, dry), grown(p, q, w, dry)); G.which = w; G.dry = dry; }
  // What was put there in earlier visits is still there
  function grown(p, q, but, dry) { const Z = { near: false, wet: dry ? 0 : 1, mul: p.id === 'orquidea', plant: { s: P.step(q), r: q.r && P.step(q) > 2 ? 1 : 0, m: q.m } }; for (let s = 0; s < 4; s++) if (q.c >> s & 1 && s !== but) { const v = H.task(p, s); if (v === 'stake' && p.id !== 'tomate') { Z.stake = { x: 536, y: 235, crop: 0.06, turn: 0.02 }; Z.bow = [518, Z.plant.s > 1 ? 250 : 330]; } if (v === 'straw') Z.straw = H.STRAW.map(([u, w], k) => [500 + u * H.far.rx, H.far.y + w * H.far.ry, k]); if (v === 'hill') Z.hill = 1; } return Z; }
  function harvest(i) { const q = P.pots[i]; if (!q || P.step(q) < 4) return; const p = P.plant(q.k); work('harvest', i, p, H.harvest(p), grown(p, q, -1, false)); }
  function finish() {
    const g = G, { i, p } = g; if (g.kind === 'sow') { const none = !P.all && !P.pots.some(Boolean); P.sow(i, p.id, E.Z.food); if (tour.on) T.now = i; was[i] = 0; pop[i] = 1; sound('twinkle'); home(); sel = -1; say(none ? W.firstSown : one(W.sown), null, 'cheer'); return; }
    if (g.kind === 'care') { if (g.dry) P.water(i); const ok = P.care(i, g.which); pop[i] = 1; sound('win'); plant(i); if (ok) leaves(ECONOMY.garden.leaves.care); say(one(W.cared), null, 'clap'); const b = el.body.querySelector('.pill.main') || el.body.querySelector('.pill'); if (b) b.focus({ preventScroll: true }); return; }
    result(g);
  }
  // What came of it
  function result(g) {
    const r = g.end, p = g.p, i = g.i, key = p.id + (E.Z.plant.r ? '!' : ''); if (!r) { home(); return; } was[i] = undefined; pop[i] = 0; page('got', g.first ? 'Tu primera cosecha' : r.ribbon ? 'De concurso' : 'La cosecha', () => home()); got = { key, ribbon: r.ribbon, t: 0, n: X.pieces(p.id) }; make('h3', 'fish-title', el.body, nameOf(key));
    const box = make('div', 'fish-size', el.body), [a, b] = p.size; make('b', '', box, P.size(p, r.size)); make('span', '', box, p.sec === 'flores' ? 'de ancho' : p.id === 'hierbabuena' ? 'el ramito' : 'la pieza mayor'); make('i', '', box).style.setProperty('--k', clamp(Math.log(r.size / a) / Math.log(b / a), 0.05, 1)); const tags = []; if (g.first) tags.push('Primera vez'); if (r.ribbon) tags.push('De concurso'); if (!g.first && r.was && r.size > r.was) tags.push('Tu récord'); if (g.rare) tags.push('Rara'); if (tags.length) { const t = make('div', 'fish-tags', el.body); for (const x of tags) make('span', '', t, x); } if (r.was && r.size <= r.was) make('p', 'hint', el.body, 'Tu mejor: ' + P.size(p, r.was)); const pay = make('p', 'fish-hearts', el.body); pay.innerHTML = (g.hearts ? '+' + g.hearts + ' ♥\uFE0E   ' : '') + '+' + r.leaves + ' ' + LEAF; leaves(r.leaves);
    make('p', 'fish-about', el.body, E.Z.plant.r ? p.rare.about : p.about); if (r.open.length) make('p', 'cook-news grow-news', el.body, (r.open.length > 1 ? W.news2 : W.news).replace('{n}', r.open.map(p => p.name).join(' y ')) + (r.pots ? ' ' + W.pots : '')); const acts = make('div', 'chess-acts', el.body), m = button('pill main', acts, 'A la mesa', () => home()); button('pill', acts, 'Sembrar otra igual', () => sow(i, p.id)); m.focus({ preventScroll: true });
    say(g.rare ? W.rare.replace('{n}', p.rare.name) : r.ribbon ? W.ribbon : !g.first && r.was && r.size > r.was ? W.record : one(W.got), null, 'cheer'); sound('win'); for (let n = 0; n < 26; n++) puff(500, 300, r.ribbon ? '✦*♥·' : '✦*·', r.ribbon ? '#ffc4d4' : '#ffe08a', { vx: (Math.random() - 0.5) * 460, vy: -120 - Math.random() * 200, life: 1 + Math.random() * 0.8 });
  }
  let got = null;

  /* ---------- What a touch on a pot does ----------
     at: where on the table, or nothing when it came from the keyboard */

  function touch(i, at) {
    if (i >= P.room) return; const q = P.pots[i]; if (view === 'shed') { if (look) { P.look(i, look); pop[i] = 1; sound('place', { power: 0.6 }); } else say(W.pot, null, 'look'); return; } if (hand === 'can') { pour = { i, t: 0, auto: true }; if (!at) mouse = { x: SPOT[i][0], y: SPOT[i][1] }; return; }
    if (!q) { if (hand) sow(i, hand); else { if (view !== 'home') home(); sel = i; sound('tap', { power: 0.4 }); say(W.nothing, null, 'look'); } return; }
    if (hand) { say(P.step(q) === 4 ? one(W.ready) : 'Ahí ya hay alguien. Busca una vacía.', null, 'shy'); return; }
    sound('leaves', { power: 0.4 }); pop[i] = 0.5; plant(i); const b = el.body.querySelector('.pill.main'); if (b) b.focus({ preventScroll: true });
  }
  function sow(i, id) { if (P.pots[i]) return; const p = P.plant(id); sound('leaves', { power: 0.4 }); work('sow', i, p, H.sowing(p), { near: true, level: 0, mul: p.id === 'orquidea' }); }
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

  /* ---------- The first time ----------
     What the tutorial sees and does here. The plant of the lesson is the one she sowed in it */

  const LESSON = 'rabano', rect = (x, y, w, h) => { const b = el.table.getBoundingClientRect(), k = place.k; return { x: place.x + (x - w / 2) * k, y: b.top + 60 + place.y - place.edge + y * k, w: w * k, h: h * k }; }, mine = () => { const l = P.pots, i = l.findIndex(q => q && q.k === LESSON); return T.now >= 0 && l[T.now] ? T.now : i >= 0 ? i : l.findIndex(Boolean); };
  const T = {
    now: -1, get view() { return view; }, get hand() { return hand; }, get pot() { return mine(); }, home() { put(); if (tour.step.ch && mine() < 0) { tour.to(0); return; } home(); }, put, words: () => G && G.list[G.at] ? G.list[G.at].say : '', time: () => { const m = P.plant(LESSON).min; return m + (m === 1 ? ' minuto' : ' minutos'); }, seed: () => el.seeds && el.seeds[LESSON],
    over: e => { const q = at(e), i = potAt(q, hand === 'can'); return i >= 0 ? i : canAt(q) ? 'can' : basketAt(q) ? 'basket' : ''; }, pots: () => { const n = Math.min(4, P.room), a = SPOT[0], b = SPOT[n - 1]; return rect((a[0] + b[0]) / 2, a[1] - 40, b[0] - a[0] + 160, 170); }, spot: () => { const [x, y] = SPOT[mine()]; return rect(x, y - 150, 170, 260); }, tag: i => el.tags[i], can: () => rect(CAN[0], CAN[1] - CAN[2] * 0.42, CAN[2] * 1.1, CAN[2] * 0.84),
    dry: () => P.dry(P.pots[mine()]), takeCan() { hand = 'can'; mark(); sound('cup', { power: 0.6 }); }, care: () => Array.from(el.body.querySelectorAll('.chess-acts .pill')).find(b => /^Cuidarla/.test(b.textContent)), way: i => el.body.querySelectorAll('.grow-ways .pill')[i], tab: i => el.body.querySelectorAll('.chess-tabs .chip')[i], news: () => el.body.querySelector('.grow-news'), asked: () => el.body.querySelector('.grow-ask'), ripe: () => P.step(P.pots[mine()]) === 4,
    // While she listens it does not grow; then it does, all at once
    still: (K, dt) => { const i = mine(); if (i >= 0 && P.step(P.pots[i]) < 4) P.hurry(i, -dt / 60); }, hurry: (K, dt) => { const i = mine(), q = P.pots[i]; if (q && P.step(q) < 4) { P.hurry(i, P.plant(q.k).min * dt / 6.5); if (P.step(q) === 4) P.hurry(i, 0, true); } }
  };
  function front() { page('front', TOURS.garden.name); tour.front(el.body, n => picture(n, 'g-crop', 170, { id: LESSON }), n => { T.now = -1; tour.start(n); }); say(tour.begun ? TOURS.hello : TOURS.garden.hi, null, 'cheer'); }
  function last() { page('front', TOURS.garden.end.title); tour.last(el.body, n => picture(n, 'g-crop', 170, { id: LESSON }), () => home()); sound('win'); say(TOURS.garden.end.say, null, 'clap'); }
  function offer() { say(TOURS.ask, [[TOURS.yes, () => { if (P.pots.slice(0, P.room).every(Boolean)) say(W.fullTour, null, 'shy'); else { T.now = -1; tour.start(0, true); } }, true], [TOURS.no, () => { tour.known(); say(TOURS.later); }]]); }

  /* ---------- Her hand ---------- */

  const at = e => { const b = el.table.getBoundingClientRect(); return { x: (e.clientX - place.x) / place.k, y: (e.clientY - b.top - 60 - (place.y - place.edge)) / place.k }; }, over = (q, [x, y, w], h) => Math.abs(q.x - x) < w * 0.52 && Math.abs(q.y - y) < w * h * 0.55;
  function potAt(q, loose) { for (let i = 7; i >= 0; i--) { if (i >= P.room) continue; const [x, y] = SPOT[i], p = P.pots[i], up = Math.max(loose ? 60 : 22, p ? HIGH[P.step(p)] : 0); if (q.y > y - up && q.y < y + 92 && Math.abs(q.x - x) < (q.y > y - 14 ? 66 : p && P.step(p) > 1 ? 82 : 50)) return i; } return -1; }
  const canAt = q => over(q, CAN, 0.8), basketAt = q => over(q, BASKET, 0.78);
  const live = () => view === 'work' && G && G.step && !G.over;
  function hands() {
    const c = el.table, grip = e => { try { c.setPointerCapture(e.pointerId); } catch (x) { void x; } }; c.addEventListener('pointerdown', e => {
      if (e.button) return; if (view === 'work') { e.preventDefault(); c.focus({ preventScroll: true }); if (!live()) return; G.idle = 0; if (G.step.down(at(e))) { held = true; grip(e); } return; }
      if (!onTable()) return; e.preventDefault(); const q = mouse = at(e), i = potAt(q, hand === 'can'); quiet = Math.max(quiet, 14); if (hand === 'can') { if (i >= 0) { grip(e); pour = { i, t: 0, held: true }; } else put(); return; } if (i < 0) { if (look) { look = null; shed.mark(); } else if (hand && !canAt(q)) put(); else if (canAt(q)) { hand = 'can'; mark(); sound('cup', { power: 0.6 }); say(P.pots.some(p => p && P.dry(p)) ? W.can : P.pots.some(Boolean) ? W.wet : W.none, null, 'look'); } else if (basketAt(q)) { sound('tap', { power: 0.5 }); basket(); } return; } touch(i, q);
    });
    c.addEventListener('pointermove', e => { const q = mouse = at(e); if (live()) { if (held) G.idle = 0; G.step.move(q, held); if (G) c.style.cursor = held ? 'grabbing' : G.step.hot(q) ? 'grab' : ''; return; } if (!onTable()) return; if (pour && pour.held) { const i = potAt(q, true); if (i !== pour.i) pour = { i, t: 0, held: true }; } c.style.cursor = hand || look && potAt(q) < 0 ? 'none' : potAt(q) >= 0 || canAt(q) || basketAt(q) ? 'pointer' : ''; });
    const up = e => { if (held) { held = false; if (live()) G.step.up(at(e)); } if (pour && pour.held) { pour.held = false; pour.auto = true; } }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', e => { up(e); if (pour) pour.held = false; });
  }
  function key(e) {
    if (tour.on && e.key === 'Escape') return false; if (view === 'book' && book.key(e)) return true; if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === el.table && live()) { G.idle = 0; G.step.nudge(); return true; } if (e.key === 'Escape') { if (hand) { put(); return true; } if (!el.back.hidden) { goBack(); return true; } return false; } const i = el.tags.indexOf(document.activeElement); if (i >= 0) { const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -4, ArrowDown: 4 }[e.key]; if (d) { const b = el.tags[i + d]; if (b && !b.hidden) b.focus({ preventScroll: true }); return true; } } return false;
  }

  /* ---------- Every frame ---------- */

  function pic(name, x, y, w, o, how) { const c = el.g, k = place.k * dpr, s = A.get(name, w * k, o); if (!s) return; how = how || {}; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); if (how.alpha !== undefined) c.globalAlpha = how.alpha; c.translate(Math.round(el.ox + x * k), Math.round(el.oy + y * k)); if (how.turn) c.rotate(how.turn); if (how.flip) c.scale(-1, 1); if (how.high) c.scale(1, how.high); c.drawImage(s, -Math.round(s.width * (how.ax === undefined ? 0.5 : how.ax)), -Math.round(s.height * (how.ay === undefined ? 0.5 : how.ay))); c.restore(); }
  function letters(g, x, y, s, col, a) { const c = el.g; c.globalAlpha = clamp(a, 0, 1); c.font = '700 ' + s + 'px ' + font; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(g, x, y); c.globalAlpha = 1; }
  // What stands and flies on the table: yard.js. The flowers they visit are the ones that have grown
  const Y = { pic, letters, t: 0, dt: 0, still: calm.matches, flowers: [], has: id => P.out(id), cord(x, y, x2, y2, sag) { const c = el.g; c.strokeStyle = '#3c6a44'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo((x + x2) / 2, max(y, y2) + sag, x2, y2); c.stroke(); } }, max = Math.max;
  function yard() { Y.dt = Math.min(0.1, Math.max(0, t - Y.t)); Y.t = t; Y.flowers = []; for (let i = 0; i < P.room; i++) { const q = P.pots[i], s = q ? P.step(q) : 0; if (s > 1) Y.flowers.push([SPOT[i][0], SPOT[i][1] - HIGH[s] * (s > 3 ? 0.86 : 1)]); } }
  function paint() {
    const c = el.g = el.table.getContext('2d'), k = place.k * dpr; font = font || getComputedStyle(document.body).fontFamily; el.ox = place.x * dpr; el.oy = (60 + place.y - place.edge) * dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.table.width, el.table.height); c.setTransform(k, 0, 0, k, el.ox, el.oy); if (view === 'book') return;
    const has = Object.keys(P.has); if (view === 'bunch' || view === 'vase') { const q = still || picks; pic('g-vase', 500, 520, 330, { v: q.v, f: q.f }, { ay: 0.95 }); return; }
    if (view === 'work' && G && G.step) { E.c = c; if (G.kind === 'harvest') H.flown(E); G.step.draw(); if (!G.over && !held && G.idle > 3.2) { const h = G.step.hint(); if (h) H.trail(E, h, Math.min(1, (G.idle - 3.2) * 1.5)); } H.air(E); for (const p of puffs) letters(p.g, p.x, p.y, p.s, p.c, (1 - p.t / p.life) * 1.6); if (G && G.fade < 1) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.globalAlpha = G.fade; c.fillRect(0, 0, el.table.width, el.table.height); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; } return; }
    if (view === 'got' && got) { const [id, r] = split(got.key), n = got.n, big = n === 1 ? 330 : n === 2 ? 250 : 200, e = soft(Math.min(1, got.t * 2)); pic('dish2', 500, 440, 640 * e); for (let k = 0; k < n; k++) { const back = n > 3 && k % 2 === 1, u = k - (n - 1) / 2; pic('g-crop', 500 + u * Math.min(big * 0.74, 420 / n), 440 - big * 0.36 - (back ? 46 : 0) + (back ? 0 : 14) + (1 - e) * -160, big, { id, r }, { turn: u * 0.1 + sin(t * 1.4 + k) * 0.02, alpha: e }); } if (got.ribbon) pic('g-ribbon', 742, 214, 120 * soft(clamp(got.t * 2 - 0.8, 0.05, 1)), null, { turn: sin(t * 1.7) * 0.06 }); for (const p of puffs) letters(p.g, p.x, p.y, p.s, p.c, (1 - p.t / p.life) * 1.6); return; }
    yard(); GardenYard.back(Y); pic('g-basket', BASKET[0], BASKET[1], BASKET[2], { l: has.slice(-4) }); if (hand !== 'can') pic('g-can', CAN[0], CAN[1], CAN[2]);
    for (let i = 0; i < P.room; i++) {
      const [x, y] = SPOT[i], q = P.pots[i], s = q ? P.step(q) : -1; pic('g-pot', x, y, POTW, { c: lookAt(i), wet: q && s < 4 && !P.dry(q) ? 1 : 0 }, { ay: 22 / 120 }); if (sel === i && !q) for (let n = 0; n < 9; n++) letters('·', x + Math.cos(n / 9 * PI * 2 + t) * 74, y + sin(n / 9 * PI * 2 + t) * 22, 26, '#ffe29a', 0.9); if (!q) continue;
      const wind = s > 1 && !calm.matches ? Math.round(sin(t * 0.9 + i * 1.7) * 1.2) : 0, b = pop[i] || 0; pic('g-plant', x, y, WIDE, { id: q.k, s, r: q.r && s > 2 ? 1 : 0, m: q.m, w: wind }, { ay: 250 / 260, high: 1 + sin(b * PI) * 0.14 }); if (q.c === 15) pic('g-ribbon', x + 52, y + 26, 36, null);
      if (s === 4 && !hand && !flies.length) { const l = X.spots(q.k), a = 0.5 + 0.5 * sin(t * 2.4 + i); l.forEach(([u, v], n) => { if (!(q.m >> n & 1)) letters('✦', x + (u - 100) * 0.92 + 13, y + (v - 250) * 0.92 - 16, 15 + a * 6, '#fff2b8', 0.35 + 0.5 * a); }); }
    }
    GardenYard.front(Y); for (const f of flies) { const e = soft(Math.min(1, f.t / 0.75)), [id, r] = split(f.key); pic('g-crop', f.x + (BASKET[0] - f.x) * e, f.y + (BASKET[1] - 30 - f.y) * e - sin(e * PI) * 90, 84, { id, r }, { turn: e * 0.8 }); }
    if (hand === 'can') { const p = pour && pour.i >= 0 && SPOT[pour.i], e = pour ? soft(Math.min(1, pour.t / 0.2)) : 0, x = p ? p[0] + 86 : mouse.x + 40, y = p ? p[1] - 105 : mouse.y - 30; pic('g-can', mouse.x + 40 + (x - mouse.x - 40) * e, mouse.y - 30 + (y - mouse.y + 30) * e, CAN[2], { up: 1 }, { turn: -0.5 * e }); }
    else if (hand) pic('g-seeds', mouse.x + 24, mouse.y + 14, 82, { id: hand, up: 1 }, { turn: 0.12 }); else if (look && view === 'shed') pic('g-pot', mouse.x + 20, mouse.y + 20, 92, { c: look });
    for (const p of puffs) letters(p.g, p.x, p.y, p.s, p.c, (1 - p.t / p.life) * 1.6);
  }
  function tags() { const n = P.room; el.tags.forEach((b, i) => { b.hidden = i >= n; if (b.hidden) return; const q = P.pots[i], s = q ? P.step(q) : -1, text = q ? P.clock(P.left(q)) : 'Vacía', name = q ? (P.count(q.k) ? P.plant(q.k).name : 'Algo creciendo') + ', ' + (s === 4 ? 'lista' : 'faltan ' + text) : 'Maceta vacía'; const w = b.querySelector('span'); if (w.textContent !== text) w.textContent = text; if (b.getAttribute('aria-label') !== name) b.setAttribute('aria-label', name); b.className = 'grow-pot' + (s === 4 ? ' ready' : '') + (q ? '' : ' empty') + (q && P.dry(q) ? ' dry' : '') + (q && P.wants(q).length ? ' wants' : '') + (sel === i ? ' on' : ''); }); }
  function update(dt) {
    t += dt; for (const j of jobs.slice()) if ((j.t -= dt) <= 0) { jobs.splice(jobs.indexOf(j), 1); j.fn(); } bubble(); tour.tick(dt); if (view === 'book') { book.tick(dt); return; }
    if (got) got.t += dt; if (view === 'work' && G && G.step) { toil(dt); return; }
    P.pots.forEach((q, i) => { const s = q ? P.step(q) : -1; if (q && was[i] !== undefined && s > was[i]) { pop[i] = 1; sound(s === 4 ? 'twinkle' : 'leaves', { power: 0.5 }); for (let n = 0; n < 7; n++) puff(SPOT[i][0], SPOT[i][1] - HIGH[s] * 0.7, s === 4 ? '✦*·' : "·'", s === 4 ? '#ffe08a' : '#9ccb72'); if (s === 4 && !el.say.classList.contains('on')) say(one(W.ready), null, 'cheer'); } was[i] = q ? s : undefined; if (pop[i]) pop[i] = Math.max(0, pop[i] - dt * 2.4); });
    if (pour && pour.i >= 0) { const q = pour, [x, y] = SPOT[q.i]; q.t += dt; if (q.t > 0.18) for (let n = 0; n < 2; n++) if (Math.random() < dt * 34) puff(x, y, "'", '#b4e4ff', { x: x + (Math.random() - 0.5) * 52 - 4, y: y - 96, vx: 0, vy: 130, w: 420, life: 0.34, s: 22 }); if (q.t > 0.2 && !q.on) { q.on = 1; sound('water', { power: 0.6 }); } if (q.t > 0.55 && !q.done) { q.done = 1; const p = P.pots[q.i]; if (P.water(q.i)) { pop[q.i] = 1; if (Math.random() < 0.5) say(one(W.watered), null, 'cheer'); } else say(!p ? W.none : P.step(p) === 4 ? W.ripe : W.wet, null, 'look'); info(); } if (q.t > 0.95 && q.auto) { pour = null; if (view === 'plant') { put(); info(); } } }
    for (const f of flies.slice()) if ((f.t += dt) > 0.75) { flies.splice(flies.indexOf(f), 1); sound('place', { power: 0.35 }); } for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.w * dt; } puffs = puffs.filter(p => p.t < p.life);
    if ((tick -= dt) <= 0) { tick = 0.25; tags(); info(); } if ((quiet -= dt) <= 0 && !el.say.classList.contains('on')) say(P.ready ? one(W.ready) : one(W.idle), null, Math.random() < 0.5 ? 'laugh' : 'talk'); paint();
  }

  // One frame of her work
  function toil(dt) {
    const g = G, move = () => { for (const p of puffs) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.w * dt; } puffs = puffs.filter(p => p.t < p.life); H.fly(E, dt); }; E.t = t; E.beat = t * 9 | 0; g.fade = Math.min(1, g.fade + dt * 3.4); g.step.tick(dt); if (g.helping && !g.over && (g.wait -= dt) <= 0) { g.wait = 0.42; g.step.nudge(); } const li = g.rows[g.at]; if (li) li.lastChild.style.setProperty('--p', g.step.p.toFixed(3));
    if (g.step.over && !g.over) { g.over = true; g.helping = false; held = false; sound('twinkle'); li.classList.add('done'); g.rest = E.Z.fly && E.Z.fly.length ? 1.15 : 0.8; if (g.at < g.list.length - 1 && Math.random() < 0.5 && g.list[g.at].v !== 'talk') say(one(W.good), null, Math.random() < 0.4 ? 'clap' : 'cheer'); } if (g.over && (g.rest -= dt) <= 0) { move(); next(); if (view === 'work') paint(); return; }
    g.idle += dt; if (g.idle > 14 && !g.told && !g.over) { g.told = true; el.help.classList.add('main'); if (g.list[g.at].say) say(g.list[g.at].say); } move(); paint();
  }

  N.open = function () {
    if (Stage.on) return false; return Stage.open('jardin', { build, open() { ChessTable.reset(); ChessTable.decor = null; ChessTable.bare = true; ChessTable.seat('him', first); first = false; hand = pour = null; got = null; flies = []; puffs = []; was = []; pop = []; tick = 0; T.now = -1; size(innerWidth, innerHeight); if (tour.due(P.all > 0 || P.pots.some(Boolean))) { front(); tags(); return; } home(); tags(); say(P.ready ? one(W.ready) : P.all || P.pots.some(Boolean) ? one(W.open) : W.first); const b = el.body.querySelector('.grow-seeds button'); if (b) b.focus({ preventScroll: true }); if (tour.offer()) offer(); }, close() { tour.stop(); if (view === 'book') book.close(); view = ''; hand = pour = null; ChessTable.bare = false; say(''); jobs = []; }, draw(fb, S, dt) { ChessTable.draw(fb, S, dt); if (view === 'book') book.draw(fb, S); }, update, size, key });
  };
  N.seated = () => !(Panels.current || Stage.on || !Cabin.mine || Cabin.decorating || Weather.cover) && N.open(); N.close = () => Stage.close(); Object.defineProperty(N, 'fresh', { get: () => P.ready > 0 || !P.all && !P.pots.some(Boolean) }); Object.defineProperty(N, 'now', { get: () => ({ tour, view, el, hand, place, sel, SPOT, book, picks, notebook, pour, flies, G, E, work: { sow, care, harvest, plant, shed, home } }) });
  GameState.on('games', q => { if (q.all && Stage.name === 'jardin') Stage.close(); });
  return N;
})();
