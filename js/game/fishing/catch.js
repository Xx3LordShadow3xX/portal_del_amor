/* ========================================
   FISHING / CATCH
   What she has met in the pond: kinds, the best one of each, names of the koi, rods and floats.
   Without any page: that is js/game/fishing/fishing.js.

     WOL.Fishing.kind(id)                   from js/data/fish.js, with .sec: peces, koi, tesoros
     WOL.Fishing.awake(hour)                who may bite now, with her rod         luck(p, hour)  how likely
     WOL.Fishing.measure(p) -> [g, mm]      a new one of that kind
     WOL.Fishing.take(id, g, mm) -> { first, record, big, was, hearts, note, float }
     WOL.Fishing.count(id)  best(id) -> [g, mm] or null   first(id)  known  all
     WOL.Fishing.name(id, text)             a koi's name, read or given
     WOL.Fishing.rod  has(rod)  buy(rod) -> 'ok' | 'poor'  use(rod)   for perlitas     float  open(float)  wear(float)
     WOL.Fishing.bait -> { id, name, lure }   prepare(id)   left  how many bites are left on it, -1: it lasts   ate()
     WOL.Fishing.ready(bait)  crafted(lure) -> its colour, 1..3, or 0   craft(id, colour) -> 'ok' | 'poor'   lacks(lure)
     WOL.Fishing.deep  0..2, read or set    pearls    cards(id)  how many cards of it are filled in
     WOL.Fishing.card(id, record) -> perlitas     ask -> { ...of FISH.asks, got }     event({ cast | kind, ... }) -> a request fulfilled, or null
     WOL.Fishing.likes(p, { place, bait, deep, play })  0..4, how many of the four are right
     WOL.Fishing.taught(what, most)         true the first times something is to be explained
     WOL.Fishing.owns(part, id)  get(part, id) -> 'ok' | 'poor'   with(part)  wield(part, id)   toy(id, on)     nets lines cloths toys floats
     WOL.Fishing.lake                       true on the ice of the lake (js/data/ice.js): its fish, its rods, its requests     la(p)  a she?
     WOL.Fishing.tutor                      the kind that comes while he teaches her, or null: then nothing can get away either
     WOL.Fishing.moon()                     0..1, how much of tonight's moon is lit
     WOL.Fishing.kilos(g)  meters(mm)       for reading

   Kept in GameState.bag('fish'): { n, best, d, names, notes, rods, rod, float, all, told, day: { d, h },
   irod: the one for the ice, iask, istep: the requests there, pearl, lures: { id: colour }, on, left, deep, cards: { id: n }, ask, step, seen: { word: n }, aim: well aimed casts,
   tour: { at, done } of the pond, itour: the one of the ice, got: { 'nets:rosa': 1 }, with: { nets, lines, cloths }, toys: { id: on the pond } }.
   ======================================== */

