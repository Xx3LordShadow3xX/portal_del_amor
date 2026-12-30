/* ========================================
   CHESS
   The two of them at a table: games against him, playing together with help, and his
   lessons. It opens from any chess set in the house (js/themes/cabin.js, useThing).

     Chess.open()      over the room (js/ui/stage.js)
     Chess.close()     an unfinished game waits, exactly as it stands

   More pages have files of their own and come in through Chess.pages (js/game/chess/showcase.js):
     Chess.pages.name = { title, note(data), open }    a door in the menu. They work with Chess.kit
                          tick(dt) draw(fb, S, dt) key(e) size() leave()    while it is open
                          move(m, carried)          she moved a piece on it, after Chess.kit.turn(true)
     Chess.after = [fn(game, box)]                      a game is over. box: where buttons can be put
     Chess.arrive = [fn()]                              she is at the menu. true: something is shown there now

   rules.js what is allowed, engine.js + mind.js who thinks, board.js + sets.js how it looks,
   table.js him and the table. What he teaches: js/data/chess-lessons.js. What he says:
   js/data/chess-words.js. What is earned: ECONOMY.chess.

   Everything is kept in GameState.bag('chess'):
     crowns   little crowns, a currency of its own: only seen here, never exchanged for hearts
     lessons  { id: 1 } learned      hard  { id: n } what did not come easily, asked again later
     game     { level, side, help, moves } the one that waits. It is saved after every move. plan: the opening he plays along with
     games    the finished ones, newest first: { r, who, level, side, help, moves, day }
     who      whom she plays: 'him', one of the animals or 'any'. In a game without who it is him
     own      { pieces: [], boards: [] } what she has      hush  true: nobody jokes over the board
     set      { pieces, board } on the table      lost  how often in a row on easy, see engine.js, mercy
     free     1: everything is open. Before that: the lessons, then one game together (wayIn)
     hola     1: she has read his first letter      ready  1: the letter after their first game waits for her
     scan     1: the older games were looked through once more for openings (book.js)
   ======================================== */

