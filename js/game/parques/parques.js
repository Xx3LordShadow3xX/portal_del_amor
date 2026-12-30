/* ========================================
   PARQUÉS
   An evening round the board, on a blanket by the lake of the Noche Estrellada. A small picnic with a lantern on
   the bank is the way in (at the end of this file); from there one sits down on the blanket (lake.js).

     Parques.here()     can it be opened just now?       Parques.open()   Parques.close()
     Parques.pottery(names)     what she has made of clay, to stand on the blanket too (picnic.js)
     Parques.on         she sits at the board            Parques.now      for the tests
     Parques.pages[name] = kit => {...}      other pages of the card: the basket (basket.js), the notebook (moments.js)

   The page lies on the stage (js/ui/stage.js), the picture behind it is alive. What is kept: store.js. A game from the
   first throw to the last: match.js. What is seen of it on the board: show.js. What everybody says: js/data/parques.js.
   ======================================== */

const Parques = (function () {
  const N = { on: false, pages: {} }, HOME = 'starry-romance', VIEW = 'starry-blanket', calm = matchMedia('(prefers-reduced-motion: reduce)'), one = l => l[Math.random() * l.length | 0], clamp = (v, a, b) => Math.max(a, Math.min(b, v)), D = PARQUES, W = D.words;
  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; }, button = (cls, parent, text, fn) => { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; }, svg = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
  const DIE = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path fill-rule="evenodd" d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4Zm1.500 3.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm7 7a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm-3.500-3.500a2 2 0 1 0 0 4 2 2 0 0 0 0-4Z"/></svg>', HEART = '♥︎';
  let el = null, B = null, X = null, M = null, S = null, V = null, view = '', goBack = null, leave = 0, quiet = 0, shut = 0, jobs = [], n = 4, tour = null, speaker = 'he', since = 0, grip = null, wants = null, portraits = [], worn = '', bites = 5, keyed = false, end = null, guest = '';
  const bag = () => ParquesBag, later = (s, fn) => jobs.push({ t: s, fn }), sound = (name, x, o) => { if (Weather.scene) Weather.scene.S.sound(name, Object.assign({ x: x === undefined ? 0.6 : x }, o)); };

  /* ---------- Who sits down with them ---------- */

  const here = who => WOL.Pack.order.includes(who) ? WOL.Pack.has(who) : !!ParquesGuests.ALL[who], everybody = () => WOL.Pack.list().concat(ParquesGuests.order);
  function mixed(l) { l = l.slice(); for (let i = l.length - 1; i > 0; i--) { const j = Math.random() * (i + 1) | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; }
  // she and he on their places, then those she has chosen, then whoever is free
  function company(n, picked) { const list = (picked || []).filter(here).slice(0, n - 2); for (const w of everybody()) if (list.length < n - 2 && !list.includes(w)) list.push(w); const who = []; who[ParquesView.hers(n)] = 'she'; who[ParquesView.his(n)] = 'he'; for (const j of n === 6 ? [0, 5, 1, 4] : [0, 3]) who[j] = list.shift(); return who; }
  const nameOf = who => who === 'she' ? W.you : who === 'he' ? W.him : ParquesGuests.ALL[who] ? ParquesGuests.ALL[who].name : CHARACTERS[who].name, SHORT = { rana: 'rana', pajarita: 'pajarita', chiguiro: 'chigüiro', muneco: 'muñeco' };
  // How they call each other to their faces, and "de" with an article: una de la rana, una del chigüiro
  const calls = (who, by) => who === 'she' ? D.who[by].call : who === 'he' ? ParquesGuests.ALL[by] ? 'vecino' : 'papi' : SHORT[who] || nameOf(who), brief = who => within(who).replace(/ (del?|de la) .*$/, ''), within = who => who === 'he' ? 'él' : ParquesGuests.ALL[who] ? nameOf(who).replace(/^(El|La)/, a => a.toLowerCase()) : nameOf(who);
  const fill = (text, name) => text.replace(/\{x\}/g, (_, i) => /(^|[.!?…]\s+|[¡¿])$/.test(text.slice(0, i)) ? name[0].toUpperCase() + name.slice(1) : name).replace(/\bde el\b/g, 'del');
  const recent = {}; function pick(key, l) { const old = recent[key] || (recent[key] = []), free = l.filter(t => !old.includes(t)), t = one(free.length ? free : l); old.push(t); while (old.length > Math.min(l.length - 1, Math.ceil(l.length * 0.7))) old.shift(); return t; }
  const line = (who, when, x) => { const l = D.who[who] && D.who[who].say[when]; return l ? fill(pick(who + '.' + when, l), x ? calls(x, who) : '') : ''; };

  /* ---------- The page ---------- */

  function build(root) {
    el = { root }; el.board = make('canvas', 'parques-board', root); el.board.setAttribute('role', 'img'); el.board.tabIndex = -1; el.say = make('div', 'chess-say', root); el.words = make('p', '', el.say); el.words.setAttribute('role', 'status'); el.asks = make('div', 'chess-asks', el.say); el.asks.hidden = true; el.toasts = make('div', 'parques-toasts', root); el.card = make('aside', 'chess-card', root);
    const top = make('header', 'chess-top', el.card); el.back = button('round chess-back', top, '', () => goBack && goBack()); el.back.setAttribute('aria-label', 'Volver'); el.back.title = 'Volver'; el.back.innerHTML = svg('M14.500 5.500 8 12l6.500 6.500'); el.title = make('h2', '', top); el.coins = make('span', 'chess-crowns parques-coins', top); el.coins.title = 'Daditos'; el.coins.innerHTML = DIE + '<b></b>'; const x = button('round', top, '', () => Stage.close()); x.setAttribute('aria-label', 'Dejar de jugar'); x.title = 'Cerrar'; x.innerHTML = svg('m6.500 6.500 11 11M17.500 6.500l-11 11');
    el.body = make('div', 'chess-body', el.card); Shell.pane({ el: el.card, name: 'parques', radius: 26, alpha: () => Shell.value('stage') }, [-0.07, -0.09, -0.04], 0.2);
    B = new ParquesBoard(el.board, { n }); X = new ParquesShow(B, { sound });
    tour = WOL.makeTour({ name: 'parques', root, card: el.card, K: T, say: (t, a, m) => say(t, a, m), surface: e => e === el.board || e.classList.contains('stage-page'), table: () => el.board, help: '.parques-main', bag: () => ParquesBag.bag(), keep: () => ParquesBag.keep(), done: last }); hands(); for (const k in N.pages) if (typeof N.pages[k] === 'function') N.pages[k] = N.pages[k](kit);
  }
  const coins = plus => { el.coins.lastElementChild.textContent = ParquesBag.coins; if (plus) { const s = make('span', 'chess-plus', el.coins, '+' + plus); s.addEventListener('animationend', () => s.remove()); el.coins.append(el.coins.querySelector('b')); } };
  function gain(n) { if (ParquesBag.earn(n)) { coins(n); sound('pq-coin', 0.2, { step: Math.random() * 3 | 0 }); } }
  function page(name, title, back) {
    const old = view; view = name; goBack = back || null; el.title.textContent = title; el.back.hidden = !back; el.body.replaceChildren(); el.body.className = 'chess-body ' + name; el.body.scrollTop = 0; el.main = el.list = el.hint = null; portraits = []; if (old !== name && N.pages[old] && N.pages[old].leave) N.pages[old].leave(); el.root.classList.toggle('reading', name === 'book'); if (name !== 'game' && M) { M.end(); M = null; } if (grip) letgo(false); end = null; if (name !== 'basket') ParquesBag.tryOn(); dress(); coins();
  }
  // What she has chosen, or only looks at in the basket, lies on the blanket
  function dress() {
    if (!S || !B) return; const P = ParquesBag, a = P.with('boards'), b = P.with('pieces'), c = P.with('dice'), d = P.with('cups'); if (B.board !== a) { B.board = a; B.base = null; } B.set = b; B.bones = c; X.look = d; B.touch(); const key = ['cloths', 'lamps', 'baskets'].map(k => P.with(k)).join(); if (worn !== key) { worn = key; S.table.renew(); }
  }
  const big = (parent, main, a, b, fn) => { const q = button('chess-big' + (main ? ' main' : ''), parent, '', fn); make('b', '', q, a); if (b) make('span', '', q, b); return q; }, list = l => l.length > 1 ? l.slice(0, -1).join(', ') + (/^h?i/i.test(l[l.length - 1]) ? ' e ' : ' y ') + l[l.length - 1] : l[0] || '';

  /* ---------- On the blanket ---------- */

  function show(g, turn) { B.put(g ? g.places.map(l => l.slice()) : B.seats.map(() => [-1, -1, -1, -1]), true); X.clear(); const lie = g && g.places.some(l => l.some(s => s >= 0)) ? X.ends() : [[-0.4, 4.9], [1.7, 5.9]].map(([x, z]) => ({ x, z: z + (n === 6 ? 2.4 : 0) })); B.dice = lie.map((q, i) => ({ v: g && g.dice ? g.dice[i] : i ? 1 : 5, x: q.x, z: q.z, yaw: i ? -0.36 : 0.5 })); X.cup.full = false; X.put(turn === undefined ? ParquesView.hers(n) : turn); }
  function home(quietly) {
    page('home', W.title); const k = ParquesBag.game, first = !ParquesBag.count('played') && !k; if (k) seat(k.g.n, k.who); else if (ParquesView.who.length !== n) seat(n, company(n)); show(k && k.g, k ? k.g.turn : undefined);
    if (k) { const b = big(el.body, true, W.go, 'Con ' + list(k.who.filter(w => w !== 'she' && w !== 'he').map(within).concat('él')), () => resume()); big(el.body, false, W.again, W.playMore, () => setup()); b.focus({ preventScroll: true }); } else big(el.body, true, W.play, W.playMore, () => setup()).focus({ preventScroll: true });
    const ways = make('div', 'chess-ways', el.body), done = D.moments.filter(m => ParquesBag.has(m.id)).length; if (N.pages.book) big(ways, false, W.book, done ? done + ' de ' + D.moments.length : 'Las primeras veces', () => N.pages.book.open()).dataset.page = 'book'; if (N.pages.basket) big(ways, false, W.box, 'Tablero, fichas y más', () => N.pages.basket.open()).dataset.page = 'basket';
    if (!quietly && !tour.on) say(k ? pick('waits', W.waits) : pick('open', W.open)); tour.link(el.body, () => tour.start(0, true)); void first;
  }
  // Another table, with others: the evening is laid out anew
  function seat(m, who) { if (m === n && ParquesView.who.join() === who.join() && S && Weather.current === VIEW) return; n = m; ParquesView.n = n; ParquesView.who = who; Weather.start(VIEW); enter(); }
  function enter() { S = Weather.scene.S; V = S.table.V; worn = ['cloths', 'lamps', 'baskets'].map(k => ParquesBag.with(k)).join(); if (B.n !== n) B.set_(n); size(); }

  /* ---------- Who plays, and how ---------- */

  // Four play with four pieces, six with two: that is how both fit in an evening. The other way is a choice
  const short = m => m === 6 ? !ParquesBag.table.long : ParquesBag.table.house.dos;
  function setup() {
    page('table', W.play, () => home(true)); const t = ParquesBag.table, body = el.body; let who = t.who.filter(here); const keep = () => { t.who = who.slice(0, 4); ParquesBag.keep(); };
    const ways = make('div', 'chess-ways', body), sizes = [[4, W.four, W.fourMore], [6, W.six, W.sixMore]].map(([m, a, b]) => { const q = big(ways, false, a, b, () => { if (t.n === m) return; t.n = m; ParquesBag.keep(); sound('pq-set'); tell(); }); q.dataset.n = m; return q; });
    make('h3', '', body, W.rivals); const grid = make('div', 'chess-foes', body); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', W.rivals); const tiles = {};
    for (const w of everybody()) { const b = tiles[w] = button('chess-foe', grid, '', () => { const i = who.indexOf(w); if (i >= 0) who.splice(i, 1); else { while (who.length > t.n - 3) who.shift(); who.push(w); } keep(); sound('pq-pick'); say(nameOf(w) + ': ' + D.who[w].way[0].toLowerCase() + D.who[w].way.slice(1), null, null); tell(); }); b.setAttribute('role', 'checkbox'); if (ParquesGuests.ALL[w]) { const [a, h] = KitchenArt.size(ParquesGuests.ALL[w].art), c = art(b, ParquesGuests.ALL[w].art, Math.round(46 * Math.min(1, a / h * 1.05))); c.classList.add('own'); } else { const c = make('canvas', '', b); c.setAttribute('aria-hidden', 'true'); portraits.push([c, w]); } make('span', '', b, SHORT[w] ? SHORT[w][0].toUpperCase() + SHORT[w].slice(1) : nameOf(w)); }
    { const b = button('chess-foe any', grid, '', () => { who = mixed(everybody()).slice(0, t.n - 2); keep(); sound('pq-slide'); tell(); }); make('i', '', b, '?'); make('span', '', b, W.surprise); } const hint = make('p', 'hint', body);
    make('h3', '', body, W.house); const box = make('div', 'parques-rules', body), sw = (get, set, a, b) => { const q = button('parques-rule', box, '', () => { set(!get()); ParquesBag.keep(); sound('switch'); tell(); }); q.setAttribute('role', 'switch'); const d = make('div', '', q); make('b', '', d, a); make('span', '', d, b); make('i', '', q, HEART); q.now = get; return q; };
    const all = [sw(() => t.pairs, v => { t.pairs = v; }, W.pairs, W.pairsMore), sw(() => short(t.n) !== (t.n === 6), v => { if (t.n === 6) t.long = v; else t.house.dos = v; }, '', ''), ...['todas', 'premio', 'soplar'].map(k => sw(() => t.house[k], v => { t.house[k] = v; }, W.rules[k][0], W.rules[k][1]))];
    const foot = make('div', 'parques-go', body), go = big(foot, true, W.start, '', () => { sound('pq-set'); begin(t.n, company(t.n, who.length < t.n - 2 ? who.concat(mixed(everybody().filter(w => !who.includes(w)))) : who)); }), more = make('span', '', go);
    function tell() { while (who.length > t.n - 2) who.shift(); for (const q of sizes) q.setAttribute('aria-pressed', +q.dataset.n === t.n); for (const w in tiles) tiles[w].setAttribute('aria-checked', who.includes(w)); hint.textContent = W.left(t.n - 2 - who.length); for (const q of all) q.setAttribute('aria-checked', !!q.now()); { const [a, b] = W.rules[t.n === 6 ? 'cuatro' : 'dos'], q = all[1]; q.querySelector('b').textContent = a; q.querySelector('span').textContent = b; } more.textContent = 'Son como ' + W.time[t.n][short(t.n) ? 1 : 0]; } tell(); sizes[t.n === 6 ? 1 : 0].focus({ preventScroll: true });
  }

  /* ---------- The game ---------- */

  function begin(m, who) { const t = ParquesBag.table, hers = ParquesView.hers(m), g = ParquesRules.create({ n: m, pairs: t.pairs, house: Object.assign({}, t.house, { dos: short(m) }), first: ParquesBag.count('played') ? Math.random() * m | 0 : hers }); seat(m, who); show(g, g.turn); play({ g, who }); M.keep(); say(line('he', 'turn') && one(['Que gane quien más se ría.', 'Listos todos. Sin trampas, ¿sí? Ya saben a quién miro.', 'A jugar se dijo. Y a comer también.'])); }
  function resume() { const k = ParquesBag.game; if (!k) { setup(); return; } seat(k.g.n, k.who); show(k.g, k.g.turn); play(k); }
  function play(k, lesson) {
    if (M) { M.end(); M = null; } page('game', '', lesson ? null : () => { home(true); say(W.kept); }); X.clear(); const C = B.seats, h = ParquesView.hers(n);
    el.main = button('chess-big main parques-main', el.body, '', () => { if (!M) return; if (M.wait === 'roll') cast(); else M.enter(); }); make('b', '', el.main); make('span', '', el.main); el.list = make('ul', 'parques-seats', el.body); el.rows = []; for (let i = 0; i < n; i++) { const j = (h + i) % n, q = make('li', '', el.list), chip = make('i', '', q, HEART); chip.style.color = ParquesPieces.COLORS[C[j]].hex; make('b', '', q, nameOf(k.who[j])); const s = make('span', '', q); for (let a = 0; a < k.g.places[j].length; a++) make('em', '', s, HEART); el.rows[j] = q; }
    const acts = make('div', 'chess-acts', el.body); el.hint = button('pill parques-hint', acts, W.hint, () => { const a = M && M.hint(); if (!a) return; const why = W.why[a.why], x = a.with ? a.with === 'he' ? W.whose.he : fill(W.whose.it, within(a.with)) : ''; say(fill(why, x), null, null); sound('pq-pick'); });
    if (!lesson) { make('h3', '', el.body, W.speedName); const row = make('div', 'tabs parques-speed', el.body); row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', W.speedName); const all = W.speed.map((name, i) => { const b = button('chip', row, name, () => { ParquesBag.speed = i; sound('switch'); all.forEach((q, a) => q.setAttribute('aria-checked', a === i)); }); b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', i === ParquesBag.speed); return b; }); button('tour-again', el.body, W.leave, () => goBack()); }
    bites = 5 + Math.random() * 6 | 0; M = new ParquesMatch(Object.assign({ B, W: X, hear: (name, x, o) => typeof x === 'number' ? X.hear(name, x, o) : sound(name, 0.62, o), say: talk, changed: told, gain: lesson ? () => {} : gain, moment: lesson ? () => {} : moment, note, over, game: !lesson, fixed: !!lesson }, k, lesson)); told(); el.main.focus({ preventScroll: true });
  }
  const cast = aim => { if (M && M.throw(aim || { auto: true })) keyed = keyed && !aim; };
  // What the card says: whose turn it is, what can be done, and how far everybody is
  let lastTurn = -1; function told() {
    if (view !== 'game' || !M) return; const g = M.g, b = el.main, [a, s] = b.children, w = M.wait, who = M.turn, t = M.mine; el.title.textContent = t ? W.yours : W.others(brief(who)); let p = '', q = '';
    if (!t) { p = W.others(brief(who)); q = (g.turn + 1) % n === M.her ? W.wait : W.watch; } else if (w === 'roll' || !w) { p = W.roll; q = g.tries ? W.tries[3 - g.tries] : keyed ? 'Con Enter' : W.rollMore; } else if (w === 'crown') { p = W.crown; q = W.crownMore; } else { const aim = X.aim; p = aim ? W.here(aim.to - aim.from) : X.picked ? W.to : W.move; q = keyed ? W.keys : X.picked ? W.toMore : W.moveMore; } a.textContent = p; s.textContent = q; b.classList.toggle('waits', !w); b.setAttribute('aria-disabled', !w); el.hint.disabled = !(w === 'move' || w === 'crown');
    el.rows.forEach((r, j) => { r.classList.toggle('now', j === g.turn); const top = M.P.steps; M.shown[j].forEach((v, k) => { r.lastChild.children[k].className = v < 0 ? '' : v >= top ? 'sky' : 'out'; }); const l = M.shown[j], up = l.filter(v => v >= top).length, out = l.filter(v => v >= 0 && v < top).length; r.title = up + ' en el cielo, ' + out + ' en camino, ' + (l.length - up - out) + ' en la jaula'; });
    if (g.turn !== lastTurn) { lastTurn = g.turn; if (M.game && !t && --bites <= 0) { bites = 7 + Math.random() * 8 | 0; later(0.8, snack); } if (M.game && t && g.pairs && ParquesRules.done(g, M.her) && !M.tale.mate) { M.tale.mate = 1; say(W.mate); } } el.board.setAttribute('aria-label', el.title.textContent + '. ' + el.rows.map((r, j) => nameOf(M.who[j]) + ': ' + r.title).join('. '));
  }
  const LOUD = ['eat', 'hurt', 'sky', 'crown', 'spare', 'win', 'lose', 'herEat', 'herHurt', 'herSky', 'herCrown'], GLAD = ['pair', 'out', 'eat', 'sky', 'crown', 'win'];
  const it = who => { const s = S && S.table.seats.find(q => q.who === who); return s && s.it; };
  function talk(who, when, x) { if (who === 'she') { x = null; who = 'he'; when = 'her' + when[0].toUpperCase() + when.slice(1); } if (el.say.classList.contains('on') && since < 1.6 && !LOUD.includes(when)) return; const text = line(who, when, x); if (!text) return; say(text, null, when === 'spare' || when === 'herHurt' ? 'shy' : GLAD.includes(when) ? 'glad' : null, who); if (when === 'herSky' || when === 'herCrown') cheer('she'); }
  function cheer(who, s) { const p = it(who); if (!p) return; if (who === 'she' || who === 'he') p.pose('cheering', { seconds: 0.4, then: [s || 1.3, 'standing'] }); else p.hop(1); }
  function note(kind) { say(kind === 'blow' ? pick('blow', W.blow) : W.lost[kind]); }
  // Something for the first time: into the notebook, a few hearts and daditos, and he says so
  function moment(id) { if (!ParquesBag.first(id)) return; const E = ECONOMY.parques, m = D.moments.find(q => q.id === id); GameState.earn(E.page, { why: 'parques', say: titleOf(m) }); gain(E.coins.page); later(0.9, () => { sound('pq-new', 0.3); toast(titleOf(m)); if (view === 'game') later(1.6, () => { if (since > 2) say(pick('fresh', D.bookWords.fresh)); }); }); const got = []; if (D.moments.filter(q => !q.who).every(q => ParquesBag.has(q.id))) got.push(...ParquesBag.give('momentos')); if (ParquesBag.all()) got.push(...ParquesBag.give('cuaderno')); if (got.length) later(3.4, () => { const [p, i] = got[0]; sound('pq-buy'); say('Llenaste ' + (p === 'pieces' ? 'el cuaderno' : 'tus momentos') + '. Mira en la canasta: ' + D.shop[p].things[i] + '.'); }); }
  const titleOf = m => m.who ? m.name || 'A ' + within(m.who) : m.name;
  // Three at a time; when there are more, the last one says how many are waiting in the notebook
  function toast(text) { const l = el.toasts.children; if (l.length > 2) { const m = el.toasts.lastElementChild, n = (+m.dataset.more || 1) + 1; m.dataset.more = n; m.lastChild.textContent = fill(D.bookWords.more, String(n)); return; } const t = make('p', 'fish-toast', el.toasts); t.innerHTML = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4.500h11.500A2.500 2.500 0 0 1 19 7v12.500H7.500A2.500 2.500 0 0 1 5 17V4.500Zm4 4v2h6v-2H9Zm0 4v2h4v-2H9Z"/></svg>'; t.append(text); t.addEventListener('animationend', () => t.remove()); }
  // Between two turns somebody has a bite. Crumbs fly, and the dish jumps a little
  function snack() { if (view !== 'game' || !M || M.mine) return; const l = M.who.filter(w => w !== 'she'), who = one(l), f = one(S.table.food.filter(q => /bread|cheese|fruit|thermos/.test(q.name) || !/^pq-/.test(q.name))), p = f && V.at(f.nx, f.nz); if (!p) return; sound('pq-snack', p.x / innerWidth); f.jump = 1; X.burst((p.x - V.x0) * V.dpr, (p.y - 18) * V.dpr, 'dust', 8, 0.8); const q = it(who); if (q && q.hop) q.hop(0.5); if (since > 2.5) talk(who, 'snack'); }

  /* ---------- It is over ---------- */

  function over(m) {
    const g = m.g, her = m.her, team = g.pairs ? ParquesRules.teams(g.n) : null, won = g.win === her || !!team && team[g.win] === team[her], E = ECONOMY.parques, k = g.n === 6 ? g.house.dos ? 1 : E.long : g.house.dos ? E.short : 1, hearts = Math.round((won ? E.win : E.end) * k), top = m.who[g.win]; M = null; m.end(); ParquesBag.game = null; const P = ParquesBag; P.count('played', 1); if (won) P.count('won', 1); if (g.n === 6) P.count('six', 1); if (won && team) P.count('team', 1);
    page('end', won ? team ? D.end.team : pick('won', D.end.won) : team ? D.end.teamLost : D.end.lost(brief(top)), () => home(true)); end = { t: 0, won }; GameState.earn(hearts, { why: 'parques', say: W.title }); gain(won ? E.coins.win : E.coins.end); if (g.n === 6) moment('seis'); if (won && !team) moment('ganar'); if (won && team) moment('pareja'); if (won) for (const w of m.who) if (w !== 'she' && !(team && w === 'he')) { P.beat(w); if (D.moments.some(q => q.who === w)) moment('con-' + w); }
    sound(won ? 'pq-win' : 'pq-end'); if (won) { cheer('she', 3); if (team) cheer('he', 3); } else for (const s of S.table.seats) if (s.j === g.win) cheer(s.who, 3); for (const s of S.table.seats) if (s.who !== 'she' && s.who !== 'he') later(0.4 + Math.random() * 1.4, () => s.it.hop(0.9));
    later(0.5, () => { if (won) talk('he', 'lose', 'she'); else talk(top, 'win'); }); later(5.2, () => { if (view !== 'end') return; const l = m.who.filter(w => w !== 'she' && w !== 'he' && w !== top); if (won) talk(one(l), 'lose', 'she'); else if (top !== 'he') talk('he', 'other'); else say(one(D.end.gentle)); });
    const st = g.stats, times = D.end.times, dl = make('dl', 'parques-sums', el.body), row = (a, b) => { make('dt', '', dl, a); make('dd', '', dl, b); }, tally = (f, a, none) => list(m.who.map((w, j) => [w, f(j)]).filter(q => q[1]).map(([w, v]) => a + within(w) + ' ' + times(v))).replace(/^./, a => a.toUpperCase()) || none; const pays = make('p', 'parques-pay'); pays.innerHTML = '+' + hearts + ' ' + HEART + ' <span>+' + (won ? E.coins.win : E.coins.end) + ' ' + DIE + '</span>'; dl.before(pays);
    row(D.end.eaten, tally(j => st.ate[her][j], 'a ', D.end.nobody)); row(D.end.got, tally(j => st.ate[j][her], '', D.end.none)); row(D.end.throws, times(st.throws[her])); row(D.end.pairs, times(st.pairs[her])); if (st.best) { const b = st.best; row(D.end.best, (m.who[b.j] === 'she' ? 'Fue tuyo' : fill('Fue de {x}', within(m.who[b.j]))) + ': ' + b.a + ' y ' + b.b + ', ' + D.end.what[b.what]); }
    const again = big(el.body, true, D.end.more, 'Con los mismos', () => { const t = ParquesBag.table; if (t.n !== g.n) t.n = g.n; const who = m.who.slice(); sound('pq-set'); begin(g.n, who); }); big(el.body, false, D.end.back, '', () => home(true)); again.focus({ preventScroll: true });
  }
  // Stars and hearts over the board while they celebrate
  function party(dt) { end.t += dt; if (!end.won || end.t > 6) return; if ((end.next = (end.next || 0) - dt) <= 0) { end.next = 0.22 + Math.random() * 0.3; const p = B.at((Math.random() - 0.5) * B.P.reach * 1.6, (Math.random() - 0.5) * B.P.reach * 1.6); X.burst(p.x, p.y - X.px * (1 + Math.random() * 4), Math.random() < 0.4 ? 'heart' : 'star', 9, 1.3); } }

  /* ---------- Her hand ----------
     On the board: the cup is taken, shaken and let go; a piece is touched and then a heart, or carried there */

  const inside = e => ({ x: e.clientX, y: e.clientY });
  function hands() {
    const c = el.board; c.addEventListener('pointerdown', e => { if (e.button || !M || view !== 'game' || grip) return; const { x, y } = inside(e); keyed = false; if (M.wait === 'roll' && X.onCup(x, y) && X.grab(x, y)) { grip = { id: e.pointerId, cup: true }; hold(e); return; } if (M.wait !== 'move' && M.wait !== 'crown') return; const l = X.landAt(x, y), p = X.pieceAt(x, y); if (l && (!p || X.nearer(x, y, l, p))) { M.go(l); return; } if (p) { M.pick(p.j, p.k, !!(X.picked && X.picked.k === p.k)); if (M && M.wait === 'move') { grip = { id: e.pointerId, x, y, j: p.j, k: p.k }; hold(e); } return; } M.unpick(); });
    c.addEventListener('pointermove', e => { if (view !== 'game' || !M) { c.style.cursor = ''; return; } const { x, y } = inside(e); if (grip && e.pointerId === grip.id) { if (grip.cup) { for (const q of e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]) X.drag(q.clientX, q.clientY); return; } if (!grip.on && Math.hypot(x - grip.x, y - grip.y) > 7 && M.wait === 'move') { grip.on = true; X.take(grip.j, grip.k, grip.x, grip.y); } if (grip.on) { const was = X.aim; X.carry(x, y); if (X.aim !== was) { if (X.aim) sound('pq-slide', x / innerWidth); told(true); } } return; }
      const w = M.wait, l = w === 'move' ? X.landAt(x, y) : null, q0 = w === 'move' || w === 'crown' ? X.pieceAt(x, y) : null, p = l && q0 && X.nearer(x, y, l, q0) ? null : q0; if ((X.hover && X.hover.k) !== (p && p.k)) { X.hover = p; B.touch(); } if (!keyed && l !== X.aim && (l || X.lands.length > 1)) { X.aim = l; told(true); } c.style.cursor = w === 'roll' && X.onCup(x, y) ? 'grab' : p || l ? 'pointer' : ''; });
    c.addEventListener('pointerup', e => { if (grip && e.pointerId === grip.id) letgo(true); }); c.addEventListener('pointercancel', () => letgo(false)); c.addEventListener('lostpointercapture', () => { if (grip) letgo(false); }); addEventListener('blur', () => { if (grip) letgo(false); }); c.addEventListener('pointerleave', () => { X.hover = null; });
  }
  function hold(e) { e.preventDefault(); try { el.board.setPointerCapture(e.pointerId); } catch (q) { /* a pen that is gone already */ } el.board.style.cursor = 'grabbing'; }
  function letgo(done) {
    const q = grip; grip = null; if (!q) return; el.board.style.cursor = ''; if (q.cup) { const r = X.drop(); if (!r) return; if (!done) { X.cup.free = true; X.home(); return; } cast(r === 'tap' ? null : r); return; } if (!q.on) return; const l = X.let(); if (done && l && M && M.wait === 'move') M.go(l, true); else { if (l) B.man(q.j, q.k).busy = false; X.aim = null; told(true); }
  }

  /* ---------- What he and the others say ---------- */

  // The bubble stands where it hides nobody's face: beside whoever speaks, and out of the way of the board
  function say(text, asks, mood, who) {
    if (tour && tour.on && !tour.mine) return; if (view === 'book' && !(tour && tour.on)) text = ''; speaker = who || 'he'; el.asks.replaceChildren(); el.asks.hidden = !asks; if (asks) for (const [name, fn, main] of asks) button('chess-ask' + (main ? ' main' : ''), el.asks, name, fn); el.words.textContent = text; el.say.classList.toggle('on', !!text); el.say.classList.remove('fresh'); void el.say.offsetWidth; el.say.classList.add('fresh'); since = 0; shut = text && !asks && !(tour && tour.on) ? 3.2 + text.length * 0.055 : 0; quiet = 26 + Math.random() * 24;
    if (text && S) { const p = it(speaker); if (p && (mood === 'laugh' || mood === 'glad') && speaker === 'he') p.laugh(1.1); else if (p && mood === 'glad') p.hop(0.6); } spot2 = null; bubble();
  }
  let spot2 = null; function heads() { const kx = innerWidth / S.cols, ky = innerHeight / S.rows, out = []; for (const s of S.table.seats) { const a = s.it.anchor(s.who === 'he' ? 'his-head' : s.who === 'she' ? 'her-head' : 'head'); if (!a) continue; const r = V.HW * (s.who === 'he' || s.who === 'she' ? 0.24 : 0.3), x = a.x * kx, y = a.y * ky; out.push({ who: s.who, x, y, r }); } return out; }
  function bubble() {
    if (!el || !S || !V || !el.say.classList.contains('on')) return; const w = el.say.offsetWidth, h = el.say.offsetHeight; if (view === 'book') { const b = N.pages.book.rect; el.say.style.left = Math.round((b ? b.x + b.w / 2 : innerWidth * 0.6) - w / 2) + 'px'; el.say.style.top = Math.round(innerHeight - h - 12) + 'px'; return; }
    el.say.style.maxWidth = V.card ? Math.min(310, innerWidth * 0.24) + 'px' : '70vw'; const l = heads(), me = l.find(q => q.who === speaker) || l[0]; if (!me) return; const key = [w, h, speaker, me.x / 6 | 0].join(); if (spot2 && spot2.key === key) return; const from = V.card ? V.card.left + V.card.width + 12 : 10, to = innerWidth - w - 12, cut = (x, y, a, b, c, d) => Math.max(0, Math.min(x + w, c) - Math.max(x, a)) * Math.max(0, Math.min(y + h, d) - Math.max(y, b)), board = { a: V.X - V.HW * 0.8, b: V.Y - V.HH * 0.94 }; let best = null, low = 1e12;
    for (const side of [-1, 1]) for (const up of [-1.1, -0.75, -0.4, 0, 0.4]) { const x0 = me.x + side * me.r * 1.05 - (side < 0 ? w : 0), y0 = me.y + up * h - (up < -1 ? me.r : 0), x = clamp(x0, from, to), y = clamp(y0, 10, innerHeight - h - 12); let c = (Math.abs(x - x0) + Math.abs(y - y0)) * 60 + Math.abs(up + 0.6) * 500 + (side > 0 ? 200 : 0) + 0.45 * cut(x, y, board.a, board.b, V.X + V.HW * 0.8, V.Y); for (const q of l) c += 7 * cut(x, y, q.x - q.r, q.y - q.r, q.x + q.r, q.y + q.r * 0.9); const cup = X.cup; if (M && M.wait === 'roll') { const cx = cup.x / V.dpr + V.x0, cy = cup.y / V.dpr; c += 5 * cut(x, y, cx - 60, cy - 60, cx + 60, cy + 60); } if (c < low) { low = c; best = { x, y, side }; } }
    spot2 = { key }; el.say.classList.toggle('from-left', best.side > 0); el.say.style.left = Math.round(best.x) + 'px'; el.say.style.top = Math.round(best.y) + 'px';
  }

  /* ---------- Every frame ---------- */

  function size() {
    if (!S || !el) return; V = S.table.V; el.root.classList.toggle('narrow', !V.wide); const c = V.card || { left: 12, width: innerWidth - 24 }, R = Weather.renderer, dpr = Math.min(2, R.dpr || 1); KitchenArt.cell = Math.max(4, Math.round(innerWidth * dpr / R.cols || 5 * dpr)); KitchenArt.forget(); el.card.style.left = c.left + 'px'; el.card.style.width = c.width + 'px'; B.fit(V); X.home(); if (N.pages.book && N.pages.book.size) N.pages.book.size(); spot2 = null; bubble();
  }
  function update(dt) {
    if (!Weather.scene) return; if (Weather.current !== VIEW) { Stage.close(); return; } if (Weather.scene.S !== S) { enter(); if (tour.on) tour.renew(); } since += dt; for (const j of jobs.slice()) if ((j.t -= dt) <= 0) { jobs.splice(jobs.indexOf(j), 1); j.fn(); } if (M) M.tick(dt); X.tick(dt); if (end) party(dt); tour.tick(dt); for (const f of S.table.food) if (f.jump) f.jump = Math.max(0, f.jump - dt * 2.4); B.tick(dt); bubble(); if (N.pages[view] && N.pages[view].tick) N.pages[view].tick(dt);
    if (portraits.length && Shell.value('stage') > 0.98) { const [c, w] = portraits.shift(); if (c.isConnected) Family.portrait(c, w); } if (shut && (shut -= dt) <= 0) { shut = 0; el.say.classList.remove('on'); } if ((quiet -= dt) <= 0 && view !== 'book' && !tour.on) say(pick('idle', W.idle));
  }
  function key(e) {
    if (tour.on && e.key === 'Escape') return false; if (N.pages[view] && N.pages[view].key && N.pages[view].key(e)) return true; if (e.key === 'Escape') { if (view === 'game' && M && M.unpick()) return true; if (goBack) { goBack(); return true; } return false; }
    if (view !== 'game' || !M) return false; const at = document.activeElement, press = e.key === 'Enter' || e.key === ' '; if (press && at && at.matches('button') && at !== el.main) return false; if (at && at.matches('.chip') && /^Arrow/.test(e.key)) return false; if (press) { if (e.repeat) return true; keyed = true; if (M.wait === 'roll') cast(); else M.enter(); told(true); return true; }
    const way = { ArrowRight: 1, ArrowLeft: -1 }[e.key], reach = { ArrowUp: 1, ArrowDown: -1 }[e.key]; if (!way && !reach || !M.wait || M.wait === 'roll') return false; keyed = true; if (way) M.step(way); else M.reach(reach); told(true); return true;
  }
  // A picture of the kitchen in the card
  function art(parent, name, w, look, gone) { const dpr = Math.min(2, Weather.renderer.dpr || 1), s = KitchenArt.get(name, w * dpr, look), c = make('canvas', '', parent); c.width = s.width; c.height = s.height; c.style.width = w + 'px'; c.setAttribute('aria-hidden', 'true'); const g = c.getContext('2d'); g.drawImage(s, 0, 0); if (gone) { g.globalCompositeOperation = 'source-in'; g.fillStyle = 'rgba(255, 246, 241, .3)'; g.fillRect(0, 0, c.width, c.height); } return c; }

  /* ---------- The first time ----------
     What the lesson of js/data/parques.js sees and does. Her dice fall as it needs them, and nobody else plays */

  const box = (x, y, w, h) => ({ x: x - w / 2, y: y - h / 2, w, h }), square = (j, s, k) => { const p = B.P.at(j, s), q = B.spot(p.x, p.z); return box(q.x, q.y - q.s * (k || 0), q.s * 2, q.s * (1.4 + (k || 0) * 1.6)); }, PLACES = P => ({ jail: [[-1, 22, -1, -1], [-1, -1, -1, -1], [-1, -1, 33, -1], [-1, 12, -1, -1]], way: [[-1, 22, -1, -1], [20, 38, -1, -1], [-1, -1, 33, -1], [-1, 12, -1, -1]], catch: [[-1, 22, -1, -1], [15, -1, -1, 36], [-1, -1, 33, -1], [-1, -1, -1, -1]], home: [[-1, 22, 40, -1], [P.steps - 3, P.steps, P.steps, -1], [-1, 50, 33, -1], [-1, 12, -1, -1]] });
  const T = {
    get thrown() { return !!(M && M.tossed); }, get quiet() { return !!(M && M.quiet); }, get picked() { return !!X.picked; }, get moved() { return !!(M && M.moved); }, get caught() { return !!(M && M.caught); }, get up() { return !!(M && M.up); }, get phase() { return M ? M.g.phase : ''; },
    scene(name) {
      const who = n === 4 ? ParquesView.who : company(4, ParquesBag.table.who); seat(4, who); const g = ParquesRules.create({ n: 4, first: 1 }), l = PLACES(B.P)[name]; g.places = l; if (name === 'way') Object.assign(g, { phase: 'move', dice: [5, 2], left: [5, 2] });
      if (name === 'catch') { const P = B.P, i = P.square(1, 15 + 4), o = [0, 2, 3].find(j => { for (let s = 3; s < P.steps - 8; s++) if (P.square(j, s) === i) { T.o = [j, s]; return true; } return false; }); l[o][l[o].length - 1] = T.o[1]; T.prey = () => square(o, T.o[1], 1.2); } show(g, 1); play({ g, who }, { next: [] });
    },
    ready(a, b) { if (!M) return; M.tossed = false; M.next = [[a, b]]; }, button: () => el.main, prey: () => null,
    cage() { const c = B.P.jail[1], a = B.spot(c.x, c.z); return box(a.x, a.y - a.s * 0.5, a.s * c.r * 2.5, a.s * c.r * 2.1); }, cup() { const c = X.cup, w = X.wide / V.dpr; return box(c.x / V.dpr + V.x0, c.y / V.dpr, w * 1.1, w * 1.1); }, dice() { return B.dice.map(d => { const p = B.spot(d.x, d.z); return box(p.x, p.y - p.s * 0.6, p.s * 2.4, p.s * 2.4); }); }, gate: () => square(1, 0, 1.2),
    mine: () => (X.choices.length ? X.choices : M ? M.g.places[1].map((s, k) => ({ j: 1, k, s })).filter(q => q.s >= 0 && q.s < B.P.steps) : []).map(q => { const m = B.man(q.j, q.k), p = B.spot(m.x, m.z); return box(p.x, p.y - p.s * 0.8, p.s * 1.9, p.s * 2.7); }), lands: () => X.lands.length ? X.lands.map(q => { const p = B.spot(q.x, q.z); return box(p.x, p.y - p.s * 0.9, p.s * 2, p.s * 2.9); }) : null,
    safes() { const P = B.P; for (let s = 9; s < 30; s++) if (P.safe(P.square(1, s))) return square(1, s, 0.3); return null; }, lane() { const a = square(1, B.P.steps - 7, 0), b = square(1, B.P.steps - 1, 0); return [a, b]; }, hint: () => el.hint, home() { home(true); }, basket: () => el.body.querySelector('[data-page="basket"]')
  };
  function front() { guest = 'front'; page('front', TOURS.parques.name); if (ParquesView.who.length !== n) seat(n, company(n)); show(null); tour.front(el.body, null, at => { guest = ''; tour.start(at); }, ParquesBag.count('played') ? () => { guest = ''; home(); say(TOURS.later); } : null); say(tour.begun ? TOURS.hello : TOURS.parques.hi); }
  function last() { guest = 'last'; page('front', TOURS.parques.end.title); show(null); tour.last(el.body, null, () => { guest = ''; setup(); }); const d = ParquesBag.bag(); if (!d.taught) { d.taught = 1; gain(ECONOMY.parques.coins.lesson); } sound('pq-win'); say(TOURS.parques.end.say); it('he').laugh(1.5); cheer('she', 1.6); }

  /* ---------- Open and closed ---------- */

  const kit = { make, button, art, say, sound, pick, fill, nameOf, titleOf, within, toast, dress, coins, big, DIE, HEART, page: (...a) => page(...a), home: () => home(true), get el() { return el; }, get B() { return B; }, get X() { return X; }, get S() { return S; }, get V() { return V; } };
  N.here = () => !!Weather.scene && Weather.current === HOME && innerWidth >= 900 && (!WOL.Story || WOL.Story.has('parques'));
  N.open = function () {
    if (Stage.on || !N.here()) return false; leave = 0; return Stage.open('parques', { build, live: true, hush: true, open() { N.on = true; const k = ParquesBag.game, t = ParquesBag.table; n = k ? k.g.n : t.n; ParquesView.n = n; ParquesView.who = k ? k.who : company(n, t.who); Weather.start(VIEW); enter(); if (tour.due()) front(); else home(); }, close() { if (tour.on) tour.stop(); if (view) page('', ''); jobs = []; N.on = false; S = null; el.say.classList.remove('on'); if (Weather.current === VIEW) leave = 0.01; }, draw(fb, S2, dt) { if (N.pages[view] && N.pages[view].draw) N.pages[view].draw(fb, S2, dt); }, update, size, key, click() {}, hot: () => false });
  };
  N.close = () => Stage.close(); N.pottery = list => { ParquesPicnic.clay = Array.isArray(list) ? list.slice() : []; }; Object.defineProperty(N, 'now', { get: () => ({ el, B, X, M, S, V, n, view, tour, T, say, talk, spot, show, home, setup, begin, resume, play, over, moment, seat, company, snack, grip }) });

  /* ---------- The way in ---------- */

  /* The blanket on the bank (bank.js). The button on it is only there to be pointed at, pressed, and to say what it is for */
  let spot = null, door = null, near = 0, clock = 0, shown = null;
  const free = () => N.here() && !Stage.on && !Panels.current && !Weather.cover && Shell.holder() === null && !document.body.classList.contains('booting');
  Weather.overlays.unshift({ update(S2) {
    clock += S2.dt; if (leave) { leave += S2.dt; if (Weather.current !== VIEW || Stage.on) leave = 0; else if (Shell.holder() === null && Shell.cardOpacity() > 0.02 || leave > 1.3) { leave = 0; Weather.start(HOME); return; } }
    if (!door) { door = make('button', 'fish-door parques-door', document.body); door.type = 'button'; door.dataset.ui = ''; make('span', '', door, 'Jugar parqués'); door.hidden = true; door.addEventListener('click', () => { door.blur(); N.open(); }); }
    if (!N.here()) spot = null; const on = free() && !!spot; if (on !== shown) { shown = on; door.hidden = !on; } if (on) { const kx = innerWidth / S2.cols, ky = innerHeight / S2.rows / S2.aspect, l = spot.x0 * kx | 0, y = spot.y0 * ky | 0, w = (spot.x1 - spot.x0) * kx | 0, h = (spot.y1 - spot.y0) * ky | 0, key = [l, y, w, h].join(); if (door.dataset.at !== key) { door.dataset.at = key; Object.assign(door.style, { left: l + 'px', top: y + 'px', width: w + 'px', height: h + 'px' }); } }
    near += ((on && door.matches(':hover, :focus-visible') ? 1 : 0) - near) * Math.min(1, S2.dt * 9);
  }, draw(fb, t, S2) { if (Weather.cover || !N.here()) { spot = null; return; } ParquesBank.draw(fb, S2, near, clock); spot = ParquesBank.at; } });
  GameState.on('games', q => { if (q.all && Stage.name === 'parques') Stage.close(); });
  return N;
})();
