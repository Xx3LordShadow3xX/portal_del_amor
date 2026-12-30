/* ========================================
   GARDEN / PATCH
   What grows and what she has: the pots, the time, the basket, and the flowers she put in a vase,
   which are things of the house. Without any page: that is js/game/garden/garden.js.

     WOL.Garden.pots                   [{ k: plant, t: sown at, w: a bit per step that was watered, r: 1 rare, m: taken,
                                          c: a bit per step in which she looked after it, f: what went into the earth } or null]
     WOL.Garden.step(q)  left(q)       0..4 (4: ready), minutes to go         clock(minutes) -> '2 h 15 min'
     WOL.Garden.sow(i, id, food)  water(i)  clear(i)
     WOL.Garden.take(i, piece) -> { all, first, rare, hearts, leaves, open: [plants], pots, size, was, ribbon }
     WOL.Garden.wants(q) -> [0, 2] the steps in which nobody has looked after it yet          care(i, step) -> true
     WOL.Garden.leaves  owns(id)  buy(id) -> 'ok' | 'poor'     hojitas, and all they buy
     WOL.Garden.can  hold(id)     out(id, on)     the can she waters with; what stands on the table
     WOL.Garden.look(i, id)            which pot stands there, or another one
     WOL.Garden.ask  answer()          what somebody would like; she has it and gives it -> hojitas
     WOL.Garden.best(id)  top(id)  size(plant, v)   the largest so far, how many had a ribbon; '1,2 kg'
     WOL.Garden.open(plant)  need(plant)  all      which seeds she has, how many harvests are missing, how many there were
     WOL.Garden.has  count(id, r)  first(id, r)    { 'rosa': 3, 'rosa!': 1 } in the basket; ever harvested; the first day
     WOL.Garden.vases  bunch(v, list)  unbunch(id)

   Kept in GameState.bag('garden'): { pots, all, n, d, dry, has, next, vases: [{ id, v, f }], day: { d, h },
     leaf: hojitas, got: { id: 1 }, looks: [8 pots], can: id, out: { id: 1 } what is on the table, best: { id: size }, top: { id: n }, ask: how many were answered, tour: { at, done } }.
   A name with ! is the rare one.
   ======================================== */

