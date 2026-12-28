/* ========================================
   CHESS / SHOWCASE
   "Vitrina": other pieces, other boards and the table itself, for little crowns. What she touches lies on the
   real board at once, so that she sees it before she takes it. What she has goes with
   everything else she has. A game that has begun keeps its own: see `look` in chess.js.

   The table ("Mesa"): what covers it, and what stands beside the board. She takes the things with
   the mouse and puts them where she likes: { cloth, things } in data().table, see table.js.

   How they look: styles.js. What they cost: ECONOMY.chess.styles and .table. A price that is a text is
   not for sale: it is a page name of the notebook, and is earned there (book.js).
   ======================================== */

(function () {
  const K = Chess.kit, Z = ChessSets, PRICE = K.E.styles, { make, button } = K, ALL = { pieces: Z.PIECES, boards: Z.BOARDS }, ON = { pieces: 'pieces', boards: 'board' }, TAKE = { pieces: 'Llevármelas', boards: 'Llevármelo' };
  let tab = 'pieces', look = {}, tiles = {}, queue = [], foot = null, grid = null;
  const cost = (t, id) => PRICE[t][id] || 0, has = (t, id) => K.data().own[t].includes(id) || !cost(t, id), wears = (t, id) => K.data().set[ON[t]] === id;
  // A quiet position with every kind of piece in it
  const SHOW = 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 1';

  function open() {
    K.drop(); K.clear(); look = {}; K.turnBoard(false); K.show(K.R.start(SHOW), {});
    K.page('vitrina', 'Vitrina', () => K.menu()); const tabs = make('div', 'tabs chess-tabs', K.el.body); tabs.setAttribute('role', 'tablist');
    const all = Object.entries({ pieces: 'Piezas', boards: 'Tableros', table: 'Mesa' }).map(([t, text]) => { const b = button('chip', tabs, text, () => { tab = t; all.forEach(q => q.setAttribute('aria-selected', q === b)); K.sound('switch'); fill(); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', t === tab); return b; }); layer();
    foot = make('div', 'chess-buy', K.el.body); foot.setAttribute('aria-live', 'polite'); grid = make('div', 'chess-shelf', K.el.body); fill(); K.say(K.data().game ? 'La partida que dejaste sigue con sus piezas. Lo nuevo es para la próxima.' : K.one(['Toca una y la ves en la mesa.', 'Se pueden mezclar como quieras.', 'Escoge con qué jugamos.']));
  }
  function fill() {
    if (lay) lay.hidden = tab !== 'table'; undress(); if (tab === 'table') { spread(); return; }
    tiles = {}; queue = []; grid.replaceChildren(); grid.scrollTop = 0; for (const id in ALL[tab]) {
      const p = cost(tab, id); if (typeof p === 'string' && !Chess.pages.cuaderno) continue; const secret = p === 'todo' && !has(tab, id), b = tiles[id] = button('chess-tile', grid, '', () => pick(id)), c = make('canvas', '', b); c.setAttribute('aria-hidden', 'true'); make('b', '', b, secret ? '???' : ALL[tab][id].name); b.state = make('span', '', b); b.classList.toggle('secret', secret); queue.push([tab, id, c, secret]);
    } if (look[tab] && !tiles[look[tab]]) look[tab] = null; tell();
  }
  function tell() {
    const id = look[tab] || K.data().set[ON[tab]], p = cost(tab, id), d = K.data(); for (const q in tiles) { const b = tiles[q], c = cost(tab, q); b.setAttribute('aria-pressed', q === id); b.state.innerHTML = wears(tab, q) ? 'En la mesa' : has(tab, q) ? 'Tuyo' : typeof c === 'string' ? 'Se gana' : c + ' ' + K.CROWN; if (tab === 'pieces' && b.state.textContent === 'Tuyo') b.state.textContent = 'Tuyas'; }
    foot.replaceChildren(); const text = make('p', '', foot), name = make('b', '', text, p === 'todo' && !has(tab, id) ? '???' : ALL[tab][id].name), line = make('span', '', text); void name;
    if (has(tab, id)) line.textContent = wears(tab, id) ? 'En la mesa' : ''; else if (typeof p === 'string') line.textContent = p === 'todo' ? 'Se gana con el cuaderno completo' : 'Se gana en el cuaderno: ' + Chess.pages.cuaderno.section(p);
    else if (d.crowns >= p) { const b = button('pill main', foot, '', () => take(id)); b.innerHTML = TAKE[tab] + ' por ' + p + ' ' + K.CROWN; } else line.innerHTML = 'Cuesta ' + p + ' ' + K.CROWN + ' y te faltan ' + (p - d.crowns) + '. Se juntan jugando y aprendiendo.';
  }
  function pick(id) {
    const p = cost(tab, id); K.sound('switch'); if (p === 'todo' && !has(tab, id)) { look[tab] = id; tell(); K.say('Ese juego está guardado para cuando llenes el cuaderno. No te digo más.', null, 'shy'); return; }
    if (has(tab, id)) { K.data().set[ON[tab]] = id; K.keep(); look[tab] = null; } else look[tab] = id; wear(); tell();
  }
  const wear = () => K.dress({ pieces: look.pieces === 'us' && !has('pieces', 'us') ? null : look.pieces, board: look.boards });
  function take(id) {
    const d = K.data(), p = cost(tab, id); if (has(tab, id) || typeof p === 'string' || d.crowns < p) return; d.crowns -= p; d.own[tab].push(id); d.set[ON[tab]] = id; K.keep(); look[tab] = null; K.crowns(); wear(); tell(); tiles[id].focus({ preventScroll: true }); K.sound('win'); Chess.party = 1.4; K.say(K.one(['Se ven preciosas aquí.', 'Qué buen gusto tienes.', 'Ya quiero jugar con esto.', 'Hoy hasta perder se ve bonito.'].slice(tab === 'pieces' ? 0 : 1)), null, 'clap');
  }
  /* ---------- The table ---------- */

  const TB = K.E.table, MAX = 6, own = () => { const d = K.data(); if (!Array.isArray(d.own.table)) d.own.table = []; return d.own.table; }, name = id => id in ChessTable.CLOTHS ? ChessTable.CLOTHS[id].name : id ? ITEMS.find(i => i.id === id).name : 'Madera de siempre', price = id => id in ChessTable.CLOTHS ? TB.cloths[id] : TB.things[id] || 0, cloth = id => !id || id in ChessTable.CLOTHS;
  const mine = id => !price(id) || own().includes(id) || !cloth(id) && GameState.owns(id), lies = id => cloth(id) ? (K.data().table.cloth || '') === id : K.data().table.things.some(o => o.id === id);
  let lay = null, seen = null, held = null, thumbs = [];
  // What is on it now, with what she only looks at
  function set() { const d = K.data().table; if (seen === null) { ChessTable.decor = d; return; } ChessTable.decor = cloth(seen) ? { cloth: seen, things: d.things } : { cloth: d.cloth, things: d.things.filter(o => o.id !== seen).concat(Object.assign({ id: seen }, free())) }; }
  const undress = () => { seen = null; held = ChessTable.held = null; set(); };
  // A place where nothing stands yet: left and right in turn, from the back to the front
  function free() { const l = K.data().table.things; for (const [s, v] of [[-1, 90], [1, 94], [-1, 178], [1, 178], [1, 262]]) if (!l.some(o => o.s === s && Math.abs(o.v - v) < 60)) return { s, d: 76, v }; return { s: 1, d: 60, v: 130 }; }
  function spread() {
    tiles = {}; queue = []; thumbs = []; grid.replaceChildren(); grid.scrollTop = 0; const head = t => { const h = make('h3', 'chess-row', grid, t); void h; }, tile = id => { const b = tiles[id] = button('chess-tile', grid, '', () => touch(id)), c = make('canvas', '', b); c.setAttribute('aria-hidden', 'true'); make('b', '', b, name(id)); b.state = make('span', '', b); thumbs.push([c, id]); };
    head('Adornos'); for (const id in TB.things) tile(id); head('La mesa'); tile(''); for (const id in TB.cloths) tile(id); say2(); K.say(K.one(['Pon aquí lo que quieras. Se arrastra con el mouse.', 'Agarra lo que ya está y muévelo donde te guste.', 'Vamos a poner bonita esta mesa.']));
  }
  function say2(id) {
    const d = K.data(), n = d.table.things.length; for (const q in tiles) { const b = tiles[q]; b.setAttribute('aria-pressed', seen !== null ? q === seen : lies(q)); b.state.innerHTML = lies(q) ? 'En la mesa' : own().includes(q) || !price(q) ? 'Tuyo' : mine(q) ? 'Ya lo tienes en casa' : price(q) + ' ' + K.CROWN; }
    foot.replaceChildren(); const text = make('p', '', foot), line = document.createElement('span'); if (id === undefined && seen === null) { make('b', '', text, 'Tu mesa'); line.textContent = n + ' de ' + MAX + ' adornos. Arrástralos donde quieras.'; text.append(line); return; } const it = seen !== null ? seen : id; make('b', '', text, name(it)); text.append(line);
    if (seen === null) { if (!cloth(it) && lies(it)) { line.textContent = 'En la mesa'; button('pill', foot, 'Quitar', () => { d.table.things = d.table.things.filter(o => o.id !== it); K.keep(); set(); say2(); K.sound('cloth'); }); } else line.textContent = 'En la mesa'; return; }
    if (d.crowns >= price(it)) button('pill main', foot, '', () => buy(it)).innerHTML = 'Llevármelo por ' + price(it) + ' ' + K.CROWN; else line.innerHTML = 'Cuesta ' + price(it) + ' ' + K.CROWN + ' y te faltan ' + (price(it) - d.crowns) + '. Se juntan jugando y aprendiendo.';
  }
  const full = () => { K.say('Ya no cabe nada más. Quita algo primero.', null, 'shy'); };
  function touch(id) {
    K.sound('switch'); const d = K.data().table; if (mine(id)) { seen = null; if (cloth(id)) d.cloth = id; else if (!lies(id)) { if (d.things.length >= MAX) { set(); say2(); full(); return; } d.things.push(Object.assign({ id }, free())); } K.keep(); set(); say2(id); return; }
    if (!cloth(id) && d.things.length >= MAX) { seen = null; set(); say2(); full(); return; } seen = id; set(); say2();
  }
  function buy(id) { const d = K.data(), p = price(id); if (mine(id) || d.crowns < p) return; const at = !cloth(id) && ChessTable.decor.things.find(o => o.id === id); d.crowns -= p; own().push(id); if (cloth(id)) d.table.cloth = id; else d.table.things.push(at); seen = null; K.keep(); K.crowns(); set(); say2(id); tiles[id].focus({ preventScroll: true }); K.sound('win'); Chess.party = 1.4; K.say(K.one(['Qué lindo se ve ahí.', 'Ahora sí parece nuestra mesa.', 'Me voy a distraer mirándolo. Era tu plan, ¿cierto?', 'Qué buen gusto tienes.']), null, 'clap'); }
  // Taken with the mouse. It only listens beside the board
  function layer() {
    if (!lay || !lay.isConnected) {
      lay = make('div', 'chess-lay', K.el.root); K.el.root.insertBefore(lay, K.el.card); const over = e => ChessTable.boxes().reverse().find(b => Math.abs(e.clientX - b.x) < b.half + 6 && e.clientY < b.y + 10 && e.clientY > b.y - b.h - 8);
      lay.addEventListener('pointermove', e => { if (!held) { lay.style.cursor = over(e) ? 'grab' : ''; return; } held.far += Math.hypot(e.clientX - held.x, e.clientY - held.y); held.x = e.clientX; held.y = e.clientY; Object.assign(held.o, ChessTable.where(e.clientX + held.dx, e.clientY + held.dy, held.o.id)); });
      lay.addEventListener('pointerdown', e => { const b = over(e); if (e.button || !b) return; e.preventDefault(); held = { o: b.o, dx: b.x - e.clientX, dy: b.y - e.clientY, x: e.clientX, y: e.clientY, far: 0 }; ChessTable.held = b.o; lay.style.cursor = 'grabbing'; lay.setPointerCapture(e.pointerId); K.sound('tock'); if (b.id !== seen) { if (seen !== null) { seen = null; held.o = ChessTable.held = K.data().table.things.find(o => o.id === b.id); set(); } say2(b.id); } });
      const up = () => { if (!held) return; held = ChessTable.held = null; lay.style.cursor = ''; K.sound('tap'); K.keep(); }; lay.addEventListener('pointerup', up); lay.addEventListener('pointercancel', up);
    } lay.hidden = tab !== 'table';
  }
  // Its picture: a thing as in the shop, a cloth as it lies there
  function small([c, id]) {
    const m = new WOL.Mini(c, { cols: 14, rows: 6 }); if (!cloth(id)) { WOL.ItemArt.thumb(m, id, { t: 0.4 }); return; } const F = m.fb, G = Array.from(' .-~=≈').map(WOL.glyph); for (let r = 0; r < m.rows; r++) for (let x = 0; x < m.cols; x++) { const i = r * m.cols + x, [a, b, e] = ChessTable.sample(id, x * 0.105 + 0.02 + (id === 'stars' ? 3.1 : 0), r * 0.2); F.back(i, a * 0.86, b * 0.86, e * 0.86); F.ink(i, G[2 + (x * 3 + r * 5) % 4], a * 1.08, b * 1.07, e * 1.05, 0.55); } m.show();
  }

  // One small picture after the other, whenever the workshop has it
  function paint([t, id, c, secret]) {
    const dpr = K.B.dpr; if (t === 'boards') { new ChessBoard(c, { small: true, board: id, still: true }).fit(116, 92).place([]).tick(0); return true; }
    const q = 54 * dpr, two = (id === 'us' ? [[0, 5], [1, 6]] : [[0, 2], [1, 5]]).map(([s, k]) => Z.sprite(id, s, k, q)); if (two.some(s => !s)) { K.B.waiting = true; return false; }
    c.width = Math.round(116 * dpr); c.height = Math.round(80 * dpr); c.style.width = '116px'; const g = c.getContext('2d'); two.forEach((s, i) => g.drawImage(s, c.width * (0.29 + i * 0.42) - s.width / 2, c.height - q * 0.12 - s.height + Z.FOOT * 0)); if (secret) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2a1030'; g.fillRect(0, 0, c.width, c.height); } return true;
  }
  Chess.pages.vitrina = { title: 'Vitrina', note: () => 'Piezas, tableros y la mesa', open, leave() { undress(); if (lay) lay.hidden = true; }, tick() { for (let i = 0; i < 2 && thumbs.length; i++) { const t = thumbs.shift(); if (t[0].isConnected) small(t); } if (!queue.length) return; const q = queue[0]; if (!q[2].isConnected || paint(q)) queue.shift(); } };
})();
