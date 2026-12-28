/* ========================================
   CHESS / BOOK
   "Cuaderno": an open book on the table. A page for every piece, every trick, every mate, the
   openings, her great moments and whoever she has beaten. On the left what it is, on the right a
   small board that plays it again and again. The words and positions: js/data/chess-book.js.

   Pages turn by the corners, the arrow keys, or by hand: she takes one and leads it over.

   A page is closed (a dark shape and ???), open (its lesson is done), practised, or real: it
   happened in a game of hers, and then her own position is kept on it.

     Chess.pages.cuaderno.open(inGame, id)     .section(id)  the name of a part of it
     ChessBook.scan(game)     what a finished game brings: [{ id, f, l }]
     ChessBook.state(page)    -1 closed  0 open  1 practised  2 real        ChessBook.full(section)

   Kept in GameState.bag('chess').book:  { id: { s: state, p: 1 paid, d: day, w: rival, k: her side,
                                                 f: a position, l: 'the moves from there' } }
   The paper is painted into the picture, in characters. The words lie on top of it.
   ======================================== */

const ChessBook = (function () {
  const K = Chess.kit, Q = ChessReview, R = K.R, Z = ChessSets, { make, button } = K, { clamp, lerp, hash2, noise2 } = Object.assign({}, WOL, WOL.Noise), X = {}, T = CHESS_WORDS.book, WORTH = [0, 1, 3, 3, 5, 9, 99];
  const byId = id => CHESS_PAGES.find(p => p.id === id), nameOf = p => p.who ? p.who === 'him' ? 'Yo' : K.nameOf(p.who) : p.name, calm = matchMedia('(prefers-reduced-motion: reduce)');
  const book = () => { const d = K.data(); if (!d.book || typeof d.book !== 'object') { d.book = {}; for (const g of d.games.slice().reverse()) take(g); K.keep(); } return d.book; };
  X.state = p => { const d = K.data(), b = book()[p.id]; return b && b.s ? b.s : p.need && d.lessons[p.need] ? p.sec === 'piezas' ? 1 : 0 : -1; };
  X.full = sec => CHESS_PAGES.every(p => p.extra || sec !== 'todo' && p.sec !== sec || X.state(p) > 0);
  const fresh = p => X.state(p) > 0 && !(book()[p.id] || {}).p, count = sec => { const l = CHESS_PAGES.filter(p => !p.extra && (!sec || p.sec === sec)); return [l.filter(p => X.state(p) > 0).length, l.length]; };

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
    const S = R.start(); for (let i = 0; i < Math.min(12, l.length); i++) { R.make(S, R.read(S, l[i])); const o = Q.opening(l.slice(0, i + 1)); if (o && /^(aperturas|defensas)$/.test((byId(o.id) || {}).sec) && !out.some(q => q.id === o.id)) out.push({ id: o.id, f: '', l: l.slice(0, i + 1).join(' ') }); } return out;
  };
  // An opening that was played against her: her own one takes its place as soon as there is one
  const foreign = (p, b) => /^(aperturas|defensas)$/.test(p.sec) && !!b.k !== !!p.dark;
  // Into the notebook. Returns the pages that are new
  function take(g) { const B = K.data().book, news = []; for (const o of X.scan(g)) { const b = B[o.id] || (B[o.id] = {}); const p = byId(o.id), was = b.s === 2; if (was && !(foreign(p, b) && g.side === (p.dark ? 8 : 0))) continue; Object.assign(b, { s: 2, d: g.day, w: g.who || 'him', k: g.side, f: o.f, l: o.l }); if (!was) news.push(p); } return news; }
  // A part is full: what one gets for it
  function prizes() {
    const d = K.data(), got = []; for (const t of ['pieces', 'boards']) for (const id in K.E.styles[t]) { const sec = K.E.styles[t][id]; if (typeof sec === 'string' && !d.own[t].includes(id) && X.full(sec)) { d.own[t].push(id); got.push(sec); } } if (got.length) K.keep(); return got.map(s => T.prize[s]);
  }
  Chess.after.push((g, box) => { const had = K.data().book; book(); const news = had ? take(g) : X.scan(g).map(o => byId(o.id)); K.keep(); const w = prizes(); if (news.length) { const b = button('pill', box, news.length > 1 ? news.length + ' páginas nuevas' : 'Página nueva: ' + nameOf(news[0]).toLowerCase(), () => open(false, news[0].id)); b.classList.add('chess-new-page'); } if (w.length) K.later(3.4, () => K.say(w[0], null, 'clap')); });

  /* ---------- The page ---------- */

  let el = null, now = null, game = false, tiles = {}, rect = null, turn = null, press = null, peel = null, left = null, right = null, art = null, rows = null, last = '';
  function open(inGame, id) {
    game = !!(inGame && K.data().game); K.drop(); K.clear(); ChessTable.seat('him'); K.page('cuaderno', 'Cuaderno', () => { if (game && K.data().game) K.resume(); else K.menu(); }); ChessTable.bare = true; K.el.board.style.visibility = 'hidden';
    if (!el) { el = make('div', 'chess-book', K.el.root); el.pairs = [0, 1].map(() => ['left', 'right'].map(c => make('article', 'chess-leaf ' + c, el))); [el.left, el.right] = el.pairs[0]; el.edges = [-1, 1].map(d => { const e = make('i', 'chess-edge ' + (d < 0 ? 'left' : 'right'), el); e.setAttribute('aria-hidden', 'true'); e.addEventListener('pointerenter', () => { if (!turn && beside(d)) peel = { d, e: peel && peel.d === d ? peel.e : 0, to: 0.085 }; }); e.addEventListener('pointerleave', () => { if (peel) peel.to = 0; }); return e; }); grabs(); el.prev = button('chess-corner prev', el, '', () => step(-1)); el.next = button('chess-corner next', el, '', () => step(1)); for (const [b, t, d] of [[el.prev, 'Página anterior', 'M14.5 5.5 8 12l6.5 6.5'], [el.next, 'Página siguiente', 'M9.5 5.5 16 12l-6.5 6.5']]) { b.setAttribute('aria-label', t); b.title = t; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; } }
    el.hidden = false; drop(); layout(); index(); const p = id && byId(id) || CHESS_PAGES.find(fresh) || last && byId(last) || CHESS_PAGES[0]; turn = null; fill(p); if (!fresh(p)) K.say(K.one(T.open)); reward(p); tiles[p.id].focus({ preventScroll: true });
  }
  function leave() { if (el) { drop(); el.hidden = true; } ChessTable.bare = false; K.el.board.style.visibility = ''; now = left = right = art = null; }
  function index() {
    tiles = {}; rows = make('div', 'chess-index', K.el.body); const [a, b] = count(); make('p', 'hint', rows, a === b ? 'Completo. Las ' + b + ' páginas.' : 'Llevas ' + a + ' de ' + b + ' páginas.');
    for (const sec in CHESS_SECTIONS) { const h = make('h3', '', rows, CHESS_SECTIONS[sec]), [x, y] = count(sec); make('span', '', h, x + ' de ' + y); if (CHESS_ABOUT[sec]) make('p', 'chess-about', rows, CHESS_ABOUT[sec]); const box = make('div', 'chess-pages', rows); for (const p of CHESS_PAGES) if (p.sec === sec) { const q = tiles[p.id] = button('chess-page', box, '', () => { if (now !== p) flip(p); }); make('span', '', q); } } mark();
  }
  function mark() { for (const p of CHESS_PAGES) { const b = tiles[p.id], s = X.state(p); b.className = 'chess-page ' + ['closed', 'open', 'known', 'real'][s + 1] + (fresh(p) ? ' fresh' : ''); b.lastChild.textContent = s < 0 ? '???' : nameOf(p); b.setAttribute('aria-label', (s < 0 ? 'Página cerrada' : nameOf(p)) + (s === 1 ? ', la sabes' : s === 2 ? ', te salió en una partida' : '')); b.setAttribute('aria-pressed', p === now); } }
  const step = d => { const i = CHESS_PAGES.indexOf(now) + d; if (i >= 0 && i < CHESS_PAGES.length) flip(CHESS_PAGES[i]); };
  const beside = d => CHESS_PAGES[CHESS_PAGES.indexOf(now) + d];

  /* ---------- Turning a page ----------
     There are two pairs of leaves. While a page turns, the new pair already lies under it: `e` goes
     from 0 (nothing yet) to 1 (over), and all that is written is folded and covered along with the paper */

  function flip(p) { if (turn) settle(true); if (p === now) return; if (calm.matches) { K.sound('page'); K.say(''); fill(p); reward(p); return; } lift(p); aim(1, 0.55); }
  function lift(p) {
    const old = { now, left, right, art, pair: [el.left, el.right] }, d = CHESS_PAGES.indexOf(p) > CHESS_PAGES.indexOf(now) ? 1 : -1; K.sound('page'); K.say(''); [el.left, el.right] = el.pairs.find(q => q[0] !== el.left); turn = { e: peel && peel.d === d ? peel.e : 0, d, p, old }; peel = null; fill(p); pose();
  }
  const aim = (to, dur) => { turn.go = { from: turn.e, to, t: 0, dur: Math.max(0.12, dur * Math.sqrt(Math.abs(to - turn.e))), soft: turn.e < 0.12 }; };
  // Where the free edge of the leaf is, seen from the middle: 1 at its own side, -1 at the other
  const reach = q => Math.cos(q.e * Math.PI);
  function pose() {
    const r = reach(turn), d = turn.d, half = rect.w / 2, cut = v => Math.max(0, v * half - 30) + 'px', side = d > 0 ? 1 : 0, was = turn.old.pair, is = [el.left, el.right], fold = (n, k) => { n.style.visibility = k > 0.02 ? '' : 'hidden'; n.style.transform = 'scaleX(' + Math.max(0, k).toFixed(4) + ')'; n.style.zIndex = 2; }, hide = (n, k) => { n.style.clipPath = k > 0 ? n.classList.contains('left') ? 'inset(0 ' + cut(k) + ' 0 0)' : 'inset(0 0 0 ' + cut(k) + ')' : ''; };
    fold(was[side], r); fold(is[1 - side], -r); hide(is[side], r); hide(was[1 - side], -r);
  }
  const plain = n => { n.style.visibility = n.style.transform = n.style.zIndex = n.style.clipPath = ''; };
  // The leaf has come down: on the new side, or back where it was
  function settle(yes) {
    const q = turn; if (!q) return; turn = null; press = null; el.classList.remove('held'); if (!yes) { ({ now, left, right, art } = q.old); [el.left, el.right] = q.old.pair; last = now.id; ends(); mark(); } for (const n of el.pairs.flat()) { plain(n); if (n !== el.left && n !== el.right) n.replaceChildren(); } if (yes) reward(q.p);
  }
  function drop() { if (turn) { const q = turn; turn = null; for (const n of el.pairs.flat()) { plain(n); if (n !== el.left && n !== el.right) n.replaceChildren(); } void q; } press = peel = null; if (el) el.classList.remove('held'); }
  const ends = () => { el.prev.disabled = !beside(-1); el.next.disabled = !beside(1); el.edges[0].hidden = !beside(-1); el.edges[1].hidden = !beside(1); };
  // Taken by the hand: at the edge, or anywhere on the paper. The place she holds stays under her finger
  function grabs() {
    const middle = () => rect.x + rect.w / 2;
    el.addEventListener('pointerdown', e => {
      if (e.button || press || !now || e.target.closest('button') || !e.target.closest('.chess-leaf, .chess-edge')) return; if (turn) settle(turn.go ? turn.go.to > 0 : false); const x = e.clientX - middle(), d = x > 0 ? 1 : -1, edge = e.target.classList.contains('chess-edge'); if (!beside(d)) return;
      press = { id: e.pointerId, x: e.clientX, y: e.clientY, d, s: clamp(Math.abs(x) / (rect.w / 2), 0.3, 1), edge, path: [[e.timeStamp, 1]] }; if (edge) { e.preventDefault(); hold(e); }
    });
    const hold = e => { try { el.setPointerCapture(e.pointerId); } catch (x) { void x; } el.classList.add('held'); };
    el.addEventListener('pointermove', e => {
      const q = press; if (!q || e.pointerId !== q.id) return; const dx = e.clientX - q.x, dy = e.clientY - q.y; if (!q.on) { if (dx * q.d > -(q.edge ? 3 : 9) || !q.edge && Math.abs(dy) > Math.abs(dx)) return; if (!q.edge) hold(e); q.on = true; lift(beside(q.d)); } e.preventDefault();
      const r = clamp((e.clientX - middle()) * q.d / (rect.w / 2) / q.s, -1, 1); q.path.push([e.timeStamp, r]); turn.e = Math.acos(r) / Math.PI; pose();
    });
    const up = (e, off) => { const q = press; if (!q || e.pointerId !== q.id) return; press = null; el.classList.remove('held'); if (!q.on) { if (q.edge && !off) flip(beside(q.d)); return; } if (!turn) return; const l = q.path, b = l[l.length - 1], a = l.slice(0, -1).reverse().find(x => e.timeStamp - x[0] > 90) || l[0], v = a !== b && e.timeStamp - b[0] < 160 ? (b[1] - a[1]) / (Math.max(20, e.timeStamp - a[0]) / 1000) : 0, yes = !off && (v < -0.8 || turn.e > 0.45 && v < 0.8); if (calm.matches) { settle(yes); return; } if (yes) K.sound('page'); aim(yes ? 1 : 0, 0.42); };
    el.addEventListener('pointerup', e => up(e)); el.addEventListener('pointercancel', e => up(e, true)); el.addEventListener('dragstart', e => e.preventDefault());
  }
  function reward(p) {
    const s = X.state(p); if (s < 1) return; const B = book(), b = B[p.id] || (B[p.id] = {}); if (b.p) return; b.p = 1; const e = K.E.page; K.earn(e.hearts, e.crowns, 'Tu cuaderno: ' + (p.who ? nameOf(p) : p.name).toLowerCase()); K.sound('twinkle'); const w = prizes(); K.say(w[0] || T.paid.replace('{n}', e.crowns), null, 'clap'); if (w.length) { Chess.party = 2; K.sound('win'); } mark(); const [x, y] = count(); rows.firstChild.textContent = x === y ? 'Completo. Las ' + y + ' páginas.' : 'Llevas ' + x + ' de ' + y + ' páginas.';
  }

  /* ---------- What stands on it ---------- */

  const look = () => ({ small: true, pieces: K.B.pieces, board: K.B.board });
  function board(parent, w, h) { const c = make('canvas', '', parent); c.setAttribute('aria-hidden', 'true'); return new ChessBoard(c, look()).fit(w, h); }
  function fill(p) {
    now = p; last = p.id; left = right = art = null; const s = X.state(p), b = book()[p.id] || {}, L = el.left, F = el.right, W = rect.leaf, H = rect.tall; L.replaceChildren(); F.replaceChildren(); L.scrollTop = 0; ends(); el.classList.toggle('closed', s < 0);
    const picture = big => { const c = make('canvas', 'chess-art', L); c.setAttribute('aria-hidden', 'true'); if (p.who && p.who !== 'him' || p.who === 'him') { c.style.setProperty('--w', Math.round(big * 1.1) + 'px'); art = { c, who: p.who === 'him' ? 'he' : p.who, gone: s < 0 }; } else art = { c, k: p.piece || { jugadas: 2, mates: 6, aperturas: 1, defensas: 1 }[p.sec], q: Math.round(big * 0.74), gone: s < 0 }; };
    if (s < 0) {
      picture(Math.min(230, H * 0.42)); make('h3', '', L, '???'); const l = p.need && CHESS_LESSONS.find(x => x.id === p.need), here = p.who && K.here(p.who); make('p', '', L, l ? T.lesson.replace('{x}', l.name) : p.who ? p.who === 'him' ? T.rivalHim : here ? T.rival.replace('{x}', K.nameOf(p.who)) : PACK_WORDS.absent : p.hint);
      if (l) button('chess-ink', L, 'Ir a la lección', () => K.lesson(l)); make('p', 'chess-blank', F, '?'); mark(); return;
    }
    const own = s === 2 && b.l, large = p.sec === 'piezas' || p.sec === 'momentos' || p.sec === 'rivales'; if (large) picture(Math.min(200, H * 0.36)); make('h3', '', L, nameOf(p)); if (p.value) make('p', 'chess-value', L, p.value); make('p', '', L, p.text); make('p', 'chess-tip', L, p.tip);
    const whose = () => (b.w === 'him' ? T.mine : T.yours.replace('{x}', K.nameOf(b.w))) + (Q.when(b.d) ? T.on.replace('{x}', Q.when(b.d)) : ''), firsts = () => foreign(p, b) ? T.other : (T.first[p.id] || T.first[p.sec] || '').replace('{x}', nameOf(p));
    if (!large) { if (own) { const box = make('figure', 'chess-own', L), size = Math.round(Math.min(W * 0.46, H * 0.34)); left = { B: board(box, size, size * 0.98), show: [{ fen: b.f, line: b.l.split(' ') }], flip: !!b.k, once: true }; const t = make('figcaption', '', box); make('b', '', t, firsts()); make('span', '', t, whose()); button('chess-ink', t, 'Otra vez', () => begin(left)); begin(left); } else { const box = make('figure', 'chess-own empty', L); make('i', '', box); make('figcaption', '', box, T.waits); } }
    const wide = Math.round(Math.min(W - 26, (H - 128) * 1.02)); right = { B: board(F, wide, wide * 0.98), show: p.show || own && [{ fen: b.f, line: b.l.split(' ') }], flip: p.show ? !!p.dark : !!b.k, dots: p.sec === 'piezas' || p.sec === 'jugadas', rest: p.show ? 2.4 : 3.4 }; right.says = make('p', 'chess-says', F); if (!p.show && own) { right.says.textContent = ''; make('b', '', right.says, firsts()); make('span', '', right.says, whose()); }
    if (p.show) { const steps = lines(p); if (steps) button('chess-ink main', F, p.sec === 'piezas' ? 'Pruébala' : 'Practicar', () => practise(p, steps)); } begin(right); mark();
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
    if (peel && (peel.e += (peel.to - peel.e) * Math.min(1, dt * 9)) < 0.004 && !peel.to) peel = null;
    if (turn && turn.go) { const g = turn.go; g.t = Math.min(1, g.t + dt / g.dur); const k = g.soft ? g.t * g.t * (3 - 2 * g.t) : 1 - Math.pow(1 - g.t, 2.4); turn.e = lerp(g.from, g.to, k); if (g.t >= 1) settle(g.to > 0); else pose(); }
    if (art) picture(); if (right) play(right, dt); if (left) play(left, dt);
  }

  /* ---------- Paper, in characters ---------- */

  // On the table, before him, beside the keys for the music. The words go where the paper is
  function layout() {
    if (!el) return; const e = K.el, narrow = !e.wide, room = narrow ? innerWidth : e.cardX - 12, edge = ChessTable.edge + 12, foot = narrow ? innerHeight * 0.62 : innerHeight - 24, h = Math.max(260, foot - edge), keys = narrow ? 0 : 138, w = Math.min(room - 44 - keys, h * 1.72), x = Math.max(keys + 26, room / 2 - w / 2); rect = { x, y: edge, w, h, leaf: Math.round(w / 2 - 74), tall: Math.round(h - 46) };
    const put = (n, l) => { n.style.left = Math.round(l) + 'px'; n.style.top = Math.round(edge + 26) + 'px'; n.style.width = rect.leaf + 'px'; n.style.height = rect.tall + 'px'; }; for (const [a, b] of el.pairs) { put(a, x + 44); put(b, x + w / 2 + 30); } el.edges.forEach((n, i) => Object.assign(n.style, { left: (i ? x + w - 46 : x - 6) + 'px', top: edge + 6 + 'px', height: h - 12 + 'px' })); el.prev.style.left = x + 12 + 'px'; el.next.style.left = x + w - 48 + 'px'; el.prev.style.top = el.next.style.top = edge + h - 48 + 'px';
  }
  const PAPER = WOL.Color.hex('#f7e8d3'), COVER = WOL.Color.hex('#7c2440'), GOLD = WOL.Color.hex('#e8b86a'), PINK = WOL.Color.hex('#d8486f'), MARKS = Array.from('·∙:-~').map(WOL.glyph);
  function draw(fb, S) {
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
  }
  function key(e) { const typing = K.el.body.contains(document.activeElement) && /^Arrow(Up|Down)$/.test(e.key); if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { if (!turn) step(e.key === 'ArrowRight' ? 1 : -1); return true; } if (typing) return true; return false; }

  Chess.pages.cuaderno = { title: 'Cuaderno', note: () => { const [a, b] = count(); return a ? a === b ? 'Completo, de tapa a tapa' : a + ' de ' + b + ' páginas' : ''; }, open, tick, draw, key, leave, size() { layout(); if (turn) settle(true); if (now) fill(now); }, section: id => CHESS_SECTIONS[id] || 'todo' };
  X.now = () => now && now.id; X.fresh = fresh; X.lines = lines; return X;
})();
