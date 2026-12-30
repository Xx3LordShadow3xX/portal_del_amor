/* ========================================
   KITCHEN
   The cookbook on the table, and cooking from it. It opens from the stoves of the two houses.

     Kitchen.open(id)     the book (at that recipe)          Kitchen.close()
     Kitchen.state(r)     -1 closed   0 open   1 made         Kitchen.fresh   she has not cooked yet
     Kitchen.made         how many different dishes so far
     Kitchen.done = [fn(recipe, first)]    something was cooked

   The recipes: js/data/recipes.js. The steps, and what her hands do: steps.js. How food looks:
   food.js. The book: js/ui/open-book.js. He, the table and its light: js/game/chess/table.js.
   Cards and bubbles look like those of the chess (css/chess.css), the rest is css/kitchen.css.

   The book has chapters. The recipes of the house open one after the other; those of the others
   (js/data/recipes-more.js) she opens herself, with cucharitas: every dish gives some. They also buy
   other plates: crockery.js. What all costs: ECONOMY.kitchen.

   Kept in GameState.bag('kitchen'): { made: { id: { n: how often, d: the first day } }, last: id, seen: { id: 1 },
     spoons: 3, open: { id: 1 }, plate: id, plates: [id], board: id, boards: [id], knife: id, knives: [id],
     hola: 1 (she has read the first letter), real: 1 (and the last one), own: her own food (own.js),
     home: { id: { at, tick } } (real.js), tour: { at, done } }

   The chapter of the sushi is not there until she has made her first one. A dish she has begun waits for
   her if she closes the kitchen; the arrow above puts it away, and nothing of it is kept. His letters: js/ui/letter.js.
   The recipes for a real kitchen, after the last letter: real.js. "Haz la tuya": own.js.

   Before anything else there is the tutorial: js/ui/tour.js, and what he says in js/data/tours.js.
   ======================================== */

