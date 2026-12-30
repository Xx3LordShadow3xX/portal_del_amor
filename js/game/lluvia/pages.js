/* ========================================
   THE RAIN SONG / PAGES OF THE CARD (js/game/lluvia/pages.js)
   The songs, and the things she can take home for goticas. A touch on a thing puts it into the evening to be looked
   at and heard; only the button takes it home (js/ui/counter.js).

     const P = LluviaPages(K)     K: what js/game/lluvia/lluvia.js gives them
     P.songs()    P.things(kind)    P.tick()    a few pictures more, every frame    P.leave()
   ======================================== */

window.LluviaPages = function (K) {
  const N = {}, B = LluviaBag, W = LLUVIA_WORDS, T = LLUVIA_SHOP, one = l => l[Math.random() * l.length | 0]; let kind = B.KINDS[0], waiting = [], asks = '';
  const canvas = (parent, w, h, paint) => { const c = K.make('canvas', '', parent); c.setAttribute('aria-hidden', 'true'); c.style.width = w + 'px'; c.style.height = h + 'px'; waiting.push([c, paint]); return c; };
  N.tick = () => { if (!waiting.length) return; const end = performance.now() + 5; while (waiting.length && performance.now() < end) { const [c, paint] = waiting.shift(); if (c.isConnected) paint(c); } };
  N.leave = () => { waiting = []; asks = ''; B.tryOn(); K.dress(); };

  /* ---------- Songs ---------- */

  const flames = n => '<i class="lluvia-woke" title="' + (n ? W.awake.slice(0, n).join(', ') : 'La noche todavía duerme') + '">' + [0, 1, 2].map(i => '<em' + (i < n ? ' class="on"' : '') + '>' + (i < n ? '♥︎' : '♡︎') + '</em>').join('') + '</i>';
  N.songs = function () {
    const body = K.page('songs', W.songs, K.home), list = K.make('div', 'lluvia-songs', body), b = B.bag(); waiting = [];
    for (const s of LLUVIA_SONGS) {
      const D = LLUVIA_TITLES[s.id], open = B.open(s.id), price = ECONOMY.rain.songs[s.id], on = b.song === s.id, c = K.button('chess-big lluvia-song' + (open ? '' : ' shut'), list, '', () => { if (open) { asks = ''; if (b.song !== s.id) K.choose(s.id); } else asks = asks === s.id ? '' : s.id; N.songs(); const q = list.isConnected ? list : K.body().querySelector('.lluvia-songs'), z = q && q.querySelector('[data-id="' + s.id + '"]'); if (z) z.focus({ preventScroll: true }); });
      c.dataset.id = s.id; c.setAttribute('aria-pressed', open && on); canvas(c, 58, 54, q => LluviaShelf.song(q, s.id, !open)); const t = K.make('div', '', c); K.make('b', '', t, D.name); K.make('span', '', t, open ? D.feel : D.shut + (price ? ', o con ' + price + ' goticas' : ''));
      if (open) { const best = ['viva', 'suave', 'espera'].map(w => [w, B.best(s.id, w)]).find(q => q[1]), p = K.make('small', '', t); p.innerHTML = flames(B.woke(s.id)) + (best ? ' ' + (best[1].hit === best[1].of ? 'Todas' : best[1].hit + ' de ' + best[1].of) + ', ' + W.modes.find(m => m.id === best[0]).name.toLowerCase() : ' Sin tocar todavía'); }
    }
    // Under them what one can do: play the one that is chosen, or open the one that was touched
    const shut = asks && LLUVIA_SONGS.find(s => s.id === asks); if (shut) {
      const s = shut, D = LLUVIA_TITLES[s.id], price = ECONOMY.rain.songs[s.id], f = K.make('div', 'chess-buy', body), p = K.make('p', '', f); K.make('b', '', p, D.name); if (price && B.coins >= price) { const go = K.button('pill main', f, '', () => { if (B.unlock(s.id) !== 'ok') return; K.coins(); K.chime(); K.choose(s.id); asks = ''; N.songs(); K.say(one(W.start)); }); go.innerHTML = 'Abrirla por ' + price + ' ' + K.DROP; } else K.make('span', '', p).innerHTML = D.shut + '.' + (price ? ' Con goticas cuesta ' + price + ' ' + K.DROP + ' y te faltan ' + (price - B.coins) + '.' : ''); return;
    }
    const row = K.make('div', 'chess-acts', body); K.button('pill main', row, 'Tocar juntos', K.play); K.button('pill', row, 'Solo escuchar', K.listen);
  };

  /* ---------- Things ---------- */

  N.things = function (to, keep) {
    if (to) kind = to; const old = K.body().querySelector('.shop-list'), top = keep && old ? old.scrollTop : 0, body = K.page('things', W.things, K.home), bar = K.make('div', 'tabs chess-tabs lluvia-tabs', body); bar.setAttribute('role', 'tablist'); waiting = [];
    for (const k of B.KINDS) { const b = K.button('chip', bar, T[k].name, () => { if (k === kind) return; B.tryOn(); K.dress(); N.things(k); K.body().querySelector('[role="tab"][aria-selected="true"]').focus({ preventScroll: true }); }); b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', k === kind); }
    const C = WOL.counter(body, { coin: K.DROP, have: () => B.coins, lack: W.lack, poor() { K.say(one(W.poor)); }, fine() { K.say(''); } }), L = C.list, grid = K.make('div', 'paint-shelf lluvia-shelf', L), again = id => { N.things(kind, true); const b = K.body().querySelector('[data-id="' + id + '"]'); if (b) b.focus({ preventScroll: true }); }; L.tabIndex = -1;
    B.list(kind).forEach((id, i) => {
      const has = B.owns(kind, id), price = B.price(kind, id), name = T[kind].things[id], b = K.button('chess-tile', grid, '', () => {
        if (has) { B.tryOn(); B.wear(kind, id); K.dress(true); again(id); } else { B.tryOn(kind, id); K.dress(true); }
        if (W.try[kind] && (has || B.coins >= price)) K.say(W.try[kind][i]); if (has) return;
        C.show(b, { name, price, take() { if (B.get(kind, id) !== 'ok') return; B.tryOn(); K.dress(); K.coins(); K.chime(); again(id); K.say(one(W.bought)); } });
      });
      b.dataset.id = id; const using = has && B.with(kind) === id; b.setAttribute('aria-pressed', using); canvas(b, 80, 68, q => LluviaShelf.paint(q, kind, id)); K.make('b', '', b, name); if (!has) K.make('span', 'costs', b).innerHTML = price + ' ' + K.DROP; else if (using) K.make('span', '', b, 'En la lluvia');
    });
    L.scrollTop = top;
  };
  Object.defineProperty(N, 'kind', { get: () => kind }); return N;
};
