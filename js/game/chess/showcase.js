/* ========================================
   CHESS / SHOWCASE
   "Vitrina": other pieces and other boards, for little crowns. What she touches lies on the
   real board at once, so that she sees it before she takes it. What she has goes with
   everything else she has, and it can be changed in the middle of a game.

   How they look: styles.js. What they cost: ECONOMY.chess.styles. A price that is a text is
   not for sale: it is a page name of the notebook, and is earned there (book.js).
   ======================================== */

(function () {
  const K = Chess.kit, Z = ChessSets, PRICE = K.E.styles, { make, button } = K, ALL = { pieces: Z.PIECES, boards: Z.BOARDS }, ON = { pieces: 'pieces', boards: 'board' }, TAKE = { pieces: 'Llevármelas', boards: 'Llevármelo' };
  let tab = 'pieces', look = {}, game = false, tiles = {}, queue = [], foot = null, grid = null;
  const cost = (t, id) => PRICE[t][id] || 0, has = (t, id) => K.data().own[t].includes(id) || !cost(t, id), wears = (t, id) => K.data().set[ON[t]] === id;
  // A quiet position with every kind of piece in it
  const SHOW = 'r1bq1rk1/ppp2ppp/2np1n2/2b1p3/2B1P3/2NP1N2/PPP2PPP/R1BQ1RK1 w - - 0 1';

  function open(inGame) {
    game = !!(inGame && K.data().game); K.drop(); K.clear(); look = {}; if (game) K.show(K.P, {}); else { K.turnBoard(false); K.show(K.R.start(SHOW), {}); }
    K.page('vitrina', 'Vitrina', () => { if (game && K.data().game) K.resume(); else K.menu(); }); const tabs = make('div', 'tabs chess-tabs', K.el.body); tabs.setAttribute('role', 'tablist');
    const all = Object.entries({ pieces: 'Piezas', boards: 'Tableros' }).map(([t, text]) => { const b = button('chip', tabs, text, () => { tab = t; all.forEach(q => q.setAttribute('aria-selected', q === b)); K.sound('switch'); fill(); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', t === tab); return b; });
    foot = make('div', 'chess-buy', K.el.body); foot.setAttribute('aria-live', 'polite'); grid = make('div', 'chess-shelf', K.el.body); fill(); K.say(K.one(['Toca una y la ves en la mesa.', 'Se pueden mezclar como quieras.', 'Escoge con qué jugamos.']));
  }
  function fill() {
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
  // One small picture after the other, whenever the workshop has it
  function paint([t, id, c, secret]) {
    const dpr = K.B.dpr; if (t === 'boards') { new ChessBoard(c, { small: true, board: id, still: true }).fit(116, 92).place([]).tick(0); return true; }
    const q = 54 * dpr, two = (id === 'us' ? [[0, 5], [1, 6]] : [[0, 2], [1, 5]]).map(([s, k]) => Z.sprite(id, s, k, q)); if (two.some(s => !s)) { K.B.waiting = true; return false; }
    c.width = Math.round(116 * dpr); c.height = Math.round(80 * dpr); c.style.width = '116px'; const g = c.getContext('2d'); two.forEach((s, i) => g.drawImage(s, c.width * (0.29 + i * 0.42) - s.width / 2, c.height - q * 0.12 - s.height + Z.FOOT * 0)); if (secret) { g.globalCompositeOperation = 'source-in'; g.fillStyle = '#2a1030'; g.fillRect(0, 0, c.width, c.height); } return true;
  }
  Chess.pages.vitrina = { title: 'Vitrina', note: () => 'Otras piezas y otros tableros', open, tick() { if (!queue.length) return; const q = queue[0]; if (!q[2].isConnected || paint(q)) queue.shift(); } };
})();