const Kitchen = (function () {
  const N = { done: [] }, W = KITCHEN_WORDS, S0 = KitchenSteps, A = KitchenArt, one = l => l[Math.random() * l.length | 0], calm = matchMedia('(prefers-reduced-motion: reduce)');
  let el = null, book = null, view = '', G = null, tiles = {}, tabs = {}, part = '', rows = null, jobs = [], puffs = [], t = 0, beat = 0, place = null, dpr = 1, hand = null, held = false, first = true, waiting = null, tour = null, leaves = [], post = null;

  /* ---------- What she has made ---------- */

  const bag = () => {
    const d = GameState.bag('kitchen'); for (const k of ['made', 'seen', 'open']) if (!d[k] || typeof d[k] !== 'object') d[k] = {}; if (!Array.isArray(d.plates)) d.plates = [];
    // What she had cooked before there were cucharitas counts too
    if (!(d.spoons >= 0)) { const p = ECONOMY.kitchen.spoons; d.spoons = p.start; for (const r of RECIPES) { const m = d.made[r.id]; if (m) d.spoons += (r.grand ? p.grand : p.first) + (m.n - 1) * p.again; } } return d;
  }, keep = () => GameState.keepBag('kitchen');
  const count = () => { const m = bag().made; return RECIPES.filter(r => m[r.id]).length; }, has = id => !id || GameState.owns(id), left = r => RECIPES.filter(q => q !== r && !q.cost && !bag().made[q.id]).length, enough = r => r.cost ? !!bag().open[r.id] : r.after === 'all' ? !left(r) : count() >= (r.after || 0);
  const state = r => bag().made[r.id] ? 1 : enough(r) && has(r.needs) ? 0 : -1, fresh = r => state(r) === 0 && !bag().seen[r.id]; N.state = state;
  const rolls = () => { const d = bag(); return RECIPES.some(r => (r.id === 'sushi' || r.chapter === 'sushi') && (d.made[r.id] || d.open[r.id])); }, shown = () => rolls() ? RECIPES : RECIPES.filter(r => r.chapter !== 'sushi'), all = () => count() === RECIPES.length;
  // One sound, or one that lasts for as long as it is asked for: sounds.js. at: where on the table, 0..1000
  const side = o => 0.36 + (o && o.at !== undefined ? (o.at - 500) / 1000 * 0.3 : 0), sound = (name, o) => { const S = Weather.scene && Weather.scene.S; if (S) S.sound(name, Object.assign({}, o, { x: side(o) })); }, hold = (name, level, o) => { if (typeof AmbientSound !== 'undefined') AmbientSound.hold(name, level, { x: side(o) }); }, later = (s, fn) => jobs.push({ t: s, fn });

  const SPOON = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M15.2 2.2c3-1.1 6.2.6 6.7 3.5.5 3-1.9 6.1-5 6.5-1.3.2-2.4.7-3.4 1.6l-7.7 7.5a2.1 2.1 0 0 1-3-3l7.600-7.600c.9-.9 1.400-2 1.600-3.300.3-2.400 1.300-4.500 3.200-5.200Z"/></svg>';
  const spoons = plus => { const b = el.spoons.querySelector('b'); b.textContent = bag().spoons; if (plus) { const s = make('span', 'chess-plus', el.spoons, '+' + plus); s.addEventListener('animationend', () => s.remove()); } }, some = n => n + (n === 1 ? ' cucharita' : ' cucharitas');

  /* ---------- The page ---------- */

  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; };
  const button = (cls, parent, text, fn) => { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  function build(root) {
    el = { root }; el.table = make('canvas', 'cook-table', root); el.table.tabIndex = 0; el.table.setAttribute('role', 'application'); el.say = make('div', 'chess-say', root); el.words = make('p', '', el.say); el.words.setAttribute('role', 'status'); el.asks = make('div', 'chess-asks', el.say);
    el.card = make('aside', 'chess-card', root); const top = make('header', 'chess-top', el.card); el.back = button('round chess-back', top, '', () => goBack()); el.back.setAttribute('aria-label', 'Volver al recetario'); el.back.title = 'Volver'; el.back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>'; el.title = make('h2', '', top); el.spoons = make('span', 'chess-crowns', top); el.spoons.title = 'Cucharitas'; el.spoons.innerHTML = SPOON + '<b></b>'; spoons(); const x = button('round', top, '', () => Stage.close()); x.setAttribute('aria-label', 'Cerrar la cocina'); x.title = 'Cerrar'; x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></svg>';
    el.body = make('div', 'chess-body', el.card); Shell.pane({ el: el.card, name: 'cocina', radius: 26, alpha: () => Shell.value('stage') }, [-0.07, -0.09, -0.04], 0.2); hands();
    book = makeOpenBook(root, { pages: shown, place: spot, fill, turn(again) { sound('page'); if (!again) say(''); }, done: greet, cover: '#8a4a24', ribbon: '#d8486f' });
    tour = WOL.makeTour({ name: 'kitchen', root, card: el.card, K: T, say, surface: n => n === el.table, table: () => el.table, help: '.chess-acts .pill[title="Hago esta parte contigo"]', bag, keep, done: last });
  }
  const spot = () => { const s = place, y = s.edge + 14, h = s.foot - y - 10, w = Math.min(s.room - 24, h * 1.75); return { x: s.room / 2 - w / 2, y, w, h }; };
  function size(w, h) {
    dpr = Math.min(2, Weather.renderer.dpr || 1); const wide = el.wide = w >= 900, card = wide ? Math.max(292, Math.min(350, w * 0.235)) : w - 24, gap = Math.max(18, w * 0.022); el.root.classList.toggle('narrow', !wide); el.card.style.width = card + 'px'; el.cardX = w - card - gap; el.card.style.right = wide ? gap + 'px' : '12px';
    const room = wide ? el.cardX - 14 : w, foot = wide ? h : h * 0.62, edge = Math.round(foot * 0.265), k = Math.min(room / S0.W, (foot - edge) / S0.H); place = { room, foot, edge, k, x: room / 2 - S0.W * k / 2, y: edge + Math.max(0, (foot - edge - S0.H * k) * 0.4) }; ChessTable.set({ x: room / 2, edge, size: foot * 0.62, half: room * 0.36, foot });
    // The letters of the food are as large as those of the room
    A.cell = Math.max(4, Math.round(innerWidth * dpr / Weather.renderer.cols || 5 * dpr)); A.forget(); const c = el.table; c.width = Math.round(room * dpr); c.height = Math.round((foot - edge + 60) * dpr); Object.assign(c.style, { left: 0, top: edge - 60 + 'px', width: room + 'px', height: foot - edge + 60 + 'px' }); if (view === 'book' && book) book.size(); if (view === 'carta') post.size(); if (N.pages[view] && N.pages[view].size) N.pages[view].size(); bubble();
  }
  function say(text, buttons, mood) {
    if (tour && tour.on && !tour.mine) return; el.words.textContent = text; el.say.classList.toggle('on', !!text); el.asks.replaceChildren(); el.asks.hidden = !buttons; if (buttons) for (const [name, fn, main] of buttons) { const b = button('chess-ask' + (main ? ' main' : ''), el.asks, name, fn); void b; } el.say.classList.remove('fresh'); void el.say.offsetWidth; el.say.classList.add('fresh'); if (text && mood !== null) ChessTable.mood(mood || 'talk', Math.min(4, 1.4 + text.length / 30)); bubble();
  }
  function bubble() { if (!el) return; const h = ChessTable.head(); el.say.style.visibility = h ? '' : 'hidden'; el.lost = !h; if (!h) return; const left = h.x + h.s * 0.12, room = el.wide ? el.cardX - left - 14 : innerWidth - left - 10; el.say.style.maxWidth = Math.round(Math.max(150, Math.min(340, room))) + 'px'; el.say.style.left = Math.round(left) + 'px'; el.say.style.top = Math.round(Math.max(12, h.y - h.s * 0.045)) + 'px'; }
  let goBack = () => {};
  function page(name, title, back) { if (N.pages[view] && N.pages[view].leave && view !== name) N.pages[view].leave(); if (post && name !== 'carta') post.hide(); view = name; jobs = []; goBack = back || (() => {}); el.title.textContent = title; el.back.hidden = !back; el.body.replaceChildren(); el.body.className = 'chess-body ' + name; el.body.scrollTop = 0; el.table.hidden = name === 'book'; el.table.tabIndex = name === 'cook' ? 0 : -1; el.table.style.cursor = ''; if (name !== 'book' && book) book.close(); }

  /* ---------- The cookbook ---------- */

  function cookbook(id) {
    G = null; puffs = []; page('book', 'Recetario'); const d = bag(), l = shown(), r = id && l.find(q => q.id === id) || l.find(fresh) || l.find(q => q.id === d.last) || l[0]; part = ''; index(); chapter(partOf(r)); book.open(r); mark(); say(count() ? one(W.open) : W.first); greet(r); tiles[r.id].focus({ preventScroll: true });
  }
  const greet = r => { if (state(r) === 0 && !bag().seen[r.id]) { bag().seen[r.id] = 1; keep(); mark(); } };
  function index() {
    tabs = {}; const bar = make('div', 'tabs chess-tabs', el.body); bar.setAttribute('role', 'tablist'); for (const c in W.chapters) { if (c === 'sushi' && !rolls()) continue; const b = tabs[c] = button('chip', bar, W.chapters[c], () => { if (part === c) return; sound('switch'); const l = RECIPES.filter(r => partOf(r) === c), r = l.find(fresh) || l[0]; chapter(c); if (book.now !== r) book.flip(r); }); b.setAttribute('role', 'tab'); }
    rows = make('div', 'chess-index', el.body); const more = make('div', 'cook-more', el.body), b = button('chess-big', more, '', () => N.pages.vajilla.open()); make('b', '', b, W.crockery); make('span', '', b, W.crockeryAbout); tour.link(more, () => tour.start(0, true)); const again = button('tour-again', more, W.letters.again, () => mail(bag().real ? 'end' : 'hello', () => cookbook(), true)); again.classList.add('cook-letter');
  }
  const partOf = r => r.chapter || 'casa';
  function chapter(c) {
    if (part === c) return; part = c; tiles = {}; rows.replaceChildren(); rows.scrollTop = 0; for (const k in tabs) tabs[k].setAttribute('aria-selected', k === c); const n = count(), all = RECIPES.length; make('p', 'hint', rows, (n === all ? W.full : n ? 'Llevas ' + n + ' de ' + all + ' recetas.' : 'Son ' + all + ' recetas.') + (n === all ? '' : ' ' + (W.about[c] || W.about.other)));
    const box = make('div', 'chess-pages', rows); for (const r of RECIPES) if (partOf(r) === c) { const b = tiles[r.id] = button('chess-page', box, '', () => { if (book.now !== r) book.flip(r); }); make('span', '', b); }
  }
  function mark() { if (book.now) chapter(partOf(book.now)); for (const r of RECIPES) { const b = tiles[r.id]; if (!b) continue; const s = state(r); b.className = 'chess-page ' + (s < 0 ? 'closed' : s ? r.grand ? 'real' : 'known' : 'open') + (fresh(r) ? ' fresh' : ''); const shut = s < 0 && !enough(r); b.lastChild.textContent = shut && !r.cost ? '???' : r.name; if (shut && r.cost) { const i = make('i', '', b.lastChild); i.innerHTML = r.cost + ' ' + SPOON; } b.setAttribute('aria-pressed', book.now === r); b.setAttribute('aria-label', shut && r.cost ? r.name + ', se abre con ' + some(r.cost) : s < 0 ? 'Receta cerrada' : r.name + (s ? ', ya la hiciste' : '')); } }
  // Its picture, in characters like everything. A closed one is only a dark shape
  function picture(parent, art, w, gone) { const s = A.get(art, w * dpr), c = make('canvas', 'cook-art', parent); c.width = s.width; c.height = s.height; c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); g.drawImage(s, 0, 0); if (gone) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(94, 52, 60, .82)'; g.fillRect(0, 0, c.width, c.height); } return c; }
  function fill(r, L, F, { leaf: w, tall: h }) {
    leaves = [L, F]; const s = state(r), m = bag().made[r.id], big = Math.round(Math.min(w - 8, h * 0.62)); sale = r.cost && !m && !enough(r); picture(L, r.art, big, s < 0 && !r.cost);
    if (sale) { sell(r, L, F); mark(); return; }
    if (s < 0) { const open = enough(r), item = r.needs && ITEMS_BY_ID(r.needs); make('h3', '', L, open ? r.name : '???'); make('p', '', L, open && item ? W.needs.replace('{x}', item.name) : r.grand ? W.grand.replace('{n}', left(r)) : W.closed.replace('{n}', r.after - count()).replace('(s)', r.after - count() > 1 ? 's' : '')); if (open && item) button('book-ink main', L, 'Ir a la tienda', () => shop(r.needs)); if (r.cost) lists(r, F); else make('p', 'chess-blank', F, '?'); mark(); return; }
    make('h3', '', L, r.name); make('p', '', L, r.about); if (r.note) make('p', 'book-tip', L, r.note); if (m && N.pages.propia) N.pages.propia.link(L, r);
    lists(r, F); button('book-ink main cook-go', F, m ? 'Cocinarla otra vez' : 'Cocinar', () => start(r)); if (bag().real && N.pages.real) button('book-ink cook-real', F, W.real.open, () => N.pages.real.open(r)); if (WOL.Cooking) { const l = make('div', 'cook-who', F); make('span', '', l, W.room.ask); for (const k in W.room.who) button('book-ink', l, W.room.who[k], () => { WOL.Cooking.ask(k, r.id); Stage.close(); }); } if (m) make('p', 'book-tip cook-count', F, (m.n > 1 ? 'La has hecho ' + m.n + ' veces.' : 'Ya la hiciste.') + (m.d ? ' La primera, el ' + day(m.d) + '.' : '')); mark();
  }
  const lists = (r, F) => { make('h4', '', F, 'Lo que lleva'); const list = make('ul', 'cook-list', F); for (const x of r.list) make('li', '', list, x); make('p', 'cook-steps', F, r.steps.length + ' pasos'); };
  // A page she can open: she sees what it is before she spends anything
  function sell(r, L, F) {
    make('h3', '', L, r.name); make('p', '', L, r.about); lists(r, F); const have = bag().spoons; if (have >= r.cost) button('book-ink main cook-go', F, '', () => buy(r)).innerHTML = W.open1 + ' ' + r.cost + ' ' + SPOON; else make('p', 'cook-lack', F, '').innerHTML = W.lack.replace('{p}', r.cost + ' ' + SPOON).replace('{n}', r.cost - have);
    if (r.needs && !has(r.needs)) make('p', 'book-tip', F, W.also.replace('{x}', ITEMS_BY_ID(r.needs).name.toLowerCase()));
  }
  function buy(r) { const d = bag(); if (d.open[r.id] || d.spoons < r.cost) return; d.spoons -= r.cost; d.open[r.id] = 1; if (has(r.needs)) d.seen[r.id] = 1; keep(); spoons(); sound('twinkle'); say(one(W.opened), null, 'clap'); book.fill(); mark(); const b = book.el.querySelector('.book-ink.main'); if (b) b.focus({ preventScroll: true }); }
  const day = d => { const [y, m, n] = String(d).split('-').map(Number); void y; return n + ' de ' + ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'][m - 1]; };
  const ITEMS_BY_ID = id => ITEMS.find(i => i.id === id), shop = id => { Stage.close(); setTimeout(() => { Panels.open('shop', { id }); }, 380); };

  /* ---------- Cooking ---------- */

  const E = N.kit = {
    c: null, k: () => place.k * dpr, Z: {}, t: 0, beat: 0, recipe: null, state: at => E.Z[at] || (E.Z[at] = {}), sound, hold, say: x => tour.on ? tour.aside(x, null, 'look') : say(x, null, 'look'),
    pic(name, x, y, w, o, how) {
      const c = E.c, k = place.k * dpr, s = A.get(name, w * k, o || undefined); if (!s) return; how = how || {}; const ph = how.h ? how.h * k : s.height, turn = how.turn || 0, q = how.squash === undefined ? 1 : how.squash; c.save(); if (how.alpha !== undefined) c.globalAlpha = Math.max(0, Math.min(1, how.alpha)); c.setTransform(1, 0, 0, 1, 0, 0); let X = (E.ox + x * k), Y = (E.oy + y * k); if (!turn && q === 1) { X = Math.round(X - s.width / 2) + s.width / 2; Y = Math.round(Y - ph / 2) + ph / 2; } c.translate(X, Y); if (turn) c.rotate(turn); if (q !== 1) c.scale(1, q);
      let img = s; if (how.mask) { const m = E.wipe || (E.wipe = document.createElement('canvas')); m.width = s.width; m.height = s.height; const g = m.getContext('2d'); g.drawImage(s, 0, 0); g.globalCompositeOperation = 'destination-in'; g.drawImage(how.mask, 0, 0, s.width, s.height); img = m; }
      if (how.from !== undefined) { const a = Math.round(s.width * how.from), b = Math.round(s.width * how.to); c.drawImage(img, a, 0, b - a, s.height, Math.round(a - s.width / 2), -ph / 2, b - a, ph); } else if (how.crop) c.drawImage(img, 0, 0, s.width, s.height * (1 - how.crop), -s.width / 2, -ph / 2, s.width, ph * (1 - how.crop)); else c.drawImage(img, -s.width / 2, -ph / 2, s.width, ph); c.restore();
    },
    letters(text, x, y, s, color, alpha, plain) { const c = E.c; c.globalAlpha = alpha === undefined ? 1 : Math.max(0, Math.min(1, alpha)); c.font = (plain ? '600 ' : '700 ') + s + 'px ' + E.font; c.textAlign = 'center'; c.textBaseline = 'middle'; if (plain) { c.fillStyle = 'rgba(38,12,16,.75)'; c.fillText(text, x + 1.2, y + 1.6); } c.fillStyle = color; c.fillText(text, x, y); c.globalAlpha = 1; },
    puff(x, y, o) { if (calm.matches && o.soft) return; const l = Array.from(o.g); for (let i = 0; i < (o.n || 1); i++) puffs.push({ x: x + (Math.random() - 0.5) * (o.wide || 60), y: y + (Math.random() - 0.5) * 14, vx: (Math.random() - 0.5) * (o.soft ? 16 : 90), vy: -(o.up || 40) * (0.6 + Math.random() * 0.8), g: l[Math.random() * l.length | 0], c: o.c || '#fff', t: 0, life: o.soft ? 1.5 + Math.random() : 0.7 + Math.random() * 0.5, s: o.soft ? 20 : 17, w: o.soft ? 0 : 150 }); if (puffs.length > 160) puffs.splice(0, puffs.length - 160); },
    own(draw) { const was = E.c, ox = E.ox, oy = E.oy, k = place.k * dpr, c = document.createElement('canvas'); c.width = 1000 * k; c.height = 600 * k; E.c = c.getContext('2d'); E.ox = E.oy = 0; E.c.scale(k, k); const pic = E.pic; E.pic = (n, ...r) => { if (n !== 'board' && n !== 'stove') pic(n, ...r); }; try { draw(); } finally { E.pic = pic; E.c = was; E.ox = ox; E.oy = oy; } return c; }
  };
  // The arrow above: she does not want to make this one after all. It is put away, and nothing of it is kept
  function quit() { const r = G && G.r, end = G && G.end; G = null; puffs = []; held = false; if (r && r.own && !end) N.pages.propia.open(r.own, r.chose); else cookbook(r && r.id); if (!end) say(W.quit); }
  function start(r) {
    page('cook', r.name, quit); E.Z = {}; E.recipe = r; bag().last = r.id; keep(); G = { r, list: r.steps.concat({ v: 'serve', t: '¡A la mesa!', say: '' }), i: -1, step: null, idle: 0, told: false, fade: 0, rest: 0, helping: false };
    el.steps = make('ol', 'cook-todo', el.body); G.rows = r.steps.map(s => { const li = make('li', '', el.steps); make('span', '', li, s.t); make('i', '', li); return li; }); el.acts = make('div', 'chess-acts', el.body); el.help = button('pill', el.acts, 'Ayúdame', help); el.help.title = 'Hago esta parte contigo'; el.table.setAttribute('aria-label', 'La mesa de la cocina. Enter hace lo que sigue'); next(); el.table.focus({ preventScroll: true }); el.table.style.cursor = '';
  }
  function next() {
    const q = G; q.i++; const s = q.list[q.i]; q.idle = 0; q.told = q.helping = false; q.over = false; held = false; q.step = S0.make(s, E); q.fade = 0; q.rows.forEach((li, j) => { li.className = j < q.i ? 'done' : j === q.i ? 'now' : ''; if (j === q.i) { li.setAttribute('aria-current', 'step'); li.scrollIntoView({ block: 'nearest' }); } else li.removeAttribute('aria-current'); }); el.help.disabled = s.v === 'serve'; el.help.classList.remove('main'); if (s.say) say(s.say); else say('');
  }
  const help = () => { if (!G || !G.step || G.over) return; G.helping = true; G.wait = 0; el.help.classList.remove('main'); say(one(W.help), null, 'cheer'); el.table.focus({ preventScroll: true }); };
  function finish() {
    const r = G.r, d = bag(), m = d.made[r.id], was = RECIPES.filter(q => state(q) >= 0).map(q => q.id), e = ECONOMY.kitchen, firstTime = !m, had = rolls(); d.made[r.id] = { n: (m ? m.n : 0) + 1, d: m ? m.d : GameState.today ? GameState.today() : new Date().toISOString().slice(0, 10) }; d.dish = { id: r.id }; const k = e.spoons[firstTime ? r.grand ? 'grand' : 'first' : 'again']; d.spoons += k; keep(); spoons(k); const n = firstTime ? r.grand ? e.grand : e.first : e.again; if (n) GameState.earn(n, { why: 'kitchen', say: r.name });
    if (r.own) N.pages.propia.made(r); const news = RECIPES.filter(q => state(q) === 0 && !was.includes(q.id)), over = all() && !d.real; G.end = true; el.body.replaceChildren(); const box = make('div', 'cook-end', el.body); make('h3', '', box, r.own ? r.name : firstTime ? r.promise ? 'Vale por una de verdad' : 'Tu primera vez con esta' : 'Van ' + d.made[r.id].n + ' veces'); make('p', '', box, firstTime ? r.promise ? W.promise : W.made.replace('{n}', n).replace('{k}', some(k)) : W.again.replace('{n}', n).replace('{k}', some(k))); if (news.length) make('p', 'cook-news', box, news.length > 1 ? 'Se abrieron recetas: ' + news.map(q => q.name).join(', ') + '.' : 'Se abrió una receta: ' + news[0].name + '.'); if (!had && rolls()) make('p', 'cook-news', box, W.sushi.replace('{n}', RECIPES.filter(q => q.chapter === 'sushi').length)); if (firstTime && OWN_FOOD[r.id]) make('p', 'cook-news', box, W.own.opened.replace('{x}', (OWN_FOOD[r.id].words || [W.own.make])[0]));
    const acts = make('div', 'chess-acts', box), last = () => mail('end', opened), b = over ? button('pill main', acts, W.letters.see, last) : r.own ? button('pill main', acts, OWN_FOOD[r.own].many, () => N.pages.propia.list(r.own)) : button('pill main', acts, 'Al recetario', () => cookbook(news[0] ? news[0].id : r.id)); if (over) later(9, () => { if (G && G.end) last(); }); else { if (r.own) button('pill', acts, 'Al recetario', () => cookbook(r.id)); button('pill', acts, 'Otra vez', () => start(r)); } b.focus({ preventScroll: true }); if (WOL.Cooking) WOL.Cooking.serve(r.id); ChessTable.mood('cheer', 2.4); say(one(W.taste), null, 'cheer'); later(2.6, () => say(r.end, null, 'laugh')); for (const fn of N.done) try { fn(r, firstTime); } catch (x) { console.error(x); }
  }

  /* ---------- His letters ---------- */

  const lies = () => { const s = place; if (!s) return null; const y = s.edge + 16, w = Math.min(s.room - 60, 640); return { x: s.room / 2 - w / 2, y, w, h: s.foot - (el.wide ? 22 : 8) - y }; };
  function mail(k, then, again) {
    const q = W.letters[k]; G = null; puffs = []; page('carta', W.letters.title); el.table.hidden = true; if (!post) post = WOL.makeLetter(el.root); post.show({ lines: q.lines, asks: [[again ? W.letters.back : q.go, then, true]], place: lies, wait: again ? 0 : q.wait }); later(1.15, () => sound('page')); say(again ? '' : W.letters.left, null, 'shy'); make('p', 'hint', el.body, q.hint);
  }
  // She has cooked everything: from now on every page has its recipe for a real kitchen
  function opened() { bag().real = 1; keep(); sound('win'); cookbook(RECIPES[0].id); say(W.real.first, null, 'clap'); }
  function begin() {
    const d = bag(); if (!d.hola) { mail('hello', () => { d.hola = 1; keep(); begin(); }); return; } if (tour.due()) { front(); return; } if (all() && !d.real) { mail('end', opened); return; }
    if (G && !G.end) { el.table.hidden = false; say(W.back, [[W.goOn, () => { say(G.list[G.i].say || ''); el.table.focus({ preventScroll: true }); }, true], [W.other, () => cookbook(waiting)]]); return; } cookbook(waiting);
  }

  /* ---------- The first time ----------
     What the tutorial sees and does here */

  const T = { get view() { return view; }, get G() { return G; }, get part() { return part; }, leaf: i => leaves[i], tab: k => tabs[k], shut: () => el.body.querySelector('.chess-page.closed'), book: () => cookbook(), cook: () => start(RECIPES[0]), alone() { cookbook(RECIPES[0].id); el.title.textContent = 'Recetario'; tour.plan(el.body); }, table: () => { const b = el.table.getBoundingClientRect(), k = place.k; return { x: b.left + place.x + 60 * k, y: b.top + 66 + place.y - place.edge, w: 880 * k, h: 560 * k }; } };
  function front() { G = null; puffs = []; page('front', TOURS.kitchen.name); el.table.hidden = false; tour.front(el.body, null, at => tour.start(at), count() > 0 && (() => { begin(); say(TOURS.later); })); say(tour.begun ? TOURS.hello : TOURS.kitchen.hi, null, 'cheer'); }
  function last() { G = null; puffs = []; page('front', TOURS.kitchen.end.title); el.table.hidden = false; tour.last(el.body, null, () => cookbook()); sound('win'); say(TOURS.kitchen.end.say, null, 'clap'); }
  // What it is about lies on the table
  function plate() { desk(); E.pic('board', 500, 336, 800); E.pic(RECIPES[0].art, 500, 316, 620); }

  // These make their own sound at once
  const SILENT = { blend: 1, knead: 1, chop: 1, each: 1, roll: 1 };

  /* ---------- Her hands ---------- */

  function hands() {
    const c = el.table, at = e => { const b = c.getBoundingClientRect(); return { x: (e.clientX - b.left - place.x) / place.k, y: (e.clientY - b.top - 60 - (place.y - place.edge)) / place.k }; }, live = () => G && G.step && !G.over && !G.end;
    c.addEventListener('pointerdown', e => { if (e.button || !live()) return; const q = hand = at(e); G.idle = 0; if (G.step.down(q)) { held = true; if (!SILENT[G.list[G.i].v]) sound('k-take', { at: q.x }); try { c.setPointerCapture(e.pointerId); } catch (x) { void x; } } c.focus({ preventScroll: true }); e.preventDefault(); });
    c.addEventListener('pointermove', e => { hand = at(e); if (!live()) return; if (held) G.idle = 0; G.step.move(hand, held); c.style.cursor = held ? 'grabbing' : G.step.hot && G.step.hot(hand) ? 'grab' : ''; });
    const up = e => { if (!held) return; held = false; if (live()) G.step.up(at(e)); }; c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
  }
  function key(e) {
    if (tour.on && e.key === 'Escape') return false; if (view === 'carta') return post.key(e); if (view === 'book') return book.key(e); if (N.pages[view]) { if (e.key === 'Escape') { goBack(); return true; } return !!N.pages[view].key && N.pages[view].key(e); } if (view !== 'cook') return false; if (e.key === 'Escape') { if (!G || !G.end) return false; cookbook(G.r.id); return true; } if ((e.key === 'Enter' || e.key === ' ') && document.activeElement === el.table && G && G.step && !G.over) { G.idle = 0; G.step.nudge(); return true; } return false;
  }

  /* ---------- Every frame ---------- */

  function update(dt) {
    t += dt; E.t = t; if ((beat += dt * 9) > 1e6) beat = 0; E.beat = beat | 0; for (const j of jobs.slice()) if ((j.t -= dt) <= 0) { jobs.splice(jobs.indexOf(j), 1); j.fn(); } tour.tick(dt); if (view === 'book') { book.tick(dt); if (el.lost || Shell.value('stage') < 1) bubble(); return; } bubble(); if (view === 'carta') return; if (view === 'front') { plate(); return; } if (N.pages[view]) { N.pages[view].tick(dt); return; } const q = G; if (!q || !q.step) return;
    const at = S0.BASE[q.list[q.i].at]; if (at && at.fire && !q.end) hold('k-flame', 0.8); q.fade = Math.min(1, q.fade + dt * 3.4); q.step.tick(dt); if (q.helping && !q.over && (q.wait -= dt) <= 0) { q.wait = 0.42; q.step.nudge(); }
    const li = q.rows[q.i]; if (li) li.lastChild.style.setProperty('--p', q.step.p.toFixed(3)); if (q.step.over && !q.over) { q.over = true; q.helping = false; held = false; if (q.list[q.i].v === 'serve') { finish(); } else { sound('twinkle'); if (li) li.classList.add('done'); if (Math.random() < 0.6) say(one(W.good), null, Math.random() < 0.4 ? 'clap' : 'cheer'); q.rest = 0.95; } }
    if (q.over && !q.end && (q.rest -= dt) <= 0) next(); if (q.end || q.over) { for (const p of puffs) move(p, dt); trim(); paint(); return; } q.idle += dt; if (q.idle > 14 && !q.told) { q.told = true; el.help.classList.add('main'); if (q.list[q.i].say) say(q.list[q.i].say); } for (const p of puffs) move(p, dt); trim(); paint();
  }
  const move = (p, dt) => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += p.w * dt; }, trim = () => { puffs = puffs.filter(p => p.t < p.life); };
  function desk() { const c = el.table.getContext('2d'), k = place.k * dpr; E.font = E.font || getComputedStyle(document.body).fontFamily; E.c = c; E.ox = place.x * dpr; E.oy = (60 + place.y - place.edge) * dpr; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, el.table.width, el.table.height); c.setTransform(k, 0, 0, k, E.ox, E.oy); c.globalAlpha = 1; return c; }
  function paint() {
    const c = desk(), k = place.k * dpr, q = G; q.step.draw();
    // Where to touch, when she waits for a while: a trail of small lights
    if (!q.over && !held && q.idle > 3.2 && q.step.hint) { const h = q.step.hint(), a = Math.min(1, (q.idle - 3.2) * 1.5); if (h) { const f = t * 0.7 % 1; if (h.turn) { const [x, y, rx, ry] = h.turn; for (let i = 0; i < 12; i++) { const g = t * 3 - i * 0.19; E.letters(i ? '·' : '*', x + Math.cos(g) * rx, y + Math.sin(g) * ry, i ? 28 : 34, '#ffe29a', a * (1 - i / 12)); } } else if (h.tx !== undefined) for (let i = 0; i < 12; i++) { const g = Math.min(1, Math.max(0, f * 1.5 - i * 0.045)), x = h.x + (h.tx - h.x) * g, y = h.y + (h.ty - h.y) * g - (h.flat ? 0 : Math.sin(g * Math.PI) * 46); E.letters(i ? '·' : '*', x, y, i ? 28 : 34, '#ffe29a', a * (1 - i / 12) * (f * 1.5 > 1.4 ? 0 : 1)); } else for (let i = 0; i < 12; i++) { const g = i / 12 * Math.PI * 2, r = 30 + 26 * (h.hold ? 1 - f : f); E.letters('·', h.x + Math.cos(g) * r, h.y + Math.sin(g) * r * 0.8, 28, '#ffe29a', a * (h.hold ? 0.9 : 1 - f)); } } }
    for (const p of puffs) E.letters(p.g, p.x, p.y, p.s, p.c, Math.min(1, (1 - p.t / p.life) * 1.6) * (p.w ? 0.95 : 0.55)); if (q.fade < 1) { c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'destination-in'; c.globalAlpha = q.fade; c.fillRect(0, 0, el.table.width, el.table.height); c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1; }
  }

  // For crockery.js
  N.pages = {}; N.kit.parts = { W, SPOON, make, button, bag, keep, count, say, sound, one, page, spoons, desk, cookbook, start, spot, later, el: () => el };
  A.plate = bag().plate || null; A.board = bag().board || null; A.knife = bag().knife || null;

  N.open = function (id) {
    if (Stage.on) return false; waiting = id || null; return Stage.open('cocina', {
      hush: true, build, open() { ChessTable.reset(); ChessTable.decor = null; ChessTable.seat('him', first); first = false; ChessTable.bare = true; size(innerWidth, innerHeight); begin(); }, close() { if (tour.on) { tour.stop(); G = null; } ChessTable.bare = false; if (N.pages[view]) N.pages[view].shut(); if (post) post.hide(); say(''); jobs = []; if (view === 'book' && book) book.close(); held = false; if (G && G.end) G = null; },
      draw(fb, S, dt) { ChessTable.draw(fb, S, dt); if (view === 'book') book.draw(fb, S); else if (view === 'carta') post.draw(fb, dt); else if (N.pages[view] && N.pages[view].draw) N.pages[view].draw(fb, S, dt); }, update, size, key
    });
  };
  // They stand at the stove: may the book come up now?
  N.seated = () => !(Panels.current || Stage.on || !Cabin.mine || Cabin.decorating || Weather.cover) && N.open();
  N.close = () => Stage.close(); Object.defineProperty(N, 'made', { get: count }); Object.defineProperty(N, 'fresh', { get: () => !count() }); Object.defineProperty(N, 'now', { get: () => ({ tour, view, G, el, book, place }) });
  return N;
})();