(function (root) {
  const WOL = root.WOL, N = WOL.Fishing = {}, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), whole = (v, most) => Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0, all = [];
  for (const sec of ['peces', 'koi', 'tesoros', 'hielo', 'hielos']) for (const p of FISH[sec]) { p.sec = sec; p.thing = sec === 'tesoros' || sec === 'hielos'; p.cold = sec === 'hielo' || sec === 'hielos'; all.push(p); }
  // Where she is: at the pond, or on the ice of the lake. It decides who comes, which rod she holds and whose requests count
  N.lake = false; N.tutor = null; N.la = p => /^(botella|bota|concha|moneda|campanita)$/.test(p.id);
  const kind = N.kind = id => all.find(p => p.id === id) || null, rodOf = id => FISH.rods.find(r => r.id === id), floatOf = id => FISH.floats.find(f => f.id === id);
  const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }, clean = s => String(s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

  /* ---------- What there is ---------- */

  const BITES = 5, seen = new WeakSet(), plain = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  function bag() {
    const d = GameState.bag('fish'); if (seen.has(d)) return d; seen.add(d); const n = plain(d.n), best = plain(d.best), days = plain(d.d), names = plain(d.names); d.n = {}; d.best = {}; d.d = {}; d.names = {};
    for (const p of all) { if (own(n, p.id) && whole(n[p.id], 1e6)) d.n[p.id] = whole(n[p.id], 1e6); const b = own(best, p.id) && best[p.id]; if (d.n[p.id] && p.g) d.best[p.id] = Array.isArray(b) && whole(b[0], 1e6) && whole(b[1], 1e5) ? [whole(b[0], 1e6), whole(b[1], 1e5)] : [p.g[0], p.cm[0] * 10]; if (own(days, p.id) && /^\d{4}-\d\d-\d\d$/.test(days[p.id])) d.d[p.id] = days[p.id]; if (p.sec === 'koi' && own(names, p.id) && typeof names[p.id] === 'string' && clean(names[p.id])) d.names[p.id] = clean(names[p.id]); }
    d.notes = Array.isArray(d.notes) ? [...new Set(d.notes.filter(i => Number.isInteger(i) && i >= 0 && i < FISH.notes.length))] : []; d.all = whole(d.all, 1e6); d.rods = ['bambu', 'pino'].concat((Array.isArray(d.rods) ? d.rods : []).filter(rodOf)).filter((r, i, l) => l.indexOf(r) === i); if (!d.rods.includes(d.rod) || rodOf(d.rod).ice) d.rod = 'bambu'; if (!d.rods.includes(d.irod) || !rodOf(d.irod).ice) d.irod = 'pino'; d.day = plain(d.day); const got = plain(d.got), use = plain(d.with), toys = plain(d.toys); d.got = {}; d.with = {}; d.toys = {}; for (const part of ['nets', 'lines', 'cloths', 'toys', 'camp', 'floats']) for (const q of FISH[part]) { const k = part + ':' + q.id, has = own(got, k); if (has) d.got[k] = 1; if (part === 'toys' || part === 'camp') { if (has && whole(toys[q.id], 1)) d.toys[q.id] = 1; } else if (use[part] === q.id && (has || !q.pearls)) d.with[part] = q.id; } const f = floatOf(d.float); if (!f || (f.pearls ? !d.got['floats:' + f.id] : known(d) < f.at)) d.float = 'corcho';
    // The second round of it. Who fished before that finds perlitas for everyone she already knows
    d.pearl = d.pearl === undefined ? Math.min(40, known(d) * 2) : whole(d.pearl, 1e6); const lures = plain(d.lures), cards = plain(d.cards), told = plain(d.seen); d.lures = {}; for (const l of FISH.lures) if (own(lures, l.id) && whole(lures[l.id], 3)) d.lures[l.id] = whole(lures[l.id], 3); d.cards = {}; for (const p of all) if (own(cards, p.id) && whole(cards[p.id], 1e6)) d.cards[p.id] = whole(cards[p.id], 1e6); d.seen = {}; for (const k in told) if (/^[a-z]{2,10}$/.test(k) && whole(told[k], 99)) d.seen[k] = whole(told[k], 99);
    if (!(own(d.lures, d.on) || FISH.baits.some(b => b.id === d.on && known(d) >= b.at))) { d.on = 'masa'; d.left = BITES; } d.left = own(d.lures, d.on) ? 0 : whole(d.left, BITES); d.deep = [0, 1, 2].includes(d.deep) ? d.deep : 1; for (const k of ['ask', 'iask']) d[k] = whole(d[k], 1e6); for (const k of ['step', 'istep']) d[k] = whole(d[k], 99); d.aim = whole(d.aim, 1e6); return d;
  }
  const known = d => all.filter(p => d.n[p.id]).length, keep = o => GameState.keepBag('fish', o); N.bag = bag; N.keep = () => keep();
  // Once she knows eight of them, the next thing on her hook is a bottle with a map in it: the way to the lake (js/data/story.js)
  Object.defineProperty(N, 'invite', { get: () => !N.lake && !N.tutor && !!WOL.Story && !WOL.Story.has('hielo') && known(bag()) >= 8 });
  Object.defineProperty(N, 'known', { get: () => known(bag()) }); Object.defineProperty(N, 'all', { get: () => bag().all }); N.count = id => bag().n[id] || 0; N.best = id => bag().best[id] || null; N.first = id => bag().d[id] || '';
  N.name = function (id, text) { const d = bag(); if (text !== undefined && kind(id) && kind(id).sec === 'koi') { const s = clean(text); if (s) d.names[id] = s; else delete d.names[id]; keep(); } return d.names[id] || ''; };
  Object.defineProperty(N, 'notes', { get: () => bag().notes.map(i => FISH.notes[i]) }); Object.defineProperty(N, 'told', { get: () => !!bag().told, set: v => { bag().told = v ? 1 : 0; keep(); } });

  /* ---------- Rods and floats ---------- */

  // What she is looking at in the box and is not hers yet: it is seen like her own, and nothing of it is kept
  let trying = {}; N.tryOn = (part, id) => { trying = part ? { [part]: id } : {}; };
  Object.defineProperty(N, 'rod', { get: () => rodOf(trying.rods || (N.lake ? bag().irod : bag().rod)) }); Object.defineProperty(N, 'icerod', { get: () => trying.rods && rodOf(trying.rods).ice ? trying.rods : bag().irod || 'pino' }); const wieldRod = r => { bag()[r.ice ? 'irod' : 'rod'] = r.id; }; N.has = id => bag().rods.includes(id); N.use = id => { if (N.has(id)) { wieldRod(rodOf(id)); keep(); } };
  const pay = n => { const d = bag(); if (d.pearl < n) return false; d.pearl -= n; return true; }; N.buy = function (id) { const r = rodOf(id), d = bag(); if (!r || N.has(id)) return 'ok'; if (!pay(r.pearls)) return 'poor'; d.rods.push(id); wieldRod(r); keep(); return 'ok'; };
  // Nets, lines, cloths and toys; also the floats that are bought. part: nets lines cloths toys floats
  const thing = (part, id) => (FISH[part] || []).find(q => q.id === id); N.owns = (part, id) => { const q = thing(part, id); return !!q && (q.pearls === 0 || !!bag().got[part + ':' + id]); };
  N.get = function (part, id) { const q = thing(part, id), d = bag(); if (!q || !q.pearls || N.owns(part, id)) return 'ok'; if (!pay(q.pearls)) return 'poor'; d.got[part + ':' + id] = 1; if (part === 'toys' || part === 'camp') d.toys[id] = 1; else if (part === 'floats') d.float = id; else d.with[part] = id; keep(); return 'ok'; };
  N.with = part => thing(part, trying[part] || bag().with[part]) || FISH[part][0]; N.wield = (part, id) => { if (N.owns(part, id)) { bag().with[part] = id; keep(); } }; N.toy = (id, on) => { const d = bag(); if (on !== undefined && (N.owns('toys', id) || N.owns('camp', id))) { d.toys[id] = on ? 1 : 0; keep(); } return !!d.toys[id] || trying.toys === id || trying.camp === id; };
  Object.defineProperty(N, 'float', { get: () => floatOf(trying.floats || bag().float) }); N.open = f => f.pearls ? N.owns('floats', f.id) : known(bag()) >= f.at; N.wear = id => { const f = floatOf(id); if (f && N.open(f)) { bag().float = id; keep(); } };

  /* ---------- What is on the hook ---------- */

  const baitOf = id => FISH.baits.find(b => b.id === id), lureOf = id => FISH.lures.find(l => l.id === id);
  Object.defineProperty(N, 'bait', { get: () => { const id = bag().on, l = lureOf(id); return l ? { id, name: l.name, lure: bag().lures[id] } : { id, name: baitOf(id).name, lure: 0 }; } }); Object.defineProperty(N, 'left', { get: () => bag().lures[bag().on] ? -1 : bag().left });
  N.ready = b => known(bag()) >= b.at; N.crafted = id => bag().lures[id] || 0; N.prepare = id => { const d = bag(); if (d.lures[id] || baitOf(id) && N.ready(baitOf(id))) { d.on = id; d.left = d.lures[id] ? 0 : BITES; keep(); return true; } return false; }; N.ate = () => { const d = bag(); if (!d.lures[d.on] && d.left) { d.left--; keep(); } return N.left; };
  N.lacks = l => N.crafted(l.id) ? 0 : Math.max(0, l.cost - bag().pearl); N.craft = function (id, c) { const l = lureOf(id), d = bag(); if (!l || ![1, 2, 3].includes(c)) return 'no'; if (!d.lures[id]) { if (d.pearl < l.cost) return 'poor'; d.pearl -= l.cost; } d.lures[id] = c; d.on = id; d.left = 0; keep(); return 'ok'; };
  Object.defineProperty(N, 'deep', { get: () => bag().deep, set: v => { if ([0, 1, 2].includes(v)) { bag().deep = v; keep(); } } }); Object.defineProperty(N, 'pearls', { get: () => bag().pearl }); N.cards = id => bag().cards[id] || 0;
  N.pay = n => { bag().pearl += n; keep(); }; N.card = function (id, record) { const d = bag(), E = ECONOMY.fishing.pearls, p = kind(id); if (!p) return 0; const n = p.thing ? E.find : E.card + (d.cards[id] ? 0 : E.first) + (record ? E.record : 0); d.cards[id] = (d.cards[id] || 0) + 1; d.pearl += n; keep(); return n; };
  N.taught = (what, most) => { const d = bag(), n = d.seen[what] || 0; if (n >= most) return false; d.seen[what] = n + 1; keep(); return true; };
  N.likes = (p, q) => (p.place === q.place ? 1 : 0) + ((p.eats || '').split(' ').includes(q.bait) ? 1 : 0) + (p.deep === q.deep ? 1 : 0) + (p.play === q.play ? 1 : 0);

  // Requests come one after the other, and only those that can be done with what she has
  const asks = () => N.lake ? FISH.coldAsks : FISH.asks, turns = () => N.lake ? ['iask', 'istep'] : ['ask', 'step'], doable = a => { const p = a.kind && kind(a.kind); return !p || !p.rod && !p.moon && !p.after; };
  Object.defineProperty(N, 'ask', { get: () => { const l = asks(), d = bag(), [A, B] = turns(); for (let k = 0; k < l.length; k++) { const a = l[(d[A] + k) % l.length]; if (doable(a)) return Object.assign({ got: k ? 0 : Math.min(d[B], a.n - 1), at: (d[A] + k) % l.length }, a); } return null; } });
  N.event = function (o) {
    const d = bag(), a = N.ask, l = asks(), [A, B] = turns(); if (o.cast) d.aim++; if (!a) return null; const hit = a.cast ? o.cast : a.card ? o.card : o.kind && !o.card && (!a.kind || a.kind === o.kind) && (!a.place || a.place === o.place) && (!a.bait || a.bait === o.bait) && (!a.hour || a.hour === o.hour) && (!a.play || a.play === o.play) && (!a.big || o.g >= a.big); if (!hit) { if (o.cast) keep(); return null; }
    d[A] += (a.at - d[A] % l.length + l.length) % l.length; d[B] = a.got + 1; if (d[B] < a.n) { keep(); return null; } d[B] = 0; d[A]++; d.pearl += ECONOMY.fishing.pearls.ask; keep(); return a;
  };

  /* ---------- Who bites ---------- */

  N.moon = function () { const o = parseFloat(Weather.options && Weather.options.moon), p = o >= 0 ? o % 1 : ((Date.now() / 86400000 - 10962.76) / 29.530588853 % 1 + 1) % 1; return (1 - Math.cos(p * Math.PI * 2)) / 2; };
  const fits = p => (!p.rod || N.rod.id === p.rod) && (!p.moon || N.moon() > 0.75 || N.rod.moon) && (!p.after || all.filter(q => q.sec === p.sec && q !== p && bag().n[q.id]).length >= p.after);
  N.awake = hour => (N.lake ? FISH.hielo : FISH.peces).filter(p => p.hours.split(' ').includes(hour) && fits(p)); N.visitors = () => FISH.koi.filter(p => !p.home && fits(p));
  // q: where the line is, and what is on it. The right bait calls them, a wrong one shuts nobody out
  N.luck = function (p, hour, q) { const r = N.rod; let k = [0, 10, 4.5, 1.5, 0.7][p.rare]; if (p.rare > 1) k *= r.luck; if (hour === 'noche' && r.night) k *= r.night; if (!N.count(p.id)) k *= 1.7; if (q) { if (p.eats.split(' ').includes(q.bait)) k *= 3; if (p.place === q.place) k *= 2.4; if (p.deep === q.deep) k *= 1.5; } return k; };
  // Small ones are common, a giant is not
  N.measure = function (p) { const q = Math.pow(Math.random(), 1.7), j = Math.max(0, Math.min(1, q + (Math.random() - 0.5) * 0.08)); return [Math.round(p.g[0] * Math.pow(p.g[1] / p.g[0], j)), Math.round((p.cm[0] + (p.cm[1] - p.cm[0]) * q) * 10)]; };
  N.share = (p, g) => Math.max(0, Math.min(1, Math.log(g / p.g[0]) / Math.log(p.g[1] / p.g[0])));

  N.take = function (id, g, mm) {
    const d = bag(), p = kind(id), E = ECONOMY.fishing, was = d.best[id] ? d.best[id].slice() : null, before = known(d), out = { first: !d.n[id], record: false, big: false, was, hearts: 0, note: '', float: null }; if (!p) return null; d.n[id] = (d.n[id] || 0) + 1; d.all++; if (!d.d[id]) d.d[id] = today();
    let pay = 0; if (p.thing) { pay = E.find[out.first ? 0 : 1]; if (id === 'botella' && !N.invite) { let left = FISH.notes.map((_, i) => i).filter(i => !d.notes.includes(i)); const fresh = left.length; if (!fresh) left = FISH.notes.map((_, i) => i); const i = left[Math.random() * left.length | 0]; if (fresh) d.notes.push(i); out.note = FISH.notes[i]; } }
    else { out.big = N.share(p, g) > 0.85; out.record = !!was && g > was[0]; d.best[id] = was ? [Math.max(was[0], g), Math.max(was[1], mm)] : [g, mm]; pay = out.first ? E.first[p.rare - 1] : E.again[p.rare - 1] + (out.record ? E.record : 0); if (out.big) pay += E.big; }
    if (!out.first) { if (d.day.d !== today()) d.day = { d: today(), h: 0 }; pay = Math.max(1, Math.min(pay, E.most - whole(d.day.h, 1e4))); d.day.h = whole(d.day.h, 1e4) + pay; } out.hearts = pay; out.float = FISH.floats.find(f => !f.pearls && f.at > before && f.at <= known(d)) || null; keep({ id }); if (pay) GameState.earn(pay, { why: 'fishing', say: p.name }); return out;
  };

  N.kilos = g => g < 999.5 ? Math.round(g) + ' g' : (g / 1000).toFixed(g < 10000 ? 2 : 1).replace('.', ',') + ' kg'; N.meters = mm => mm < 1000 ? (mm < 200 ? (mm / 10).toFixed(1).replace('.', ',').replace(',0', '') : Math.round(mm / 10)) + ' cm' : (mm / 1000).toFixed(2).replace('.', ',') + ' m';

  /* ---------- Their pages in the notebook ---------- */

  if (typeof FieldBook === 'undefined') return; const W = FISH.words, when = p => p.sec === 'koi' ? p.home ? 'Vive en el estanque, a toda hora' : 'Viene de visita, a cualquier hora' : p.thing ? '' : p.hours.split(' ').length > 2 && p.cold ? 'Con cualquier cielo' : p.hours.split(' ').map((h, i) => i ? FISH.hours[h].toLowerCase() : FISH.hours[h]).join(' y ');
  const more = p => [when(p) + '.', p.rod ? 'Solo se acerca a la ' + rodOf(p.rod).name.toLowerCase() + '.' : '', p.moon ? 'Necesita una luna grande, o la caña de luna.' : '', p.after && !N.count(p.id) ? 'Espera a que conozcas a ' + p.after + (p.sec === 'koi' ? ' koi.' : ' peces.') : ''].filter(Boolean).join(' ');
  const state = p => { const n = N.count(p.id); return !n ? -1 : p.g && N.share(p, N.best(p.id)[0]) > 0.85 ? 2 : 1; }, title = p => p.name;
  // What it likes, a little more each time they meet
  const taste = p => { const n = N.count(p.id), P = [...FISH.places, ...FISH.lake].find(q => q.id === p.place), eats = p.eats.split(' ').map(id => (baitOf(id) || lureOf(id)).name.toLowerCase()); return [['Vive', P.name.toLowerCase(), 1], ['Le gusta', eats.join(', '), 1], ['Nada', FISH.deeps[p.deep].toLowerCase(), 2], ['Prefiere', FISH.plays[p.play].toLowerCase(), 3]].map(([k, v, at]) => [k, n >= at ? v : 'Falta averiguarlo']); };
  function fill(p, L, R, K) {
    const has = K.state > 0, thing = p.thing, big = Math.round(Math.min(K.leaf * 0.86, K.tall * 0.6)), n = N.count(p.id); K.art(L, 'f-fish', big, { id: p.id }, !has); K.make('h3', '', L, has ? p.name : '???'); const called = has && p.sec === 'koi' ? K.make('p', 'fish-called', L, N.name(p.id) ? 'Tú le dices ' + N.name(p.id) : '') : null; K.make('p', '', L, has ? p.about : thing ? 'Algo que está en el fondo. Aparece cuando menos lo esperas.' : W.blank + ' ' + more(p)); if (has) K.make('p', 'book-tip', L, 'La primera vez fue el ' + K.day(N.first(p.id)) + '.');
    const w = Math.min(K.leaf, K.tall * 0.72), h = w * (p.sec === 'koi' ? 0.56 : 0.6); if (!has) { K.make('p', 'chess-blank', R, '?'); if (!thing) K.make('p', 'cook-steps', R, FISH.rarity[p.rare] + '. Dicen que le gusta ' + (baitOf(p.eats.split(' ')[0]) || lureOf(p.eats.split(' ')[0])).name.toLowerCase() + '.'); return; }
    K.loop(R, w, h, (g, t, W0, H0) => { const s = K.A.get('f-fish', Math.round(W0 * 0.8), { id: p.id }), x = W0 / 2 + Math.sin(t * 0.7) * W0 * 0.06, y = H0 / 2 + Math.sin(t * 1.1) * H0 * 0.05; FishArt.swim(g, s, t, x, y, 1, thing); g.fillStyle = 'rgba(66,120,128,.55)'; g.font = '700 ' + Math.round(K.A.cell * 2.6) + 'px monospace'; if (!thing) for (let i = 0; i < 5; i++) { const q = (t * 0.22 + i * 0.37) % 1; g.globalAlpha = Math.sin(q * Math.PI); g.fillText(i & 1 ? '°' : 'o', W0 * (0.84 + 0.05 * Math.sin(i * 9 + t)), H0 * (0.7 - q * 0.7)); } g.globalAlpha = 1; });
    if (thing) { K.make('p', 'cook-steps', R, (N.la(p) ? 'La' : 'Lo') + ' has encontrado ' + (n === 1 ? 'una vez.' : n + ' veces.')); if (p.id === 'botella') { const l = N.notes; if (l.length) K.make('p', 'fish-note', R, l[l.length - 1]); if (l.length > 1) { let i = l.length - 1; K.button('book-ink', R, 'Otro mensaje', () => { i = (i + l.length - 1) % l.length; R.querySelector('.fish-note').textContent = l[i]; }); } } return; }
    const b = N.best(p.id), box = K.make('dl', 'fish-facts', R); for (const [k, v] of [...taste(p), ['El más pesado', N.kilos(b[0])], ['El más largo', N.meters(b[1])], ['Los has sacado', n === 1 ? 'una vez' : n + ' veces'], ...(N.cards(p.id) ? [['Fichas completas', N.cards(p.id)]] : [])]) { const r = K.make('div', '', box); K.make('dt', '', r, p.sec === 'koi' ? k.replace('El más pesado', 'La más pesada').replace('El más largo', 'La más larga').replace('Los has', 'La has') : k); K.make('dd', '', r, v); }
    K.make('p', 'cook-steps', R, more(p)); if (p.sec === 'koi') { const row = K.make('label', 'fish-name', R); K.make('span', '', row, 'Se llama'); const f = K.make('input', '', row); f.type = 'text'; f.maxLength = 16; f.value = N.name(p.id); f.placeholder = 'Ponle un nombre'; f.autocomplete = 'off'; f.addEventListener('change', () => { N.name(p.id, f.value); called.textContent = N.name(p.id) ? 'Tú le dices ' + N.name(p.id) : ''; }); f.addEventListener('keydown', e => { if (e.key === 'Enter') f.blur(); e.stopPropagation(); }); }
  }
  // The fishing has a book of its own
  const X = FieldBook.fishing = {}; for (const [k, name, about] of [['peces', 'Peces', 'Los del estanque de Cerezos.'], ['koi', 'Koi', 'Todas tienen dueña: ellas mismas.'], ['tesoros', 'Tesoros', 'Lo que estaba en el fondo.'], ['hielo', 'Bajo el hielo', 'Los del lago de Cabaña Nevada, en invierno.'], ['hielos', 'Del lago', 'Lo que el hielo tenía guardado.']]) X[k] = { name, about, pages: FISH[k], state, fill, title };
})(window);
