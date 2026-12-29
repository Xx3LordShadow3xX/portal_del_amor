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
     WOL.Fishing.rod  has(rod)  buy(rod) -> 'ok' | 'poor'  use(rod)     float  open(float)  wear(float)
     WOL.Fishing.moon()                     0..1, how much of tonight's moon is lit
     WOL.Fishing.kilos(g)  meters(mm)       for reading

   Kept in GameState.bag('fish'): { n, best, d, names, notes, rods, rod, float, all, told, day: { d, h } }.
   ======================================== */

(function (root) {
  const WOL = root.WOL, N = WOL.Fishing = {}, own = (o, k) => Object.prototype.hasOwnProperty.call(o, k), whole = (v, most) => Number.isFinite(v) && v > 0 ? Math.min(most, Math.floor(v)) : 0, all = [];
  for (const sec of ['peces', 'koi', 'tesoros']) for (const p of FISH[sec]) { p.sec = sec; all.push(p); }
  const kind = N.kind = id => all.find(p => p.id === id) || null, rodOf = id => FISH.rods.find(r => r.id === id), floatOf = id => FISH.floats.find(f => f.id === id);
  const today = () => { const d = new Date(), z = n => String(n).padStart(2, '0'); return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); }, clean = s => String(s).replace(/[\u0000-\u001f<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, 16);

  /* ---------- What there is ---------- */

  const seen = new WeakSet(), plain = o => o && typeof o === 'object' && !Array.isArray(o) ? o : {};
  function bag() {
    const d = GameState.bag('fish'); if (seen.has(d)) return d; seen.add(d); const n = plain(d.n), best = plain(d.best), days = plain(d.d), names = plain(d.names); d.n = {}; d.best = {}; d.d = {}; d.names = {};
    for (const p of all) { if (own(n, p.id) && whole(n[p.id], 1e6)) d.n[p.id] = whole(n[p.id], 1e6); const b = own(best, p.id) && best[p.id]; if (d.n[p.id] && p.g) d.best[p.id] = Array.isArray(b) && whole(b[0], 1e6) && whole(b[1], 1e5) ? [whole(b[0], 1e6), whole(b[1], 1e5)] : [p.g[0], p.cm[0] * 10]; if (own(days, p.id) && /^\d{4}-\d\d-\d\d$/.test(days[p.id])) d.d[p.id] = days[p.id]; if (p.sec === 'koi' && own(names, p.id) && typeof names[p.id] === 'string' && clean(names[p.id])) d.names[p.id] = clean(names[p.id]); }
    d.notes = Array.isArray(d.notes) ? [...new Set(d.notes.filter(i => Number.isInteger(i) && i >= 0 && i < FISH.notes.length))] : []; d.all = whole(d.all, 1e6); d.rods = ['bambu'].concat((Array.isArray(d.rods) ? d.rods : []).filter(r => r !== 'bambu' && rodOf(r))).filter((r, i, l) => l.indexOf(r) === i); if (!d.rods.includes(d.rod)) d.rod = 'bambu'; d.day = plain(d.day); if (!floatOf(d.float) || known(d) < floatOf(d.float).at) d.float = 'corcho'; return d;
  }
  const known = d => all.filter(p => d.n[p.id]).length, keep = o => GameState.keepBag('fish', o);
  Object.defineProperty(N, 'known', { get: () => known(bag()) }); Object.defineProperty(N, 'all', { get: () => bag().all }); N.count = id => bag().n[id] || 0; N.best = id => bag().best[id] || null; N.first = id => bag().d[id] || '';
  N.name = function (id, text) { const d = bag(); if (text !== undefined && kind(id) && kind(id).sec === 'koi') { const s = clean(text); if (s) d.names[id] = s; else delete d.names[id]; keep(); } return d.names[id] || ''; };
  Object.defineProperty(N, 'notes', { get: () => bag().notes.map(i => FISH.notes[i]) }); Object.defineProperty(N, 'told', { get: () => !!bag().told, set: v => { bag().told = v ? 1 : 0; keep(); } });

  /* ---------- Rods and floats ---------- */

  Object.defineProperty(N, 'rod', { get: () => rodOf(bag().rod) }); N.has = id => bag().rods.includes(id); N.use = id => { if (N.has(id)) { bag().rod = id; keep(); } };
  N.buy = function (id) { const r = rodOf(id), d = bag(); if (!r || N.has(id)) return 'ok'; if (!GameState.spend(r.price)) return 'poor'; d.rods.push(id); d.rod = id; keep(); return 'ok'; };
  Object.defineProperty(N, 'float', { get: () => floatOf(bag().float) }); N.open = f => known(bag()) >= f.at; N.wear = id => { const f = floatOf(id); if (f && N.open(f)) { bag().float = id; keep(); } };

  /* ---------- Who bites ---------- */

  N.moon = function () { const o = parseFloat(Weather.options && Weather.options.moon), p = o >= 0 ? o % 1 : ((Date.now() / 86400000 - 10962.76) / 29.530588853 % 1 + 1) % 1; return (1 - Math.cos(p * Math.PI * 2)) / 2; };
  const fits = p => (!p.rod || bag().rod === p.rod) && (!p.moon || N.moon() > 0.75 || N.rod.moon) && (!p.after || all.filter(q => q.sec === p.sec && q !== p && bag().n[q.id]).length >= p.after);
  N.awake = hour => FISH.peces.filter(p => p.hours.split(' ').includes(hour) && fits(p)); N.visitors = () => FISH.koi.filter(p => !p.home && fits(p));
  N.luck = function (p, hour) { const r = N.rod; let k = [0, 10, 4.5, 1.5, 0.7][p.rare]; if (p.rare > 1) k *= r.luck; if (hour === 'noche' && r.night) k *= r.night; if (!N.count(p.id)) k *= 1.7; return k; };
  // Small ones are common, a giant is not
  N.measure = function (p) { const q = Math.pow(Math.random(), 1.7), j = Math.max(0, Math.min(1, q + (Math.random() - 0.5) * 0.08)); return [Math.round(p.g[0] * Math.pow(p.g[1] / p.g[0], j)), Math.round((p.cm[0] + (p.cm[1] - p.cm[0]) * q) * 10)]; };
  N.share = (p, g) => Math.max(0, Math.min(1, Math.log(g / p.g[0]) / Math.log(p.g[1] / p.g[0])));

  N.take = function (id, g, mm) {
    const d = bag(), p = kind(id), E = ECONOMY.fishing, was = d.best[id] ? d.best[id].slice() : null, before = known(d), out = { first: !d.n[id], record: false, big: false, was, hearts: 0, note: '', float: null }; if (!p) return null; d.n[id] = (d.n[id] || 0) + 1; d.all++; if (!d.d[id]) d.d[id] = today();
    let pay = 0; if (p.sec === 'tesoros') { pay = E.find[out.first ? 0 : 1]; if (id === 'botella') { let left = FISH.notes.map((_, i) => i).filter(i => !d.notes.includes(i)); const fresh = left.length; if (!fresh) left = FISH.notes.map((_, i) => i); const i = left[Math.random() * left.length | 0]; if (fresh) d.notes.push(i); out.note = FISH.notes[i]; } }
    else { out.big = N.share(p, g) > 0.85; out.record = !!was && g > was[0]; d.best[id] = was ? [Math.max(was[0], g), Math.max(was[1], mm)] : [g, mm]; pay = out.first ? E.first[p.rare - 1] : E.again[p.rare - 1] + (out.record ? E.record : 0); if (out.big) pay += E.big; }
    if (!out.first) { if (d.day.d !== today()) d.day = { d: today(), h: 0 }; pay = Math.min(pay, Math.max(0, E.most - whole(d.day.h, 1e4))); d.day.h = whole(d.day.h, 1e4) + pay; } out.hearts = pay; out.float = FISH.floats.find(f => f.at > before && f.at <= known(d)) || null; keep({ id }); if (pay) GameState.earn(pay, { why: 'fishing', say: p.name }); return out;
  };

  N.kilos = g => g < 999.5 ? Math.round(g) + ' g' : (g / 1000).toFixed(g < 10000 ? 2 : 1).replace('.', ',') + ' kg'; N.meters = mm => mm < 1000 ? (mm < 200 ? (mm / 10).toFixed(1).replace('.', ',').replace(',0', '') : Math.round(mm / 10)) + ' cm' : (mm / 1000).toFixed(2).replace('.', ',') + ' m';

  /* ---------- Their pages in the notebook ---------- */

  if (typeof FieldBook === 'undefined') return; const W = FISH.words, when = p => p.sec === 'koi' ? p.home ? 'Vive en el estanque, a toda hora' : 'Viene de visita, a cualquier hora' : p.sec === 'tesoros' ? '' : p.hours.split(' ').map((h, i) => i ? FISH.hours[h].toLowerCase() : FISH.hours[h]).join(' y ');
  const more = p => [when(p) + '.', p.rod ? 'Solo se acerca a la ' + rodOf(p.rod).name.toLowerCase() + '.' : '', p.moon ? 'Necesita una luna grande, o la caña de luna.' : '', p.after && !N.count(p.id) ? 'Espera a que conozcas a ' + p.after + (p.sec === 'koi' ? ' koi.' : ' peces.') : ''].filter(Boolean).join(' ');
  const state = p => { const n = N.count(p.id); return !n ? -1 : p.g && N.share(p, N.best(p.id)[0]) > 0.85 ? 2 : 1; }, title = p => N.name(p.id) || p.name;
  function fill(p, L, R, K) {
    const has = K.state > 0, thing = p.sec === 'tesoros', big = Math.round(Math.min(K.leaf * 0.86, K.tall * 0.6)), n = N.count(p.id); K.art(L, 'f-fish', big, { id: p.id }, !has); K.make('h3', '', L, has ? title(p) : '???'); K.make('p', '', L, has ? p.about : thing ? 'Algo que está en el fondo. Aparece cuando menos lo esperas.' : W.blank + ' ' + more(p)); if (has) K.make('p', 'book-tip', L, 'La primera vez fue el ' + K.day(N.first(p.id)) + '.');
    const w = Math.min(K.leaf, K.tall * 0.72), h = w * 0.6; if (!has) { K.make('p', 'chess-blank', R, '?'); if (!thing) K.make('p', 'cook-steps', R, FISH.rarity[p.rare] + '.'); return; }
    K.loop(R, w, h, (g, t, W0, H0) => { const s = K.A.get('f-fish', Math.round(W0 * 0.8), { id: p.id }), x = W0 / 2 + Math.sin(t * 0.7) * W0 * 0.06, y = H0 / 2 + Math.sin(t * 1.1) * H0 * 0.05; FishArt.swim(g, s, t, x, y, 1, thing); g.fillStyle = 'rgba(66,120,128,.55)'; g.font = '700 ' + Math.round(K.A.cell * 2.6) + 'px monospace'; if (!thing) for (let i = 0; i < 5; i++) { const q = (t * 0.22 + i * 0.37) % 1; g.globalAlpha = Math.sin(q * Math.PI); g.fillText(i & 1 ? '°' : 'o', W0 * (0.84 + 0.05 * Math.sin(i * 9 + t)), H0 * (0.7 - q * 0.7)); } g.globalAlpha = 1; });
    if (thing) { K.make('p', 'cook-steps', R, n === 1 ? 'La has encontrado una vez.'.replace('La', p.id === 'patito' ? 'Lo' : 'La') : (p.id === 'patito' ? 'Lo' : 'La') + ' has encontrado ' + n + ' veces.'); if (p.id === 'botella') { const l = N.notes; if (l.length) K.make('p', 'fish-note', R, l[l.length - 1]); if (l.length > 1) { let i = l.length - 1; K.button('book-ink', R, 'Otro mensaje', () => { i = (i + l.length - 1) % l.length; R.querySelector('.fish-note').textContent = l[i]; }); } } return; }
    const b = N.best(p.id), box = K.make('dl', 'fish-facts', R); for (const [k, v] of [['El más pesado', N.kilos(b[0])], ['El más largo', N.meters(b[1])], ['Los has sacado', n === 1 ? 'una vez' : n + ' veces']]) { const r = K.make('div', '', box); K.make('dt', '', r, p.sec === 'koi' ? k.replace('El más pesado', 'La más pesada').replace('El más largo', 'La más larga').replace('Los has', 'La has') : k); K.make('dd', '', r, v); }
    K.make('p', 'cook-steps', R, more(p)); if (p.sec === 'koi') { const row = K.make('label', 'fish-name', R); K.make('span', '', row, 'Se llama'); const f = K.make('input', '', row); f.type = 'text'; f.maxLength = 16; f.value = N.name(p.id); f.placeholder = p.name; f.autocomplete = 'off'; f.addEventListener('change', () => { N.name(p.id, f.value); L.querySelector('h3').textContent = title(p); }); f.addEventListener('keydown', e => { if (e.key === 'Enter') f.blur(); e.stopPropagation(); }); }
  }
  for (const [k, name, about] of [['peces', 'Peces', 'Los del estanque de Cerezos.'], ['koi', 'Koi', 'Todas tienen dueña: ellas mismas.'], ['tesoros', 'Tesoros', 'Lo que estaba en el fondo.']]) FieldBook.sections[k] = { name, about, pages: FISH[k], state, fill, title };
})(window);
