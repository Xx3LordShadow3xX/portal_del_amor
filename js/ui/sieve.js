/* ========================================
   UI / SIEVE
   Looking for something among many things: a word, a room, a style or a set,
   an order. The shop and "Decorar" use the same one.

     const s = Sieve({
       label: 'Buscar en la tiendita',
       orders: [['new', 'Lo nuevo primero', (a, b) => ...], ...],   the first is where it starts
       toggle: { name: 'Lo que me falta', test: it => ... },        optional: a button that is on or off
       change(what) { ... },     something was chosen. what: 'word' 'room' 'kind' 'order' 'toggle' 'clear'
       enter() { ... }           Enter in the field
     });
     s.el                  the row, for the page
     s.F                   { word, room, kind, order, on }     kind: 'style:cabana' | 'set:cocina-menta'
     s.choices(items)      offers only what leads somewhere among these
     s.sieve(items)        what passes, in order
     s.idle                nothing is chosen
     s.reset(but)          everything open again, without a word to anybody
     s.many(n)             "12 cosas"
   Rooms, styles and sets: js/data/item-tags.js. Styles: css/sieve.css
   ======================================== */

const Sieve = (function () {
  const plain = t => String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
  const known = new Map(), wordsOf = it => { let w = known.get(it.id); if (!w) known.set(it.id, w = plain([it.name, it.about, it.set && SETS[it.set], it.style && STYLES[it.style], (it.rooms || []).map(r => SHOP_ROOMS[r] && SHOP_ROOMS[r].name.replace(/^Para (el|la) /, '')).join(' ')].join(' '))); return w; };
  const SUN = ['jardin', 'terraza', 'piscina', 'taller', 'invernadero', 'arbol'], rooms = () => Object.keys(SHOP_ROOMS).filter(r => (!SUN.includes(r) || WOL.Story.has('sol')) && (!SHOP_ROOMS[r].need || SHOP_ROOMS[r].need.some(n => GameState.lock(n).open)));
  const option = (v, text) => { const o = document.createElement('option'); o.value = v; o.textContent = text; return o; };
  const group = (name, opts) => { const g = document.createElement('optgroup'); g.label = name; g.append(...opts); return g; };

  function make(o) {
    const F = { word: '', room: '', kind: '', order: o.orders[0][0], on: false }, el = document.createElement('div');
    el.className = 'sift'; el.setAttribute('role', 'search');
    el.innerHTML = '<label class="sift-word"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6"/><path d="m15 15 5 5"/></svg><input type="search" autocomplete="off" spellcheck="false" placeholder="Buscar"></label>' +
      '<label class="sift-pick"><select aria-label="Para qué cuarto"></select></label><label class="sift-pick"><select aria-label="Estilo o juego"></select></label><label class="sift-pick"><select aria-label="Orden"></select></label>' +
      '<button class="chip sift-missing" type="button" aria-pressed="false"></button><span class="sift-many" role="status"></span>';
    const word = el.querySelector('input'), [room, kind, order] = el.querySelectorAll('select'), on = el.querySelector('button'), many = el.querySelector('.sift-many');
    word.setAttribute('aria-label', o.label); order.append(...o.orders.map(([k, name]) => option(k, name))); if (o.toggle) on.textContent = o.toggle.name; else on.remove();
    const tell = what => { lit(); o.change(what); }, lit = () => { order.value = F.order; on.setAttribute('aria-pressed', F.on); if (word.value !== F.word) word.value = F.word; for (const s of [room, kind]) s.parentNode.classList.toggle('on', !!s.value); };

    let typing = 0; const typed = () => { clearTimeout(typing); if (F.word === word.value) return; F.word = word.value; tell('word'); };
    word.addEventListener('input', () => { clearTimeout(typing); typing = setTimeout(typed, 140); });
    word.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); if (word.value) { word.value = ''; typed(); } else word.blur(); } else if (e.key === 'Enter') { e.preventDefault(); typed(); if (o.enter) o.enter(); } });
    for (const [s, k] of [[room, 'room'], [kind, 'kind'], [order, 'order']]) s.addEventListener('change', () => { F[k] = s.value; tell(k); });
    on.addEventListener('click', () => { F.on = !F.on; tell('toggle'); });

    return {
      el, F, word,
      get idle() { return !F.word && !F.room && !F.kind && !F.on; },
      reset(but) { const was = Object.assign({}, F); F.word = F.room = F.kind = ''; F.on = false; for (const k of but || []) F[k] = was[k]; lit(); },
      // Only what leads somewhere can be chosen
      choices(items) {
        const has = (k, v) => items.some(it => k === 'rooms' ? (it.rooms || []).includes(v) : it[k] === v), R = rooms().filter(r => has('rooms', r)); if (F.room && !R.includes(F.room)) F.room = '';
        room.replaceChildren(option('', 'Cualquier lugar'), ...R.map(r => option(r, SHOP_ROOMS[r].name))); room.value = F.room; room.parentNode.hidden = !R.length;
        const st = Object.keys(STYLES).filter(k => has('style', k)), se = Object.keys(SETS).filter(k => has('set', k)), [by, what] = F.kind.split(':'); if (F.kind && !(by === 'style' ? st : se).includes(what)) F.kind = '';
        kind.replaceChildren(option('', 'Cualquier estilo'), ...(st.length ? [group('Estilos', st.map(k => option('style:' + k, STYLES[k])))] : []), ...(se.length ? [group('Juegos', se.map(k => option('set:' + k, SETS[k])))] : [])); kind.value = F.kind; kind.parentNode.hidden = !(st.length + se.length); lit();
      },
      sieve(items) {
        const w = plain(F.word).split(/\s+/).filter(Boolean), [by, what] = F.kind.split(':');
        const list = items.filter(it => w.every(q => wordsOf(it).includes(q)) && (!F.room || (it.rooms || []).includes(F.room)) && (!by || it[by] === what) && (!F.on || o.toggle.test(it))), sort = o.orders.find(q => q[0] === F.order)[2]; if (sort) list.sort(sort);
        // Names first, then what is written about it
        if (w.length) { const top = it => w.every(q => plain(it.name).includes(q)) ? 0 : 1; list.sort((a, b) => top(a) - top(b)); } return list;
      },
      many(n) { many.textContent = n === null ? '' : n === 1 ? 'Una cosa' : n + ' cosas'; }
    };
  }
  return make;
})();
