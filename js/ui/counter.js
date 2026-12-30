/* ========================================
   UI / COUNTER
   Buying in a card, in two steps: a touch only shows what it is and what it costs, and the button
   takes it home. So nothing is ever bought by accident. As in the vitrina of the chess and the vajilla.

     const c = WOL.counter(body, { coin: svg, have: () => n, lack: 'Se juntan …', poor() {}, fine() {} })
     poor(): she looks at something she cannot pay yet.  fine(): and now at something else
     c.list                     goes under it: here come the shelves, and only they scroll
     c.show(b, { name, price, fem, take })     b: the button that was touched. take(): she wants it
     c.show(null)               nothing in particular

   Used by the garden (js/game/garden/garden.js) and the fishing (js/game/fishing/fishing.js).
   ======================================== */

WOL.counter = function (body, o) {
  const N = {}, make = (tag, cls, parent, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; if (parent) parent.append(n); return n; };
  body.classList.add('vitrina'); const foot = make('div', 'chess-buy', body); foot.setAttribute('aria-live', 'polite'); N.list = make('div', 'shop-list', body);
  // la, lo, las, los: by the first word of its name, or as it is told
  const how = q => q.fem !== undefined ? q.fem ? 'la' : 'lo' : (w => /^(Luces|Nubes)$/.test(w) || /as$/.test(w) ? 'las' : /s$/.test(w) ? 'los' : /a$/.test(w) ? 'la' : 'lo')(q.name.split(' ')[0]);
  // That there is not enough is said of this one only: the next touch takes it back
  let told = false; N.list.addEventListener('click', () => { if (told) { told = false; if (o.fine) o.fine(); } }, true);
  N.show = function (b, q) {
    for (const n of N.list.querySelectorAll('.picked')) n.classList.remove('picked'); foot.replaceChildren(); const text = make('p', '', foot); if (!q) { make('b', '', text, 'Mira con calma'); make('span', '', text, 'Toca lo que te guste para ver si te lo llevas.'); return; }
    b.classList.add('picked'); make('b', '', text, q.name); if (o.have() >= q.price) { const n = make('button', 'pill main', foot); n.type = 'button'; n.innerHTML = 'Llevárme' + how(q) + ' por ' + q.price + ' ' + o.coin; n.addEventListener('click', q.take); } else make('span', '', text).innerHTML = 'Cuesta ' + q.price + ' ' + o.coin + ' y te faltan ' + (q.price - o.have()) + '. ' + o.lack; if (o.have() < q.price && o.poor) { told = true; o.poor(); }
  };
  N.show(null); return N;
};