const Chess = (function () {
  const R = ChessRules, W = CHESS_WORDS, V = CHESS_RIVALS, E = ECONOMY.chess, C = {}, KEEP = 60, LEVELS = [['easy', 'Fácil', 'Juego relajado y se me pasan cosas.'], ['medium', 'Medio', 'Si dejas algo suelto, me lo llevo.'], ['hard', 'Difícil', 'Pienso varias jugadas adelante.']];
  const one = l => l[Math.random() * l.length | 0], sqOf = s => s.charCodeAt(0) - 97 + (s.charCodeAt(1) - 49) * 16, square = ChessBoard.square, low = s => s.charAt(0).toUpperCase() + s.slice(1);
  const data = () => { const d = GameState.bag('chess'); for (const [k, v] of [['crowns', 0], ['lessons', {}], ['hard', {}], ['games', []], ['set', { pieces: 'wood', board: 'walnut' }], ['lost', 0], ['level', 'easy'], ['side', 'light'], ['who', 'him'], ['own', {}], ['hush', false]]) if (d[k] === undefined || d[k] === null || typeof d[k] !== typeof v) d[k] = v; if (!Array.isArray(d.games)) d.games = []; for (const [k, v] of [['pieces', 'wood'], ['boards', 'walnut']]) if (!Array.isArray(d.own[k])) d.own[k] = [v]; if (!d.table || !Array.isArray(d.table.things)) d.table = { cloth: '', things: [{ id: 'candles', s: -1, d: 88, v: 88 }, { id: 'cocoa', s: 1, d: 74, v: 96 }] }; return d; }, keep = () => GameState.keepBag('chess');
  const CROWN = '<svg class="crown" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.4 8.2 7.6 12 12 5l4.4 7 4.2-3.8-1.7 9.6H5.1L3.4 8.2Z"/><circle cx="12" cy="4" r="1.5"/><circle cx="3" cy="7" r="1.3"/><circle cx="21" cy="7" r="1.3"/></svg>';

  // Who sits there, and what they say. Whoever has not arrived yet cannot play
  const PETS = WOL.Pack.order, foe = () => G && G.who || 'him', pet = () => foe() !== 'him', nameOf = w => w === 'him' ? 'él' : CHARACTERS[w].name, words = (k, w) => { const l = V[w || foe()]; return l && l[k] || W[k]; }, here = w => w === 'him' || w === 'any' || WOL.Pack.has(w);
  let peek = -1, past = null, kept = null, news = null, el = null, B = null, view = '', P = R.start(), G = null, L = null, mine = false, jobs = [], quietFor = 0, still = 0, san = [], think = null, run = 0, over = false, asked = null;
  // Later, on the clock of the stage. Leaving a view forgets all of it
  const later = (s, fn) => { jobs.push({ t: s, fn }); }, drop = () => { jobs = []; run++; peek = -1; past = null; ChessMind.stop(); mine = false; asked = null; promo(null); };
  const sound = (name, sq) => { const S = Weather.scene && Weather.scene.S; if (S) S.sound(name, { x: 0.3 + (sq === undefined ? 0.15 : (sq & 7) * 0.04) }); };

  /* ---------- What he says ---------- */

  function say(text, buttons, mood) {
    el.words.textContent = text; el.say.classList.toggle('on', !!text); if (el.task) el.task.hidden = !el.task.textContent || text.includes(el.task.textContent); el.asks.replaceChildren(); el.asks.hidden = !buttons; if (buttons) for (const [name, fn, main] of buttons) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chess-ask' + (main ? ' main' : ''); b.textContent = name; b.addEventListener('click', fn); el.asks.append(b); }
    asked = buttons || null; quietFor = 0; el.say.classList.remove('fresh'); void el.say.offsetWidth; el.say.classList.add('fresh'); if (mood !== null) ChessTable.mood(mood || 'talk', Math.min(4, 1.4 + text.length / 30)); bubble();
  }
  // Only now and then, and not on top of what he just said
  const chat = (list, chance, mood) => { if (!data().hush && list && Math.random() < chance && quietFor > 5 && !asked) { say(one(list), null, mood); return true; } return false; };
  function bubble() {
    const h = ChessTable.head(); if (!h || !el) return; const left = h.x + h.s * 0.12, room = el.wide ? el.cardX - left - 14 : innerWidth - left - 10; el.say.style.maxWidth = Math.round(Math.max(150, Math.min(340, room))) + 'px'; el.say.style.left = Math.round(left) + 'px'; el.say.style.top = Math.round(Math.max(12, h.y - h.s * 0.045)) + 'px';
  }

  /* ---------- The page ---------- */

  const make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; };
  const button = (cls, parent, text, fn) => { const b = make('button', cls, parent, text); b.type = 'button'; b.addEventListener('click', fn); return b; };
  function build(root) {
    el = { root }; el.board = make('canvas', 'chess-board', root); el.board.setAttribute('role', 'application'); el.board.setAttribute('aria-label', 'Tablero de ajedrez. Flechas para moverte, Enter para escoger y mover');
    el.say = make('div', 'chess-say', root); el.words = make('p', '', el.say); el.words.setAttribute('role', 'status'); el.asks = make('div', 'chess-asks', el.say); el.voice = make('p', 'chess-voice', root); el.voice.setAttribute('aria-live', 'polite');
    el.promo = make('div', 'chess-promo', root); el.promo.hidden = true; el.card = make('aside', 'chess-card', root); const top = make('header', 'chess-top', el.card); el.back = button('round chess-back', top, '', () => goBack()); el.back.setAttribute('aria-label', 'Volver al menú'); el.back.title = 'Volver'; el.back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 5.5 8 12l6.5 6.5"/></svg>';
    el.title = make('h2', '', top); el.crowns = make('span', 'chess-crowns', top); el.crowns.title = 'Coronitas'; el.crowns.innerHTML = CROWN + '<b></b>'; const x = button('round', top, '', () => Stage.close()); x.setAttribute('aria-label', 'Cerrar el ajedrez'); x.title = 'Cerrar'; x.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m6.5 6.5 11 11M17.5 6.5l-11 11"/></svg>';
    el.body = make('div', 'chess-body', el.card); Shell.pane({ el: el.card, name: 'chess', radius: 26, alpha: () => Shell.value('stage') }, [-0.07, -0.09, -0.04], 0.2);
    B = C.board = new ChessBoard(el.board, { ask: { moves, go, tap: s => peek >= 0 ? (live(), true) : tap(s), hot: s => !!(L && L.step.tap && mine), say: t => { el.voice.textContent = t; }, landed, key: e => B.cursor < 0 && turnPage(e) } });
  }
  // A piece stands: wood on wood, and what it means. `past`: she is looking back, see below
  let heavy = false, crown = false, goBack = () => menu(); const tune = m => { heavy = !!(m & R.TAKE); crown = !!R.promo(m); };
  function landed(s, last) { const Q = past || P; sound(heavy ? 'chess-take' : 'chess-move', s); heavy = false; if (crown) { crown = false; sound('chess-crown', s); return; } if (last && Q.king[Q.side >> 3] >= 0 && R.check(Q)) sound(R.end(Q) === 'mate' ? 'chess-mate' : 'chess-check', s); }
  function size(w, h) {
    const wide = el.wide = w >= 900, card = wide ? Math.max(292, Math.min(350, w * 0.235)) : w - 24, edge = Math.max(18, w * 0.022); el.root.classList.toggle('narrow', !wide); el.card.style.width = card + 'px'; el.cardX = w - card - edge; el.card.style.right = wide ? edge + 'px' : '12px';
    const room = wide ? el.cardX - 14 : w, foot = wide ? h - 6 : h * 0.62, x = room / 2, top = foot * 0.25, bw = Math.min(room - 12, (foot - top) * 1.3), bh = foot - top; B.fit(bw, bh); B.base = null; const pg = C.pages[view]; if (pg && pg.size) later(0, () => pg.size()); el.board.style.left = x - bw / 2 + 'px'; el.board.style.top = top + 'px';
    const b = B.box; ChessTable.set({ x, edge: top + b.y - b.h * 0.035, size: foot * 0.62, half: b.w / 2, foot, right: wide ? el.cardX : 0 }); bubble();
  }
  const crowns = plus => { const b = el.crowns.lastElementChild; b.textContent = data().crowns; if (plus) { const s = make('span', 'chess-plus', el.crowns, '+' + plus); s.addEventListener('animationend', () => s.remove()); } };
  function earn(hearts, crown, text) { const d = data(); if (crown) d.crowns += crown; keep(); crowns(crown); if (hearts) GameState.earn(hearts, { why: 'chess', say: text || '' }); }
  // What she has chosen in the showcase lies on the table; what she only looks at there does not stay.
  // A game keeps the pieces it began with until it is over
  function dress(o) { const d = data(), g = view === 'game' ? G : view === 'menu' ? d.game : null, s = g && g.look || d.set, p = o && o.pieces || s.pieces, b = o && o.board || s.board, P0 = ChessSets.PIECES[p] ? p : 'wood', B0 = ChessSets.BOARDS[b] ? b : 'walnut'; if (B.pieces !== P0 || B.board !== B0) { B.pieces = P0; B.board = B0; B.base = null; B.touch(); } }
  function page(name, title, back) { const g = C.pages[view]; if (g && g.leave && view !== name) g.leave(); view = name; goBack = typeof back === 'function' ? back : () => menu(); dress(); el.title.textContent = title; el.back.hidden = !back; el.body.replaceChildren(); el.task = null; el.body.className = 'chess-body ' + name; el.body.scrollTop = 0; crowns(); }

  /* ---------- The menu ---------- */

  function show(p, marks) { P = p; B.marks = marks || {}; B.place(P.b); }
  const turnBoard = black => { if (B.flip !== black) { B.flip = black; B.base = null; } };
  let first = true;
  // First the lessons, then one game together, won or lost. After that everything is open, and it stays open
  const wayIn = () => { const d = data(); if (!d.free && !d.ready && (d.games.length || typeof ChessBook !== 'undefined' && ChessBook.full('todo'))) { d.free = 1; keep(); } return d.free ? '' : next() ? 'learn' : 'game'; };
  const mail = k => { const d = data(), t = W.letters[k]; letter(t.lines, [[t.go, () => { if (k === 'hello') d.hola = 1; else { delete d.ready; d.free = 1; } keep(); if (k === 'hello' && !Object.keys(d.lessons).length) lesson(next()); else menu(); }, true]], t.hint, k === 'hello' ? 2.6 : 1.4); };
  function menu(quiet) {
    drop(); G = L = null; over = false; const d = data(), w = d.game, way = wayIn(); if (!d.hola) { mail('hello'); return; } if (d.ready) { mail('open'); return; } if (!here(d.who)) d.who = 'him'; const sits = w ? w.who || 'him' : way || d.who === 'any' ? 'him' : d.who; ChessTable.seat(sits, first); first = false; page('menu', 'Ajedrez'); turnBoard(!!(w && w.side)); const p = R.start(); let last = null; if (w) for (const u of w.moves) { const m = R.read(p, u); if (!m) break; R.make(p, m); last = [R.from(m), R.to(m)]; } show(p, last ? { last } : {});
    if (w) { const b = button('chess-big main', el.body, '', () => resume()); make('b', '', b, 'Seguir la partida'); make('span', '', b, (w.help ? 'Jugando juntos' : (w.who && w.who !== 'him' ? 'Contra ' + nameOf(w.who) + ', nivel ' : 'Nivel ') + LEVELS.find(l => l[0] === w.level)[1].toLowerCase()) + ', jugada ' + (Math.floor(w.moves.length / 2) + 1)); }
    const known = CHESS_LESSONS.filter(l => d.lessons[l.id]).length; if (way) { narrow(way, w, known, quiet); return; } const ways = make('div', 'chess-ways', el.body), b = button('chess-big' + (w ? '' : known ? '' : ' main'), ways, '', () => shelf()); make('b', '', b, 'Aprender'); make('span', '', b, known === CHESS_LESSONS.length ? 'Ya te las sabes todas' : known ? 'Llevas ' + known + ' de ' + CHESS_LESSONS.length : 'Te enseño desde cero, pieza por pieza');
    for (const n in C.pages) { const g = C.pages[n], text = g.note(d); if (!text) continue; const q = button('chess-big', ways, '', () => g.open()); q.dataset.page = n; make('b', '', q, g.title); make('span', '', q, text); }
    const box = make('section', 'chess-new', el.body); make('h3', '', box, 'Partida nueva'); faces(box, d); const pick = (label, list, now, set) => { const r = make('div', 'tabs', box); r.setAttribute('role', 'radiogroup'); r.setAttribute('aria-label', label); const all = list.map(([id, name]) => { const c = button('chip', r, name, () => { all.forEach(q => q.setAttribute('aria-checked', q === c)); set(id); }); c.setAttribute('role', 'radio'); c.setAttribute('aria-checked', id === now); return c; }); };
    const about = make('p', 'hint', null, ''), tell = () => { about.textContent = d.who === 'any' ? V.surprise : d.who === 'him' ? LEVELS.find(l => l[0] === d.level)[2] : V[d.who].about; help.hidden = note.hidden = d.who !== 'him'; }; const go = make('div', 'chess-go'), note = make('p', 'chess-note', null, 'Jugar juntos: te voy explicando lo que pasa, te doy pistas y puedes regresar jugadas.'); let sure = null; const begin = help => () => { if (data().game && !sure) { sure = make('p', 'chess-sure', box, 'Hay una partida esperando. Si empiezas otra, esa se guarda sin terminar y no se puede seguir. Toca otra vez para empezar.'); sure.scrollIntoView({ block: 'nearest' }); return; } start(help); };
    button('pill main', go, 'Jugar', begin(false)); const help = button('pill', go, 'Jugar juntos', begin(true)); help.title = 'Con pistas, y puedes regresar jugadas'; box.tell = tell; pick('Nivel', LEVELS, d.level, v => { data().level = v; d.level = v; keep(); tell(); }); tell(); box.append(about);
    pick('Tus piezas', [['light', 'Claras'], ['dark', 'Oscuras'], ['any', 'Sorpresa']], d.side, v => { data().side = v; d.side = v; keep(); if (!data().game) { turnBoard(v === 'dark'); B.place(P.b); } });
    box.append(go, note);
    button('tour-again', el.body, W.letters.again, () => mail2()); if (!w) for (const fn of C.arrive) if (fn()) return;
    if (!quiet) say(w ? one(words('back', sits)) : known || sits !== 'him' ? one(words('hello', sits)) : 'Ven, siéntate. Te enseño a jugar.');
  }
  // One thing at a time: what comes next, and nothing else
  function narrow(way, w, known, quiet) {
    const big = (name, text, fn, main) => { const b = button('chess-big' + (main ? ' main' : ''), el.body, '', fn); make('b', '', b, name); make('span', '', b, text); return b; }, n = next(), T = W.path, all = CHESS_LESSONS.length;
    if (way === 'learn') { big('Aprender', known ? 'Sigue: ' + n.name.toLowerCase() : 'Te enseño desde cero, pieza por pieza', () => known ? shelf() : lesson(n), !w); const dots = make('div', 'chess-dots path', el.body); dots.setAttribute('aria-label', known + ' de ' + all + ' lecciones'); for (const l of CHESS_LESSONS) make('i', data().lessons[l.id] ? 'done' : l === n ? 'now' : '', dots); make('p', 'chess-note', el.body, (known ? T.count.replace('{a}', known).replace('{b}', all) + ' ' : '') + T.learn); }
    else { if (!w) big('Jugar juntos', T.gameNote, () => start(true), true); big('Aprender', 'Ya te las sabes todas. ¿Repasamos alguna?', () => shelf()); make('p', 'chess-note', el.body, T.after); }
    if (!quiet) say(w ? one(words('back', 'him')) : way === 'game' ? T.game : known ? one(words('hello', 'him')) : 'Ven, siéntate. Te enseño a jugar.');
  }
  // His letters lie on the table, instead of the board. js/ui/letter.js
  let post = null; const lies = () => { if (!el.cardX || !ChessTable.edge) return null; const room = el.wide ? el.cardX - 12 : innerWidth, y = ChessTable.edge + 16, w = Math.min(room - 60, 640); return { x: room / 2 - w / 2, y, w, h: (el.wide ? innerHeight - 22 : innerHeight * 0.62) - y }; };
  function letter(lines, asks, hint, wait) { drop(); G = L = null; over = false; ChessTable.seat('him', first); first = false; page('carta', 'Para ti'); el.board.style.visibility = 'hidden'; if (!post) post = WOL.makeLetter(el.root); post.show({ lines, asks, wait, place: lies }); later(1.15, () => sound('page')); say(W.letters.left, null, 'shy'); if (hint) make('p', 'hint', el.body, hint); }
  function mail2() { const t = W.letters.hello; letter(t.lines, [[t.back, () => menu(true), true]], '', 0); }
  // Whom she plays: their faces. Who is still missing is a dark shape
  let unpainted = [];
  function faces(box, d) {
    const row = make('div', 'chess-foes', box), all = {}; row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', 'Contra quién'); unpainted = []; for (const w of ['him', ...PETS, 'any']) {
      const ok = here(w), b = all[w] = button('chess-foe' + (ok ? '' : ' gone'), row, '', () => { if (!ok) { say(w === WOL.Pack.next() ? PACK_WORDS.absent : PACK_WORDS.turn, null, null); return; } const q = data(); q.who = d.who = w; keep(); for (const x in all) all[x].setAttribute('aria-checked', x === w); box.tell(); sound('switch'); ChessTable.seat(w === 'any' ? 'him' : w); say(w === 'any' ? V.surprise : one(words('hello', w)), null, null); });
      b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', w === d.who); if (w === 'any') make('i', '', b, '?'); else { const c = make('canvas', '', b); c.setAttribute('aria-hidden', 'true'); unpainted.push([c, w === 'him' ? 'he' : w, !ok]); } make('span', '', b, w === 'him' ? 'Yo' : w === 'any' ? 'Sorpréndeme' : ok ? nameOf(w) : PACK_WORDS.hidden);
    }
  }

  /* ---------- A game ---------- */

  const her = () => G.side, turnOf = () => P.side === her();
  function start(help, plan) { const d = data(), side = plan ? plan.dark ? 8 : 0 : d.side === 'dark' || d.side === 'any' && Math.random() < 0.5 ? 8 : 0; const all = ['him', ...PETS].filter(here), who = help || plan ? 'him' : d.who === 'any' ? one(all) : here(d.who) ? d.who : 'him'; d.game = { who, level: d.level, side, help: !!help, look: { pieces: d.set.pieces, board: d.set.board }, moves: [] }; if (plan) d.game.plan = plan.id; keep(); resume(true); if (plan) say(W.book.plan.replace('{x}', plan.name.charAt(0).toLowerCase() + plan.name.slice(1))); }
  function resume(fresh, g) {
    drop(); L = null; over = false; const d0 = data(); G = g || d0.game; if (G.help) ChessCoach.reset(G.moves.length); if (!here(foe())) G.who = 'him'; ChessTable.seat(foe()); const p = R.start(); san = []; let last = null; const good = []; for (const u of G.moves) { const m = R.read(p, u); if (!m) break; san.push(R.san(p, m)); R.make(p, m); good.push(u); last = [R.from(m), R.to(m)]; } if (good.length !== G.moves.length) { G.moves = good; keep(); }
    turnBoard(!!G.side); page('game', G.help ? 'Juntos' : pet() ? 'Contra ' + nameOf(foe()) : 'Contra mí', G.back || true); el.turn = make('p', 'chess-turn', el.body); el.took = [make('div', 'chess-took', el.body), make('div', 'chess-took', el.body)]; el.moves = make('ol', 'chess-moves', el.body); el.moves.setAttribute('aria-label', 'Jugadas'); el.moves.tabIndex = 0; nav(); el.start = make('p', 'chess-note chess-start', el.body); el.start.hidden = true; news = null; begins(); el.acts = make('div', 'chess-acts', el.body);
    // Tried from the middle of an old game: it counts for nothing, and the game that waits goes on waiting
    if (G.back) { button('pill main', el.acts, 'Volver', G.back); make('p', 'chess-note', el.acts, 'Aquí solo probamos: no cuenta para nada.'); el.undo = null; }
    else if (G.help) { button('pill', el.acts, 'Pista', hint); el.undo = button('pill', el.acts, 'Regresar jugada', undo); const q = button('pill', el.acts, 'Recuérdame', () => recall(q)); q.title = 'Cómo se mueve cada pieza y cómo se gana'; q.setAttribute('aria-expanded', 'false'); } else el.undo = null; if (!G.back) el.quit = button('pill', el.acts, 'Dejar la partida', leave); if (C.pages.cuaderno && !G.back && !wayIn() && C.pages.cuaderno.note(d0)) button('pill', el.acts, 'Cuaderno', () => C.pages.cuaderno.open(true)); if (!G.back) { const b = button('pill', el.acts, '', () => { const q = data(); q.hush = !q.hush; keep(); name(); if (q.hush) say(''); }), name = () => { b.textContent = data().hush ? 'Con comentarios' : 'Sin comentarios'; }; name(); }
    show(p, {}); mark(last); if (G.help && fresh && ChessCoach.first(d0)) { state(); ChessCoach.hello(say, () => { if (G && G.help) { if (turnOf()) hers(); else his(0.4); state(); } }); return; } say(G.back ? 'A ver qué pasa desde aquí.' : one(words(fresh ? G.side ? 'startDark' : 'start' : 'back')), null, fresh ? undefined : null); state(); if (R.end(P)) finish(); else if (turnOf()) hers(); else his(0.9);
  }
  /* Looking back: the game waits, nothing is taken back, and one touch brings her to where it is */
  function nav() {
    const box = make('div', 'chess-nav', el.body), icon = (label, d, fn) => { const b = button('round', box, '', fn); b.setAttribute('aria-label', label); b.title = label; b.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>'; return b; }, at = () => peek < 0 ? G.moves.length : peek;
    el.nav = [icon('Ver desde el principio', 'M6.5 5.5v13M17.5 5.5 11 12l6.5 6.5', () => look(0)), icon('Ver la jugada anterior', 'M14.5 5.5 8 12l6.5 6.5', () => look(at() - 1)), icon('Ver la jugada siguiente', 'M9.5 5.5 16 12l-6.5 6.5', () => look(at() + 1)), icon('Volver a la partida', 'M17.5 5.5v13M6.5 5.5 13 12l-6.5 6.5', () => look(1e9))];
  }
  function look(i) {
    if (!G) return; const n = G.moves.length, was = peek < 0 ? n : peek; i = Math.max(0, Math.min(n, i)); if (i === was) return; if (B.busy) B.settle(); B.drop(); promo(null); if (peek < 0) kept = B.marks;
    const Q = R.start(); let m = 0; for (let j = 0; j < i; j++) { m = R.read(Q, G.moves[j]); if (j === i - 1 && i === was + 1) tune(m); R.make(Q, m); } peek = i === n ? -1 : i; past = i === n ? null : Q; if (i === was + 1) B.play(m, Q.b, {}); else { heavy = crown = false; B.place(Q.b); if (Math.abs(i - was) === 1) sound('chess-move'); }
    if (i === n) B.marks = kept; else B.marks = { last: m ? [R.from(m), R.to(m)] : null, check: R.check(Q) ? Q.king[Q.side >> 3] : -1 }; B.touch(); el.voice.textContent = i ? san[i - 1] : 'El comienzo'; state();
  }
  const live = () => { if (peek >= 0) look(1e9); };
  function turnPage(e) { if (view !== 'game' || !G || !G.moves.length || e.ctrlKey || e.metaKey || e.altKey) return false; const at = peek < 0 ? G.moves.length : peek, to = { ArrowLeft: at - 1, ArrowRight: at + 1, Home: 0, End: 1e9 }[e.key]; if (to === undefined) return false; e.preventDefault(); e.stopPropagation(); look(to); return true; }
  // How this game began, as soon as it has a name. The first time, the page goes into her notebook right away: js/game/chess/book.js
  function begins() { const o = C.begins && C.begins(G); if (!o || !el.start) return; if (o.page) news = o.page; el.start.hidden = false; el.start.textContent = (G.side ? 'Defensa: ' : 'Apertura: ') + o.name; if (o.page || o.fresh) make('b', '', el.start, ' ✦ página nueva'); }
  function tellNew() { if (!news) return false; const p = news; news = null; if (data().hush || G.back) return false; say(W.book.begins.replace('{x}', p.name.charAt(0).toLowerCase() + p.name.slice(1)), null, 'clap'); told = true; return true; }
  let told = false;
  function mark(last) { B.marks = { last, check: R.check(P) ? P.king[P.side >> 3] : -1 }; B.touch(); }
  function state(text) {
    if (!el.turn) return; el.turn.textContent = peek >= 0 ? peek ? 'Así estaba en la jugada ' + Math.ceil(peek / 2) : 'Así empezó' : over && !text ? el.ended || '' : text || (turnOf() ? R.check(P) ? 'Te toca, y estás en jaque' : 'Te toca' : pet() ? nameOf(foe()) + ' está pensando…' : 'Estoy pensando…'); const n = [0, 8].map(s => { const c = [0, 8, 2, 2, 2, 1]; for (let i = 0; i < 120; i++) { if (i & 0x88) continue; const p = P.b[i]; if (p && (p & 8) === s && (p & 7) < 6) c[p & 7]--; } return c.map(v => Math.max(0, v)); });
    // First what she took, then what he took
    [8 - G.side, G.side].forEach((s, i) => { const box = el.took[i], list = []; for (const k of [5, 4, 3, 2, 1]) for (let j = 0; j < n[s >> 3][k]; j++) list.push(k); const key = s + list.join(''); if (box.key === key) return; box.key = key; box.replaceChildren(make('span', '', null, i ? pet() ? 'Las que tiene ' + nameOf(foe()) : 'Las que tengo yo' : 'Las que tienes tú')); box.hidden = !list.length; const row = make('i', '', box); for (const k of list) { const c = make('canvas', '', row); c.width = c.height = 1; c.want = [s >> 3, k]; } });
    el.moves.replaceChildren(); for (let i = 0; i < san.length; i += 2) { const li = make('li', '', el.moves); for (const j of [i, i + 1]) if (san[j]) { const c = button('', li, san[j], () => look(j + 1)); c.toggleAttribute('data-now', peek >= 0 && j === peek - 1); } } { const c = el.moves.querySelector('[data-now]'); el.moves.scrollTop = peek < 0 ? 1e6 : c ? c.offsetTop - el.moves.offsetTop - el.moves.clientHeight / 2 : 0; } if (el.nav) { const n = G.moves.length, at = peek < 0 ? n : peek; el.nav[0].disabled = el.nav[1].disabled = !at; el.nav[2].disabled = el.nav[3].disabled = at === n; el.nav[3].toggleAttribute('data-now', peek >= 0); } if (el.undo) el.undo.disabled = G.moves.length < (G.side ? 2 : 1) || !turnOf();
  }
  // The little taken pieces, as soon as the workshop has them
  function little() { for (const c of el.card.querySelectorAll('.chess-took canvas')) { if (!c.want) continue; const q = 34 * B.dpr, s = ChessSets.sprite((G && G.look || data().set).pieces, c.want[0], c.want[1], q); if (!s) { B.waiting = true; continue; } const k = 0.62; c.width = Math.round(q * k); c.height = Math.round(q * 1.42); c.style.width = c.width / B.dpr + 'px'; c.getContext('2d').drawImage(s, -(s.width - c.width) / 2, 0); c.want = null; } }

  function hers() { mine = true; still = 0; const n = run; think = null; if (G.help) think = ChessMind.best('', G.moves, { depth: 4, ms: 1300, all: true }).then(q => run === n ? q : null); }
  function put(m, carried, slow) {
    tune(m); san.push(R.san(P, m)); const vic = heavy ? P.b[m & R.PASS ? (R.from(m) & 0x70) | (R.to(m) & 7) : R.to(m)] & 7 : 0; R.make(P, m); G.moves.push(R.uci(m)); keep(); const t = B.play(m, P.b, { carried, slow }); mark([R.from(m), R.to(m)]); el.voice.textContent = (P.side === her() ? (pet() ? nameOf(foe()) : 'Yo') + ': ' : 'Tú: ') + san[san.length - 1]; state(); if (!G.back) begins(); return [t, vic];
  }
  function moves(sq) {
    if (!mine || B.busy || peek >= 0) return null; const p = P.b[sq]; if (!p || L && L.step.tap) return null; if ((p & 8) !== P.side || G && !turnOf()) return null; const seen = new Set(); return R.legal(P).filter(m => R.from(m) === sq && !seen.has(R.to(m)) && seen.add(R.to(m))).map(m => ({ to: R.to(m), take: !!(m & R.TAKE) }));
  }
  function go(a, b, carried) {
    if (!mine || peek >= 0) return false; const all = R.legal(P).filter(m => R.from(m) === a && R.to(m) === b); if (!all.length) return false; if (all.length > 1) { promo(all, b); return false; } C.moved = (C.moved || 0) + 1; hand(all[0], carried);
  }
  // Her move goes to whoever is asking for it: a page of its own, a lesson, or the game
  const hand = (m, carried) => { const pg = C.pages[view]; if (pg && pg.move) pg.move(m, carried); else if (L) learn(m, carried); else mineMove(m, carried); };
  function promo(list, sq) {
    if (!el || !el.promo) return; el.promo.hidden = !list; el.promo.replaceChildren(); if (!list) return; const w = B.where(sq), x = el.board.offsetLeft + w.x, y = el.board.offsetTop + w.y; make('span', '', el.promo, '¿En qué se convierte?'); const row = make('div', '', el.promo);
    for (const k of [5, 4, 3, 2]) { const m = list.find(q => R.promo(q) === k), b = button('', row, '', () => { promo(null); hand(m); }); b.setAttribute('aria-label', low(ChessBoard.NAMES[k])); b.title = low(ChessBoard.NAMES[k]); const c = make('canvas', '', b), q = 54 * B.dpr; let s = null; while (!(s = ChessSets.sprite((G && G.look || data().set).pieces, P.side >> 3, k, q))) ChessSets.work(400); c.width = s.width * 0.8; c.height = s.height * 0.94; c.style.width = c.width / B.dpr + 'px'; c.getContext('2d').drawImage(s, -s.width * 0.1, 0); }
    el.promo.style.left = Math.round(Math.max(150, Math.min((el.wide ? el.cardX : innerWidth) - 150, x))) + 'px'; el.promo.style.top = Math.round(Math.max(70, y + (B.uv(sq)[1] > 3 ? -150 : 30))) + 'px'; row.firstChild.focus({ preventScroll: true });
  }

  async function mineMove(m, carried) {
    mine = false; B.marks.arrows = B.marks.glow = null; helped = 0; const n = run, before = P.side, had = G.help && think; const [t, vic] = put(m, carried); const end = R.end(P);
    if (end) { later(t + 0.45, finish); return; }
    // Together: something big is about to be lost. He says so before he answers
    if (had) { const q = await had; if (n !== run) return; const best = q && q.list && q.list[0], me = q && q.list && q.list.find(x => x.move === R.uci(m)); if (best && me && best.v - me.v >= 230 && me.v < 900) { const r = await ChessMind.best('', G.moves, { depth: 4, ms: 700 }); if (n !== run) return; if (r && r.move && warn(r, me.v)) return; } }
    if (tellNew()) { his(t + 1.2); return; } if (G.help && !data().hush) { const c = ChessCoach.hers(P, m, vic, G.moves.length); if (c) { say(c, null, 'clap'); his(t + 1.1); return; } } if (R.check(P)) chat(words('checked'), 0.7, 'shy'); else if (vic) chat(words(vic === 5 ? 'lostQueen' : 'lost'), vic === 5 ? 1 : 0.4, 'shy'); else if (m & R.CASTLE) chat(words('castle'), 0.6, 'clap'); his(t);
  }
  function warn(r, v) {
    const m = R.read(P, r.move); if (!m) return false; const k = P.b[R.from(m)] & 7, text = v < -28000 ? W.waitMate : one(W.wait).replace('{mine}', W.his[k]); el.turn.textContent = 'Todavía no muevo'; later(0.5, () => { B.marks.arrows = [{ from: R.from(m), to: R.to(m), color: '#7cc4ef', bent: k === 2 }]; B.touch(); });
    const clear = () => { B.marks.arrows = null; B.touch(); asked = null; }; say(text, [['Regresar', () => { clear(); back(1); say(one(W.undone)); hers(); state(); }, true], ['Así la dejo', () => { clear(); say('Listo, tú mandas.'); his(0.3); }]], 'shy'); return true;
  }
  async function his(wait) {
    const n = run; state(); ChessTable.mood('think', 9); const d = data(), at = performance.now(), known2 = !G.back && C.reply && C.reply(G), q = known2 ? { move: known2 } : await ChessMind.play('', G.moves, { level: G.level, rival: foe(), mercy: G.level === 'easy' ? Math.min(3, d.lost) : 0 }); if (n !== run) return; const rest = Math.max(0.05, wait + 0.55 + Math.random() * 0.8 - (performance.now() - at) / 1000); if (quietFor > 14) chat(words('think'), 0.16, 'think');
    later(rest, () => { const m = q && R.read(P, q.move) || R.legal(P)[0], [t, vic] = put(m, false, true); ChessTable.mood('look', 1.6); if (R.end(P)) { later(t + 0.5, finish); return; } const horse = pet() && (P.b[R.to(m)] & 7) === 2; if (tellNew()) { /* he has said something */ } else if (R.check(P)) chat(words('check'), 0.75, 'cheer'); else if (vic) chat(words('took'), vic > 1 ? 0.5 : 0.25, pet() ? 'cheer' : 'shy'); else if (pet() && quietFor > 16) chat(horse ? V[foe()].knight : V[foe()].move, horse ? 0.4 : 0.26, foe() === 'pup' ? 'cheer' : undefined); if (G.help) later(t + 0.1, () => { hers(); state(); coach(m); }); else later(t, () => { hers(); state(); }); });
  }

  // Playing together he tells her what his move does and what to look at. js/game/chess/coach.js
  function coach(m) {
    if (!G || !G.help || !mine || data().hush) return; if (told) { told = false; return; } const c = ChessCoach.his(P, m, G.moves.length); if (!c) return; say(c.text, null, c.mood); if (c.arrows) B.marks.arrows = c.arrows.map(a => ({ from: a[0], to: a[1], color: '#7cc4ef', bent: (P.b[a[0]] & 7) === 2 })); if (c.glow) B.marks.glow = c.glow.map(sq => ({ sq, color: 'rgba(124,196,239,.55)' })); B.touch();
  }
  // The rules in short, beside a game that goes on
  function recall(b) {
    if (el.recall && el.recall.isConnected) { el.recall.remove(); b.setAttribute('aria-expanded', 'false'); return; } b.setAttribute('aria-expanded', 'true'); const box = el.recall = make('section', 'chess-recall', el.body); for (const id of ['juego', 'peon', 'caballo', 'alfil', 'torre', 'reina', 'rey', 'enroque', 'valores']) { const l = CHESS_LESSONS.find(x => x.id === id); make('h3', '', box, l.name); const u = make('ul', '', box); for (const t of l.keep) make('li', '', u, t); } box.scrollIntoView({ block: 'nearest' }); el.body.scrollTop += 170;
  }
  function back(count) { for (let i = 0; i < count && G.moves.length; i++) { G.moves.pop(); san.pop(); } keep(); const p = R.start(); let last = null; for (const u of G.moves) { const m = R.read(p, u); R.make(p, m); last = [R.from(m), R.to(m)]; } show(p, {}); mark(last); }
  function undo() { if (!G || !mine || !G.help) return; live(); if (G.moves.length < (G.side ? 3 : 2)) return; const c = run; drop(); if (c === run) return; helped = 0; back(2); say(one(W.undone), null, 'laugh'); hers(); state(); }
  // Help grows: first a look, then the square, then the whole move
  let helped = 0;
  async function hint() {
    if (!G || !mine || !think) return; live(); const n = run, q = await think; live(); if (n !== run || !mine || !q || !q.move) return; const m = R.read(P, q.move), k = P.b[R.from(m)] & 7; helped++; if (helped === 1) say(q.score > 28000 ? W.help.mate : one(W.help.nudge).replace('{yours}', W.hers[k])); else if (helped === 2) { say(W.help.square); B.marks.glow = [{ sq: R.from(m) }]; } else { say(W.help.arrow); B.marks.glow = null; B.marks.arrows = [{ from: R.from(m), to: R.to(m), bent: k === 2 }]; } B.touch();
  }
  function leave() {
    if (!G || over) return; live(); el.acts.replaceChildren(); make('p', 'chess-sure', el.acts, 'Si la dejas ya no se puede seguir, y no hay corazones ni coronitas. Si solo quieres descansar, puedes salir: se guarda sola.'); button('pill main', el.acts, 'Seguir jugando', () => { const g = G; drop(); G = g; resume(); }); button('pill', el.acts, 'Dejarla', () => { data().game = null; keep(); const w = foe(); menu(true); say(w === 'him' ? one(['Otro día me dices qué sigue.', 'Dale, empezamos otra cuando quieras.']) : one(V[w].later)); });
  }
  function finish() {
    if (!G || over) return; over = true; mine = false; if (G.back) { const e = R.end(P), w = e === 'mate' && !turnOf(); state(w ? '¡Te salió!' : 'Hasta aquí'); say(w ? '¡Mira! Por aquí también se ganaba.' : 'Por aquí no era. Qué bueno que lo probamos.', null, w ? 'laugh' : null); if (w) C.party = 1.6; return; } const end = R.end(P), d = data(), won = end === 'mate' && !turnOf(), r = end !== 'mate' ? 'draw' : won ? 'win' : 'loss', now = new Date(), g = G, opens = !d.free && !d.games.length && g.help; if (opens) d.ready = 1; d.games.unshift({ r, end, who: foe(), level: g.level, side: g.side, help: g.help, moves: g.moves.join(' '), day: [now.getFullYear(), now.getMonth() + 1, now.getDate()].join('-') }); d.games.length = Math.min(KEEP, d.games.length); d.game = null;
    if (g.level === 'easy' && !g.help) d.lost = r === 'loss' ? Math.min(3, d.lost + 1) : r === 'win' ? Math.max(0, d.lost - 1) : d.lost; const pay = E[r], h = g.help ? E.together[r === 'win' ? 0 : 1] : pay.hearts[LEVELS.findIndex(l => l[0] === g.level)], c = g.help ? E.together[r === 'win' ? 2 : 3] : pay.crowns[LEVELS.findIndex(l => l[0] === g.level)]; state(el.ended = won ? '¡Ganaste!' : r === 'loss' ? pet() ? 'Esta vez ganó ' + nameOf(foe()) : 'Esta vez gané yo' : 'Empate');
    el.acts.replaceChildren(); const p = make('p', 'chess-won', el.acts); p.innerHTML = '<span>+' + h + ' <i>♥\uFE0E</i></span><span>+' + c + ' ' + CROWN + '</span>'; if (opens) button('pill main', el.acts, W.letters.open.see, () => menu()); else { button('pill main', el.acts, r === 'loss' ? 'La revancha' : 'Otra partida', () => start(g.help)); button('pill', el.acts, 'Menú', () => menu()); } earn(h, c, won ? pet() ? 'Le ganaste a ' + nameOf(foe()) : 'Me ganaste en el ajedrez' : pet() ? 'Una partida con ' + nameOf(foe()) : 'Una partida juntos'); say(r === 'draw' ? W.draw[end] || W.draw.material : one(words(r)), null, null); if (won && pet()) later(0.9, () => ChessTable.hide(1.9)); for (const fn of C.after) try { fn(d.games[0], opens ? make('div') : el.acts); } catch (e) { console.error(e); } ChessTable.mood(won ? 'laugh' : r === 'loss' ? 'cheer' : 'shy', 2.4); sound(won ? 'win' : 'twinkle'); if (won) C.party = 2.6;
  }

  /* ---------- Lessons ---------- */

  const next = () => { const d = data(); return CHESS_LESSONS.find(l => !d.lessons[l.id]); };
  function shelf() {
    drop(); G = L = null; ChessTable.seat('him'); turnBoard(false); show(R.start(), {}); page('shelf', 'Aprender', true); const d = data(), n = next(); let group = '', list = null; for (const l of CHESS_LESSONS) {
      if (l.group !== group) { group = l.group; make('h3', '', el.body, group); list = make('div', 'chess-lessons', el.body); } const known = !!d.lessons[l.id], b = button('chess-lesson' + (l === n ? ' next' : '') + (known ? ' known' : ''), list, l.name, () => lesson(l)); b.setAttribute('aria-label', l.name + (known ? ', ya la sabes' : l === n ? ', la que sigue' : '')); }
    say(n ? n === CHESS_LESSONS[0] ? 'Empezamos por el principio: de qué se trata todo esto.' : 'Seguimos con: ' + n.name.toLowerCase() + '.' : 'Ya te sabes todas. ¿Repasamos alguna?');
  }
  function lesson(l, quiet) {
    drop(); G = null; ChessTable.seat('him'); turnBoard(false); page('lesson', l.name, () => shelf()); L = { l, list: (l.talk || []).concat(l.steps), i: 0, mode: 'steps', step: null, n: 0 }; el.dots = make('div', 'chess-dots', el.body); el.task = make('p', 'chess-turn', el.body); el.note = make('p', 'hint', el.body); keeps(l, el.body); el.acts = make('div', 'chess-acts', el.body);
    // Something older that did not come easily, before the new one
    const d = data(), old = Object.keys(d.hard).filter(k => k !== l.id && d.lessons[k] && d.hard[k] > 0), q = old.length && CHESS_LESSONS.find(x => x.id === one(old)); if (q && !quiet) { L.mode = 'old'; L.from = q; step(one(q.quick), W.again); } else step(L.list[0]);
  }
  // What is worth remembering stays beside the board
  function keeps(l, box) { if (!l.keep) return; const q = make('div', 'chess-keep', box); make('b', '', q, 'Para acordarte'); const u = make('ul', '', q); for (const t of l.keep) make('li', '', u, t); return q; }
  // One thing from the notebook, tried on the real board
  function practise(name, steps, done, back) { drop(); G = null; over = false; ChessTable.seat('him'); turnBoard(false); page('lesson', name, back); L = { l: { id: '', name, steps, quick: [] }, list: steps, i: 0, mode: 'page', step: null, n: 0, done }; el.dots = make('div', 'chess-dots', el.body); el.task = make('p', 'chess-turn', el.body); el.note = make('p', 'hint', el.body); el.acts = make('div', 'chess-acts', el.body); step(steps[0]); }
  // What she was asked. After a mistake he explains, and then the question comes back
  const question = () => { const s = L.step; return s.line ? s.says[Math.min(L.at >> 1, s.says.length - 1)] : s.say; }, task = () => { if (el.task) el.task.textContent = L.step.talk ? '' : question(); }, asksAgain = text => { task(); say((text || W.askAgain) + ' ' + question()); }, reading = text => Math.max(2.3, 0.9 + text.length * 0.056);
  function step(s, first) {
    drop(); const q = L; q.step = s; q.help = 0; q.fails = 0; q.got = []; q.moves = (s.pre || []).slice(); q.at = 0; q.best = null; q.asked = false; turnBoard(!!s.flip); const p = R.start(s.fen); show(p, {}); if (s.talk) { task(); tell(s, first); tools(); return; } task(); const text = s.line ? s.says[0] : s.say; say((first ? first + ' ' : '') + text); tools();
    const ready = () => { if (s.hearts || s.marks) B.marks.hearts = (s.hearts || s.marks).map(sqOf); if (s.arrows) B.marks.arrows = s.arrows.map(arrow); if (s.line && s.show) B.marks.arrows = [arrow(s.line[0])]; if (P.king[P.side >> 3] >= 0 && R.check(P)) B.marks.check = P.king[P.side >> 3]; B.touch(); mine = true; still = 0; if (!s.hearts && !s.tap && !s.line) { const n = run; q.best = ChessMind.best(s.fen, q.moves, { depth: 4, ms: 1100, all: true }).then(r => run === n ? r : null); } };
    if (s.pre) later(0.8, () => { const m = R.read(P, s.pre[0]); tune(m); R.make(P, m); const t = B.play(m, P.b, { slow: true }); B.marks.last = [R.from(m), R.to(m)]; later(t, ready); }); else ready();
  }
  // He explains and shows it on the board. She goes on whenever she likes, also in the middle of it
  function tell(s, first) {
    const q = L, last = q.i + 1 >= q.list.length, on = () => { if (L !== q) return; q.i++; if (q.i < q.list.length) step(q.list[q.i]); else ready(); }, asks = [[last ? 'Listo' : 'Sigue', on, true]]; if (s.demo) asks.push(['Otra vez', () => { if (L === q) step(s); }]);
    say((first ? first + ' ' : '') + s.say, asks); if (s.glow) B.marks.glow = s.glow.map(x => ({ sq: sqOf(x), color: 'rgba(255,196,84,.62)' })); const b = el.asks.firstChild; if (b && document.activeElement && !el.card.contains(document.activeElement)) b.focus({ preventScroll: true });
    const list = (s.demo || []).slice(), end = () => { if (s.arrows) B.marks.arrows = s.arrows.map(arrow); if (R.check(P) && P.king[P.side >> 3] >= 0) B.marks.check = P.king[P.side >> 3]; B.touch(); }, go = () => { const u = list.shift(); if (!u) return end(); if (u === '-') { P.side ^= 8; go(); return; } const m = R.read(P, u); if (!m) return; tune(m); R.make(P, m); B.marks = { last: [R.from(m), R.to(m)] }; const t = B.play(m, P.b, { slow: true }); later(t + (list.length ? 0.75 : 0.1), go); };
    if (list.length) later(1.5, go); else end();
  }
  function ready() { const q = L; tools(); say(W.ready, [['Ya entendí', () => quick(0), true], ['Otra vez', () => lesson(q.l, true)]]); }
  const arrow = u => { const a = sqOf(u), b = sqOf(u.slice(2)), dx = Math.abs((a & 7) - (b & 7)), dy = Math.abs((a >> 4) - (b >> 4)); return { from: a, to: b, bent: dx + dy === 3 && dx && dy ? true : false }; };
  function tools() {
    const q = L, l = q.l, list = q.mode === 'quick' ? l.quick.filter(Boolean) : q.list, at = q.mode === 'quick' ? q.n : q.i; el.dots.replaceChildren(); el.dots.setAttribute('aria-label', 'Paso ' + (at + 1) + ' de ' + list.length); if (q.mode !== 'old') for (let i = 0; i < list.length; i++) make('i', i < at ? 'done' : i === at ? 'now' : '', el.dots);
    el.note.textContent = q.mode === 'quick' ? 'Tres jugadas rápidas y es tuya.' : q.mode === 'old' ? 'Un calentamiento.' : data().lessons[l.id] ? 'Un repaso, sin prisa.' : 'Puedes parar cuando quieras.'; el.acts.replaceChildren(); if (!q.step.talk) button('pill', el.acts, 'Pista', () => aid(true)); if (q.mode === 'steps') button('pill', el.acts, 'Ya entendí', () => quick(0));
  }
  function good(own) {
    const q = L, s = q.step, yes = own || s.yes; mine = false; B.marks.arrows = B.marks.glow = null; B.touch(); sound('twinkle'); say(yes || one(W.yes), null, 'clap'); C.party = Math.max(C.party || 0, 0.5); const pause = own ? reading(own) : yes ? 2.2 : 1.15, clean = q.help < 2 && q.fails < 2, d = data(), on = fn => { if (s.why && q.mode !== 'quick') say((yes || one(W.yes)) + ' ' + s.why, [['Sigue', () => { if (L === q) fn(); }, true]], 'clap'); else later(pause, fn); };
    if (q.mode === 'page') on(() => { q.i++; if (q.i < q.list.length) step(q.list[q.i]); else q.done(); });
    else if (q.mode === 'old') { const id = q.from.id; if (clean) { d.hard[id]--; if (d.hard[id] <= 0) delete d.hard[id]; keep(); } later(pause, () => { q.mode = 'steps'; step(q.list[0]); }); }
    else if (q.mode === 'back') later(pause, () => quick(q.n, true));
    else if (q.mode === 'quick') { if (!clean && !q.again) { d.hard[q.l.id] = Math.min(3, (d.hard[q.l.id] || 0) + 1); keep(); later(pause, () => { q.mode = 'back'; step(q.l.steps[s.back], W.quickBack); }); } else { q.again = false; later(pause, () => q.n + 1 < q.l.quick.length ? quick(q.n + 1) : known()); } }
    else on(() => { q.i++; if (q.i < q.list.length) step(q.list[q.i]); else ready(); });
  }
  function quick(n, again) { L.mode = 'quick'; L.n = n; L.again = !!again; step(L.l.quick[n], n || again ? '' : W.quick); }
  function known() {
    drop(); const l = L.l, d = data(), first = !d.lessons[l.id], any = Object.keys(d.lessons).length; d.lessons[l.id] = 1; keep(); page('learned', l.name, true); const p = make('p', 'chess-won', el.body), n = next(); if (first) { const c = any ? E.lesson.crowns : E.lesson.first; p.innerHTML = '<span>+' + E.lesson.hearts + ' <i>♥\uFE0E</i></span><span>+' + c + ' ' + CROWN + '</span>'; earn(E.lesson.hearts, c, 'Aprendiste: ' + l.name.toLowerCase()); } else p.remove();
    keeps(l, el.body); const a = make('div', 'chess-acts', el.body); if (n) button('pill main', a, 'Sigue: ' + n.name.toLowerCase(), () => lesson(n)); if (wayIn() !== 'learn') button('pill' + (n ? '' : ' main'), a, 'Jugar juntos', () => { if (data().game) menu(); else start(true); }); button('pill', a, 'Todas las lecciones', () => shelf()); say(one(W.done), null, null); ChessTable.mood('cheer', 2); C.party = 2; sound('win');
  }

  // What helps now: a move, or a square
  async function way() {
    const s = L.step; if (s.tap) return { sq: sqOf(s.tap[0]) }; if (s.line) return arrow(s.line[L.at]); if (s.hearts) return path(); if (s.go && !L.moved) return arrow(s.go[0]); const n = run, q = s.play ? await ChessMind.best(s.fen, L.moves, { ms: 500 }) : await L.best; if (n !== run || !q) return null; return arrow(q.move);
  }
  function path() { // the shortest way to a heart that is still there, where nothing of his looks
    const left = L.step.hearts.filter(h => !L.got.includes(h)).map(sqOf), rows = [{ fen: R.fen(P), first: '' }], seen = new Set(); while (rows.length) { const o = rows.shift(), Q = R.start(o.fen.replace(/ [wb] .*/, ' w - - 0 1')); for (const m of R.legal(Q)) { const to = R.to(m); R.make(Q, m); const f = R.fen(Q).replace(/ [wb] .*/, ''), bad = R.attacked(Q, to, 8); R.unmake(Q); if (bad || seen.has(f)) continue; seen.add(f); const first = o.first || R.uci(m); if (left.includes(to)) return arrow(first); if (rows.length < 900) rows.push({ fen: f + ' w - - 0 1', first }); } } return null;
  }
  async function aid(pressed) {
    if (!L || !mine) return; const s = L.step, n = run; L.help++; const h = Math.min(3, L.help); const tells = t => pressed ? say(t) : asksAgain(t); if (h === 1) { tells(s.hint || W.nudge); return; } const w = await way(); if (!w || n !== run || !mine) return; if (h === 2) { tells(s.hint && L.help > 1 ? 'Empieza por aquí.' : W.nudge); B.marks.glow = [{ sq: w.sq !== undefined ? w.sq : w.from }]; } else { tells(w.sq !== undefined ? 'Es esta de aquí.' : W.together); B.marks.glow = w.sq !== undefined ? [{ sq: w.sq }] : null; B.marks.arrows = w.sq !== undefined ? null : [w]; } B.touch();
  }
  function tap(sq) {
    if (!L || !L.step.tap || !mine || sq < 0) return false; const s = L.step, name = square(sq); if (s.tap.includes(name)) { B.marks.glow = [{ sq, color: 'rgba(120,220,150,.6)' }]; mine = false; const g = B.marks.glow; good(); B.marks.glow = g; return true; }
    if (!P.b[sq] && !(s.marks || []).includes(name)) return false; L.fails++; sound('tap', sq); asksAgain(s.hint && L.fails < 3 ? 'Esa no es. ' + s.hint : 'Esa no es. Mira con calmita.'); if (L.fails > 1) { L.help = Math.max(L.help, 1); aid(); } return true;
  }

  // She moved. Is it what was asked for? If not: what would happen, and the piece goes back
  async function learn(m, carried) {
    const s = L.step, q = L, u = R.uci(m), n = run; mine = false; tune(m); B.marks.arrows = B.marks.glow = null; B.marks.check = -1; const best = q.best, before = P.b.slice ? P.b.slice() : null; R.make(P, m); const t = B.play(m, P.b, { carried }); B.marks.last = [R.from(m), R.to(m)]; B.touch();
    const undoIt = wait => later(wait, () => { R.unmake(P); B.place(P.b); B.marks = { hearts: B.marks.hearts, last: null, check: P.king[0] >= 0 && R.check(P) ? P.king[0] : -1 }; B.touch(); mine = true; still = 0; q.fails++; if (q.fails > 1) aid(); else asksAgain(s.hint); });
    const strike = (r, text) => { const k = P.b[R.from(r)] & 7; say(text || one(W.punish).replace('{mine}', W.his[k]), null, 'shy'); later(t + 0.7, () => { tune(r); R.make(P, r); const t2 = B.play(r, P.b, { slow: true }); later(t2 + Math.max(1.15, reading(el.words.textContent) - t - 0.7 - t2), () => { R.unmake(P); undoIt(0); }); }); };
    if (s.hearts) {
      const to = R.to(m), r = R.legal(P).find(x => R.to(x) === to); if (r) { strike(r); return; } const h = square(to); if (s.hearts.includes(h) && !q.got.includes(h)) { q.got.push(h); B.marks.hearts = s.hearts.filter(x => !q.got.includes(x)).map(sqOf); later(t, () => { sound('pop', to); C.burst = B.where(to); }); }
      if (q.got.length === s.hearts.length) { later(t + 0.15, () => good()); return; } P.side = 0; later(t, () => { mine = true; still = 0; }); return;
    }
    if (s.line) { if (u !== s.line[q.at]) { later(t + 0.2, () => say(one(W.almost))); undoIt(t + 2.5); return; } q.at++; if (q.at >= s.line.length) { later(t + 0.15, () => good()); return; } later(t + 0.5, () => { const r = R.read(P, s.line[q.at]); tune(r); R.make(P, r); q.at++; B.marks.last = [R.from(r), R.to(r)]; const t2 = B.play(r, P.b, { slow: true }); later(t2 + 0.1, () => { task(); say(s.says[q.at >> 1]); if (s.show) { B.marks.arrows = [arrow(s.line[q.at])]; B.touch(); } mine = true; still = 0; }); }); return; }
    if (s.play) {
      const e = R.end(P); if (e === 'mate') { later(t + 0.2, () => good()); return; } if (e) { later(t + 0.2, () => say(W.stale)); undoIt(t + reading(W.stale)); return; } q.moves.push(u); q.moved = true; ChessTable.mood('think', 3); const r = await ChessMind.play(s.fen, q.moves, { level: 'medium' }); if (n !== run) return; const lost = R.read(P, r.move); if (lost & R.TAKE) { q.moves.pop(); strike(lost); return; }
      later(t + 0.5, () => { R.make(P, lost); q.moves.push(r.move); tune(lost); B.marks.last = [R.from(lost), R.to(lost)]; const t2 = B.play(lost, P.b, { slow: true }); later(t2, () => { if (R.end(P)) { say(W.stale); later(1.6, () => step(s)); return; } mine = true; still = 0; }); }); return;
    }
    const end = R.end(P); let ok = false, why = ''; const into = R.promo(m), like = into && s.go && !s.go.includes(u) && s.go.some(v => v.length > 4 && v.slice(0, 4) === u.slice(0, 4)); if (like) { later(t + 0.2, () => good(W.crown[into])); return; } if (s.go) ok = s.go.includes(u); else if (s.want === 'any') ok = true; else if (s.want === 'mate') ok = end === 'mate';
    if (!ok && s.bad && s.bad[u]) why = s.bad[u]; else if (!ok && end === 'stalemate') why = W.stale; else if (!ok && s.want === 'mate' && P.king[1] >= 0 && R.check(P)) why = W.notMate;
    if (ok) { later(t + 0.2, () => good()); return; } if (why) { later(t + 0.2, () => say(why)); undoIt(t + reading(why)); return; }
    const list = await best; if (n !== run) return; const top = list && list.list[0], me = list && list.list.find(x => x.move === u), gap = top && me ? top.v - me.v : 0; if (s.want === 'keep' && gap <= 130 || s.want === 'breathe' && gap <= 300) { later(t + 0.2, () => good()); return; }
    if (gap > 130 && P.king[1] >= 0) { const r = await ChessMind.best(s.fen, q.moves.concat(u), { depth: 4, ms: 500 }); if (n !== run) return; const x = r && r.move && R.read(P, r.move); if (x && (x & R.TAKE || r.score > 28000)) { strike(x); return; } }
    if (P.king[1] < 0) { const x = R.legal(P).find(y => R.to(y) === R.to(m)); if (x) { strike(x); return; } } later(t + 0.2, () => say(one(W.almost))); undoIt(t + 2.6);
  }

  /* ---------- Every frame ---------- */

  let hearts = [];
  function update(dt) {
    quietFor += dt; if (peek < 0) for (const j of jobs.slice()) if (jobs.includes(j) && (j.t -= dt) <= 0) { jobs.splice(jobs.indexOf(j), 1); j.fn(); } if (el.card.querySelector('.chess-took canvas') && !B.waiting) little(); if (unpainted.length && Shell.value('stage') > 0.98) { const [c, w, gone] = unpainted.shift(); if (c.isConnected) Family.portrait(c, w, gone); } const g = C.pages[view]; if (g && g.tick) g.tick(dt);
    if (mine) { still += dt; if (G && still > 38 && quietFor > 38) { still = 0; chat(words('idle'), 1); } if (L && still > 26 && quietFor > 20 && !L.asked && L.help < 1) { L.asked = true; say(L.step.hint || W.nudge); } }
    if (asked === null && quietFor > 6 && G && !over) el.say.classList.remove('on'); B.tick(dt); bubble();
  }
  // Hearts that fly when something went well: from the board, in characters
  function draw(fb, S, dt) {
    ChessTable.draw(fb, S, dt); const pg = C.pages[view]; if (pg && pg.draw) pg.draw(fb, S, dt); const Rr = Weather.renderer, put = (x, y, n, p) => { const [c, r] = Rr.toCells(x, y); for (let i = 0; i < n; i++) hearts.push({ x: c + (Math.random() - 0.5) * 8 * p, y: r + (Math.random() - 0.5) * 3, vx: (Math.random() - 0.5) * 14 * p, vy: -6 - Math.random() * 9 * p, t: 0, life: 1.2 + Math.random(), c: WOL.Color.palettes.hearts[Math.random() * 6 | 0], g: WOL.glyph(Math.random() < 0.75 ? '♥' : '✦') }); };
    if (C.party > 0) { const h = ChessTable.head(); if (h) { const before = Math.ceil(C.party * 9); C.party -= dt; if (Math.ceil(C.party * 9) !== before) { put(h.x - h.s * 0.3, h.y + h.s * 0.12, 1, 0.8); put(h.x + h.s * 0.3, h.y + h.s * 0.12, 1, 0.8); } } }
    if (C.burst) { C.burst = null; const h = ChessTable.head(); if (h) put(h.x, h.y + h.s * 0.2, 4, 0.6); }
    hearts = hearts.filter(p => { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 8 * dt; const c = Math.round(p.x), r = Math.round(p.y), a = Math.min(1, (p.life - p.t) * 2.5); if (a > 0 && fb.inside(c, r)) fb.ink(r * fb.cols + c, p.g, p.c[0], p.c[1], p.c[2], a, a * 0.7); return p.t < p.life; });
  }
  function key(e) {
    const g = C.pages[view]; if (g && g.key && g.key(e)) return true;
    if (turnPage(e)) return true; if (e.key === 'Escape') { if (peek >= 0) { live(); return true; } if (!el.promo.hidden) { promo(null); return true; } if (view !== 'menu') { goBack(); return true; } return false; }
    if (/^Arrow/.test(e.key) && document.activeElement !== el.board && !(document.activeElement && document.activeElement.closest('.chess-card'))) { el.board.focus({ preventScroll: true }); B.key(e); return true; } return false;
  }

  const san1 = m => R.san(P, m);
  C.pages = { carta: { title: '', note: () => '', draw: (fb, S, dt) => post.draw(fb, dt), size: () => post.size(), key: e => post.key(e), leave() { post.hide(); el.board.style.visibility = ''; } } }; C.after = []; C.arrive = []; C.kit = { R, W, V, E, CROWN, LEVELS, one, low, make, button, data, keep, say, sound, page, show, mark: l => mark(l), dress, turnBoard, later, drop, earn, crowns, menu, resume: q => resume(q), start: (h, plan) => start(h, plan), letter, path: () => wayIn(), lesson: l => lesson(l), nameOf, here, arrow: u => arrow(u), size: () => size(innerWidth, innerHeight), get el() { return el; }, get B() { return B; }, get P() { return P; }, get view() { return view; }, step(p, m, marks) { P = p; tune(m); const t = B.play(m, p.b, { slow: true }); B.marks = marks || {}; B.touch(); return t; }, attempt: g => resume(true, g), practise, turn: on => { mine = on; still = 0; }, play(m, o) { tune(m); const t = san1(m); R.make(P, m); const n = B.play(m, P.b, o || {}); mark([R.from(m), R.to(m)]); el.voice.textContent = t; return n; }, get cardX() { return el.cardX; }, clear() { G = L = null; over = false; } };
  C.open = function () { ChessMind.warm(); return Stage.open('chess', { hush: true, build, size, update, draw, key, open() { ChessTable.reset(); ChessTable.decor = data().table; dress(); B.base = null; B.still = false; first = true; menu(); setTimeout(() => { const b = el.body.querySelector('button'); if (b) b.focus({ preventScroll: true }); }, 60); }, close() { drop(); hearts = []; const g = C.pages[view]; if (g && g.leave) g.leave(); } }); };
  // They have just sat down at the board. True: it is open now
  C.seated = () => !(Panels.current || Stage.on || !Cabin.mine || Cabin.decorating || Weather.cover) && C.open();
  // Has she ever begun anything here?
  Object.defineProperty(C, 'fresh', { get: () => { const d = data(); return !d.games.length && !d.crowns && !Object.keys(d.lessons).length; } });
  // From the console: everything open, for whoever only wants to look
  C.unlock = () => { const d = data(); d.free = d.hola = 1; delete d.ready; keep(); if (Stage.name === 'chess') menu(); return true; };
  C.close = () => Stage.close(); Object.defineProperty(C, 'state', { get: () => ({ view, G, L, P, mine, over, jobs: jobs.length }) });
  return C;
})();
