/* ========================================
   PARQUÉS / BAG
   What is hers of the parqués: daditos, what she has taken home, what lies on the blanket, her moments, the game that is
   waiting, and what she likes to play with. Kept in GameState.bag('parques'):

     { coins, own: { 'boards:cielo': 1 }, with: { boards: 'cielo', ... }, firsts: { salida: 'yyyy-mm-dd' }, beat: { cat: 2 },
       n: { played, won, ate, lost, pairs, crowns, sky, six, team }, game: a game of ParquesRules + who + speed..., table: { n, who, pairs, long, house },
       speed: 0..2, tour: { at, done }, dish: a number }
   Everything is looked at when it is read: what does not make sense is left out, and nothing else is lost.

     ParquesBag.coins   .earn(n)   .owns(part, id)   .get(part, id) -> 'ok' | 'poor' | 'shut'   .price(part, id) -> n or a text
     ParquesBag.with(part)   .wear(part, id)   .tryOn(part, id)   .tryOn()       what is seen but not hers yet
     ParquesBag.first(id) -> true once: a new moment      .has(id)   .day(id)
     ParquesBag.game     read: a game that can go on, or null.  write: { g, who, stats } or null
   ======================================== */

const ParquesBag = (function () {
  const N = {}, PARTS = ['boards', 'pieces', 'dice', 'cups', 'cloths', 'lamps', 'baskets'], FIRST = { boards: 'nogal', pieces: 'madera', dice: 'hueso', cups: 'totumo', cloths: 'cuadros', lamps: 'hierro', baskets: 'mimbre' }, seen = new WeakSet(), own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), plain = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {}, whole = (v, most) => Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0;
  const E = () => ECONOMY.parques, stock = part => E().shop[part] || {}; let trying = {}; N.PARTS = PARTS; N.FIRST = FIRST; N.list = part => Object.keys(stock(part));
  const COUNT = ['played', 'won', 'ate', 'lost', 'pairs', 'crowns', 'sky', 'six', 'team'];
  function bag() {
    const d = GameState.bag('parques'); if (seen.has(d)) return d; seen.add(d); d.coins = whole(d.coins, 1e6); const got = plain(d.own), use = plain(d.with), f = plain(d.firsts), beat = plain(d.beat), n = plain(d.n), t = plain(d.table); d.own = {}; d.with = {}; d.firsts = {}; d.beat = {}; d.n = {};
    for (const p of PARTS) { for (const id of N.list(p)) if (own(got, p + ':' + id)) d.own[p + ':' + id] = 1; if (typeof use[p] === 'string' && (use[p] === FIRST[p] || d.own[p + ':' + use[p]])) d.with[p] = use[p]; }
    for (const m of PARQUES.moments) if (own(f, m.id)) d.firsts[m.id] = /^\d{4}-\d\d-\d\d$/.test(f[m.id]) ? f[m.id] : ''; for (const w of Object.keys(PARQUES.who)) if (own(beat, w) && whole(beat[w], 1e6)) d.beat[w] = whole(beat[w], 1e6); for (const k of COUNT) d.n[k] = whole(n[k], 1e6);
    const who = Array.isArray(t.who) ? [...new Set(t.who.filter(w => typeof w === 'string' && own(PARQUES.who, w) && w !== 'he'))].slice(0, 4) : []; d.table = { n: t.n === 6 || d.table === 6 ? 6 : 4, who, pairs: !!t.pairs, long: !!t.long, house: {} }; for (const h of ParquesRules.HOUSE) d.table.house[h] = !!plain(t.house)[h]; d.speed = [0, 1, 2].includes(d.speed) ? d.speed : 1; d.dish = whole(d.dish, 1e6); return d;
  }
  N.keep = o => GameState.keepBag('parques', o); N.bag = bag; Object.defineProperty(N, 'coins', { get: () => bag().coins }); N.earn = n => { n = whole(n, 1e5); if (n) { bag().coins += n; N.keep(); } return n; };
  N.price = (part, id) => stock(part)[id]; N.owns = (part, id) => id === FIRST[part] || !!bag().own[part + ':' + id];
  // A text as a price: it is not for sale. 'cuaderno' comes with all her moments, 'casa' when everybody has been beaten at the board
  const shut = v => typeof v === 'string'; N.shut = (part, id) => shut(N.price(part, id)) && !N.owns(part, id); N.all = () => PARQUES.moments.every(m => own(bag().firsts, m.id));
  N.get = function (part, id) { const v = N.price(part, id), d = bag(); if (v === undefined || N.owns(part, id)) return 'ok'; if (shut(v)) return 'shut'; if (d.coins < v) return 'poor'; d.coins -= v; d.own[part + ':' + id] = 1; d.with[part] = id; N.keep(); return 'ok'; };
  N.give = v => { const d = bag(), l = []; for (const p of PARTS) for (const id of N.list(p)) if (N.price(p, id) === v && !N.owns(p, id)) { d.own[p + ':' + id] = 1; l.push([p, id]); } if (l.length) N.keep(); return l; };
  N.with = part => trying[part] || bag().with[part] || FIRST[part]; N.wear = (part, id) => { if (N.owns(part, id)) { bag().with[part] = id; N.keep(); } }; N.tryOn = (part, id) => { trying = part ? { [part]: id } : {}; };
  const today = () => { const d = new Date(), z = v => String(v).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }; N.has = id => own(bag().firsts, id); N.day = id => bag().firsts[id] || ''; N.first = id => { const d = bag(); if (own(d.firsts, id) || !PARQUES.moments.some(m => m.id === id)) return false; d.firsts[id] = today(); N.keep(); return true; };
  N.count = (k, by) => { const d = bag(); if (by) { d.n[k] = (d.n[k] || 0) + by; N.keep(); } return d.n[k] || 0; }; N.beat = w => { const d = bag(); d.beat[w] = (d.beat[w] || 0) + 1; N.keep(); };
  // Who sits there: she and he always, on their places, and everybody once
  const seats = (n, who) => Array.isArray(who) && who.length === n && who[ParquesView.hers(n)] === 'she' && who[ParquesView.his(n)] === 'he' && new Set(who).size === n && who.every(w => w === 'she' || own(PARQUES.who, w));
  Object.defineProperty(N, 'game', { get: () => { const q = bag().game; if (!q) return null; const g = ParquesRules.check(q.g); if (!g || !seats(g.n, q.who)) { delete bag().game; return null; } return { g, who: q.who.slice(), grudge: Array.isArray(q.grudge) && q.grudge.length === g.n ? q.grudge.map(v => Number.isInteger(v) && v >= -1 && v < g.n ? v : -1) : g.places.map(() => -1), tale: plain(q.tale) }; }, set: v => { if (v) bag().game = JSON.parse(JSON.stringify(v)); else delete bag().game; N.keep(); } });
  Object.defineProperty(N, 'speed', { get: () => bag().speed, set: v => { if ([0, 1, 2].includes(v)) { bag().speed = v; N.keep(); } } }); Object.defineProperty(N, 'table', { get: () => bag().table });
  return N;
})();
