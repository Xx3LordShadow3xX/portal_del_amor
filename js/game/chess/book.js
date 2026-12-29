/* ========================================
   CHESS / BOOK
   "Cuaderno": an open book on the table. A page for every piece, every trick, every mate, the
   openings, her great moments and whoever she has beaten. On the left what it is, on the right a
   small board that plays it again and again. The words and positions: js/data/chess-book.js.

   A page is closed (a dark shape and ???), open (its lesson is done), practised, or real: it
   happened in a game of hers, and then her own position is kept on it.

     Chess.pages.cuaderno.open(inGame, id)     .section(id)  the name of a part of it
     ChessBook.scan(game)     what a finished game brings: [{ id, f, l }]
     ChessBook.state(page)    -1 closed  0 open  1 practised  2 real        ChessBook.full(section)

   Kept in GameState.bag('chess').book:  { id: { s: state, p: 1 paid, d: day, w: rival, k: her side,
                                                 f: a position, l: 'the moves from there' } }
   The book itself, its paper and how pages turn: js/ui/open-book.js
   ======================================== */

const ChessBook = (function () {
  const K = Chess.kit, Q = ChessReview, R = K.R, Z = ChessSets, { make, button } = K, X = {}, T = CHESS_WORDS.book, WORTH = [0, 1, 3, 3, 5, 9, 99];
  const byId = id => CHESS_PAGES.find(p => p.id === id), nameOf = p => p.who ? p.who === 'him' ? 'Yo' : K.nameOf(p.who) : p.name;
  const book = () => { const d = K.data(); if (!d.book || typeof d.book !== 'object') { d.book = {}; d.scan = 0; } if (!d.scan) { d.scan = 1; for (const g of d.games.slice().reverse()) take(g); K.keep(); } return d.book; };
  X.state = p => { if (p.theme) { const [a, n] = ChessPuzzles.count(p.theme); return !a ? -1 : a < n ? 1 : 2; } const d = K.data(), b = book()[p.id]; return b && b.s ? b.s : p.need && d.lessons[p.need] ? p.sec === 'piezas' ? 1 : 0 : -1; };
  // The puzzles have a part of their own, and a full notebook does not wait for it
  X.full = sec => sec === 'acertijos' ? CHESS_PAGES.every(p => !p.theme || X.state(p) > 1) : sec === 'tema' ? CHESS_PAGES.some(p => p.theme && X.state(p) > 1) : CHESS_PAGES.every(p => p.extra || p.theme || sec !== 'todo' && p.sec !== sec || X.state(p) > 0);
  const fresh = p => X.state(p) > 0 && !(book()[p.id] || {}).p, count = sec => { const l = CHESS_PAGES.filter(p => !p.extra && (sec ? p.sec === sec : !p.theme)); return [l.filter(p => X.state(p) > 0).length, l.length]; };

  /* ---------- What a game brings ---------- */

  const on = s => s >= 0 && !(s & 0x88), RAYS = { 3: [15, 17, -15, -17], 4: [1, -1, 16, -16], 5: [1, -1, 16, -16, 15, 17, -15, -17] };
  // Who of that side gives check
  function checkers(P, side, king) { const was = P.side, ep = P.ep, out = []; P.side = side; P.ep = -1; for (const m of R.pseudo(P)) if (R.to(m) === king && !out.includes(R.from(m))) out.push(R.from(m)); P.side = was; P.ep = ep; return out; }
  X.scan = function (g) {
    const l = g.moves.split(' ').filter(Boolean), P = R.start(), side = g.side, his = side ^ 8, out = [], fens = [R.fen(P)], put = (id, i, after) => { if (out.some(o => o.id === id)) return; const a = Math.max(0, i - 2); out.push({ id, f: a ? fens[a] : '', l: l.slice(a, i + 1 + (after || 0)).join(' ') }); };
    let down = 0, worst = 0, queen = true; for (let i = 0; i < l.length; i++) {
      const m = R.read(P, l[i]); if (!m) break; const hers = P.side === side, to = R.to(m), k = P.b[R.from(m)] & 7; if (!hers && (m & R.TAKE) && (P.b[to] & 7) === 5) queen = false; R.make(P, m); fens.push(R.fen(P)); let bal = 0; for (let s = 0; s < 120; s++) if (on(s) && P.b[s] && (P.b[s] & 7) < 6) bal += WORTH[P.b[s] & 7] * ((P.b[s] & 8) === side ? 1 : -1); if (!hers) { down = bal <= -5 ? down + 1 : 0; worst = Math.max(worst, down); }
      if (!hers) continue; if (m & R.CASTLE) { put('enroque', i); continue; } if (m & R.PASS) put('alpaso', i); if (R.promo(m)) put('coronar', i);
      const king = P.king[his >> 3], two = Q.targets(P, to).filter(s => (P.b[s] & 7) > 1), low = Q.cheapest(P, to, his), next = l[i + 2] && l[i + 1] && l[i + 2].slice(0, 2) === R.name(to) ? R.square(l[i + 2].slice(2, 4)) : -1; if (two.length > 1 && (!low || Q.guarded(P, to, side) && low >= WORTH[P.b[to] & 7]) && two.includes(next)) put('tenedor', i, 2);
      if (RAYS[k]) for (const d of RAYS[k]) { let s = to + d, first = 0; while (on(s)) { const p = P.b[s]; if (p) { if ((p & 8) === side) break; if (first) { if ((p & 7) === 6) put('clavada', i, 1); break; } if ((p & 7) === 1 || (p & 7) === 6) break; first = p; } s += d; } }
      if (R.check(P) && checkers(P, side, king).some(s => s !== to)) put('descubierta', i, 1);
    }
    // How it ended
    const n = l.length - 1; if (g.r === 'win') {
      const king = P.king[his >> 3], by = checkers(P, side, king), c = by[0], k = c === undefined ? 0 : P.b[c] & 7, r = king >> 4, f = king & 7, home = his ? 7 : 0, own = [-17, -16, -15, -1, 1, 15, 16, 17].map(d => king + d).filter(on), shut = own.filter(s => P.b[s] && (P.b[s] & 8) === his), ahead = own.filter(s => s >> 4 !== r), near = c !== undefined && Math.max(Math.abs((c & 7) - f), Math.abs((c >> 4) - r)) === 1;
      const back = (k === 4 || k === 5) && c >> 4 === r && r === home && shut.filter(s => ahead.includes(s)).length >= Math.max(1, ahead.length - 1); if (back) put('pasillo', n);
      if (!back && (k === 4 || k === 5) && !near) for (const [line, edge] of [[s => s >> 4, r === 0 || r === 7], [s => s & 7, f === 0 || f === 7]]) if (edge && line(c) === line(king)) { const q = line(king) ? 6 : 1; for (let s = 0; s < 120; s++) if (on(s) && s !== c && ((P.b[s] & 15) === (4 | side) || (P.b[s] & 15) === (5 | side)) && line(s) === q) { put('escalera', n); break; } }
      if (k === 5 && near) put('beso', n); if (k === 5 && c === (his ? 0x65 : 0x15) && n < 14 && RAYS[3].some(d => { let s = c + d; while (on(s)) { if (P.b[s]) return P.b[s] === (3 | side); s += d; } return false; })) put('pastor', n); if (k === 2 && shut.length === own.length) put('coz', n);
      const end = id => { const a = Math.max(0, n - 4); out.push({ id, f: a ? fens[a] : '', l: l.slice(a).join(' ') }); }; if (!g.help) { end('primera'); if (queen) end('intacta'); if (worst > 1) end('remontada'); if (g.level === 'hard') end('dificil'); end(g.who || 'him'); }
    }
    return out.concat(starts(l));
  };
  // Every opening with a page that comes by in the first moves, and how it got there
  function starts(l) { const out = []; for (let i = 0; i < Math.min(12, l.length); i++) { const o = Q.opening(l.slice(0, i + 1)); if (o && /^(aperturas|defensas)$/.test((byId(o.id) || {}).sec) && !out.some(q => q.id === o.id)) out.push({ id: o.id, f: '', l: l.slice(0, i + 1).join(' ') }); } return out; }
  // An opening that was played against her: her own one takes its place as soon as there is one
  const foreign = (p, b) => /^(aperturas|defensas)$/.test(p.sec) && !!b.k !== !!p.dark;
  // Into the notebook. Returns the pages that are new
  function take(g, list) { const B = K.data().book, news = []; for (const o of list || X.scan(g)) { const b = B[o.id] || (B[o.id] = {}); const p = byId(o.id), was = b.s === 2; if (was && !(foreign(p, b) && g.side === (p.dark ? 8 : 0))) continue; Object.assign(b, { s: 2, d: g.day, w: g.who || 'him', k: g.side, f: o.f, l: o.l }); if (!was) news.push(p); } return news; }
  /* An opening gets its page while it is being played, and not only when the game is over: it also stays when she leaves the game.
     { name, page: the page when it is new, fresh: not looked at yet } or null */
  Chess.begins = g => {
    const l = g.moves.slice(0, 12), o = l.length && Q.opening(l); if (!o) return null; let page = null; if (g.moves.length <= 12) { book(); const now = new Date(), all = take({ side: g.side, who: g.who || 'him', day: [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-') }, starts(l)); if (all.length) { page = all[all.length - 1]; K.keep(); prizes(); } } const p = byId(o.id); return { name: o.name, page, fresh: !!p && fresh(p) };
  };
  /* He and the animals know how the openings go: otherwise hers would hardly ever come up, however well she plays them. What still
     waits in her notebook comes first. With a plan (from a page, "Jugarla de verdad") he follows it as long as she does */
  let ways = null; const spot = P => R.fen(P).split(' ').slice(0, 2).join(' ');
  Chess.reply = g => {
    if (g.moves.length > 9) return ''; const at = R.start(); for (const u of g.moves) R.make(at, R.read(at, u)); const plan = g.plan && byId(g.plan); if (plan) { const l = plan.show[0].line; if (l[g.moves.length] && g.moves.every((u, i) => u === l[i])) return l[g.moves.length]; }
    if (!ways) { ways = new Map(); for (const [id, line] of CHESS_OPENINGS.flatMap(o => o.lines.map(l => [o.id, l.split(' ')])).concat(CHESS_PAGES.filter(p => p.says && p.show).map(p => [p.id, p.show[0].line]))) { const P = R.start(); for (const u of line) { const k = spot(P), l = ways.get(k) || []; if (!l.some(q => q[0] === u && q[1] === id)) l.push([u, id]); ways.set(k, l); R.make(P, R.read(P, u)); } } }
    const l = ways.get(spot(at)); if (!l || Math.random() > (g.help ? 0.9 : (g.who || 'him') === 'him' ? 0.75 : 0.65)) return ''; const sec = g.side ? 'defensas' : 'aperturas', much = l.map(([, id]) => { const p = byId(id); return p && p.sec === sec ? X.state(p) < 2 || foreign(p, book()[id] || {}) ? 10 : 2 : 0.4; }); let k = Math.random() * much.reduce((a, b) => a + b, 0); for (let i = 0; i < l.length; i++) if ((k -= much[i]) <= 0) return R.read(at, l[i][0]) ? l[i][0] : ''; return '';
  };
  // A part is full: what one gets for it
  function prizes() {
    const d = K.data(), got = []; for (const t of ['pieces', 'boards']) for (const id in K.E.styles[t]) { const sec = K.E.styles[t][id]; if (typeof sec === 'string' && !d.own[t].includes(id) && X.full(sec)) { d.own[t].push(id); got.push(sec); } } if (got.length) K.keep(); return got.map(s => T.prize[s]);
  }
  Chess.after.push((g, box) => { const had = K.data().book; book(); const found = X.scan(g).map(o => byId(o.id)), first = had ? take(g) : found, news = found.filter(p => first.includes(p) || fresh(p)); K.keep(); const w = prizes(); if (news.length) { const b = button('pill', box, news.length > 1 ? news.length + ' páginas nuevas' : 'Página nueva: ' + nameOf(news[0]).toLowerCase(), () => open(false, news[0].id)); b.classList.add('chess-new-page'); } if (w.length) K.later(3.4, () => K.say(w[0], null, 'clap')); });

  /* ---------- The page ---------- */

  let pad = null, now = null, game = false, tiles = {}, left = null, right = null, art = null, rows = null, last = '';
  function open(inGame, id) {
    game = !!(inGame && K.data().game); K.drop(); K.clear(); ChessTable.seat('him'); K.page('cuaderno', 'Cuaderno', () => { if (game && K.data().game) K.resume(); else K.menu(); }); ChessTable.bare = true; K.el.board.style.visibility = 'hidden';
    if (!pad) pad = makeOpenBook(K.el.root, { pages: () => CHESS_PAGES, place, fill, keep: () => ({ left, right, art }), back(s, p) { ({ left, right, art } = s); now = p; last = p.id; mark(); }, turn(again) { K.sound('page'); if (!again) K.say(''); }, done: reward });
    index(); const p = id && byId(id) || CHESS_PAGES.find(fresh) || last && byId(last) || CHESS_PAGES[0]; pad.open(p); if (!fresh(p)) K.say(K.one(T.open)); reward(p); tiles[p.id].focus({ preventScroll: true });
  }
  function leave() { if (pad) pad.close(); ChessTable.bare = false; K.el.board.style.visibility = ''; now = left = right = art = null; }
  function index() {
    tiles = {}; rows = make('div', 'chess-index', K.el.body); const [a, b] = count(); make('p', 'hint', rows, a === b ? 'Completo. Las ' + b + ' páginas.' : 'Llevas ' + a + ' de ' + b + ' páginas.');
    for (const sec in CHESS_SECTIONS) { const h = make('h3', '', rows, CHESS_SECTIONS[sec]), [x, y] = count(sec); make('span', '', h, sec === 'acertijos' ? ChessPuzzles.count().join(' de ') : x + ' de ' + y); if (CHESS_ABOUT[sec]) make('p', 'chess-about', rows, CHESS_ABOUT[sec]); const box = make('div', 'chess-pages', rows); for (const p of CHESS_PAGES) if (p.sec === sec) { const q = tiles[p.id] = button('chess-page', box, '', () => { if (now !== p) pad.flip(p); }); make('span', '', q); } } mark();
  }
  function mark() { for (const p of CHESS_PAGES) { const b = tiles[p.id], s = X.state(p); b.className = 'chess-page ' + ['closed', 'open', 'known', 'real'][s + 1] + (fresh(p) ? ' fresh' : ''); b.lastChild.textContent = s < 0 ? '???' : nameOf(p); b.setAttribute('aria-label', (s < 0 ? 'Página cerrada' : nameOf(p)) + (s === 1 ? ', la sabes' : s === 2 ? ', te salió en una partida' : '')); b.setAttribute('aria-pressed', p === now); } }
  function reward(p) {
    const s = X.state(p); if (s < 1) return; const B = book(), b = B[p.id] || (B[p.id] = {}); if (b.p) return; b.p = 1; const e = K.E.page; K.earn(e.hearts, e.crowns, 'Tu cuaderno: ' + (p.who ? nameOf(p) : p.name).toLowerCase()); K.sound('twinkle'); const w = prizes(); K.say(w[0] || T.paid.replace('{n}', e.crowns), null, 'clap'); if (w.length) { Chess.party = 2; K.sound('win'); } mark(); const [x, y] = count(); rows.firstChild.textContent = x === y ? 'Completo. Las ' + y + ' páginas.' : 'Llevas ' + x + ' de ' + y + ' páginas.';
  }

  /* ---------- What stands on it ---------- */

  const look = () => ({ small: true, pieces: K.B.pieces, board: K.B.board });
  function board(parent, w, h) { const c = make('canvas', '', parent); c.setAttribute('aria-hidden', 'true'); return new ChessBoard(c, look()).fit(w, h); }
  function fill(p, L, F, { leaf: W, tall: H }) {
    now = p; last = p.id; left = right = art = null; const s = X.state(p), b = book()[p.id] || {};
    const picture = big => { const c = make('canvas', 'chess-art', L); c.setAttribute('aria-hidden', 'true'); if (p.who && p.who !== 'him' || p.who === 'him') { c.style.setProperty('--w', Math.round(big * 1.1) + 'px'); art = { c, who: p.who === 'him' ? 'he' : p.who, gone: s < 0 }; } else art = { c, k: p.piece || { jugadas: 2, mates: 6, aperturas: 1, defensas: 1, acertijos: (CHESS_THEMES[p.theme] || {}).piece }[p.sec], q: Math.round(big * 0.74), gone: s < 0 }; };
    if (s < 0) {
      picture(Math.min(230, H * 0.42)); make('h3', '', L, '???'); const l = p.need && CHESS_LESSONS.find(x => x.id === p.need), here = p.who && K.here(p.who); make('p', '', L, l ? T.lesson.replace('{x}', l.name) : p.theme ? ChessPuzzles.ready() ? T.theme : T.themes : p.who ? p.who === 'him' ? T.rivalHim : here ? T.rival.replace('{x}', K.nameOf(p.who)) : PACK_WORDS.absent : p.hint);
      if (l) button('book-ink', L, 'Ir a la lección', () => K.lesson(l)); make('p', 'chess-blank', F, '?'); mark(); return;
    }
    if (p.theme) { theme(p, L, F, W, H); return; }
    const own = s === 2 && b.l, large = p.sec === 'piezas' || p.sec === 'momentos' || p.sec === 'rivales'; if (large) picture(Math.min(200, H * 0.36)); make('h3', '', L, nameOf(p)); if (p.value) make('p', 'chess-value', L, p.value); make('p', '', L, p.text); make('p', 'book-tip', L, p.tip);
    const whose = () => (b.w === 'him' ? T.mine : T.yours.replace('{x}', K.nameOf(b.w))) + (Q.when(b.d) ? T.on.replace('{x}', Q.when(b.d)) : ''), firsts = () => foreign(p, b) ? T.other : (T.first[p.id] || T.first[p.sec] || '').replace('{x}', nameOf(p));
    if (!large) { if (own) { const box = make('figure', 'chess-own', L), size = Math.round(Math.min(W * 0.46, H * 0.34)); left = { B: board(box, size, size * 0.98), show: [{ fen: b.f, line: b.l.split(' ') }], flip: !!b.k, once: true }; const t = make('figcaption', '', box); make('b', '', t, firsts()); make('span', '', t, whose()); button('book-ink', t, 'Otra vez', () => begin(left)); begin(left); } else { const box = make('figure', 'chess-own empty', L); make('i', '', box); make('figcaption', '', box, T.waits); } }
    const wide = Math.round(Math.min(W - 26, (H - 128) * 1.02)); right = { B: board(F, wide, wide * 0.98), show: p.show || own && [{ fen: b.f, line: b.l.split(' ') }], flip: p.show ? !!p.dark : !!b.k, dots: p.sec === 'piezas' || p.sec === 'jugadas', rest: p.show ? 2.4 : 3.4 }; right.says = make('p', 'chess-says', F); if (!p.show && own) { right.says.textContent = ''; make('b', '', right.says, firsts()); make('span', '', right.says, whose()); }
    if (p.show) { const steps = lines(p); if (steps) { const row = make('div', 'chess-try', F); button('book-ink main', row, p.sec === 'piezas' ? 'Pruébala' : 'Practicar', () => practise(p, steps)); if (/^(aperturas|defensas)$/.test(p.sec) && !K.path() && !K.data().game) button('book-ink', row, T.play, () => K.start(false, p)); } } begin(right); mark();
  }
  // One theme of puzzles: what it is, how far she is, and one she solved, again and again
  function theme(p, L, F, W, H) {
    const [a, n] = ChessPuzzles.count(p.theme), z = ChessPuzzles.last(p.theme); make('h3', '', L, p.name); make('p', '', L, p.text); make('p', 'book-tip', L, p.tip); const box = make('div', 'chess-far', L), bar = make('i', '', box, ChessPuzzles.bar(a, n)); bar.setAttribute('aria-hidden', 'true'); make('b', '', box, a === n ? 'Todos: los ' + n : a + ' de ' + n + ' resueltos'); button('book-ink main', box, a === n ? 'Repasar uno' : 'El siguiente', () => ChessPuzzles.open(p.theme, -1));
    const wide = Math.round(Math.min(W - 26, (H - 128) * 1.02)); right = { B: board(F, wide, wide * 0.98), show: [{ fen: z.f, line: [z.p].concat(z.l, z.tail) }], flip: !/ b /.test(z.f), dots: false, rest: 3 }; right.says = make('p', 'chess-says', F, 'Este ya lo resolviste.'); begin(right); mark();
  }
  // What she does herself
  const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
  function lines(p) {
    if (p.steps) return p.steps; if (p.says) { const l = p.show[0].line, n = p.says.length * 2 - 1, a = p.dark ? 1 : 0; return [true, false].map(show => ({ say: '', fen: START, pre: a ? [l[0]] : undefined, flip: !!p.dark, line: l.slice(a, a + n), says: show ? p.says : p.says.map((t, i) => i ? '¿Y ahora?' : p.dark ? 'Otra vez, y ahora tú sola. Yo ya moví.' : 'Otra vez, y ahora tú sola.'), show, yes: show ? undefined : 'Y así empieza ' + p.name.replace(/^La /, 'la ').replace(/^Los /, 'la de los ').replace(/^Gambito/, 'el gambito') + '.' })); }
    const l = CHESS_LESSONS.find(x => x.id === p.need); return l ? l.quick.filter(Boolean).map(({ back, ...s }) => s) : null;
  }
  function practise(p, steps) { const g = game; K.practise(nameOf(p), steps, () => { const B = book(), b = B[p.id] || (B[p.id] = {}); if (!b.s) b.s = 1; K.keep(); const first = !b.p; open(g, p.id); if (!first) K.say(K.one(T.done), null, 'clap'); }, () => open(g, p.id)); }

  /* ---------- A small board that plays ---------- */

  function begin(o) { o.clip = -1; o.t = 0; o.over = false; clip(o); }
  function clip(o) { o.clip = (o.clip + 1) % o.show.length; o.i = 0; const s = o.show[o.clip]; o.P = R.start(s.fen || undefined); o.B.flip = o.flip; o.B.marks = {}; o.B.sel = -1; o.B.moves = []; o.B.place(o.P.b); o.t = 1; o.ready = false; if (o.says && s.says) o.says.textContent = ''; }
  function play(o, dt) {
    o.B.tick(dt); if (o.over || (o.t -= dt) > 0) return; const s = o.show[o.clip], u = s.line[o.i]; if (!u) { if (o.once) { o.over = true; return; } clip(o); return; }
    if (u === '-') { o.P.side ^= 8; o.i++; o.t = 0.15; return; } const m = R.read(o.P, u); if (!m) { o.over = true; return; }
    // First where it could go, then where it goes
    if (o.dots && !o.ready && (o.i === 0 || s.line[o.i - 1] === '-')) { o.ready = true; const a = R.from(m), seen = new Set(); o.B.sel = a; o.B.moves = R.legal(o.P).filter(x => R.from(x) === a && !seen.has(R.to(x)) && seen.add(R.to(x))).map(x => ({ to: R.to(x), take: !!(x & R.TAKE) })); o.B.touch(); o.t = 1.15; if (o.says && s.says && s.says[o.i]) o.says.textContent = s.says[o.i]; return; }
    o.ready = false; if (o.says && s.says && s.says[o.i]) o.says.textContent = s.says[o.i]; R.make(o.P, m); const t = o.B.play(m, o.P.b, { slow: true }); o.B.marks = { last: [R.from(m), R.to(m)], check: R.check(o.P) ? o.P.king[o.P.side >> 3] : -1 }; o.i++; o.t = t + (o.i < s.line.length ? 0.95 : o.rest || 2.4);
  }
  function picture() {
    const a = art, c = a.c, dpr = K.B.dpr; if (a.who) { if (Shell.value('stage') < 0.98) return; Family.portrait(c, a.who, a.gone); art = null; return; }
    const q = a.q * dpr, s = Z.sprite(K.B.pieces, 0, a.k, q); if (!s) { Z.work(8); return; } c.width = s.width; c.height = Math.round(s.height * 0.96); c.style.width = s.width / dpr + 'px'; const g = c.getContext('2d'); g.drawImage(s, 0, 0); if (a.gone) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#4a2a35'; g.fillRect(0, 0, c.width, c.height); } art = null;
  }
  function tick(dt) {
    pad.tick(dt);
    if (art) picture(); if (right) play(right, dt); if (left) play(left, dt);
  }



  // On the table, before him, beside the keys for the music
  function place() { const e = K.el, narrow = !e.wide, room = narrow ? innerWidth : e.cardX - 12, y = ChessTable.edge + 12, foot = narrow ? innerHeight * 0.62 : innerHeight - 24, h = Math.max(260, foot - y), keys = narrow ? 0 : 138, w = Math.min(room - 44 - keys, h * 1.72); return { x: Math.max(keys + 26, room / 2 - w / 2), y, w, h }; }
  const key = e => pad.key(e) || K.el.body.contains(document.activeElement) && /^Arrow(Up|Down)$/.test(e.key);

  Chess.pages.cuaderno = { title: 'Cuaderno', note: () => { const [a, b] = count(); return a ? a === b ? 'Completo, de tapa a tapa' : a + ' de ' + b + ' páginas' : ''; }, open, tick, draw: (fb, S) => pad.draw(fb, S), key, leave, size() { if (pad && now) pad.size(); }, section: id => CHESS_SECTIONS[id] || 'todo' };
  X.now = () => now && now.id; X.prizes = prizes; X.fresh = fresh; X.lines = lines; return X;
})();