(function (root) {
  const WOL = root.WOL, N = WOL.Garden = {}, ID = /^ramo-\d+$/, MIN = 60000, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), whole = (v, most) => Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0; N.MOST = 24;
  const plant = N.plant = id => GARDEN.plants.find(p => p.id === id) || null, real = q => typeof q === 'string' && !!plant(q.replace(/!$/, '')); N.list = GARDEN.plants;
  const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };

  /* ---------- What there is ---------- */

  const seen = new WeakSet(), counts = o => { const r = {}; if (o && typeof o === 'object') for (const k of Object.keys(o)) if (real(k) && whole(o[k], 1e6)) r[k] = whole(o[k], 1e6); return r; };
  const FIRST = ['clay', 'blue', 'rose', 'cream', 'blue', 'rose', 'cream', 'clay'], look1 = id => GARDEN.looks.find(l => l.id === id), food = id => typeof id === 'string' && own(GARDEN.foods, id) ? GARDEN.foods[id] : null;
  function bag() {
    const d = GameState.bag('garden'); if (seen.has(d)) return d; seen.add(d); d.all = whole(d.all, 1e6); d.n = counts(d.n); d.has = counts(d.has); d.dry = counts(d.dry); const days = d.d && typeof d.d === 'object' ? d.d : {}; d.d = {}; for (const k of Object.keys(days)) if (real(k) && /^\d{4}-\d\d-\d\d$/.test(days[k])) d.d[k] = days[k];
    d.pots = (Array.isArray(d.pots) ? d.pots : []).slice(0, 8).map(q => q && typeof q === 'object' && plant(q.k) && Number.isFinite(q.t) ? { k: q.k, t: q.t, w: whole(q.w, 15), r: q.r ? 1 : 0, m: whole(q.m, 31), c: whole(q.c, 15), f: food(q.f) ? q.f : 'composta' } : null); while (d.pots.length < 8) d.pots.push(null);
    d.vases = (Array.isArray(d.vases) ? d.vases : []).filter(v => v && ID.test(v.id) && Array.isArray(v.f)).map(v => ({ id: v.id, v: GardenPlants.VASES.includes(v.v) ? v.v : 'barro', f: v.f.filter(real).slice(0, 5) })).filter(v => v.f.length); d.next = Math.max(1, whole(d.next, 1e6), ...d.vases.map(v => +v.id.slice(5) + 1)); if (!d.day || typeof d.day !== 'object') d.day = {};
    // What she had harvested before there were hojitas counts too
    d.leaf = Number.isFinite(d.leaf) && d.leaf >= 0 ? whole(d.leaf, 1e6) : Math.min(40, d.all + 3 * GARDEN.plants.filter(p => d.n[p.id]).length); const got = d.got && typeof d.got === 'object' ? d.got : {}; d.got = {}; for (const k of [...Object.keys(GARDEN.foods), ...[...GARDEN.looks, ...GARDEN.cans, ...GARDEN.things].map(l => l.id)]) if (own(got, k) && got[k]) d.got[k] = 1; const can = GARDEN.cans.find(q => q.id === d.can); if (!can || can.leaves && !d.got[d.can]) d.can = 'can-azul'; const out = d.out && typeof d.out === 'object' ? d.out : {}; d.out = {}; for (const q of GARDEN.things) if (d.got[q.id] && own(out, q.id) && out[q.id]) d.out[q.id] = 1; const looks = Array.isArray(d.looks) ? d.looks : []; d.looks = FIRST.map((k, i) => looks[i] && look1(looks[i]) && (!look1(looks[i]).leaves || d.got[looks[i]]) ? looks[i] : k);
    const best = d.best && typeof d.best === 'object' ? d.best : {}; d.best = {}; for (const p of GARDEN.plants) if (own(best, p.id) && Number.isFinite(best[p.id]) && best[p.id] > 0) d.best[p.id] = Math.min(p.size[1] * 1.2, best[p.id]); d.top = counts(d.top); d.ask = whole(d.ask, 1e6); return d;
  }
  const keep = o => GameState.keepBag('garden', o); N.bag = bag; N.keep = () => keep({});
  for (const k of ['pots', 'all', 'has', 'vases']) Object.defineProperty(N, k, { get: () => bag()[k] }); N.count = (id, r) => bag().n[id + (r ? '!' : '')] || 0; N.first = (id, r) => bag().d[id + (r ? '!' : '')] || '';
  Object.defineProperty(N, 'room', { get: () => { const a = bag().all; let n = 4; for (const [at, k] of GARDEN.pots) if (a >= at) n = k; for (let i = 7; i >= n; i--) if (bag().pots[i]) return i + 1; return n; } });
  N.open = p => bag().all >= p.at || !!bag().n[p.id]; N.need = p => Math.max(0, p.at - bag().all);

  /* ---------- Time ----------
     A pot remembers when it was sown. Water moves that back a little. A clock that was put back only makes it wait */

  const gone = q => { const now = Date.now(); if (q.t > now) q.t = now; return (now - q.t) / MIN; };
  N.step = q => { const p = plant(q.k), k = gone(q) / p.min; return k >= 1 ? 4 : Math.min(3, Math.floor(k * 4)); };
  N.left = q => Math.max(0, plant(q.k).min - gone(q)); N.dry = q => N.step(q) < 4 && !(q.w >> N.step(q) & 1);
  N.clock = m => { if (m <= 0) return 'Lista'; if (m < 1) return Math.max(1, Math.ceil(m * 60)) + ' s'; m = Math.ceil(m); if (m < 60) return m + ' min'; const h = Math.floor(m / 60), r = m % 60; if (h < 24) return h + ' h' + (r && h < 10 ? ' ' + r + ' min' : ''); const d = Math.floor(h / 24); return d + (d > 1 ? ' días' : ' día') + (h % 24 ? ' ' + h % 24 + ' h' : ''); };
  Object.defineProperty(N, 'ready', { get: () => bag().pots.filter(q => q && N.step(q) === 4).length });

  /* ---------- What her hands do ---------- */

  N.sow = function (i, id, f) { const d = bag(), p = plant(id); if (!p || !N.open(p) || d.pots[i] || i >= N.room) return false; f = N.owns(f) && food(f) ? f : 'composta'; const F = food(f), dry = d.dry[id] || 0, r = dry + 1 >= GARDEN.sure || d.n[id] && Math.random() < GARDEN.luck * (F.luck || 1) ? 1 : 0; d.dry[id] = r ? 0 : dry + 1; d.pots[i] = { k: id, t: Date.now() - p.min * (F.fast || 0) * MIN, w: 0, r, m: 0, c: 0, f }; keep({ pot: i }); return true; };
  N.water = function (i) { const q = bag().pots[i]; if (!q || !N.dry(q)) return false; q.w |= 1 << N.step(q); q.t -= plant(q.k).min * GARDEN.water * MIN; keep({ pot: i }); return true; };
  // Whatever nobody has done yet goes on waiting, also when it is ready
  N.wants = q => { const l = []; for (let s = 0; s <= Math.min(3, N.step(q)); s++) if (!(q.c >> s & 1)) l.push(s); return l; };
  N.care = function (i, s) { const d = bag(), q = d.pots[i]; if (!q || !N.wants(q).includes(s)) return false; q.c |= 1 << s; if (N.step(q) < 4) q.t -= plant(q.k).min * GARDEN.love * MIN; d.leaf += ECONOMY.garden.leaves.care; keep({ pot: i }); return true; };
  // The very first one does not take long: he hurries it. m: minutes, less than nothing lets it wait
  N.hurry = (i, m, end) => { const q = bag().pots[i]; if (!q) return; q.t = Math.min(Date.now(), q.t - m * MIN); if (end) keep({ pot: i }); };
  N.clear = i => { bag().pots[i] = null; keep({ pot: i }); };
  // One piece of a ready plant. With the last one the pot is free again
  N.take = function (i, piece) {
    const d = bag(), q = d.pots[i], n = q && GardenPlants.pieces(q.k); if (!q || N.step(q) < 4 || piece >= n || q.m >> piece & 1) return null; const key = q.k + (q.r ? '!' : ''), p = plant(q.k), E = ECONOMY.garden, out = { all: false, first: !d.n[q.k], rare: q.r && !d.n[key], hearts: 0, leaves: 0, open: [], pots: 0, size: 0, was: d.best[q.k] || 0, ribbon: false }, L = E.leaves; q.m |= 1 << piece; d.has[key] = (d.has[key] || 0) + 1; d.n[key] = (d.n[key] || 0) + 1; if (q.r) d.n[q.k] = (d.n[q.k] || 0) + 1; for (const k of [q.k, key]) if (!d.d[k]) d.d[k] = today();
    if (out.first) out.hearts += E.first; if (out.rare) out.hearts += E.rare;
    if (q.m === (1 << n) - 1) { out.all = true; const was = GARDEN.plants.filter(N.open), room = N.room; d.all++; d.pots[i] = null; out.open = GARDEN.plants.filter(x => N.open(x) && !was.includes(x)); out.pots = N.room - room; out.ribbon = q.c === 15; if (out.ribbon) d.top[q.k] = (d.top[q.k] || 0) + 1; out.size = measure(p, q); d.best[q.k] = Math.max(out.was, out.size); out.leaves = L.harvest + (d.n[q.k] <= n ? L.first : 0) + (out.ribbon ? L.ribbon : 0) + (food(q.f).more || 0); d.leaf += out.leaves; if (!out.hearts && !q.paid) { if (d.day.d !== today()) d.day = { d: today(), h: 0 }; const h = Math.min(p.min < 60 ? E.again[0] : p.min < 480 ? E.again[1] : E.again[2], Math.max(1, E.most - whole(d.day.h, 1e4))); d.day.h = whole(d.day.h, 1e4) + h; out.hearts = h; } } else if (out.hearts) q.paid = 1;
    keep({ pot: i }); if (out.hearts) GameState.earn(out.hearts, { why: 'garden', say: q.r ? p.rare.name : p.name }); return out;
  };
  // Luck, and how well it was looked after
  function measure(p, q) { let c = 0; for (let s = 0; s < 4; s++) c += q.c >> s & 1; const k = Math.min(1, Math.pow(Math.random(), 1.3) * 0.5 + c * 0.1 + (food(q.f).big || 0) * (0.5 + 0.5 * Math.random())), [a, b] = p.size, v = a * Math.pow(b / a, k); return b > 100 ? Math.round(v) : Math.round(v * 10) / 10; }
  N.size = (p, v) => (p.sec === 'flores' ? String(v).replace('.', ',') + ' cm' : v < 1000 ? String(v).replace('.', ',') + ' g' : (v / 1000).toFixed(v < 10000 ? 2 : 1).replace('.', ',') + ' kg'); N.best = id => bag().best[id] || 0; N.top = id => bag().top[id] || 0;

  /* ---------- Hojitas, pots and what goes into the earth ---------- */

  const extra = id => GARDEN.cans.find(q => q.id === id) || GARDEN.things.find(q => q.id === id), sold = id => food(id) || look1(id) || extra(id); Object.defineProperty(N, 'leaves', { get: () => bag().leaf }); N.owns = id => { const x = typeof id === 'string' && sold(id); return !!x && (!x.leaves || !!bag().got[id]); };
  N.buy = id => { const d = bag(), x = sold(id); if (!x || N.owns(id)) return 'ok'; if (d.leaf < x.leaves) return 'poor'; d.leaf -= x.leaves; d.got[id] = 1; keep({ got: id }); return 'ok'; };
  N.look = (i, id) => { const d = bag(); if (id && look1(id) && N.owns(id) && i >= 0 && i < 8) { d.looks[i] = id; keep({ pot: i }); } return d.looks[i]; };
  // The can she waters with, and what is out on the table
  Object.defineProperty(N, 'can', { get: () => bag().can }); N.hold = id => { if (GARDEN.cans.some(q => q.id === id) && N.owns(id)) { bag().can = id; keep({}); } }; N.out = (id, on) => { const d = bag(); if (on !== undefined && GARDEN.things.some(q => q.id === id) && N.owns(id)) { if (on) d.out[id] = 1; else delete d.out[id]; keep({}); } return !!d.out[id]; };
  // The next one she can grow everything for. When all are done they begin again
  Object.defineProperty(N, 'ask', { get: () => { const l = GARDEN.asks, n = bag().ask; for (let k = 0; k < l.length; k++) { const a = l[(n + k) % l.length]; if (Object.keys(a.want).every(id => N.open(plant(id)))) return a; } return null; } });
  const held = id => (bag().has[id] || 0) + (bag().has[id + '!'] || 0); N.ready4 = a => Object.keys(a.want).every(id => held(id) >= a.want[id]); N.held = held;
  N.answer = function () { const d = bag(), a = N.ask; if (!a || !N.ready4(a)) return 0; for (const id in a.want) for (let k = a.want[id]; k--;) { const key = d.has[id] ? id : id + '!'; if (!--d.has[key]) delete d.has[key]; } const l = GARDEN.asks, at = l.indexOf(a), n = d.ask % l.length; d.ask += ((at - n + l.length) % l.length) + 1; const n2 = ECONOMY.garden.leaves.ask; d.leaf += n2; keep({}); GameState.earn(ECONOMY.garden.ask, { why: 'garden', say: 'Encargo cumplido' }); return n2; };

  // Out of the basket, as a present for him
  N.give = key => { const d = bag(); if (!d.has[key]) return false; if (!--d.has[key]) delete d.has[key]; keep(); return true; };

  /* ---------- Flowers in a vase, in the house ---------- */

  N.bunch = function (v, f) { const d = bag(), need = {}; for (const k of f) need[k] = (need[k] || 0) + 1; if (!f.length || d.vases.length >= N.MOST || Object.keys(need).some(k => !(d.has[k] >= need[k]))) return null; for (const k in need) if (!(d.has[k] -= need[k])) delete d.has[k]; const q = { id: 'ramo-' + d.next++, v, f: f.slice() }; d.vases.push(q); things(); keep({ id: q.id }); return q; };
  N.unbunch = function (id) { const d = bag(), q = d.vases.find(v => v.id === id); if (!q) return; for (const k of q.f) d.has[k] = (d.has[k] || 0) + 1; d.vases = d.vases.filter(v => v !== q); if (typeof HOUSES !== 'undefined') for (const h in HOUSES) for (const r in HOUSES[h].rooms) { const l = GameState.placed(h + '/' + r); if (l && l.some(q => q.id === id)) GameState.place(l.filter(q => q.id !== id), h + '/' + r); } things(); keep({ id }); };
  N.title = q => { const k = q.f.map(f => f.replace('!', '')), same = k.every(x => x === k[0]), p = plant(k[0]); return q.v === 'canasta' ? 'Canasta de la huerta' : same ? k.length === 1 ? p.name + ' en florero' : 'Ramo de ' + p.many.replace(/^ramitas de /, '') : 'Ramo del jardín'; };
  function things() {
    if (typeof ITEMS === 'undefined') return; const list = bag().vases, now = new Set(list.map(b => b.id)); let same = true; for (let i = ITEMS.length; i--;) if (ID.test(ITEMS[i].id) && !now.has(ITEMS[i].id)) { ITEMS.splice(i, 1); same = false; }
    for (const q of list) { let it = ITEMS.find(x => x.id === q.id); if (!it) { it = { id: q.id, en: 'flowers she grew', category: 'plants', tags: ['plant', 'small', 'own'], rooms: ['sala', 'habitacion', 'cocina', 'estudio'], free: 1, most: 1, mine: true, about: 'Lo sembraste, lo regaste y lo cortaste tú.', w: 40, h: 52, on: ['table', 'shelf'] }; ITEMS.push(it); same = false; } it.name = N.title(q); it.rev = q.v + q.f.join(); WOL.ItemArt.define(q.id, (c, w, h) => { const o = bag().vases.find(v => v.id === q.id); if (!o) return; c.save(); c.scale(w / 160, h / 210); KitchenArt.draw(c, 'g-vase', { v: o.v, f: o.f }); c.restore(); }); }
    if (!same) Catalog.refresh();
  }

  /* ---------- The little table in the room shows what grows on it ---------- */

  const looks = () => bag().pots.map(q => q ? q.k.slice(0, 5) + N.step(q) + q.m + (N.step(q) > 2 ? q.r : '') : '-').join() + bag().looks.join(); let look = '', next = 0, calm = 0;
  function table() { const it = ITEMS.find(q => q.id === 'grow-table'); if (it) it.rev = look = looks(); }
  if (WOL.ItemArt) WOL.ItemArt.define('grow-table', (c, w, h) => {
    c.save(); c.scale(w / 170, h / 130); const wood = ['#6a3f24', '#a86c3e', '#dca468'], box = (x, y, a, b, t) => { const g = c.createLinearGradient(x, y, x, y + b); g.addColorStop(0, t[2]); g.addColorStop(0.4, t[1]); g.addColorStop(1, t[0]); c.fillStyle = g; c.beginPath(); c.roundRect(x, y, a, b, 2); c.fill(); }; for (const x of [10, 152]) box(x, 88, 8, 41, wood); box(16, 112, 138, 5, wood); const pots = bag().pots;
    [[26, 76, 0], [66, 76, 1], [106, 76, 2], [146, 76, 3], [46, 88, 4], [86, 88, 5], [126, 88, 6]].forEach(([x, y, i]) => { if (i > 3 && !pots[i]) return; c.save(); c.translate(x, y); const q = pots[i], t = GardenTools.POT[bag().looks[i]][1]; if (q) { c.save(); c.scale(0.27, 0.27); c.translate(-100, -252); KitchenArt.draw(c, 'g-plant', { id: q.k, s: N.step(q), r: q.r, m: q.m }); c.restore(); } c.fillStyle = t; c.beginPath(); c.moveTo(-13, -1); c.lineTo(13, -1); c.lineTo(9, 14); c.lineTo(-9, 14); c.fill(); c.fillStyle = KitchenArt.mix(t, '#fff4e0', 0.35); c.fillRect(-14, -3, 28, 5); c.restore(); });
    box(2, 86, 166, 9, wood); c.restore();
  });
  // He tells her once that there is one, and where
  function tell(S) { const d = bag(); if (d.told || d.all || WOL.Story && !WOL.Story.has('jardin') || S.tiny || typeof Cabin === 'undefined' || !Cabin.mine || Cabin.decorating || Panels.current || Stage.on || S.things.some(T => T.it.use === 'garden') || !S.says || S.says.length || (calm += 4) < 24) return; const u = ['he', 'two'].find(w => S.cabin.people().includes(w)); if (!u || !S.cabin.head(u)) return; d.told = 1; keep(); S.says.push({ unit: u, text: GARDEN.words[(GameState.placed('sol/terraza') || HOUSES.sol.rooms.terraza.home).some(q => q.id === 'grow-table') ? 'gift2' : 'gift'], left: 9 }); }
  Weather.overlays.push({ update(S) { if (!S.cabin || (next -= S.dt || 0) > 0) return; next = 4; tell(S); if (looks() !== look) { table(); if (S.cabin.repaint) S.cabin.repaint('grow-table'); } } });
  GameState.on('owned', q => { if (q.all) { things(); table(); } }); GameState.on('games', q => { if (q.all || q.name === 'garden') { things(); next = 0; } }); things(); table();
})(window);
