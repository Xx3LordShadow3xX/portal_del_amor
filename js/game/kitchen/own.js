/* ========================================
   KITCHEN / HER OWN FOOD
   "Haz la tuya": once she has made the pizza, the cupcakes, the burger, the sushi or the tacos of the book,
   its page lets her make one of her own. She chooses, it lies on the table as she chooses, and then she cooks it with her
   hands. What she has cooked is kept, with a name if she gives it one.

     Kitchen.pages.propia.link(leaf, recipe)   the buttons on a page of the book
                         .open(kind, chosen)   to choose            .list(kind, i)   all hers
                         .made(recipe)         one was cooked: keep it

   What there is to choose, and how it is cooked: js/data/kitchen-own.js. How it looks: food-own.js.
   Kept in the bag of the kitchen: own: { pizza: [{ c: { part: [ids] }, n: how often, d: the first day, name }] }
   ======================================== */

(function () {
  const E = Kitchen.kit, K = E.parts, { W, make, button } = K, O = W.own, KINDS = OWN_FOOD, word = (k, i) => (KINDS[k].words || [O.make, O.cook, O.again])[i];
  let kind = 'pizza', c = {}, at = -1, tiles = [], chips = {}, line = null, foot = null, drop = 0, was = '';
  const all = k => { const d = K.bag(); if (!d.own || typeof d.own !== 'object') d.own = {}; if (!Array.isArray(d.own[k])) d.own[k] = []; return d.own[k]; };
  const picks = (k, q, id) => (q[id] || []).map(x => KINDS[k].parts.find(p => p.id === id).of.find(y => y[0] === x)).filter(Boolean), copy = q => JSON.parse(JSON.stringify(q)), key = q => JSON.stringify(Object.keys(q).sort().map(p => [p, q[p].slice().sort()]));
  // Only what there is, and never without what it needs: an old one still works if the list has changed since
  function sound(k, q) { const r = {}; for (const p of KINDS[k].parts) { r[p.id] = picks(k, q || {}, p.id).map(y => y[0]).slice(0, p.most); if (!r[p.id].length && !p.free) r[p.id] = [KINDS[k].first[p.id][0]]; } return r; }
  const low = s => /^[A-ZÁÉÍÓÚÑ]{2}/.test(s) ? s : s[0].toLowerCase() + s.slice(1), join = l => l.length < 2 ? l.join('') : l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1];
  const tastes = (k, q) => { const s = join(KINDS[k].parts.flatMap(p => picks(k, q, p.id).map(y => low((p.say || '') + low(y[1]))))); return s[0].toUpperCase() + s.slice(1) + '.'; };

  /* ---------- Choosing ---------- */

  function open(k, chosen) {
    kind = k; const F = KINDS[k]; c = sound(k, chosen || F.first); at = -1; K.page('propia', F.name, () => K.cookbook(F.recipe)); const el = K.el(), body = el.body; el.table.hidden = false; chips = {}; const list = make('div', 'own-parts', body);
    for (const p of F.parts) { const h = make('h3', '', list, p.name); if (p.most > 1) make('small', '', h, O.upTo.replace('{n}', p.most)); const row = make('div', 'own-row', list); row.setAttribute('role', 'group'); row.setAttribute('aria-label', p.name); for (const [id, name, look] of p.of) { const b = chips[p.id + '|' + id] = button('chip', row, '', () => touch(p, id)); if (typeof look === 'string') make('i', '', b).style.background = look; b.append(name); } }
    line = make('p', 'own-line', body); line.setAttribute('aria-live', 'polite'); const acts = make('div', 'chess-acts', body); button('pill main', acts, word(k, 1), cook); button('pill', acts, O.lucky, lucky); tell(); K.say(K.one(O.hi)); list.querySelector('button').focus({ preventScroll: true });
  }
  function touch(p, id) {
    const l = c[p.id], i = l.indexOf(id); K.sound('tap'); if (i >= 0) { if (l.length > 1 || p.free) l.splice(i, 1); else return; } else { l.push(id); if (l.length > p.most) l.shift(); const s = KINDS[kind].says[id]; if (s) K.say(s, null, 'laugh'); } drop = 0; tell();
  }
  function tell() { for (const p of KINDS[kind].parts) for (const [id] of p.of) chips[p.id + '|' + id].setAttribute('aria-pressed', c[p.id].includes(id)); line.textContent = tastes(kind, c); }
  function lucky() { const F = KINDS[kind], before = key(c); for (let i = 0; i < 9 && key(c) === before; i++) for (const p of F.parts) { const l = p.of.map(y => y[0]).sort(() => Math.random() - 0.5); c[p.id] = l.slice(0, p.most === 1 ? p.free && Math.random() < 0.15 ? 0 : 1 : Math.max(p.free ? 0 : 1, 1 + Math.random() * p.most | 0)); } drop = 0; K.sound('twinkle'); tell(); }

  /* ---------- Cooking it ---------- */

  function cook() {
    const F = KINDS[kind], q = copy(c), L = id => picks(kind, q, id), old = all(kind).find(o => key(o.c) === key(q)); K.start({ id: F.recipe, own: kind, chose: q, name: old && old.name || F.name, art: F.art, look: q, steps: F.steps(q, L), end: K.one(O.ends) });
  }
  function made(r) { const l = all(r.own), old = l.find(o => key(o.c) === key(r.chose)); if (old) { old.n++; l.splice(l.indexOf(old), 1); l.push(old); } else l.push({ c: copy(r.chose), n: 1, d: GameState.today ? GameState.today() : new Date().toISOString().slice(0, 10), name: '' }); K.keep(); }

  /* ---------- All hers ---------- */

  function list(k, i) {
    kind = k; const F = KINDS[k], l = all(k); K.page('propia', F.many, () => K.cookbook(F.recipe)); const el = K.el(), body = el.body; el.table.hidden = false; tiles = []; foot = null; if (!l.length) { at = -1; c = sound(k, F.first); make('p', 'hint', body, O.none); button('pill main', make('div', 'chess-acts', body), word(k, 0), () => open(k)); return; }
    foot = make('div', 'own-one', body); const grid = make('div', 'chess-shelf', body), dpr = Math.min(2, devicePixelRatio || 1);
    l.forEach((o, j) => { const b = tiles[j] = button('chess-tile', null, '', () => { K.sound('tap'); show(j); }), s = KitchenArt.get(F.art, 136 * dpr, sound(k, o.c)), p = make('canvas', '', b); p.width = s.width; p.height = s.height; p.style.width = '136px'; p.setAttribute('aria-hidden', 'true'); p.getContext('2d').drawImage(s, 0, 0); b.label = make('b', '', b); if (o.n > 1) make('span', '', b, o.n + ' veces'); grid.prepend(b); });
    button('tour-again', body, word(k, 0), () => open(k)); show(i === undefined ? l.length - 1 : i); K.say(K.one(O.list)); tiles[at].focus({ preventScroll: true });
  }
  function show(j) {
    const l = all(kind), o = l[j]; at = j; c = sound(kind, o.c); drop = 0; tiles.forEach((b, i) => { b.label.textContent = l[i].name || tastes(kind, l[i].c); b.label.classList.toggle('long', !l[i].name); b.setAttribute('aria-pressed', i === j); }); foot.replaceChildren();
    const n = make('label', 'fish-name', foot), e = make('input', '', n); e.type = 'text'; e.maxLength = 32; e.value = o.name || ''; e.placeholder = O.name; e.setAttribute('aria-label', O.name); e.addEventListener('input', () => { o.name = e.value.trim().slice(0, 32); K.keep(); tiles[j].label.textContent = o.name || tastes(kind, o.c); tiles[j].label.classList.toggle('long', !o.name); }); e.addEventListener('keydown', x => { x.stopPropagation(); if (x.key === 'Enter' || x.key === 'Escape') { e.blur(); tiles[j].focus({ preventScroll: true }); } });
    make('p', 'own-line', foot, tastes(kind, o.c)); const acts = make('div', 'chess-acts', foot); button('pill main', acts, word(kind, 2), cook); button('pill', acts, O.change, () => open(kind, o.c));
  }

  /* ---------- On the page of the book, and on the table ---------- */

  function link(leaf, r) { const k = Object.keys(KINDS).find(q => KINDS[q].recipe === r.id); if (!k) return; const box = make('div', 'own-link', leaf), n = all(k).length; button('book-ink', box, word(k, 0), () => open(k)); if (n) button('book-ink', box, KINDS[k].many + ' (' + n + ')', () => list(k)); }
  function tick(dt) { drop = Math.min(1, drop + dt * 4); K.desk(); const now = kind + key(c); if (now !== was) { was = now; drop = 0; } E.pic('board', 500, 336, 800); E.pic(KINDS[kind].art, 500, 306 - (1 - drop) * (1 - drop) * 22, 660, c); }
  Kitchen.pages.propia = { open, list, made, link, tick, shut() {} };
})();
