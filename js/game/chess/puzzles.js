/* ========================================
   CHESS / PUZZLES
   "Acertijos": one position, one idea, one move that is better than all the others. They wait
   until she knows every lesson and has won a game; then he leaves her a note about it.

     ChessPuzzles.open(theme, level)   straight into one      ChessPuzzles.ready()   may she already?
     ChessPuzzles.count(theme)         [solved, all]          ChessPuzzles.last(theme)   one she solved
     Chess.pages.acertijos  the list      .acertijo  one of them on the board      .carta  the note

   Nothing here hurries her: no clock, no rating, no streak, nothing that comes only today. A
   wrong move is answered, so that she sees why, and then she takes it back. Hints grow.
   A move that is just as good as the one in the file counts too (`judge`).

   The puzzles: js/data/chess-puzzles.js. They were made with the engine of this game and
   every one was proven to have a single best move at each step (private/tools/round9/ch/puz).
   From her own games there are more: `dig` looks for moments with one move that she missed.

   Kept in GameState.bag('chess').puz:  { note: 1 the note was read, s: { id: 1 } solved,
     own: [{ id, f, p, l, w: rival, d: day, k: her side, done }] }.   A game that was searched has z: 1
   ======================================== */

const ChessPuzzles = (function () {
  const K = Chess.kit, R = K.R, W = K.W, T = CHESS_WORDS.puzzles, X = {}, { make, button } = K, { clamp, hash2, noise2 } = Object.assign({}, WOL, WOL.Noise), NAMES = ['Fácil', 'Medio', 'Difícil', 'Muy difícil'], cap = t => t.charAt(0).toUpperCase() + t.slice(1);
  const bag = () => { const d = K.data(); if (!d.puz || typeof d.puz !== 'object') d.puz = {}; const p = d.puz; if (!p.s || typeof p.s !== 'object') p.s = {}; if (!Array.isArray(p.own)) p.own = []; return p; };
  // The file, read when it is first needed. A line: id level|position|his move|the moves|what is behind it|how it goes on
  let sets = null; const all = X.all = () => { if (sets) return sets; sets = {}; for (const t in CHESS_THEMES) sets[t] = (CHESS_PUZZLES[t] || '').trim().split('\n').filter(Boolean).map(s => { const [a, f, p, l, x, tail] = s.trim().split('|'), [id, level] = a.split(' '); return { id, t, level: +level, f, p, l: l.split(' '), x: x || '', tail: tail ? tail.split(' ') : [] }; }); return sets; };
  const solved = z => z.own ? !!z.own.done : !!bag().s[z.id]; X.count = t => { const l = t ? all()[t] : [].concat(...Object.values(all())); return [l.filter(solved).length, l.length]; };
  X.last = t => { const ids = Object.keys(bag().s); for (let i = ids.length; i--;) { const z = all()[t].find(q => q.id === ids[i]); if (z) return z; } return null; };
  const won = () => { const w = ChessReview.totals().win; return w.easy + w.medium + w.hard > 0; };
  X.ready = () => { const d = K.data(); return CHESS_LESSONS.every(l => d.lessons[l.id]) && won(); };
  const at = (f, l) => { const P = R.start(f || undefined); for (const u of l) { const m = R.read(P, u); if (!m) break; R.make(P, m); } return P; };

  /* ---------- His note ---------- */

  let sheet = null, note = null;
  Chess.arrive.push(() => { if (bag().note || !X.ready()) return false; letter(); return true; });
  function letter() {
    K.drop(); K.clear(); ChessTable.seat('him'); K.page('carta', 'Para ti', () => shut()); K.el.board.style.visibility = 'hidden'; if (!note) note = make('article', 'chess-note-page', K.el.root); note.hidden = false; note.replaceChildren(); sheet = { t: 0 }; const him = ChessBook.state(CHESS_PAGES.find(p => p.id === 'him')) === 2, pet = CHESS_PAGES.find(p => p.who && p.who !== 'him' && ChessBook.state(p) === 2);
    make('p', '', note, him || !pet ? T.note[0] : T.noteOther.replace('{x}', K.nameOf(pet.who))); for (const t of T.note.slice(1)) make('p', '', note, t); const a = make('div', 'chess-acts', note); button('book-ink main', a, 'Ver los acertijos', () => { shut(true); list(); }); button('book-ink', a, 'Luego', () => shut()); place(); K.sound('page'); K.say(T.left, null, 'shy'); make('p', 'hint', K.el.body, T.where); a.firstChild.focus({ preventScroll: true });
  }
  function shut(quiet) { bag().note = 1; K.keep(); if (!quiet) K.menu(); }
  function place() { if (!note || !sheet) return; const e = K.el, narrow = !e.wide, room = narrow ? innerWidth : e.cardX - 12, y = ChessTable.edge + 26, w = Math.min(room - 60, 520), h = Math.min((narrow ? innerHeight * 0.62 : innerHeight - 28) - y, 380), x = room / 2 - w / 2; sheet.r = { x, y, w, h }; Object.assign(note.style, { left: x + 34 + 'px', top: y + 30 + 'px', width: w - 68 + 'px', height: h - 54 + 'px' }); }
  // A sheet that was folded in the middle, in characters
  const PAPER = WOL.Color.hex('#f9ecd8'), ROSE = WOL.Color.hex('#d8486f'), DOTS = Array.from('·∙:-~').map(WOL.glyph), HEART = WOL.glyph('♥');
  function paper(fb, S, dt) {
    if (!sheet || !sheet.r) return; sheet.t += dt; const Rr = Weather.renderer, r0 = sheet.r, [x0, y0] = Rr.toCells(r0.x, r0.y), [x1, y1] = Rr.toCells(r0.x + r0.w, r0.y + r0.h), o = clamp((sheet.t - 0.15) / 0.55, 0, 1), open = o * o * (3 - 2 * o), mid = (y0 + y1) / 2, top = mid - (mid - y0) * open; note.style.opacity = clamp((sheet.t - 0.6) / 0.3, 0, 1); const { cols, rows } = fb;
    for (let r = Math.max(0, Math.floor(top - 1)); r < Math.min(rows, y1 + 3); r++) for (let c = Math.max(0, Math.floor(x0 - 3)); c < Math.min(cols, x1 + 4); c++) {
      const i = r * cols + c, lean = (r - mid) * 0.06, dx = Math.max(x0 + lean - c, c - x1 - lean, 0), dy = Math.max(top - r, r - y1, 0) * 2, sh = 0.5 * Math.exp(-Math.hypot(dx, dy) * 0.6); fb.halves(i, 0.05, 0.015, 0.03, sh, 0.05, 0.015, 0.03, sh);
      const l = [0.25, 0.75].map(k => { const y = r + k; if (y < top || y > y1 || c < x0 + lean || c > x1 + lean) return 0; const fold = Math.abs(y - mid), up = y < mid ? 1 - 0.3 * (1 - open) : 1; return (0.97 - 0.13 * Math.exp(-fold * 1.3) - 0.05 * (y - top) / (y1 - top) + (noise2(c * 0.8, y * 1.6) - 0.5) * 0.03) * up; }); if (!l[0] && !l[1]) continue; fb.halves(i, PAPER[0] * l[0], PAPER[1] * l[0], PAPER[2] * l[0], l[0] ? 1 : 0, PAPER[0] * l[1], PAPER[1] * l[1], PAPER[2] * l[1], l[1] ? 1 : 0);
      if (l[0] && l[1]) { fb.gl[i] = 0; fb.ia[i] = 0; const h = hash2(c * 3 + 7, r * 5 + 1), k = l[0]; if (h < 0.3) fb.ink(i, DOTS[h * 16 | 0], PAPER[0] * k * 0.86, PAPER[1] * k * 0.8, PAPER[2] * k * 0.74, 0.5); }
    }
    // A heart instead of a name under it
    if (open > 0.98) { const c = Math.round(x1 - 9), r = Math.round(y1 - 4), b = 0.88 + 0.12 * Math.sin(sheet.t * 4); [' ## ## ', '#######', '#######', ' ##### ', '  ###  ', '   #   '].forEach((row, y) => { if (y & 1) return; const low = ['#######', ' ##### ', '   #   '][y >> 1]; for (let x = 0; x < 7; x++) { const t = row[x] === '#' ? 0.92 : 0, u = low[x] === '#' ? 0.92 : 0, i = (r + (y >> 1)) * cols + c + x; if ((t || u) && fb.inside(c + x, r + (y >> 1))) { fb.halves(i, ROSE[0] * b, ROSE[1] * b, ROSE[2] * b, t, ROSE[0] * b * 0.9, ROSE[1] * b * 0.9, ROSE[2] * b * 0.9, u); fb.ink(i, HEART, 1, 0.75, 0.8, 0.35 * (t && u ? 1 : 0)); } } }); }
  }
  Chess.pages.carta = { title: '', note: () => '', open: letter, draw: paper, size: place, leave() { sheet = null; if (note) note.hidden = true; K.el.board.style.visibility = ''; } };

  /* ---------- The list ---------- */

  let level = -1, art = [], digging = 0, skipped = new Set(), rows = null;
  const bar = X.bar = (a, b) => { const n = b ? a >= b ? 10 : Math.min(9, Math.ceil(a / b * 10)) : 0; return '♥\uFE0E'.repeat(n) + '♡\uFE0E'.repeat(10 - n); }, waiting = () => bag().own.filter(o => !o.done);
  function list() {
    K.drop(); K.clear(); ChessTable.seat('him'); K.page('acertijos', 'Acertijos', true); Z = null; art = []; const body = K.el.body, own = make('div', 'chess-own-moment', body), b = button('chess-big main', body, '', () => begin(pick(''), '')), [n, m] = X.count(); make('b', '', b, 'Sorpréndeme'); make('span', '', b, n ? 'Llevas ' + n + ' de ' + m + '. Va uno cualquiera' : 'Uno cualquiera, empezando suavecito');
    const r = make('div', 'tabs', body); r.setAttribute('role', 'radiogroup'); r.setAttribute('aria-label', 'Nivel'); const tabs = ['Todos', ...NAMES].map((t, i) => { const c = button('chip', r, t, () => { level = i - 1; tabs.forEach((q, j) => q.setAttribute('aria-checked', j === i)); K.sound('switch'); fill(); }); c.setAttribute('role', 'radio'); c.setAttribute('aria-checked', i - 1 === level); return c; }); rows = make('div', 'chess-themes', body); rows.own = own; fill(); mineCard(); show(pick('')); K.say(K.one(n ? T.back : T.hello)); hunt();
  }
  function fill() {
    rows.replaceChildren(); art = []; for (const t in CHESS_THEMES) { const o = CHESS_THEMES[t], l = all()[t].filter(z => level < 0 || z.level === level), a = l.filter(solved).length, b = button('chess-theme' + (l.length && a === l.length ? ' done' : ''), rows, '', () => begin(pick(t), t)); b.disabled = !l.length; const c = make('canvas', '', b); c.setAttribute('aria-hidden', 'true'); art.push([c, o.piece, o.dark]); make('b', '', b, o.name); const p = make('i', '', b, bar(a, l.length)); p.setAttribute('aria-hidden', 'true'); make('span', '', b, l.length ? a + ' de ' + l.length : 'De este nivel no hay'); b.addEventListener('pointerenter', () => { if (l.length) show(pick(t)); }); }
  }
  function mineCard() { const o = waiting()[0]; if (!rows || !rows.own.isConnected) return; rows.own.replaceChildren(); if (!o) return; const b = button('chess-big main', rows.own, '', () => begin(mine(o), '')), when = ChessReview.when(o.d); make('b', '', b, 'Esto pasó en tu partida'); make('span', '', b, '¿Lo ves ahora? ' + (o.w === 'him' ? 'Contra mí' : 'Contra ' + K.nameOf(o.w)) + (when ? ', el ' + when : '')); b.addEventListener('pointerenter', () => show(mine(o))); }
  const mine = o => ({ id: o.id, t: '', level: 1, f: o.f, p: o.p, l: o.l.split(' '), x: '', tail: [], own: o });
  function show(z) { if (!z) return; const P = at(z.f, [z.p]); K.turnBoard(!!P.side); K.show(P, { last: K.arrow(z.p) && [R.square(z.p), R.square(z.p.slice(2))], check: R.check(P) ? P.king[P.side >> 3] : -1 }); }
  // The next one: what she has not done, the easier ones first. Any theme: whatever comes, and slowly harder
  function pick(t) {
    const old = Z && Z.z.id, fits = z => (level < 0 || z.level === level) && z.id !== old; let l = (t ? all()[t] : [].concat(...Object.values(all()))).filter(fits), left = l.filter(z => !solved(z)); if (left.some(z => !skipped.has(z.id))) left = left.filter(z => !skipped.has(z.id)); if (!left.length) return K.one(l.length ? l : all()[t || 'mate1']); if (t) return left.reduce((a, b) => b.level < a.level ? b : a);
    const [n] = X.count(), odds = level >= 0 ? null : [Math.max(1.2, 6 - n / 12), 1 + n / 14, n < 12 ? 0.1 : n / 22, n < 60 ? 0 : n / 90], lv = odds && [0, 1, 2, 3].filter(i => left.some(z => z.level === i)), sum = lv && lv.reduce((a, i) => a + odds[i], 0); if (lv) { let r = Math.random() * sum, k = lv[0]; for (const i of lv) if ((r -= odds[i]) <= 0) { k = i; break; } left = left.filter(z => z.level === k); }
    const themes = [...new Set(left.map(z => z.t))], q = K.one(themes); return left.find(z => z.t === q);
  }

  /* ---------- One of them ---------- */

  let Z = null, ui = {};
  function begin(z, theme) {
    if (!z) return; K.drop(); K.clear(); ChessTable.seat('him'); const P0 = R.start(z.f); Z = { z, theme, line: z.l.slice(), at: 0, fails: 0, help: 0, wrong: 0, base: null, over: false }; K.page('acertijo', z.own ? 'De tu partida' : theme ? CHESS_THEMES[theme].name : 'Acertijo', () => list()); K.turnBoard(!P0.side); K.show(P0, {});
    const body = K.el.body, mate = /^mate/.test(z.t), kind = CHESS_THEMES[z.t]; ui = {}; ui.goal = make('p', 'chess-turn', body, z.own ? '¿Lo ves ahora?' : mate || theme ? kind.goal : T.find); ui.goal.setAttribute('role', 'status'); make('p', 'hint', body, (P0.side ? 'Tienes las claras. ' : 'Tienes las oscuras. ') + (z.own ? '' : NAMES[z.level] + (solved(z) ? ', y ya lo resolviste' : '') + '.')); ui.dots = make('div', 'chess-dots', body); ui.acts = make('div', 'chess-acts', body); ui.hint = button('pill', ui.acts, 'Pista', () => hint()); button('pill', ui.acts, 'Otro', () => { skipped.add(z.id); begin(pick(theme), theme); }); ui.calm = make('p', 'chess-note', body, T.calm); dots();
    K.say(z.own ? (z.own.w === 'him' ? T.own : T.ownOther.replace('{x}', K.nameOf(z.own.w))) : T.start[z.t] && (mate || theme) ? T.start[z.t] : K.one(T.any)); K.later(1, () => { const t = K.play(R.read(K.P, z.p), { slow: true }); K.later(t + 0.05, turn); }); if (K.el.wide) K.el.board.focus({ preventScroll: true });
  }
  const played = () => [Z.z.p].concat(Z.line.slice(0, Z.at)), dots = () => { ui.dots.replaceChildren(); const n = Z.line.length + 1 >> 1, i = Z.over ? n : Z.at >> 1; if (n < 2 || Z.z.own) return; ui.dots.setAttribute('aria-label', 'Jugada ' + Math.min(n, i + 1) + ' de ' + n); for (let j = 0; j < n; j++) make('i', j < i ? 'done' : j === i ? 'now' : '', ui.dots); };
  function turn() { const q = Z; if (!q || q.over) return; q.fails = q.help = 0; dots(); K.turn(true); q.base = ChessMind.best(q.z.f, played(), { ms: 700 }); }
  function move(m, carried) {
    const q = Z; if (!q || q.over) return; K.turn(false); K.B.marks.arrows = K.B.marks.glow = null; const u = R.uci(m), was = played(), t = K.play(m, { carried }); if (u === q.line[q.at] || R.end(K.P) === 'mate') { good(u, t); return; } judge(q, u, was, t);
  }
  // Not the move of the file. Is it as good? Otherwise: what he would do now
  async function judge(q, u, was, t) {
    const end = R.end(K.P), left = q.line.length - q.at + 1 >> 1, r = end ? null : await ChessMind.best(q.z.f, was.concat(u), { ms: 800 }), base = await q.base; if (q !== Z || K.view !== 'acertijo') return; const v = r ? -r.score : 0, top = base ? base.score : 0;
    if (r && v > 28000 && 30000 - v <= 2 * left - 2) { q.line = q.line.slice(0, q.at).concat(u, r.line); good(u, t); return; } if (r && top < 28000 && !/^mate/.test(q.z.t) && v >= top - 60 && (top > -150)) { q.line = q.line.slice(0, q.at).concat(u); q.also = true; good(u, t); return; }
    q.fails++; q.wrong++; const back = () => { if (q !== Z) return; const P = at(q.z.f, was); K.say(''); K.show(P, { last: [R.square(was[was.length - 1]), R.square(was[was.length - 1].slice(2))], check: R.check(P) ? P.king[P.side >> 3] : -1 }); K.turn(true); if (q.fails > 1 && q.help < q.fails - 1) hint(); else K.say(K.one(T.again)); }, ask = text => K.say(text, [['La devuelvo', back, true]], 'shy'); if (!r || !r.move) { K.later(t + 0.3, () => ask(end === 'stalemate' ? W.stale : T.drawn)); return; }
    const a = R.read(K.P, r.move), k = K.P.b[R.from(a)] & 7, takes = a & R.TAKE, check = R.check(K.P); K.later(t + 0.55, () => { const t2 = K.play(a, { slow: true }), mate = R.end(K.P) === 'mate'; K.later(t2 + 0.1, () => ask((mate ? T.mated : v > 28000 ? T.slow : takes ? K.one(T.takes) : check ? T.away : K.one(T.calmly)).replace('{mine}', W.his[k]))); });
  }
  function good(u, t) {
    const q = Z; q.at++; K.sound('twinkle'); if (q.line[q.at - 1] !== u) q.line = q.line.slice(0, q.at - 1).concat(u); if (R.end(K.P) || q.at >= q.line.length || !q.line[q.at + 1]) { K.later(t + 0.25, finish); return; } dots(); K.later(t + 0.55, () => { const m = R.read(K.P, q.line[q.at]); if (!m) { finish(); return; } q.at++; const t2 = K.play(m, { slow: true }); K.later(t2 + 0.05, () => { K.say(K.one(T.go), null, 'clap'); turn(); }); });
  }
  function hint() {
    const q = Z; if (!q || q.over || !K.B) return; const u = q.line[q.at], P = K.P, a = u && R.square(u); if (!u || !P.b[a] || (P.b[a] & 8) !== P.side) return; q.help++; const h = Math.min(3, q.help); if (h === 1) { K.say(q.at ? T.follow[q.z.t] || T.nudge : T.hint[q.z.t] || T.nudge); return; } if (h === 2) { K.say(T.square); K.B.marks.glow = [{ sq: a }]; } else { K.say(T.arrow); K.B.marks.glow = null; K.B.marks.arrows = [K.arrow(u)]; } K.B.touch();
  }
  // What it was: a sentence about what one could see on the board
  function why(q) {
    const z = q.z, x = z.x.split(':'), his = i => W.his[x[i]], hers = i => W.hers[x[i]]; if (q.also) return T.also; const mate = R.end(K.P) === 'mate'; let t = ''; if (x[0] === 'fork') t = T.why.fork.replace('{yours}', hers(1)).replace('{a}', his(2)).replace('{b}', his(3)); else if (x[0] === 'pin') t = T.why.pin.replace('{mine}', his(1)).replace('{behind}', his(2)); else if (x[0] === 'stuck') t = T.why.stuck.replace('{mine}', his(1)).replace('{behind}', his(2)); else if (x[0] === 'open') t = T.why.open.replace('{front}', hers(1)).replace('{yours}', hers(2)).replace('{mine}', his(3)); else if (mate) return K.one(T.mates); else if (z.t === 'finales') t = T.why[x[0]] || T.why.promo; else { const P = at(z.f, [z.p]), m = R.read(P, z.l[0]); t = ChessReview.reason(P, m, { hers: k => W.hers[k], his: k => W.his[k] }, 0) || T.why[z.t] || ''; } return cap(t.replace(/ de el /g, ' del ').replace(/ a el /g, ' al '));
  }
  function finish() {
    const q = Z; if (!q || q.over) return; q.over = true; K.turn(false); dots(); const z = q.z, d = bag(), first = !solved(z), n = z.own ? K.E.puzzle.own : K.E.puzzle.levels[z.level]; ui.goal.textContent = '¡Resuelto!'; ui.calm.remove(); if (first) { if (z.own) z.own.done = 1; else d.s[z.id] = 1; } ui.acts.replaceChildren(); let prize = []; if (first) { const p = make('p', 'chess-won', ui.acts); p.innerHTML = '<span>+' + n + ' ' + K.CROWN + '</span>'; K.earn(0, n); prize = ChessBook.prizes(); }
    const next = button('pill main', ui.acts, 'Otro', () => begin(pick(q.theme), q.theme)); button('pill', ui.acts, 'Verlo otra vez', () => again(q)); const page = z.t && CHESS_PAGES.find(p => p.theme === z.t); if (page && ChessBook.fresh(page)) button('pill', ui.acts, 'Página nueva', () => Chess.pages.cuaderno.open(false, page.id)).classList.add('chess-new-page'); button('pill', ui.acts, 'Todos los acertijos', () => list()); next.focus({ preventScroll: true });
    Chess.party = Math.max(Chess.party || 0, first ? 1.2 : 0.5); K.sound(first ? 'win' : 'twinkle'); const [a, b] = z.t ? X.count(z.t) : [0, 1], text = why(q); K.say(prize[0] || (first && a === b ? T.full.replace('{x}', CHESS_THEMES[z.t].name.toLowerCase()) : (q.wrong || q.also ? '' : K.one(T.yes) + ' ') + text), null, 'clap'); if (z.tail.length && !q.also) { K.later(2.6, () => run(z.tail.slice())); }
  }
  // How it goes on, or all of it once more
  function run(l) { const u = l.shift(), m = u && R.read(K.P, u); if (!m || K.view !== 'acertijo') return; const t = K.play(m, { slow: true }); if (l.length) K.later(t + 0.6, () => run(l)); }
  function again(q) { K.drop(); K.show(R.start(q.z.f), {}); K.say(why(q)); K.later(0.8, () => run([q.z.p].concat(q.line, q.also ? [] : q.z.tail))); }

  /* ---------- From her own games ----------
     A moment in which one move was clearly better than everything else, and she played something different */

  async function dig(g, on) {
    const l = g.moves.split(' ').filter(Boolean), P = R.start(), found = g.zf || (g.zf = []), n = ++digging, ask = (moves, o) => ChessMind.best('', moves, o); let took = -1; for (let i = 0; i < l.length; i++) {
      const m = R.read(P, l[i]); if (!m) break; const hers = P.side === g.side; if (hers && i > 3 && i >= (g.zi || 0) && R.legal(P).length > 4) {
        const now = l.slice(0, i), a = await ask(now, { depth: 4, ms: 420 }); if (n !== digging || !on()) return false; g.zi = i + 1; const best = a && R.read(P, a.move);
        if (best && a.move !== l[i] && !((best & R.TAKE) && R.to(best) === took) && (a.score >= 150 || a.score >= -80)) {
          const b = await ask(now.concat(l[i]), { depth: 4, ms: 300 }); if (n !== digging || !on()) return false; const did = b ? -b.score : 0, mate = a.score > 28000; if (mate ? did < 28000 && a.score >= 29995 : a.score - did >= 230 && did <= 350) {
            const A = await ask(now, { ms: 1100 }), B = await ask(now, { ms: 1100, not: [a.move] }); if (n !== digging || !on()) return false; if (A.move === a.move && (A.score > 28000 ? B.score < A.score : A.score - B.score >= 200 && B.score <= 350)) { const Q = at('', l.slice(0, i - 1)), sure = A.score > 28000 ? A.line.slice(0, 30000 - A.score) : [A.move]; found.push({ v: Math.min(2000, A.score - B.score), o: { id: 'own-' + (g.day || '') + '-' + l.length + '-' + i, f: R.fen(Q), p: l[i - 1], l: sure.join(' '), w: g.who || 'him', d: g.day, k: g.side } }); }
          } } }
      took = m & R.TAKE ? R.to(m) : -1; R.make(P, m);
    }
    const p = bag(), best = found.sort((a, b) => b.v - a.v).filter((q, i, l) => l.findIndex(x => x.o.l === q.o.l) === i).slice(0, 2).map(q => q.o).filter(o => !p.own.some(q => q.id === o.id)); p.own.unshift(...best); const open = p.own.filter(o => !o.done).slice(0, 12), done = p.own.filter(o => o.done).slice(0, 8); p.own = open.concat(done); delete g.zf; delete g.zi; g.z = 1; K.keep(); return best.length;
  }
  async function hunt() { for (const g of K.data().games.slice(0, 12)) { if (g.z || g.help) continue; if (waiting().length > 5) return; const r = await dig(g, () => K.view === 'acertijos'); if (r === false) return; if (r) mineCard(); } }
  // Right after a game, while she looks at how it ended
  Chess.after.push((g, box) => { if (g.help || !X.ready() || !bag().note) return; dig(g, () => box.isConnected && K.view === 'game').then(n => { if (n && box.isConnected) button('pill', box, n > 1 ? 'De aquí salieron acertijos' : 'De aquí salió un acertijo', () => begin(mine(waiting()[0]), '')).classList.add('chess-new-page'); }); });

  function tick() { if (!art.length || !K.B) return; const [c, k, dark] = art[0], q = 40 * K.B.dpr; if (!c.isConnected) { art.shift(); return; } const s = ChessSets.sprite(K.B.pieces, dark ? 1 : 0, k, q); if (!s) { ChessSets.work(6); return; } c.width = Math.round(q * 0.9); c.height = s.height; c.style.width = c.width / K.B.dpr + 'px'; c.getContext('2d').drawImage(s, (c.width - s.width) / 2, 0); art.shift(); }
  const stop = () => { digging++; };
  Chess.pages.acertijos = { title: 'Acertijos', note: () => { if (!bag().note && !X.ready()) return ''; const [a, b] = X.count(); return waiting().length ? 'Hay uno de tu partida' : a ? a === b ? 'Todos. Los ' + b : 'Llevas ' + a + ' de ' + b : 'Una posición, una idea'; }, open: list, tick, leave: stop };
  Chess.pages.acertijo = { title: 'Acertijo', note: () => '', open: begin, move, leave() { stop(); } };
  X.open = (t, l) => { if (l !== undefined) level = l; begin(pick(t || ''), t || ''); }; X.begin = begin; X.dig = dig; X.mine = mine; Object.defineProperty(X, 'now', { get: () => Z }); return X;
})();
