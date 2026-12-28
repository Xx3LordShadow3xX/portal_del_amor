/* ========================================
   KITCHEN / CROCKERY
   "Vajilla": the plates she serves on, for cucharitas. The one she touches lies on the table at once,
   with something she has cooked on it. The one she keeps is under everything that is served on a plate.

   How they look: PLATE and RIM in food-tools.js. What they cost: ECONOMY.kitchen.plates. The names:
   js/data/kitchen-words.js.
   ======================================== */

(function () {
  const E = Kitchen.kit, K = E.parts, A = KitchenArt, { W, SPOON, make, button } = K, PRICE = ECONOMY.kitchen.plates, IDS = [''].concat(A.PLATES);
  let look = null, tiles = {}, foot = null, dish = 'd-ebi', drop = 0;
  const has = id => !id || K.bag().plates.includes(id) || PRICE[id] === 'todo' && K.count() === RECIPES.length, mine = () => K.bag().plate || '', name = id => id ? W.plates[id] : W.usual;
  const lay = id => { A.plate = id || null; A.forget(); };

  // Something of hers that is served on a plate, the newest first
  function choose() { const m = K.bag(), l = RECIPES.filter(r => m.made[r.id]); if (m.dish) l.sort((a, b) => (b.id === m.dish.id) - (a.id === m.dish.id)); A.forget(); for (const r of l) { A.plated = false; A.get(r.art, 60); if (A.plated) return r.art; } return 'd-ebi'; }

  function open() {
    look = null; dish = choose(); drop = 0; K.page('vajilla', W.crockery, () => { lay(mine()); K.cookbook(); }); const body = K.el().body; body.classList.add('vitrina'); foot = make('div', 'chess-buy', body); foot.setAttribute('aria-live', 'polite'); const grid = make('div', 'chess-shelf', body); tiles = {};
    for (const id of IDS) { const b = tiles[id] = button('chess-tile', grid, '', () => pick(id)), c = make('canvas', '', b), dpr = Math.min(2, devicePixelRatio || 1); c.setAttribute('aria-hidden', 'true'); lay(id); const s = A.get('plate', 124 * dpr); c.width = s.width; c.height = s.height; c.style.width = '124px'; c.style.minHeight = 0; c.getContext('2d').drawImage(s, 0, 0); make('b', '', b, name(id)); b.state = make('span', '', b); }
    lay(mine()); tell(); K.say(K.one(W.platesHi)); tiles[mine()].focus({ preventScroll: true });
  }
  function tell() {
    const id = look === null ? mine() : look, p = PRICE[id], d = K.bag(); for (const q in tiles) { tiles[q].setAttribute('aria-pressed', q === id); tiles[q].state.innerHTML = q === mine() ? 'En la mesa' : has(q) ? q ? 'Tuyo' : 'Tuyos' : p2(q); }
    foot.replaceChildren(); const text = make('p', '', foot); make('b', '', text, name(id)); const line = make('span', '', text); if (has(id)) line.textContent = id ? 'En la mesa' : W.usualAbout; else if (typeof p === 'string') line.textContent = W.platesAll; else if (d.spoons >= p) button('pill main', foot, '', () => take(id)).innerHTML = 'Llevármelo por ' + p + ' ' + SPOON; else line.innerHTML = W.lack.replace('{p}', p + ' ' + SPOON).replace('{n}', p - d.spoons);
  }
  const p2 = q => typeof PRICE[q] === 'string' ? 'Se gana' : PRICE[q] + ' ' + SPOON;
  function pick(id) { K.sound('tap'); drop = 0; if (has(id)) { K.bag().plate = id; K.keep(); look = null; } else look = id; lay(id); tell(); }
  function take(id) { const d = K.bag(), p = PRICE[id]; if (has(id) || typeof p === 'string' || d.spoons < p) return; d.spoons -= p; d.plates.push(id); d.plate = id; K.keep(); look = null; K.spoons(); lay(id); tell(); tiles[id].focus({ preventScroll: true }); K.sound('twinkle'); K.say(K.one(W.platesTook), null, 'clap'); }

  function tick(dt) { drop = Math.min(1, drop + dt * 4); K.desk(); E.pic('board', 500, 336, 800); E.pic(dish, 500, 316 - (1 - drop) * (1 - drop) * 26, 620); }
  // She leaves with one on the table that is not hers: the next dish comes on her own
  Kitchen.pages.vajilla = { open, tick, shut: () => { if (look !== null) { look = null; lay(mine()); } } };
})();
