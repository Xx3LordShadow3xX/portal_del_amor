/* ========================================
   CHESS / REVIEW
   "Mis partidas": every finished game can be looked at again, move by move, with him beside
   her. He looks for the moments worth a second look, and shows what was better and why.
   No percentages, no bar of who was winning: only what happened, and what was possible.

     Chess.pages.partidas   the list, and what there is to say about all of them together
     Chess.pages.repaso     one game: open(game, back, at)
     ChessReview.opening(moves)   the opening of a game, from js/data/chess-book.js, or null
     ChessReview.reason(P, move, says)   one simple reason why a move is good, or ''

   What he found is kept with the game, so that he does not have to think about it twice:
     game.look = { k: one letter for each of her moves, b: { n: the better move }, paid: 1 }
       ! very good     = good     . fine     ? there was something better
   And over all games, also the ones that are no longer in the list:
     data.tot = { n, win: { easy, medium, hard }, draw, loss, together, open: { id: n } }
   ======================================== */

const ChessReview = (function () {
  const K = Chess.kit, R = K.R, W = K.W, V = K.V, { make, button } = K, X = {}, WORTH = [0, 1, 3, 3, 5, 9, 99], clamp = v => Math.max(-1000, Math.min(1000, v)), T = CHESS_WORDS.review;

  /* ---------- The opening ---------- */

  let book = null; const spot = P => R.fen(P).split(' ').slice(0, 2).join(' ');
  X.opening = function (moves) {
    if (!book) { book = new Map(); for (const o of CHESS_OPENINGS) for (const l of o.lines) { const P = R.start(); for (const u of l.split(' ')) R.make(P, R.read(P, u)); book.set(spot(P), o); } }
    const P = R.start(); let found = null; for (const u of moves.slice(0, 12)) { const m = R.read(P, u); if (!m) break; R.make(P, m); found = book.get(spot(P)) || found; } return found;
  };

  /* ---------- Why a move is good ----------
     Only what one can see on the board, in one sentence. `says` knows whose pieces they are */

  const guarded = X.guarded = (P, sq, side) => R.attacked(P, sq, side);
  // The cheapest one of that side that looks at a square: 0 nobody
  function cheapest(P, sq, side) { const was = P.side, ep = P.ep; let low = 0; P.side = side; P.ep = -1; for (const m of R.legal(P)) if (R.to(m) === sq && (m & R.TAKE)) { const w = WORTH[P.b[R.from(m)] & 7]; if (!low || w < low) low = w; } P.side = was; P.ep = ep; return low; }
  X.cheapest = cheapest; X.when = s => when(s); const loose = (P, sq) => { const p = P.b[sq], side = p & 8, a = cheapest(P, sq, side ^ 8); return a && (!guarded(P, sq, side) || a < WORTH[p & 7]); };
  X.targets = function (P, sq) { // what the piece on sq could take next, and would like to
    const side = P.b[sq] & 8, mine = WORTH[P.b[sq] & 7], out = [], was = P.side, ep = P.ep; P.side = side; P.ep = -1; for (const m of R.pseudo(P)) if (R.from(m) === sq && (m & R.TAKE)) { const t = R.to(m), k = P.b[t] & 7; if (!k || out.includes(t)) continue; if (k === 6 || WORTH[k] > mine || WORTH[k] > 1 && !guarded(P, t, side ^ 8)) out.push(t); } P.side = was; P.ep = ep; return out;
  };
  X.reason = function (P, m, says, score) {
    const a = R.from(m), b = R.to(m), k = P.b[a] & 7, side = P.side, vic = m & R.PASS ? 1 : m & R.TAKE ? P.b[b] & 7 : 0, risk = loose(P, a); let text = ''; R.make(P, m);
    const end = R.end(P), hangs = cheapest(P, b, side ^ 8), safe = !hangs || guarded(P, b, side) && hangs >= WORTH[k];
    if (end === 'mate') text = T.why.mate; else if (score > 28000) text = T.why.soon;
    else if (R.promo(m)) text = T.why.promo;
    else if (vic && !hangs) text = T.why.free.replace('{mine}', says.his(vic));
    else if (vic && WORTH[vic] > WORTH[k]) text = T.why.trade.replace('{yours}', says.hers(k)).replace('{mine}', says.his(vic));
    else if (safe) { const two = X.targets(P, b).sort((x, y) => WORTH[P.b[y] & 7] - WORTH[P.b[x] & 7]); if (two.length > 1) text = T.why.fork.replace('{a}', says.his(P.b[two[0]] & 7)).replace('{b}', says.his(P.b[two[1]] & 7)); else if (risk && k > 1) text = T.why.save.replace('{yours}', K.low(says.hers(k))); else if (m & R.CASTLE) text = T.why.castle; else if (two.length && (P.b[two[0]] & 7) < 6) text = T.why.hit.replace('{mine}', says.his(P.b[two[0]] & 7)); else if (R.check(P)) text = T.why.check; }
    R.unmake(P); return text.replace(/ a el /g, ' al ');
  };
  // What went wrong with the move she made, when the better one says nothing by itself
  const mates = P => R.legal(P).some(m => { R.make(P, m); const e = R.end(P) === 'mate'; R.unmake(P); return e; });
  X.slip = function (P, m, better, says) {
    const side = P.side, after = (q, f) => { R.make(P, q); const v = f(); R.unmake(P); return v; }, left = () => { let sq = -1; for (let s = 0; s < 120; s++) if (!(s & 0x88) && P.b[s] && (P.b[s] & 8) === side && (P.b[s] & 7) > 1 && (P.b[s] & 7) < 6 && loose(P, s) && (sq < 0 || WORTH[P.b[s] & 7] > WORTH[P.b[sq] & 7])) sq = s; return sq < 0 ? 0 : P.b[sq] & 7; };
    if (after(m, () => mates(P)) && !after(better, () => mates(P))) return T.why.guard; const a = after(m, left), b = after(better, left); return WORTH[a] > WORTH[b] ? T.why.slip.replace('{yours}', says.hers(a)) : '';
  };
  const LA = ['', 'el peón', 'el caballo', 'el alfil', 'la torre', 'la reina', 'el rey'], voice = g => ({ hers: k => W.hers[k], his: k => (g.who || 'him') === 'him' ? W.his[k] : LA[k] + ' de ' + K.nameOf(g.who) });

  /* ---------- All games together ---------- */

  const empty = () => ({ n: 0, win: { easy: 0, medium: 0, hard: 0 }, draw: 0, loss: 0, together: 0, open: {} });
  function count(t, g) { t.n++; if (g.help) t.together++; else if (g.r === 'win') t.win[g.level] = (t.win[g.level] || 0) + 1; else t[g.r]++; const o = X.opening(g.moves.split(' ')); if (o) t.open[o.id] = (t.open[o.id] || 0) + 1; }
  X.totals = () => { const d = K.data(); if (!d.tot || typeof d.tot !== 'object' || !d.tot.win || !d.tot.open) { d.tot = empty(); for (const g of d.games) count(d.tot, g); K.keep(); } return d.tot; };
  Chess.after.unshift((g, box) => { const d = K.data(), had = !!d.tot; X.totals(); if (had) { count(d.tot, g); K.keep(); } if (g.moves.split(' ').length > 5) button('pill', box, 'Ver la partida', () => open(g)); });

  const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'], when = s => { const [, m, d] = (s || '').split('-'); return d ? +d + ' de ' + MONTHS[m - 1] : ''; }, level = l => K.LEVELS.find(x => x[0] === l)[1];
  const name = g => { const w = g.who || 'him', him = w === 'him', n = K.nameOf(w); return g.r === 'win' ? him ? 'Me ganaste' : 'Le ganaste a ' + n : g.r === 'loss' ? him ? 'Te gané yo' : 'Ganó ' + n : him ? 'Empatamos' : 'Empate con ' + n; };
  const turns = g => Math.ceil(g.moves.split(' ').length / 2);
  function list() {
    K.drop(); K.clear(); ChessTable.seat('him'); K.page('partidas', 'Mis partidas', true); const d = K.data(), t = X.totals(), g0 = d.games[0]; const box = make('dl', 'chess-sum', K.el.body), row = (a, b) => { make('dt', '', box, a); make('dd', '', box, b); };
    row('Partidas', String(t.n)); const wins = K.LEVELS.filter(l => t.win[l[0]]).map(l => t.win[l[0]] + ' en ' + l[1].toLowerCase()); if (wins.length) row('Ganadas', wins.join(', ')); if (t.together) row('Jugando juntos', String(t.together));
    const fav = Object.entries(t.open).sort((a, b) => b[1] - a[1])[0], o = fav && CHESS_OPENINGS.find(q => q.id === fav[0]); if (o && fav[1] > 1) row('Apertura favorita', o.name);
    const all = make('div', 'chess-games', K.el.body); for (const g of d.games) { const b = button('chess-game ' + g.r, all, '', () => open(g)); make('b', '', b, name(g)); make('span', '', b, [g.help ? 'Juntos' : level(g.level), turns(g) + ' jugadas', when(g.day)].filter(Boolean).join(', ')); if (!(g.look && g.look.paid) && g.moves.split(' ').length > 5) { const c = make('i', '', b); c.innerHTML = K.CROWN; c.title = 'Coronitas por repasarla'; } b.addEventListener('pointerenter', () => peek(g)); b.addEventListener('focus', () => peek(g)); }
    peek(g0); K.say(K.one(T.list));
  }
  let shown = null; function peek(g) { if (!g || shown === g && K.view === 'partidas') return; shown = g; K.turnBoard(!!g.side); const P = R.start(); let last = null; for (const u of g.moves.split(' ')) { const m = R.read(P, u); if (!m) break; R.make(P, m); last = [R.from(m), R.to(m)]; } K.show(P, { last, check: R.check(P) ? P.king[P.side >> 3] : -1 }); }

  /* ---------- One game ---------- */

  let g = null, list_ = [], san = [], at = 0, back = null, ui = {}, seen = new Set(), job = 0, tip = 0, keys = [];
  const hersAt = i => (i & 1 ? 8 : 0) === g.side, place = i => { const P = R.start(); for (let j = 0; j < i; j++) R.make(P, R.read(P, list_[j])); return P; }, nth = i => i - g.side / 8 >> 1, kind = i => g.look.k[nth(i)] || '';
  function open(game, from, where) {
    K.drop(); K.clear(); shown = null; g = game; back = from || list; list_ = g.moves.split(' ').filter(Boolean); san = []; const P = R.start(); let took = [0, 0]; for (let i = 0; i < list_.length; i++) { const m = R.read(P, list_[i]); if (!m) { list_.length = i; break; } if (m & R.TAKE) took[hersAt(i) ? 0 : 1]++; san.push(R.san(P, m)); R.make(P, m); }
    if (!g.look || typeof g.look.k !== 'string') g.look = { k: '', b: {} }; seen = new Set(); tip = 0; ChessTable.seat('him'); K.turnBoard(!!g.side); K.page('repaso', name(g), () => { stop(); back(); }); const body = K.el.body;
    ui = {}; ui.label = make('p', 'chess-kind', body); ui.label.setAttribute('role', 'status'); const nav = make('div', 'chess-nav', body), icon = (label, d, fn) => { const b = button('round', nav, '', fn); b.setAttribute('aria-label', label); b.title = label; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; return b; };
    ui.first = icon('Al principio', 'M6.5 5.5v13M17.5 5.5 11 12l6.5 6.5', () => go(0)); ui.prev = icon('Atrás', 'M14.5 5.5 8 12l6.5 6.5', () => go(at - 1)); ui.next = icon('Adelante', 'M9.5 5.5 16 12l-6.5 6.5', () => go(at + 1)); ui.last = icon('Al final', 'M17.5 5.5v13M6.5 5.5 13 12l-6.5 6.5', () => go(list_.length));
    ui.acts = make('div', 'chess-acts', body); ui.best = button('pill', ui.acts, 'Mejor jugada', best); ui.try = button('pill', ui.acts, 'Intentar desde aquí', attempt);
    ui.moves = make('ol', 'chess-moves', body); ui.moves.setAttribute('aria-label', 'Jugadas'); ui.cells = []; for (let i = 0; i < san.length; i += 2) { const li = make('li', '', ui.moves); for (const j of [i, i + 1]) if (san[j]) ui.cells[j] = button('', li, san[j], () => go(j + 1)); }
    ui.keys = make('section', 'chess-moments', body); const s = ui.sum = make('dl', 'chess-sum', body), row = (a, b) => { make('dt', '', s, a); return make('dd', '', s, b); }; row('Rival', (g.who || 'him') === 'him' ? 'Yo' : K.nameOf(g.who)); row('Nivel', g.help ? 'Jugando juntos' : level(g.level)); const o = X.opening(list_); if (o) row('Apertura', o.name); row('Capturas', 'tú ' + took[0] + ', ' + ((g.who || 'him') === 'him' ? 'yo ' : K.nameOf(g.who) + ' ') + took[1]); ui.great = row('Muy buenas', ''); ui.good = row('Buenas', ''); ui.worth = row('Para mirar otra vez', '');
    marks(); go(where === undefined ? 0 : where, true); if (where === undefined) K.say(K.one(T.open)); if (!done()) think(); ui.next.focus({ preventScroll: true });
  }
  const total = () => list_.filter((u, i) => hersAt(i)).length, done = () => g.look.k.length >= total(), stop = () => { job++; };
  // He goes through her moves one by one, while she already looks around
  async function think() {
    const n = ++job, mine = list_.map((u, i) => i).filter(hersAt); for (let c = g.look.k.length; c < mine.length; c++) {
      const i = mine[c], q = await ChessMind.best('', list_.slice(0, i), { depth: 4, ms: 500, all: true }); if (n !== job || K.view !== 'repaso') return; const top = q && q.list && q.list[0], me = top && q.list.find(x => x.move === list_[i]); let k = '=';
      if (me) { const gap = clamp(top.v) - clamp(me.v), P = place(i), m = R.read(P, list_[i]), again = (m & R.TAKE) && i && R.to(m) === R.to(R.read(place(i - 1), list_[i - 1])); R.make(P, m); const mate = R.end(P) === 'mate';
        if (mate || me === top && !again && q.list.length > 3 && clamp(top.v) - clamp(q.list[1].v) >= 150 && top.v > -400) k = '!'; else if (gap <= 50) k = '='; else if (gap <= 140 || me.v >= 700 || top.v <= -700) k = '.'; else k = '?';
        if (k === '?' || k === '.') g.look.b[c] = top.move; if (top.v > 28000 && me !== top && !mate) { g.look.b[c] = top.move; g.look.m = (g.look.m || []).concat(c); } }
      g.look.k += k; marks(); label();
    }
    K.keep(); pay(); marks(); label();
  }
  function marks() {
    const c = { '!': 0, '=': 0, '.': 0, '?': 0 }; for (const k of g.look.k) c[k]++; ui.great.textContent = c['!']; ui.good.textContent = c['=']; ui.worth.textContent = c['?']; for (const i in ui.cells) if (hersAt(+i)) ui.cells[i].dataset.kind = { '!': 'great', '?': 'worth' }[kind(+i)] || '';
    // The moments to jump to: the best ones and the ones worth a second look, the end, and at most six
    const l = []; for (let i = 0; i < list_.length; i++) if (hersAt(i) && (kind(i) === '!' || kind(i) === '?')) l.push(i); while (l.length > 6) { const q = l.findIndex((x, j) => j && kind(x) === kind(l[j - 1])); l.splice(q < 0 ? 0 : q, 1); } keys = l; ui.keys.replaceChildren(); if (!done()) { make('p', 'hint', ui.keys, 'Estoy mirando la partida: ' + g.look.k.length + ' de ' + total() + ' jugadas.'); return; }
    if (l.length) { make('h3', '', ui.keys, 'Momentos'); for (const i of l) { const b = button('chess-moment ' + (kind(i) === '!' ? 'great' : 'worth'), ui.keys, '', () => go(i + 1)); make('b', '', b, 'Jugada ' + ((i >> 1) + 1)); make('span', '', b, T.kind[kind(i)]); b.at = i + 1; } }
  }
  function label() {
    const i = at - 1, P = K.P, k = i >= 0 && hersAt(i) ? kind(i) : ''; ui.label.className = 'chess-kind' + (k === '!' ? ' great' : k === '?' ? ' worth' : ''); ui.label.replaceChildren(); make('b', '', ui.label, i < 0 ? 'El comienzo' : says(i)); make('span', '', ui.label, k ? T.kind[k] : '\u00a0');
    ui.first.disabled = ui.prev.disabled = at < 1; ui.next.disabled = ui.last.disabled = at >= list_.length; const j = spotOf(); ui.best.disabled = j < 0 || !done() && nth(j) >= g.look.k.length; ui.try.disabled = j < 0; void P;
    for (const c in ui.cells) ui.cells[c].toggleAttribute('data-now', +c === i); for (const b of ui.keys.querySelectorAll('.chess-moment')) b.toggleAttribute('data-now', b.at === at);
  }
  // The move in words: "Tu caballo a f3"
  function says(i) { const P = place(i), m = R.read(P, list_[i]), v = voice(g), k = P.b[R.from(m)] & 7, who = hersAt(i) ? v.hers(k) : v.his(k); R.make(P, m); const end = R.end(P); return K.low(who) + (m & R.CASTLE ? ' se enroca' : (m & R.TAKE ? ' captura en ' : ' a ') + R.name(R.to(m))) + (end === 'mate' ? ', mate' : R.check(P) ? ', jaque' : ''); }
  // Her decision that belongs to what is on the board: the one she just made, or the one she is about to make
  const spotOf = () => at > 0 && hersAt(at - 1) ? at - 1 : at < list_.length && hersAt(at) ? at : -1;
  function go(i, quiet) {
    i = Math.max(0, Math.min(list_.length, i)); const one = i === at + 1 && !quiet; at = i; tip++; const P = place(i), prev = i ? place(i - 1) : null, m = i ? R.read(prev, list_[i - 1]) : 0, mk = { last: i ? [R.from(m), R.to(m)] : null, check: R.check(P) ? P.king[P.side >> 3] : -1 }; if (one && !K.B.busy) K.step(P, m, mk); else K.show(P, mk);
    label(); if (i) seen.add(i); const c = ui.cells[i - 1]; if (c) { const t = c.offsetTop - ui.moves.offsetTop; if (t < ui.moves.scrollTop || t > ui.moves.scrollTop + ui.moves.clientHeight - 26) ui.moves.scrollTop = t - ui.moves.clientHeight / 2; } else ui.moves.scrollTop = 0;
    if (!quiet && i) { const k = hersAt(i - 1) ? kind(i - 1) : ''; if (k === '?') K.say(K.one(T.worth), [['Muéstrame', best, true]]); else if (k === '!') K.say(K.one(T.great), null, 'clap'); else if (i === list_.length) K.say(T.end[g.r]); else K.say(''); } pay();
  }
  function best() {
    const i = spotOf(); if (i < 0) return; const n = nth(i), k = g.look.k[n]; if (k === undefined) return; const u = g.look.b[n] || list_[i], same = u === list_[i], P = place(i), m = R.read(P, u), v = voice(g); if (!m) return; at = i; K.show(P, { last: i ? (q => [R.from(q), R.to(q)])(R.read(place(i - 1), list_[i - 1])) : null, check: R.check(P) ? P.king[P.side >> 3] : -1 }); label();
    const now = ++tip; K.later(0.35, () => { if (now !== tip) return; K.B.marks.arrows = [Object.assign(K.arrow(u), { color: '#8fd6a0' })]; K.B.touch(); }); const soon = (g.look.m || []).includes(n), own = R.read(P, list_[i]), slip = same || soon ? '' : X.slip(P, own, m, v), why = slip === T.why.guard ? slip : X.reason(P, m, v, soon ? 29000 : 0) || slip, to = K.low(v.hers(P.b[R.from(m)] & 7)) + (m & R.CASTLE ? ' se enroca' : ' a ' + R.name(R.to(m)));
    K.say(same ? T.same + (why ? ' ' + why : '') : to + '. ' + (why || T.why.none), same ? null : [['Intentar desde aquí', attempt, true]]);
  }
  // From here she plays on. It counts for nothing, and afterwards they are back at the same place
  function attempt() { const i = spotOf(); if (i < 0) return; const game = g, from = back; stop(); K.attempt({ who: g.who || 'him', level: g.level, side: g.side, help: false, moves: list_.slice(0, i), back: () => open(game, from, i) }); }
  function pay() { if (!g.look || g.look.paid || !done() || seen.size < Math.min(8, list_.length)) return; if (!K.data().games.includes(g)) return; g.look.paid = 1; K.earn(0, K.E.review); K.sound('twinkle'); K.say(T.paid.replace('{n}', K.E.review), null, 'clap'); }
  function key(e) {
    const d = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: list_.length }[e.key]; if (d !== undefined) { if (d >= 0 && d <= list_.length) go(d); return true; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { const q = e.key === 'ArrowDown' ? keys.find(i => i + 1 > at) : keys.slice().reverse().find(i => i + 1 < at); if (q !== undefined) go(q + 1); return true; } return false;
  }

  Chess.pages.partidas = { title: 'Mis partidas', note: d => d.games.length ? 'Míralas otra vez, conmigo' : '', open: list, leave() { shown = null; } };
  Chess.pages.repaso = { title: 'Repaso', note: () => '', open, key, leave: stop };
  X.look = () => ({ at, k: g && g.look.k, b: g && g.look.b, keys, done: g && done(), seen: seen.size }); return X;
})();
