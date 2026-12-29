/* ========================================
   KITCHEN / CROCKERY
   "Vajilla": the plates she serves on, the boards she works on and the knives she cuts with, all for
   cucharitas. The one she touches lies on the table at once, with something of hers on it. The one she
   keeps is used in everything she cooks from then on.

   How they look: PLATE, RIM and BOARD in food-tools.js, HANDLE in food-gear.js. What they cost:
   ECONOMY.kitchen. The names: js/data/kitchen-words.js.
   ======================================== */

(function () {
  const E = Kitchen.kit, K = E.parts, A = KitchenArt, { W, SPOON, make, button } = K, PRICES = ECONOMY.kitchen;
  // one: where the one in use is kept, and what KitchenArt is told. all: hers. art: its picture, `wide` on the shelf
  const KINDS = {
    plates: { one: 'plate', ids: A.PLATES, art: 'plate', wide: 124, names: W.plates, usual: W.usual, about: W.usualAbout, on: 'En la mesa', take: 'Llevármelo por ', mine: 'Tuyo', none: 'Tuyos' },
    boards: { one: 'board', ids: A.BOARDS, art: 'board', wide: 128, names: W.boards, usual: W.usualBoard, about: W.usualBoardAbout, on: 'En la mesa', take: 'Llevármela por ', mine: 'Tuya', none: 'Tuya' },
    knives: { one: 'knife', ids: A.KNIVES.filter(k => k !== 'madera'), art: 'chef', wide: 44, names: W.knives, usual: W.usualKnife, about: W.usualKnifeAbout, on: 'En tus manos', take: 'Llevármelo por ', mine: 'Tuyo', none: 'Tuyo' }
  };
  let kind = 'plates', Q = KINDS.plates, look = null, tiles = {}, tabs = {}, foot = null, grid = null, dish = 'd-ebi', drop = 0;
  const bag = () => { const d = K.bag(); if (!Array.isArray(d[kind])) d[kind] = []; return d; }, price = id => PRICES[kind][id], has = id => !id || bag()[kind].includes(id) || price(id) === 'todo' && K.count() === RECIPES.length, mine = () => bag()[Q.one] || '', name = id => id ? Q.names[id] : Q.usual;
  const lay = id => { A[Q.one] = id || null; A.forget(); };

  // Something of hers that is served on a plate, the newest first
  function choose() { const m = K.bag(), l = RECIPES.filter(r => m.made[r.id]); if (m.dish) l.sort((a, b) => (b.id === m.dish.id) - (a.id === m.dish.id)); A.forget(); for (const r of l) { A.plated = false; A.get(r.art, 60); if (A.plated) return r.art; } return 'd-ebi'; }

  function open(which) {
    look = null; dish = choose(); K.page('vajilla', W.crockery, () => { back(); K.cookbook(); }); const body = K.el().body; body.classList.add('vitrina'); const bar = make('div', 'tabs chess-tabs', body); bar.setAttribute('role', 'tablist'); tabs = {};
    for (const k in KINDS) { const b = tabs[k] = button('chip', bar, W.shelves[k], () => { if (k === kind) return; K.sound('switch'); back(); shelf(k); }); b.setAttribute('role', 'tab'); } foot = make('div', 'chess-buy', body); foot.setAttribute('aria-live', 'polite'); grid = make('div', 'chess-shelf', body); shelf(KINDS[which] ? which : 'plates'); K.say(K.one(W.platesHi)); tiles[mine()].focus({ preventScroll: true });
  }
  function shelf(k) {
    kind = k; Q = KINDS[k]; look = null; drop = 0; tiles = {}; grid.replaceChildren(); grid.scrollTop = 0; grid.classList.toggle('knives', k === 'knives'); for (const t in tabs) tabs[t].setAttribute('aria-selected', t === k);
    for (const id of [''].concat(Q.ids)) { const b = tiles[id] = button('chess-tile', grid, '', () => pick(id)), c = make('canvas', '', b), dpr = Math.min(2, devicePixelRatio || 1); c.setAttribute('aria-hidden', 'true'); lay(id); const s = A.get(Q.art, Q.wide * dpr); c.width = s.width; c.height = s.height; c.style.width = Q.wide + 'px'; c.style.minHeight = 0; c.getContext('2d').drawImage(s, 0, 0); make('b', '', b, name(id)); b.state = make('span', '', b); }
    lay(mine()); tell();
  }
  function tell() {
    const id = look === null ? mine() : look, p = price(id), d = bag(); for (const q in tiles) { tiles[q].setAttribute('aria-pressed', q === id); tiles[q].state.innerHTML = q === mine() ? Q.on : has(q) ? q ? Q.mine : Q.none : p2(q); }
    foot.replaceChildren(); const text = make('p', '', foot); make('b', '', text, name(id)); const line = make('span', '', text); if (has(id)) line.textContent = id ? Q.on : Q.about; else if (typeof p === 'string') line.textContent = W.platesAll; else if (d.spoons >= p) button('pill main', foot, '', () => take(id)).innerHTML = Q.take + p + ' ' + SPOON; else line.innerHTML = W.lack.replace('{p}', p + ' ' + SPOON).replace('{n}', p - d.spoons);
  }
  const p2 = q => typeof price(q) === 'string' ? 'Se gana' : price(q) + ' ' + SPOON;
  function pick(id) { K.sound('tap'); drop = 0; if (has(id)) { bag()[Q.one] = id; K.keep(); look = null; } else look = id; lay(id); tell(); }
  function take(id) { const d = bag(), p = price(id); if (has(id) || typeof p === 'string' || d.spoons < p) return; d.spoons -= p; d[kind].push(id); d[Q.one] = id; K.keep(); look = null; K.spoons(); lay(id); tell(); tiles[id].focus({ preventScroll: true }); K.sound('twinkle'); K.say(K.one(W.platesTook), null, 'clap'); }

  function tick(dt) {
    drop = Math.min(1, drop + dt * 4); const up = (1 - drop) * (1 - drop) * 26; K.desk(); if (kind === 'plates') { E.pic('board', 500, 336, 800); E.pic(dish, 500, 316 - up, 620); return; }
    E.pic('board', 500, 336 - (kind === 'boards' ? up : 0), 800); for (let i = 0; i < 4; i++) E.pic('tomato-slice', 330 + i * 46, 352 + (i & 1) * 8, 112); E.pic('chef', 652, 322 - (kind === 'knives' ? up : 0), 132, null, { turn: kind === 'knives' ? 0.42 : 0.3 });
  }
  // She leaves with one on the table that is not hers: the next dish comes on her own
  function back() { if (look !== null) { look = null; lay(mine()); } }
  Kitchen.pages.vajilla = { open, tick, shut: back, leave: back };
})();
