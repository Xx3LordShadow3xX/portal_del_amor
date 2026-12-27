/* ========================================
   ENGINE / PACK
   Which animals have arrived. The one place that knows; everybody else asks here
   and never counts through PETS to see who is around. Nobody at all is the normal
   first visit.

     WOL.Pack.has(kind)       'cat', 'luna', 'dog', 'saga', 'pup': is it here?
     WOL.Pack.list()          all who are here, in the order in which they arrive
     WOL.Pack.order           everybody there will ever be, in that order
     WOL.Pack.next()          who is prowling outside, or null when everybody is here
     WOL.Pack.need(kind)      hearts that fill the bowl for this one (js/data/economy.js)
     WOL.Pack.bowl            hearts in the bowl
     WOL.Pack.left()          how many are missing for the next one
     WOL.Pack.ready()         the bowl is full: the arrival may begin
     WOL.Pack.fill(n)         her hearts into the bowl -> how many went in
     WOL.Pack.welcome(room)   the next one lives here from now on, and stands in that room -> its kind
     WOL.Pack.on(fn)          fn({ came, room } or { bowl } or {}) after every change
     WOL.Pack.tell(text)      true when nobody is named in it who is not here yet: {cat}, {luna}...

   What is saved is GameState's (`pack`). For tests ?pack=cat,luna (or none, or all) says
   who is here, for that visit only and without touching what is saved; so does ?pet=...
   ======================================== */

(function (root) {
  'use strict';
  const WOL = root.WOL = root.WOL || {}, E = typeof ECONOMY === 'undefined' ? {} : ECONOMY, price = E.pack || {};
  const order = Object.keys(price).filter(k => PETS.includes(k)).concat(PETS.filter(k => !(k in price))), ears = [];
  const need = k => Math.max(0, Math.floor(+price[k] || 0));

  let play = null;                                   // a visit with ?pack= or ?pet=
  try {
    const q = new URLSearchParams(location.search), p = q.get('pack');
    if (p !== null) play = { has: p === 'all' ? order.slice() : p.split(',').filter(k => order.includes(k)), bowl: 0 };
    else if (q.has('pet')) play = { has: order.slice(), bowl: 0 };
  } catch (e) { play = null; }

  let here = new Set();
  const look = () => { const has = play ? null : GameState.pack().has; here = new Set(order.filter(k => play ? play.has.includes(k) : has[k] || !need(k))); };
  const tell = d => { look(); for (const fn of ears) { try { fn(d || {}); } catch (e) { console.error(e); } } };

  const P = WOL.Pack = {
    order, need, get bowl() { return play ? play.bowl : GameState.pack().bowl; },
    has: k => here.has(k),
    list: () => order.filter(k => here.has(k)),
    next: () => order.find(k => !here.has(k)) || null,
    left: () => { const k = P.next(); return k ? Math.max(0, need(k) - P.bowl) : 0; },
    ready: () => !!P.next() && P.left() === 0,
    fill(n) {
      const k = P.next(); if (!k) return 0;
      if (!play) return GameState.fillBowl(n, need(k));
      n = Math.min(Math.max(0, Math.floor(n) || 0), P.left(), GameState.hearts); play.bowl += n; if (n) tell({ bowl: true }); return n;
    },
    welcome(room) {
      const k = P.next(); if (!k) return null; came = room || null;
      if (play) { play.has.push(k); play.bowl = 0; tell({ came: k, room: came }); } else GameState.receive(k, need(k));
      came = null; return k;
    },
    on: fn => { ears.push(fn); },
    tell: text => !(String(text).match(/\{(\w+)\}/g) || []).some(m => { const k = m.slice(1, -1); return order.includes(k) && !here.has(k); })
  };
  let came = null;
  look();
  if (!play) GameState.on('pack', d => tell(d.came ? { came: d.came, room: came } : d));
})(window);
