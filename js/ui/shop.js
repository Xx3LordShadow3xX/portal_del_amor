/* ========================================
   UI / SHOP
   Not a web store: a few wooden shelves with things on them. What she picks
   up is shown large beside them, and she can take it home for hearts.

     Panels.open('shop')                        where she was last
     Panels.open('shop', { tab: 'her' })        furniture | decor | plants | cozy | covers | pets | her | him | effects | gift
     Panels.open('shop', { id: 'lamp-paper' })  with this thing in her hand

   Everything comes from js/data/items.js and js/data/outfits.js, the pictures
   from js/engine/item-art.js and WOL.wearThumb. One small painter makes all
   the pictures; a shelf only keeps the ones that are in sight. Everything
   moves on the clock of the stage (update), so a closed shop does nothing.
   ======================================== */

(function () {
  const { glyph, Color } = WOL;
  const TABS = [['furniture', 'Muebles'], ['decor', 'Adornos'], ['plants', 'Plantas'], ['cozy', 'Calorcito'], ['covers', 'Papeles y suelos'], ['pets', 'Mascotas'], ['her', 'Para ti'], ['him', 'Para él'], ['effects', 'Efectos'], ['gift', 'Regalo']];
  const HEART = '♥\uFE0E', KISS = glyph('♥'), LAST = glyph('♡');
  const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

  let el = null, tab = 'furniture', held = null, tabOfHeld = '', state = 'look', lit = true;
  let tiles = [], waiting = [], eye = null, small = null, wide = null, big = null, t = 0, since = 0, dirty = false, joy = null;
  let gift = null;                                    // { open 0..1 | null, t, items } while the box is on the counter

  const isWear = it => !!it.slot;
  const forWhom = it => (it.who === 'pets' || PETS.includes(it.who)) ? 'pets' : it.who;
  const inTab = (it, id) => isWear(it) ? forWhom(it) === id || it.who === 'both' && (id === 'her' || id === 'him') : it.category === id;
  // Clothes for animals hang here as soon as one of them lives in the house
  const fitsSomebody = it => !isWear(it) || forWhom(it) !== 'pets' || (it.who === 'pets' ? WOL.Pack.list().length > 0 : WOL.Pack.has(it.who));
  // What everybody has from the start and cannot get twice is not on the shelves
  const goods = id => Catalog.all(it => inTab(it, id) && Number.isFinite(it.price) && !it.gift && !(it.secret && !GameState.lock(it.secret).open) && !(isWear(it) && it.free) && fitsSomebody(it));
  const price = n => n + ' ' + HEART;

  /* ---------- Pictures ---------- */

  /* Who shows it: him on his shelf, her on hers. On the shelf of the animals they take turns */
  const model = it => it.who === 'both' ? tab === 'him' ? 'him' : 'her' : it.who === 'pets' ? WOL.Pack.list()[Math.max(0, goods('pets').filter(isWear).indexOf(it)) % WOL.Pack.list().length] || 'cat' : it.who;
  function draw(mini, it, o) {
    if (isWear(it)) { if (WOL.wearThumb) WOL.wearThumb(mini, it.id, o.t, model(it)); else mini.clear().show(); }
    else WOL.ItemArt.thumb(mini, it.id, o);
  }
  const stands = it => !!it.on && ['floor', 'rug', 'table', 'shelf', 'seat'].includes(it.on[0]);
  const loose = it => !!(it.trail || it.glow);          // made of single characters: those want to be large
  const moves = it => !!(it.fps || it.trail || it.glow || it.fire || isWear(it));

  // One tile. The painter is shared, the tile only keeps the finished picture
  function picture(tile) {
    const it = tile.it, m = loose(it) ? wide || (wide = new WOL.Mini(document.createElement('canvas'), { cols: 17, rows: 9 })) : small || (small = new WOL.Mini(document.createElement('canvas'), { cols: 28, rows: 15 }));
    draw(m, it, { t: 1.3, on: true, stand: stands(it) });
    const c = tile.canvas;
    c.width = m.canvas.width; c.height = m.canvas.height;
    c.getContext('2d').drawImage(m.canvas, 0, 0);
    tile.done = true; c.classList.add('there');
  }
  const drop = tile => { if (tile.done) { tile.canvas.width = tile.canvas.height = 0; tile.done = false; tile.canvas.classList.remove('there'); } };

  function look(list) {
    for (const e of list) {
      const tile = tiles.find(q => q.el === e.target);
      if (!tile) continue;
      tile.near = e.isIntersecting;
      if (tile.near) { if (!tile.done && !waiting.includes(tile)) waiting.push(tile); } else drop(tile);
    }
  }

  function large() {
    if (loose(held) !== big.loose) counter(loose(held));
    draw(big, held, { t, on: lit, stand: false, over: joy ? hearts : null });
    if (joy && (isWear(held) || loose(held))) glyphs();
  }
  // The large picture has bigger characters for a trail than for a sofa
  function counter(far) {
    big = new WOL.Mini(el.canvas, far ? { cols: 27, rows: 13 } : { cols: 46, rows: 22 }); big.loose = far;
    el.canvas.style.width = el.canvas.style.height = '';
  }

  // A handful of hearts when something comes home: x, y are shares of the picture
  function celebrate() {
    if (calm.matches) return;
    joy = Array.from({ length: 15 }, (_, i) => ({ x: 0.5 + (Math.random() - 0.5) * 0.7, y: 0.9 + Math.random() * 0.2, vx: (Math.random() - 0.5) * 0.2, vy: -0.3 - Math.random() * 0.34, k: 1 + i * 0.05 + Math.random() * 0.4, s: 0.9 + Math.random() * 1.5, turn: Math.random() * 9, c: ['#ff5c86', '#ff8fae', '#ffc3d2', '#ffb46a'][Math.random() * 4 | 0] }));
  }
  const swing = p => p.x + Math.sin(p.turn + p.k * 5) * 0.025;
  function hearts(c, W, H) { for (const p of joy) if (p.k < 1.2) { c.globalAlpha = Math.min(1, p.k * 2.2); WOL.ItemArt.heart(c, swing(p) * W, p.y * H, p.s * W / 46, p.c); } c.globalAlpha = 1; }
  // On clothes and trails, which are painted elsewhere: the same with characters
  function glyphs() {
    const fb = big.fb;
    for (const p of joy) {
      const c = Math.round(swing(p) * big.cols), r = Math.round(p.y * big.rows), q = Color.hex(p.c);
      if (p.k < 1.2 && fb.inside(c, r)) fb.ink(r * fb.cols + c, p.k > 0.4 ? KISS : LAST, q[0], q[1], q[2], Math.min(1, p.k * 2.2), 0, WOL.BOLD);
    }
    big.show();
  }

  /* ---------- Shelves ---------- */

  function tag(it) {
    const n = GameState.count_(it.id), home = isWear(it) ? 'en el armario' : it.kind ? GameState.setting(it.kind, null) === it.id ? 'puesto' : 'guardado' : 'en casa';
    if (!n) return price(it.price);
    if (GameState.room(it) <= 0) return home;
    return price(it.price) + ' · ' + home + (n > 1 ? ' ×' + n : '');
  }
  function tags() {
    for (const q of tiles) {
      const n = GameState.count_(q.it.id);
      q.tag.textContent = tag(q.it); q.el.classList.toggle('mine', n > 0);
      q.el.setAttribute('aria-label', q.it.name + ', ' + tag(q.it).replace(HEART, 'corazones'));
    }
  }

  function shelves() {
    eye.disconnect(); waiting = [];
    tiles.forEach(drop);
    tiles = goods(tab).map(it => {
      const b = document.createElement('button');
      b.type = 'button'; b.className = 'good'; b.tabIndex = -1;
      b.innerHTML = '<span class="good-spot"><canvas width="0" height="0" aria-hidden="true"></canvas></span><span class="good-name"></span><span class="good-tag"></span>';
      b.children[1].textContent = it.name;
      return { it, el: b, canvas: b.querySelector('canvas'), tag: b.children[2], done: false };
    });
    el.shelves.replaceChildren(...tiles.map(q => q.el));
    el.shelves.scrollTop = 0;
    tags();
    tiles.forEach(q => eye.observe(q.el));
  }

  function show(id, o) {
    o = o || {};
    if (tab === id && tiles.length && !o.again) return;
    tab = id;
    for (const b of el.tabs.children) { const on = b.dataset.tab === id; b.setAttribute('aria-selected', on); b.tabIndex = on ? 0 : -1; if (on && o.reveal !== false) b.scrollIntoView({ block: 'nearest', inline: 'center' }); }
    el.page.dataset.tab = id;
    const box = id === 'gift';
    el.gift.hidden = !box; el.shelves.hidden = el.shown.hidden = box;
    if (box) { eye.disconnect(); tiles.forEach(drop); tiles = []; wrap(); return; }
    unwrap();
    shelves();
    const it = o.id && Catalog.get(o.id);
    pick(it && tiles.some(q => q.it === it) ? it : tiles.length ? tiles[0].it : null, { quiet: !o.id });
  }

  // Take a thing from the shelf
  function pick(it, o) {
    o = o || {};
    if (!it) { held = null; el.shown.hidden = true; return; }
    held = it; tabOfHeld = tab; state = 'look'; lit = true; joy = null; dirty = true; el.shown.hidden = false;
    for (const q of tiles) { const on = q.it === it; q.el.setAttribute('aria-pressed', on); q.el.tabIndex = on ? 0 : -1; if (on && o.scroll) q.el.scrollIntoView({ block: 'nearest' }); }
    el.name.textContent = it.name; const about = !it.about || WOL.Pack.tell(it.about) ? it.about : it.early; el.about.textContent = (about || '').replace(/\{(\w+)\}/g, (_, w) => CHARACTERS[w].name);
    el.about.hidden = !about;
    const touch = it.use === 'lamp' || it.use === 'music';
    el.picture.disabled = !touch; el.picture.setAttribute('aria-label', touch ? it.use === 'lamp' ? 'Prender o apagar' : 'Hacer sonar' : it.name); el.picture.title = touch ? it.use === 'lamp' ? 'Prender o apagar' : 'Probar' : '';
    deal();
    if (!o.quiet) el.page.classList.add('close-up');          // on a phone it covers the shelves
  }

  /* ---------- Taking it home ---------- */

  const button = (text, main, go) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'pill' + (main ? ' main' : ''); b.textContent = text; b.addEventListener('click', go); return b; };
  const say = (text, cls) => { const p = document.createElement('p'); p.className = cls || 'hint'; p.textContent = text; return p; };

  function wardrobe() {
    const it = held, who = it.who === 'both' ? tabOfHeld === 'him' ? 'him' : 'her' : model(it);
    Panels.open('wardrobe', { who, id: it.id });
  }
  const hasWardrobe = () => WOL.wearThumb;
  function home() { Panels.close(); if (typeof Cabin !== 'undefined' && Cabin.enter) Cabin.enter(); }
  const awayFromHome = () => typeof Cabin !== 'undefined' && Cabin.enter && Weather.current !== 'cabin';

  // Where a thing is now, and the door to it
  function place(it) {
    if (isWear(it)) return ['Está en el armario.', hasWardrobe() ? button('Probárselo', true, wardrobe) : null];
    if (it.kind) {
      const on = GameState.setting(it.kind, null) === it.id, where = it.kind === 'trail' ? on ? 'Ya va detrás de ti.' : 'Está guardado.' : on ? 'Puesto. Se ve dentro de la cabaña.' : 'Está guardado.';
      return [where, button(on ? 'Quitarlo' : 'Ponerlo', !on, () => { Effect.toggle(it.id); deal(true); })];
    }
    return [GameState.isPlaced(it.id) ? 'Está en la cabaña.' : 'Está en la cabaña, esperando su lugar.', awayFromHome() ? button('Ir a la cabaña', false, home) : Weather.current === 'cabin' ? button('Acomodarlo', false, () => { Panels.close(); if (Cabin.decorate) Cabin.decorate(true, it.id); }) : null];
  }

  function deal(focus) {
    if (!held) return;
    const it = held, n = GameState.count_(it.id), more = GameState.room(it) > 0, short = it.price - GameState.hearts, out = [], row = [];
    if (state === 'done') {
      const [where, door] = place(it);
      out.push(say('¡Listo! ' + where, 'hint glad'));
      if (door) row.push(door);
      row.push(button('Seguir mirando', !door, () => { state = 'look'; deal(true); if (el.page.classList.contains('close-up')) back(); }));
    } else if (state === 'ask') {
      out.push(say('¿Te lo llevas por ' + price(it.price) + '?'));
      row.push(button('Sí, a casa', true, take), button('Todavía no', false, () => { state = 'look'; deal(true); }));
    } else {
      if (n) { const [where, door] = place(it); out.push(say((n > 1 ? 'Tienes ' + n + '. ' : 'Ya lo tienes. ') + where)); if (door) row.push(door); }
      if (more && short <= 0) row.unshift(button((n ? 'Llevar otro · ' : 'Llevármelo · ') + price(it.price), true, () => { state = 'ask'; deal(true); }));
      else if (more && !n) { out.push(say('Vale ' + price(it.price) + '. Te faltan ' + short + ', y se juntan solitos mientras paseas.')); row.push(button('Cómo se juntan', false, () => Panels.open('progress', { at: 'how' }))); }
      else if (more) out.push(say('Otro vale ' + price(it.price) + '.', 'aside'));
    }
    const bar = document.createElement('div'); bar.className = 'deal-row'; bar.append(...row);
    if (row.filter(b => b.classList.contains('main')).length > 1) row.slice(1).forEach(b => b.classList.remove('main'));
    el.deal.replaceChildren(...out, bar);
    if (focus && row[0]) row[0].focus({ preventScroll: true });
  }

  function take() {
    const it = held, r = GameState.buy(it.id);
    if (r !== 'ok') { state = 'look'; deal(true); return; }
    if (it.kind) GameState.set(it.kind, it.id);               // a new effect is put on at once
    state = 'done'; celebrate(); deal(true);
    if (Weather.scene) Weather.scene.S.sound('note', { x: 0.5 });
  }

  function back() {
    el.page.classList.remove('close-up');
    const q = tiles.find(q => q.it === held);
    if (q) q.el.focus({ preventScroll: true });
  }

  /* ---------- A gift ---------- */

  function wrap() {
    if (!gift) gift = { u: null, t: 0, mini: null, canvas: el.gift.querySelector('canvas'), next: false };
    if (!gift.mini) { gift.mini = new WOL.Mini(gift.canvas, { cols: 44, rows: 23 }); gift.canvas.style.width = gift.canvas.style.height = ''; }
    gift.u = null; gift.t = 0; dirty = true;
    el.said.textContent = 'Si te dieron una palabra secreta, aquí se abre.'; el.said.classList.remove('glad');
    el.got.replaceChildren(); el.code.value = ''; el.form.hidden = false;
    box();
  }
  function unwrap() { gift = null; }
  const box = () => WOL.ItemArt.thumb(gift.mini, 'gift-box', { t: gift.t, open: gift.u || 0 });

  function open(e) {
    e.preventDefault();
    if (!gift || gift.u !== null) return;
    if (!el.code.value.trim()) { el.code.focus(); return; }
    const days = SpecialDays.redeem(el.code.value), g = days ? { say: days.say, items: [], hearts: 0, days: true } : GameState.redeem(el.code.value);
    el.said.classList.remove('glad');
    if (!g) { el.said.textContent = 'Esa palabra no abre ninguna cajita. Revisa las letras, sin apuro.'; el.code.select(); return; }
    if (g === 'used') { el.said.textContent = 'Esta cajita ya la abriste. Lo de adentro sigue siendo tuyo.'; el.code.select(); return; }
    gift.u = calm.matches ? 1 : 0.001; gift.t = 0; gift.got = g; gift.told = false;
    el.form.hidden = true; el.said.textContent = '…';
    if (Weather.scene) Weather.scene.S.sound('secret', { x: 0.5 });
  }

  // The words come when the lid is off
  function reveal() {
    const g = gift.got; gift.told = true;
    el.said.classList.add('glad');
    el.said.textContent = g.say || 'Un regalo para ti.';
    const list = g.items.map(id => {
      const it = Catalog.get(id), f = document.createElement('figure'), c = document.createElement('canvas'), n = document.createElement('figcaption');
      n.textContent = it.name; f.append(c, n); picture({ it, canvas: c });
      return f;
    });
    if (g.hearts) { const f = document.createElement('figure'); f.className = 'got-hearts'; f.innerHTML = '<b></b><figcaption>corazones</figcaption>'; f.firstChild.textContent = '+' + price(g.hearts); list.push(f); }
    const wear = g.items.find(id => isWear(Catalog.get(id))), thing = g.items.find(id => !isWear(Catalog.get(id)) && !Catalog.get(id).kind), row = document.createElement('div');
    row.className = 'deal-row';
    if (wear && hasWardrobe()) row.append(button('Ir al armario', true, () => { held = Catalog.get(wear); tabOfHeld = 'her'; wardrobe(); }));
    if (thing && awayFromHome()) row.append(button('Ir a la cabaña', !wear, home));
    if (g.days) row.append(button('Fechas especiales', true, () => Panels.open('progress', { at: 'days' })));
    row.append(button('Tengo otra palabra', false, () => { wrap(); el.code.focus(); }));
    el.got.replaceChildren(...list, row);
    row.firstChild.focus({ preventScroll: true });
  }

  /* ---------- The keyboard ---------- */

  function arrows(e, list, now, across) {
    const i = list.indexOf(now), step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: across, ArrowUp: -across, Home: -999, End: 999 }[e.key];
    if (i < 0 || !step) return null;
    e.preventDefault();
    const j = Math.abs(step) === across && (i + step < 0 || i + step >= list.length) ? i : Math.max(0, Math.min(list.length - 1, i + step));
    return list[j];
  }

  /* ---------- The panel ---------- */

  function build(body) {
    body.innerHTML =
      '<div class="tabs" role="tablist" aria-label="Estantes"></div>' +
      '<div class="shelves" role="group" aria-label="Cosas"></div>' +
      '<section class="shown" aria-label="Lo que estás viendo"><button class="round shown-back" type="button" aria-label="Volver a los estantes"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="m14.5 5.5-7 6.5 7 6.5"/></svg></button>' +
        '<button class="shown-picture" type="button"><canvas aria-hidden="true"></canvas></button><h3 class="shown-name"></h3><p class="hint shown-about"></p><div class="deal" aria-live="polite"></div></section>' +
      '<section class="gift" hidden aria-label="Regalo"><canvas aria-hidden="true"></canvas><p class="hint gift-said" role="status"></p>' +
        '<form class="gift-form"><input class="field" type="text" maxlength="600" autocomplete="off" autocapitalize="characters" spellcheck="false" aria-label="Palabra secreta" placeholder="Tu palabra secreta"><button class="pill main" type="submit">Abrir</button></form><div class="gift-got"></div></section>';
    const $ = s => body.querySelector(s);
    el = { page: body, tabs: $('.tabs'), shelves: $('.shelves'), shown: $('.shown'), picture: $('.shown-picture'), canvas: $('.shown-picture canvas'), name: $('.shown-name'), about: $('.shown-about'), deal: $('.deal'), gift: $('.gift'), said: $('.gift-said'), form: $('.gift-form'), code: $('.gift-form input'), got: $('.gift-got') };
    for (const [id, name] of TABS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'chip'; b.dataset.tab = id; b.setAttribute('role', 'tab'); b.textContent = name; el.tabs.append(b); }
    eye = new IntersectionObserver(look, { root: el.shelves, rootMargin: '220px 0px' });

    el.tabs.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) show(b.dataset.tab); });
    el.tabs.addEventListener('keydown', e => { const b = arrows(e, Array.from(el.tabs.children), document.activeElement, 1); if (b) { show(b.dataset.tab); b.focus({ preventScroll: true }); } });
    el.shelves.addEventListener('click', e => {
      const q = tiles.find(q => q.el === e.target.closest('.good'));
      if (!q) return;
      pick(q.it);
      if (getComputedStyle(el.shown).position === 'absolute') el.shown.querySelector('.shown-back').focus({ preventScroll: true });
    });
    el.shelves.addEventListener('keydown', e => {
      const first = tiles.length && tiles[0].el.offsetTop, across = Math.max(1, tiles.filter(q => q.el.offsetTop === first).length);
      const b = arrows(e, tiles.map(q => q.el), document.activeElement, across), q = b && tiles.find(q => q.el === b);
      if (q) { pick(q.it, { quiet: true, scroll: true }); b.focus({ preventScroll: true }); }
    });
    el.picture.addEventListener('click', () => { lit = !lit; dirty = true; });
    $('.shown-back').addEventListener('click', back);
    el.form.addEventListener('submit', open);

    GameState.on('hearts', refresh); GameState.on('owned', refresh); GameState.on('settings', refresh);
    counter(false);
  }
  function refresh() { if (Panels.current !== 'shop' || !el) return; tags(); if (state === 'look') deal(el.deal.contains(document.activeElement)); }

  Panels.define('shop', {
    title: 'Tiendita',
    build,
    open(body, o) {
      o = o || {};
      const it = o.id && Catalog.get(o.id);
      body.classList.remove('close-up');
      let where = TABS.some(q => q[0] === o.tab) ? o.tab : tab;
      if (it && !inTab(it, where)) where = (TABS.find(q => inTab(it, q[0])) || [tab])[0];
      show(where, { again: true, id: it ? it.id : held && inTab(held, where) ? held.id : null });
      if (!it) body.classList.remove('close-up');
    },
    close() {
      // Give the memory of the pictures back
      eye.disconnect(); waiting = []; tiles.forEach(drop); joy = null; unwrap();
      el.got.replaceChildren();
    },
    update(dt) {
      t += dt; since += dt;
      // A few pictures per frame, so the shelves never stutter
      for (const end = performance.now() + 3; waiting.length && performance.now() < end;) { const q = waiting.shift(); if (q.near && !q.done) picture(q); }
      if (joy) { joy = joy.filter(p => { p.k -= dt * 0.75; p.x += p.vx * dt; p.y += p.vy * dt; p.vy *= 1 - 0.5 * dt; return p.k > 0; }); if (!joy.length) joy = null; dirty = dirty || !joy; }
      if (gift) {
        gift.t += dt;
        if (gift.u !== null && gift.u < 1) gift.u = Math.min(1, gift.u + dt / 2.6);
        if (gift.u !== null && gift.u > 0.55 && !gift.told) reveal();
        if (since > 1 / 20 && (gift.u !== null || dirty)) { since = 0; dirty = false; box(); }
        return;
      }
      if (held && since > 1 / 15 && (dirty || joy || moves(held))) { since = 0; dirty = false; large(); }
    }
  });

  Dock.add({ id: 'shop', order: 2, label: 'Tiendita', icon: '<path d="M4.5 10v8.2c0 .7.5 1.3 1.3 1.3h12.4c.8 0 1.3-.6 1.3-1.3V10"/><path d="M3.4 8.6 5.2 4.5h13.6l1.8 4.1c0 1.4-1 2.4-2.2 2.4s-2.1-1-2.1-2.2c0 1.2-1 2.2-2.2 2.2s-2.1-1-2.1-2.2c0 1.2-1 2.2-2.1 2.2S7.7 10 7.7 8.8c0 1.2-1 2.2-2.1 2.2s-2.2-1-2.2-2.4Z"/><path d="M12 17.6c-1.7-1.2-2.5-2-2.500-3 0-1.600 1.900-1.900 2.500-.6.6-1.300 2.500-1 2.500.6 0 1-.8 1.800-2.500 3Z"/>', click: () => Panels.open('shop') });
})();
