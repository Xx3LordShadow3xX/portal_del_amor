/* ========================================
   PARQUÉS / BASKET
   What she can take home for her daditos: boards, pieces, dice, cups, blankets, lanterns, baskets. A touch lays it on the
   blanket to be looked at; only the button takes it home (js/ui/counter.js). What it costs: js/data/economy.js,
   what it is called: js/data/parques.js, how it looks: styles.js.

     Parques.pages.basket = { open(part), tick(dt), leave() }
   ======================================== */

Parques.pages.basket = function (K) {
  const N = {}, D = PARQUES.shop, B = ParquesBag; let part = 'boards', waiting = [];
  function shelf(keep) {
    const old = K.el.body.querySelector('.shop-list'), top = keep && old ? old.scrollTop : 0; K.page('basket', PARQUES.words.box, () => K.home()); const body = K.el.body, bar = K.make('div', 'tabs chess-tabs parques-tabs', body); bar.setAttribute('role', 'tablist');
    for (const p of B.PARTS) { const b = K.button('chip', bar, D[p].name, () => { if (part === p) return; part = p; K.sound('switch'); shelf(); K.el.body.querySelector('[role="tab"][aria-selected="true"]').focus({ preventScroll: true }); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', p === part); }
    const C = WOL.counter(body, { coin: K.DIE, have: () => B.coins, lack: D.words.lack, poor() { K.say(K.pick('poor', D.words.poor)); }, fine() { K.say(''); } }), L = C.list, grid = K.make('div', 'paint-shelf three', L); L.tabIndex = -1; waiting = [];
    const again = id => { shelf(true); const b = K.el.body.querySelector('[data-id="' + id + '"]'); if (b) b.focus({ preventScroll: true }); };
    for (const id of [B.FIRST[part]].concat(B.list(part))) {
      const has = B.owns(part, id), shut = B.shut(part, id), price = B.price(part, id), name = D[part].things[id], b = K.button('chess-tile', grid, '', () => {
        if (has) { B.tryOn(); B.wear(part, id); K.sound('pq-set'); again(id); return; } B.tryOn(part, id); K.dress(); K.sound('pq-pick'); if (shut) { C.show(null); const p = body.querySelector('.chess-buy p'); p.replaceChildren(); K.make('b', '', p, name); K.make('span', '', p, D.words[price] + '.'); for (const q of L.querySelectorAll('.picked')) q.classList.remove('picked'); b.classList.add('picked'); return; }
        C.show(b, { name, price, take() { const r = B.get(part, id); if (r !== 'ok') return; B.tryOn(); K.sound('pq-buy'); again(id); K.coins(); K.say(K.pick('bought', D.words.bought), null, 'glad'); } });
      });
      b.dataset.id = id; b.setAttribute('aria-pressed', has && B.with(part) === id); const c = K.make('canvas', '', b); c.setAttribute('aria-hidden', 'true'); c.style.width = '78px'; c.style.height = '67px'; waiting.push([c, id]); K.make('b', '', b, name); if (shut) K.make('span', '', b, D.words[price]); else if (!has) K.make('span', 'costs', b).innerHTML = price + ' ' + K.DIE; else if (B.with(part) === id) K.make('span', '', b, D.words.using);
    }
    L.scrollTop = top; paint(12);
  }
  // The pictures come one after the other: some of them have to be turned in the workshop first
  function paint(ms) { const t = performance.now(), dpr = Math.min(2, Weather.renderer.dpr || 1); for (const q of waiting.slice()) { if (performance.now() - t > ms) return; const [c, id] = q; if (!c.isConnected) { waiting = waiting.filter(w => w !== q); continue; } const s = ParquesStyles.thumb(part, id, 78, dpr); if (!s) continue; c.width = s.width; c.height = s.height; c.getContext('2d').drawImage(s, 0, 0); waiting = waiting.filter(w => w !== q); } }
  N.open = p => { if (p) part = p; shelf(); const b = K.el.body.querySelector('[role="tab"][aria-selected="true"]'); if (b) b.focus({ preventScroll: true }); }; N.tick = () => { if (waiting.length) paint(7); }; N.leave = () => { waiting = []; };
  return N;
};
